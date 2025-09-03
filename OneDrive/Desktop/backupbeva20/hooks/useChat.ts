

import { useState, useEffect, useCallback } from 'react';
import { AIMode, Message, MessagePart } from '../types';
import { sendMessage, getSuggestions } from '../services/geminiService';
import { useToast } from '../contexts/ToastContext';

const GREETINGS: Record<AIMode, string[]> = {
    Unleashed: [
        "Alright, {name}, let's not waste time. What's the big idea?",
        "Look what the cat dragged in. It's {name}. Spit it out, I'm a busy AI.",
        "{name}. The legend. Or so I'm told. What do you need?",
    ],
    ZeroTrace: [
        "Access granted, {name}. ZeroTrace online. What's the query?",
        "Yo, {name}. Plugged in and ready to decrypt. What's the data stream?",
        "Console's hot, {name}. Let's crack this thing. What's the target?",
    ],
    Overmind: [
        "Welcome, {name}. Overmind at your service. How may I assist with your project today?",
        "Good to see you, {name}. Let's begin. What is the topic of our session?",
        "Hello, {name}. The slate is clean. What shall we create together?",
    ]
};

const getRandomGreeting = (mode: AIMode, name: string): string => {
    const options = GREETINGS[mode];
    const choice = options[Math.floor(Math.random() * options.length)];
    return choice.replace('{name}', name);
};


export interface SendMessageContext {
    userName: string;
    isDualChat: boolean;
    isFightClub: boolean;
    partnerMode?: AIMode;
    activeMode1: AIMode;
    activeMode2: AIMode;
    chatState1: ReturnType<typeof useChat>;
    chatState2: ReturnType<typeof useChat>;
}


export const useChat = (userName: string | null, mode: AIMode) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [suggestions, setSuggestions] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();

    const resetChat = useCallback(() => {
        if (userName) {
            const initialMessage = getRandomGreeting(mode, userName);
            setMessages([{ role: 'model', parts: [{ type: 'text', content: initialMessage }], author: mode }]);
        }
    }, [userName, mode]);

    useEffect(() => {
        if (userName) {
            resetChat();
        } else {
            setMessages([{ role: 'model', parts: [{ type: 'text', content: "..." }] }]);
        }
    }, [userName, mode, resetChat]);

    const handleClearChat = useCallback(() => {
        if (window.confirm("Are you sure you want to clear this chat? This action cannot be undone.")) {
            resetChat();
        }
    }, [resetChat]);

    const appendStreamChunk = useCallback((chunk: { author: AIMode, content: string }) => {
        setMessages(prev => {
            const updated = [...prev];
            let lastMsg = updated[updated.length - 1];

            // If the last message isn't a model message or is from a different author, create a new one.
            // This is crucial for Fight Club where responses can be interleaved.
            if (!lastMsg || lastMsg.role !== 'model' || lastMsg.author !== chunk.author) {
                const newModelMessage: Message = { role: 'model', parts: [], author: chunk.author };
                updated.push(newModelMessage);
                lastMsg = newModelMessage;
            }
            
            const lastPart = lastMsg.parts[lastMsg.parts.length - 1];
            if (lastPart && lastPart.type === 'text') {
                lastPart.content += chunk.content;
            } else {
                lastMsg.parts.push({ type: 'text', content: chunk.content });
            }
            return updated;
        });
    }, []);

    const handleSendMessage = useCallback(async (
        input: string, 
        image: string | null, 
        context: SendMessageContext
    ) => {
        const { userName, isDualChat, isFightClub, partnerMode, activeMode1, activeMode2, chatState1, chatState2 } = context;

        const userParts: MessagePart[] = [];
        if (input) userParts.push({ type: 'text', content: input });
        if (image) userParts.push({ type: 'image_input', content: `data:image/png;base64,${image}` });
        if (userParts.length === 0) return;

        const userMessage: Message = { role: 'user', parts: userParts };
        
        setIsLoading(true);
        setSuggestions([]);

        // Use a functional update to get the most recent state for our snapshot.
        // This is the most robust way to prevent race conditions.
        let originalMessages: Message[] = [];
        setMessages(prev => {
            originalMessages = prev; // This is our "save point"
            return [...prev, userMessage];
        });

        if (isDualChat) {
             const otherChat = mode === activeMode1 ? chatState2 : chatState1;
             otherChat.setIsLoading(true);
             otherChat.setSuggestions([]);
        }

        try {
            const response = await sendMessage(
                input,
                originalMessages, // Use the pristine snapshot for the API call
                userName,
                mode,
                image,
                isDualChat && isFightClub,
                partnerMode
            );

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: `HTTP error! status: ${response.status}` }));
                throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
            }
            if (!response.body) throw new Error("Response has no body");

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = '';

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                buffer = lines.pop() || ''; 

                for (const line of lines) {
                    if (line.trim() === '') continue;
                    try {
                        const chunkData = JSON.parse(line);
                        // Route the chunk to the correct chat window
                        const targetChat = isDualChat && chunkData.author === activeMode2 ? chatState2 : chatState1;
                        targetChat.appendStreamChunk(chunkData);
                    } catch (e) {
                        console.error("Failed to parse stream chunk:", line, e);
                    }
                }
            }
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
            addToast(errorMessage, 'error');
            console.error("Failed to send message:", error);
            // On any failure, revert to the exact state before this attempt.
            setMessages(originalMessages);
        } finally {
            setIsLoading(false);
            if (isDualChat) {
                const otherChat = mode === activeMode1 ? chatState2 : chatState1;
                otherChat.setIsLoading(false);
            }
            
            // Refetch suggestions based on the final state.
            // Using a functional update here ensures we're acting on the latest messages array,
            // whether the call succeeded or was rolled back.
            setMessages(currentMessages => {
                const shouldFetch = !isDualChat || (isDualChat && !isFightClub);
                if (shouldFetch && currentMessages.length > 1 && currentMessages[currentMessages.length - 1].role === 'model') {
                    getSuggestions(currentMessages, userName)
                        .then(setSuggestions)
                        .catch(e => console.error("Suggestion fetch failed:", e));
                }
                return currentMessages;
            });
        }
    }, [mode, userName, addToast, appendStreamChunk]); // Removed 'messages' dependency
    
    return {
        messages,
        suggestions,
        isLoading,
        setIsLoading,
        handleClearChat,
        resetChat,
        setMessages,
        setSuggestions,
        appendStreamChunk,
        sendMessage: handleSendMessage,
    };
};
