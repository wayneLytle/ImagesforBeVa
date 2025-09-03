import React, { useState, useRef, KeyboardEvent, ClipboardEvent, useEffect } from 'react';
import { AIMode, Message, MessagePart } from '../types';
import { generateImage } from '../services/geminiService';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { LoadingSpinner, SendIcon, MicIcon, TrashIcon } from './Icons';
import { avatars } from './avatars';
import { useChat } from '../hooks/useChat';

interface ChatWindowProps {
    mode: AIMode;
    chatState: ReturnType<typeof useChat>;
    onInitiateChat: (input: string, image: string | null) => void;
    chatFontClass: string;
    isLoading: boolean;
}


const GeneratedImageRenderer: React.FC<{ prompt: string }> = ({ prompt }) => {
    const [imageUrl, setImageUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const generate = async () => {
            try {
                const result = await generateImage(prompt);
                if (result.image?.imageBytes && result.image.mimeType) {
                    const url = `data:${result.image.mimeType};base64,${result.image.imageBytes}`;
                    setImageUrl(url);
                } else {
                    throw new Error("API did not return image data.");
                }
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to generate image.');
            }
        };
        generate();
    }, [prompt]);

    if (error) {
        return <div className="text-red-400 text-sm p-2 bg-red-900/50 rounded-md my-2">Error generating image: {error}</div>;
    }

    if (!imageUrl) {
        return (
            <div className="my-2 p-4 bg-gray-800 rounded-md flex items-center justify-center gap-3">
                <LoadingSpinner className="w-6 h-6" />
                <span className="text-gray-400">Generating image: "{prompt}"...</span>
            </div>
        );
    }

    return <img src={imageUrl} alt={prompt} className="max-w-sm rounded-md my-2 shadow-lg" />;
};


