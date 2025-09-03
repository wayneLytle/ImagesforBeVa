import { useState, useEffect, useCallback } from 'react';
import { AIMode, ArenaSession, ArenaUser, Message } from '../types';
import { sendArenaMessage, updateArenaSettings } from '../services/geminiService';
import { useToast } from '../contexts/ToastContext';

export const useArenaSession = (localUser: ArenaUser | null) => {
    const [session, setSession] = useState<ArenaSession | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { addToast } = useToast();

    useEffect(() => {
        if (!session?.id) {
            return;
        }

        const eventSource = new EventSource(`/api/listen?arenaName=${session.id}`);

        eventSource.onmessage = (event) => {
            try {
                const updatedSession = JSON.parse(event.data);
                setSession(updatedSession);
            } catch (error) {
                console.error("Failed to parse SSE message:", error);
            }
        };

        eventSource.onerror = () => {
            addToast("Real-time connection to Arena lost. Please refresh.", 'error');
            eventSource.close();
        };

        // Cleanup function to close the connection when the component unmounts or session.id changes
        return () => {
            eventSource.close();
        };

    }, [session?.id, addToast]);


    const appendStreamChunk = useCallback((chunk: { author: AIMode, content: string }) => {
        setSession(prev => {
            if (!prev) return null;
            const updated = { ...prev, messages: [...prev.messages] };
            let lastMsg = updated.messages[updated.messages.length - 1];

            if (!lastMsg || lastMsg.role !== 'model' || lastMsg.author !== chunk.author) {
                const newModelMessage: Message = { role: 'model', parts: [], author: chunk.author };
                updated.messages.push(newModelMessage);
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

    const handleSendMessage = async (message: string, author: AIMode) => {
        if (!session?.id || !localUser) return;
        
        setIsLoading(true);

        const userMessage: Message = { 
            role: 'user', 
            parts: [{ type: 'text', content: message }], 
            user: localUser,
            author: author,
        };
        
        // Optimistically update the UI with the user's message.
        setSession(s => s ? { ...s, messages: [...s.messages, userMessage] } : null);

        try {
            const response = await sendArenaMessage(session.id, message, localUser, author);
             if (!response.ok) {
                const errorData = await response.json().catch(() => ({ error: 'Failed to send message and parse error.' }));
                throw new Error(errorData.error);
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
                        const chunk = JSON.parse(line);
                        appendStreamChunk(chunk);
                    } catch (e) {
                        console.error("Failed to parse stream chunk:", line, e);
                    }
                }
            }

        } catch (error) {
            console.error("Failed to send arena message:", error);
            const errorText = error instanceof Error ? error.message : "Arena connection unstable. Message failed.";
            addToast(errorText, 'error');
            // Revert optimistic message update on failure
            setSession(s => s ? { ...s, messages: s.messages.slice(0, -1) } : null);
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateSettings = async (settings: Partial<ArenaSession>) => {
        if (!session?.id) return;
        // Optimistically update the UI
        setSession(s => s ? { ...s, ...settings } : null); 
        try {
            // Send the update to the backend. The onSnapshot listener will receive the final state.
            await updateArenaSettings(session.id, settings);
        } catch (error) {
            console.error("Failed to update settings:", error);
            addToast("Failed to update arena settings.", 'error');
            // Note: No need to revert here, as the onSnapshot listener will eventually correct the state.
        }
    };

    return {
        session,
        setSession,
        isLoading,
        sendMessage: handleSendMessage,
        updateSettings: handleUpdateSettings,
    };
};