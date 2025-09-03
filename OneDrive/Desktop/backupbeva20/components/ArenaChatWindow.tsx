

import React, { useState, useRef, useEffect } from 'react';
import { AIMode, ArenaUser, ArenaSession, Message } from '../types';
import { useSpeechToText } from '../hooks/useSpeechToText';
import { SendIcon, MicIcon, CopyIcon, DownloadIcon, SaveIcon } from './Icons';
import { avatars as aiAvatars } from './avatars';
import { ArenaMessagePane } from './ArenaMessagePane';

interface ArenaChatWindowProps {
    session: ArenaSession;
    localUser: ArenaUser;
    onSendMessage: (message: string, author: AIMode) => void;
    isLoading: boolean;
}

// --- Sub-Components ---

const ArenaHeaderActionButtons: React.FC<{ messages: Message[], theme: { color: string, font: string } }> = ({ messages, theme }) => {
    const formatChatToString = () => {
        return messages.map(msg => {
            const author = msg.user ? msg.user.name : (msg.author || (msg.role === 'model' ? 'AI' : 'User'));
            const content = msg.parts.map(p => p.type === 'text' ? p.content : '[Image]').join(' ');
            return `${author}: ${content}`;
        }).join('\n');
    };
    const handleCopy = () => navigator.clipboard.writeText(formatChatToString());
    const handleDownload = (filename: string) => {
        const text = formatChatToString();
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };
    const buttonClass = `flex items-center gap-1.5 p-1.5 rounded-md hover:bg-gray-700/50 transition-colors ${theme.font}`;

    return (
        <div className="absolute bottom-1 right-2 flex items-center gap-2 text-xs" style={{ color: theme.color }}>
            <button onClick={handleCopy} className={buttonClass} title="Copy Conversation"><CopyIcon className="w-4 h-4" /> Copy</button>
            <button onClick={() => handleDownload(`arena-chat-${Date.now()}.txt`)} className={buttonClass} title="Download as .txt"><DownloadIcon className="w-4 h-4" /> Download</button>
            <button onClick={() => handleDownload(`arena-session-${Date.now()}.txt`)} className={buttonClass} title="Save Session"><SaveIcon className="w-4 h-4" /> Save</button>
        </div>
    );
};

const ArenaPaneHeader: React.FC<{ mode: AIMode, messages: Message[] }> = ({ mode, messages }) => {
    const modeStyles: Record<AIMode, { titleFont: string; bodyFont: string, color: string }> = {
        Unleashed: { titleFont: 'font-unleashed-title', bodyFont: 'font-unleashed-body', color: '#990000' },
        ZeroTrace: { titleFont: 'font-zerotrace', bodyFont: 'font-zerotrace', color: '#00ff00' },
        Overmind: { titleFont: 'font-overmind', bodyFont: 'font-overmind', color: '#00ffff' },
    };
    const currentStyle = modeStyles[mode];
    return (
         <header className="p-2.5 border-b border-gray-700 bg-[#0d1117] flex items-center justify-center gap-4 text-center relative h-20">
            <img src={aiAvatars[mode]} alt={`${mode} avatar`} className="w-14 h-14 rounded-full border-2 border-gray-600"/>
            <p className={`text-lg ${currentStyle.titleFont}`} style={{ color: currentStyle.color }}>{mode.toUpperCase()}</p>
            <ArenaHeaderActionButtons messages={messages} theme={{ color: currentStyle.color, font: currentStyle.bodyFont }} />
        </header>
    );
};

const ArenaInputForm: React.FC<{ onSendMessage: (message: string) => void; isLoading: boolean; mode: AIMode }> = ({ onSendMessage, isLoading, mode }) => {
    const [input, setInput] = useState('');
    const textAreaRef = useRef<HTMLTextAreaElement>(null);
    const { isListening, startListening, stopListening } = useSpeechToText(transcript => setInput(prev => prev + transcript));
    
    const colorStyles: Record<AIMode, { focus: string, bg: string, hover: string }> = {
        Unleashed: { focus: 'focus-within:border-violet-500', bg: 'bg-violet-600', hover: 'hover:bg-violet-500' },
        ZeroTrace: { focus: 'focus-within:border-green-500', bg: 'bg-green-600', hover: 'hover:bg-green-500' },
        Overmind: { focus: 'focus-within:border-cyan-500', bg: 'bg-cyan-600', hover: 'hover:bg-cyan-500' },
    };
    const currentStyle = colorStyles[mode];

    useEffect(() => {
        if (textAreaRef.current) {
            textAreaRef.current.style.height = 'auto';
            textAreaRef.current.style.height = `${Math.min(textAreaRef.current.scrollHeight, 120)}px`;
        }
    }, [input]);

    const handleFormSubmit = () => {
        if (!input.trim() || isLoading) return;
        onSendMessage(input);
        setInput('');
    };

    return (
        <div className={`p-2 border-t border-gray-700 bg-[#0d1117]`}>
            <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit(); }} className={`mx-auto bg-gray-800 rounded-xl p-1 flex items-end gap-2 border border-gray-600 ${currentStyle.focus} transition-colors`}>
                <textarea
                    ref={textAreaRef} value={input} onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleFormSubmit(); } }}
                    placeholder={`Engage ${mode}...`}
                    className="w-full bg-transparent p-2 pr-8 text-gray-200 placeholder-gray-500 focus:outline-none resize-none text-sm" rows={1}
                />
                <button type="button" onClick={isListening ? stopListening : startListening} className={`p-2 rounded-full ${isListening ? 'bg-red-600 text-white animate-pulse' : 'hover:bg-gray-700 text-gray-400'}`}>
                    <MicIcon className="w-5 h-5" />
                </button>
                <button type="submit" disabled={isLoading || !input.trim()} className={`p-2 rounded-full ${currentStyle.bg} ${currentStyle.hover} disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors`}>
                    <SendIcon className="w-5 h-5" />
                </button>
            </form>
        </div>
    );
};

// --- Main Component ---

export const ArenaChatWindow: React.FC<ArenaChatWindowProps> = ({ session, localUser, onSendMessage, isLoading }) => {
    return (
        <div className="flex-1 flex flex-row bg-gray-700 gap-0.5 min-h-0">
            {/* Pane 1 */}
            <div className="flex-1 flex flex-col min-w-0 border-l border-gray-700">
                <ArenaPaneHeader mode={session.activeMode1} messages={session.messages} />
                <ArenaMessagePane messages={session.messages} mode={session.activeMode1} localUser={localUser} />
                <ArenaInputForm onSendMessage={(msg) => onSendMessage(msg, session.activeMode1)} isLoading={isLoading} mode={session.activeMode1} />
            </div>

            {/* Pane 2 */}
            {session.isDualChat && (
                <div className="flex-1 flex flex-col min-w-0 border-l border-gray-700">
                    <ArenaPaneHeader mode={session.activeMode2} messages={session.messages} />
                    <ArenaMessagePane messages={session.messages} mode={session.activeMode2} localUser={localUser} />
                    <ArenaInputForm onSendMessage={(msg) => onSendMessage(msg, session.activeMode2)} isLoading={isLoading} mode={session.activeMode2} />
                </div>
            )}
        </div>
    );
};