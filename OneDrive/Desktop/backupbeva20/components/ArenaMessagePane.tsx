import React, { useRef, useEffect, useMemo } from 'react';
import { AIMode, MessagePart, ArenaUser, Message } from '../types';
import { LoadingSpinner } from './Icons';
import { avatars as aiAvatars } from './avatars';
import { arenaAvatars } from './arenaAvatars';

const arenaAvatarMap = new Map(arenaAvatars.map(a => [a.id, a.svgString]));

interface ArenaMessagePaneProps {
    messages: Message[];
    mode: AIMode;
    localUser: ArenaUser;
}

export const ArenaMessagePane: React.FC<ArenaMessagePaneProps> = ({ messages, mode, localUser }) => {
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);
    
    const filteredMessages = useMemo(() => {
        // This filtering is the key to independent panes.
        // It only shows messages authored by this pane's AI, or by a user addressing this pane's AI.
        return messages.filter(msg => 
            (msg.role === 'model' && msg.author === mode) || 
            (msg.role === 'user' && msg.author === mode)
        );
    }, [messages, mode]);

    const getBubbleStyle = (author: AIMode) => ({
        'Unleashed': `rounded-xl shadow-lg border border-red-800/50 bg-[#282126] text-red-100 font-unleashed-body text-sm`,
        'ZeroTrace': `rounded-sm border-l-4 border-[#00ff00] bg-[#212826] text-[#00ff00] font-zerotrace text-sm`,
        'Overmind': `rounded-lg shadow-sm border border-[#00ffff]/50 bg-[#21262d] text-[#00ffff] font-overmind text-sm`,
    })[author] || 'bg-[#21262d] text-gray-200 text-sm';

    const MessageContent: React.FC<{ parts: MessagePart[] }> = ({ parts }) => <>{parts.map((p, i) => p.type === 'text' ? <p key={i} className="whitespace-pre-wrap">{p.content}</p> : null)}</>;

    return (
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#0d1117]" aria-live="polite">
            {filteredMessages.map((msg, index) => {
                if (msg.role === 'model') {
                    const author = msg.author!;
                    return (
                        <div key={index} className="flex gap-3 items-start">
                            <img src={aiAvatars[author]} alt={`${author} avatar`} className="w-8 h-8 rounded-full flex-shrink-0" />
                            <div className={`relative group max-w-2xl p-3 ${getBubbleStyle(author)}`}>
                               {msg.parts.length === 0 ? <LoadingSpinner className="w-5 h-5" /> : <MessageContent parts={msg.parts} />}
                            </div>
                        </div>
                    );
                }
                
                // This will now only render user messages that were submitted through this pane's input
                if (msg.role === 'user' && msg.user) {
                    const userAvatarSvg = arenaAvatarMap.get(msg.user.avatar || 'avatar1');
                    const isLocalUser = msg.user.name === localUser.name;
                    return (
                         <div key={index} className={`flex gap-3 items-end ${isLocalUser ? 'justify-end' : 'justify-start'}`}>
                            {!isLocalUser && <div className="w-8 h-8 rounded-full flex-shrink-0 bg-gray-700" dangerouslySetInnerHTML={{ __html: userAvatarSvg || '' }} />}
                             <div className={`relative group max-w-2xl p-3 rounded-lg ${isLocalUser ? 'bg-blue-600' : 'bg-gray-600'} text-white text-sm`}>
                                <MessageContent parts={msg.parts} />
                            </div>
                             {isLocalUser && <div className="w-8 h-8 rounded-full flex-shrink-0 bg-gray-700" dangerouslySetInnerHTML={{ __html: userAvatarSvg || '' }} />}
                        </div>
                    );
                }
                return null;
            })}
        </div>
    );
};