export const ChatWindow: React.FC<ChatWindowProps> = ({ mode, chatState, onInitiateChat, chatFontClass, isLoading }) => {
    const { 
        messages, 
        suggestions,
        handleClearChat,
    } = chatState;
    
    const [input, setInput] = useState('');
    const [pastedImage, setPastedImage] = useState<string | null>(null);

    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    const { isListening, startListening, stopListening, isSupported, error: speechError } = useSpeechToText((transcript) => {
        setInput(prev => prev + transcript);
    });
    
     useEffect(() => {
        if (textAreaRef.current) {
            textAreaRef.current.style.height = 'auto';
            textAreaRef.current.style.height = `${Math.min(textAreaRef.current.scrollHeight, 200)}px`;
        }
    }, [input]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isLoading]);


    const handlePaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
        const items = e.clipboardData.items;
        for (let i = 0; i < items.length; i++) {
            if (items[i].type.indexOf('image') !== -1) {
                const file = items[i].getAsFile();
                if (file) {
                    const reader = new FileReader();
                    reader.onload = (event) => {
                        const base64 = (event.target?.result as string).split(',')[1];
                        setPastedImage(base64);
                    };
                    reader.readAsDataURL(file);
                }
            }
        }
    };

    const handleSubmit = () => {
        if ((!input.trim() && !pastedImage) || isLoading) return;
        onInitiateChat(input, pastedImage);
        setInput('');
        setPastedImage(null);
    };
    
    const onSuggestionClick = (suggestion: string) => {
        onInitiateChat(suggestion, null);
    };

    const MessageContent = ({ parts }: { parts: MessagePart[] }) => {
        const imageRegex = /!\[(.*?)\]\(gemini-image:\/\/(.*?)\)/g;

        return (
            <>
                {parts.map((part, index) => {
                    if (part.type === 'image_input') {
                        return <img key={index} src={part.content} alt="pasted content" className="max-w-xs rounded-md mb-2" />;
                    }
                    if (part.type === 'text') {
                        const textSegments: (JSX.Element | string)[] = [];
                        let lastIndex = 0;
                        let match;
                        while ((match = imageRegex.exec(part.content)) !== null) {
                            if (match.index > lastIndex) {
                                textSegments.push(part.content.substring(lastIndex, match.index));
                            }
                            const prompt = match[2];
                            textSegments.push(<GeneratedImageRenderer key={`img-${index}-${match.index}`} prompt={prompt} />);
                            lastIndex = imageRegex.lastIndex;
                        }
                        if (lastIndex < part.content.length) {
                             textSegments.push(part.content.substring(lastIndex));
                        }

                        return <p key={index} className="whitespace-pre-wrap">{textSegments}</p>;
                    }
                    return null;
                })}
            </>
        );
    };

    const getBubbleStyle = (author: AIMode | 'user') => {
        switch (author) {
            case 'Unleashed': return `rounded-xl shadow-lg border border-red-800/50 bg-[#282126] text-red-100 ${chatFontClass} text-sm`;
            case 'ZeroTrace': return `rounded-sm border-l-4 border-[#00ff00] bg-[#212826] text-[#00ff00] ${chatFontClass} text-sm`;
            case 'Overmind': return `rounded-lg shadow-sm border border-[#00ffff]/50 bg-[#21262d] text-[#00ffff] ${chatFontClass} text-sm`;
            case 'user': return 'bg-blue-600 text-white rounded-lg text-sm';
            default: return 'bg-[#21262d] text-gray-200 text-sm';
        }
    };
    
    const getMicTooltip = () => {
        if (!isSupported) return "Speech-to-text is not supported by your browser.";
        if (speechError) return speechError;
        if (isListening) return "Stop dictation";
        return "Start dictation";
    };

    return (
        <div className="flex flex-col flex-1 bg-[#0d1117] h-full relative min-h-0 border-l border-gray-700">
             <button onClick={handleClearChat} aria-label="Clear Chat History" className="absolute top-2 right-2 p-2 rounded-full hover:bg-gray-700 z-10">
                <TrashIcon className="w-5 h-5 text-gray-400 hover:text-white" />
            </button>
            <div ref={scrollRef} className={`flex-1 overflow-y-auto p-4 space-y-4 font-normal`} aria-live="polite">
                {messages.map((msg, index) => {
                    const author = msg.author || (msg.role === 'model' ? mode : 'user');
                    return (
                        <div key={index} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'items-start'}`}>
                            {msg.role === 'model' && <img src={avatars[author]} alt={`${author} avatar`} className="w-8 h-8 rounded-full flex-shrink-0" />}
                            <div className={`relative group max-w-2xl p-3 ${getBubbleStyle(author)}`}>
                               {msg.parts.length === 0 && isLoading ? <LoadingSpinner className="w-5 h-5" /> : <MessageContent parts={msg.parts} />}
                            </div>
                        </div>
                    );
                })}
                 {isLoading && messages[messages.length - 1].role === 'user' && (
                    <div className="flex gap-3 items-start">
                         <img src={avatars[mode]} alt={`${mode} avatar`} className="w-8 h-8 rounded-full flex-shrink-0" />
                         <div className={`relative group max-w-2xl p-3 ${getBubbleStyle(mode)}`}>
                            <LoadingSpinner className="w-5 h-5" />
                         </div>
                    </div>
                )}
            </div>

            {suggestions.length > 0 && !isLoading && (
                 <div className="px-4 pb-2">
                    <div className="max-w-3xl mx-auto flex flex-wrap justify-center gap-2">
                        {suggestions.map((s, i) => (
                            <button key={i} onClick={() => onSuggestionClick(s)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 rounded-full text-sm transition-colors text-gray-300">
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            )}

            <div className="p-4 border-t border-gray-700 bg-[#0d1117]">
                <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="max-w-3xl mx-auto bg-gray-800 rounded-xl p-1 flex items-end gap-2 border border-gray-600 focus-within:border-violet-500 transition-colors">
                    <div className="relative flex-1">
                         {pastedImage && (
                            <div className="absolute bottom-full left-0 mb-2 p-1 bg-gray-900 rounded-lg">
                                <img src={`data:image/png;base64,${pastedImage}`} alt="pasted preview" className="h-16 w-16 object-cover rounded" />
                                <button onClick={() => setPastedImage(null)} className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full h-5 w-5 flex items-center justify-center text-xs" aria-label="Remove pasted image">✕</button>
                            </div>
                        )}
                        <textarea
                            ref={textAreaRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e: KeyboardEvent<HTMLTextAreaElement>) => {
                                if (e.key === 'Enter' && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSubmit();
                                }
                            }}
                            onPaste={handlePaste}
                            placeholder="Fool around and find out..."
                            className="w-full bg-transparent p-2 pr-8 text-gray-200 placeholder-gray-500 focus:outline-none resize-none text-sm"
                            rows={1}
                            disabled={isLoading}
                            aria-label="Chat input"
                        />
                    </div>
                    <button type="button" onClick={isListening ? stopListening : startListening} className={`p-2 rounded-full ${isListening ? 'bg-red-600 text-white animate-pulse' : 'hover:bg-gray-700 text-gray-400'} disabled:opacity-50 disabled:cursor-not-allowed`} disabled={isLoading || !isSupported} aria-label={getMicTooltip()} title={getMicTooltip()}>
                        <MicIcon className="w-5 h-5" />
                    </button>
                    <button type="submit" disabled={isLoading || (!input.trim() && !pastedImage)} className="p-2 rounded-full bg-violet-600 hover:bg-violet-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors" aria-label="Send message">
                        <SendIcon className="w-5 h-5" />
                    </button>
                </form>
            </div>
        </div>
    );
};