

import React from 'react';
import { AIMode } from '../types';
import { avatars } from './avatars';
import { useAppContext } from '../contexts/AppContext';
import { CloseIcon } from './Icons';

interface SidebarProps {
    onNewSession: () => void;
}

const PoisonPicker: React.FC<{
    title: string;
    activeMode: AIMode;
    setMode: (mode: AIMode) => void;
    disabled?: boolean;
}> = ({ title, activeMode, setMode, disabled }) => {
    
    const modes: { id: AIMode; name: string; description: string; font: string; color: string; }[] = [
        { id: 'Unleashed', name: 'UNLEASHED', description: 'Sarcastic, Witty, Business-Savvy Asshole', font: 'font-unleashed-title', color: '#990000' },
        { id: 'ZeroTrace', name: 'ZeroTrace', description: 'Intelligent, Technical, Code-Focused, Digital Gangsta', font: 'font-zerotrace', color: '#00ff00' },
        { id: 'Overmind', name: 'Overmind', description: 'Professional, Editorial, Writing-Focused, Teacher', font: 'font-overmind', color: '#00ffff' }
    ];

    return (
        <div className={`p-4 border-b border-gray-700 ${disabled ? 'opacity-50' : ''}`}>
            <h3 className="text-center font-bold text-gray-400 mb-3">{title}</h3>
            <div className="space-y-2">
                {modes.map(mode => (
                    <button
                        key={mode.id}
                        onClick={() => !disabled && setMode(mode.id)}
                        disabled={disabled}
                        className={`w-full flex items-center gap-3 p-2 rounded-md text-left transition-all duration-200 border-2 ${
                            activeMode === mode.id ? 'bg-gray-700 scale-105' : 'bg-gray-800 border-transparent'
                        } ${!disabled ? 'hover:bg-gray-700' : 'cursor-not-allowed'}`}
                         style={activeMode === mode.id ? { borderColor: mode.color } : undefined}
                         aria-label={`Select AI mode ${mode.name}`}
                         aria-pressed={activeMode === mode.id}
                    >
                        <img src={avatars[mode.id]} alt={`${mode.name} avatar`} className="w-12 h-12 rounded-full flex-shrink-0" />
                        <div>
                            <p className={`${mode.font}`} style={{ color: mode.color }}>{mode.name}</p>
                            <p className="text-xs text-gray-400">{mode.description}</p>
                        </div>
                    </button>
                ))}
            </div>
        </div>
    );
};

export const Sidebar: React.FC<SidebarProps> = ({ onNewSession }) => {
    const { 
        isDualChat, 
        setIsDualChat,
        isFightClub,
        setIsFightClub,
        activeMode1,
        setActiveMode1,
        activeMode2,
        setActiveMode2,
        isTagTeamMode,
        setIsTagTeamMode,
        setIsSidebarOpen,
    } = useAppContext();

    // Handler to ensure Fight Club is disabled when Dual Chat is turned off.
    const handleDualChatToggle = () => {
        const newIsDual = !isDualChat;
        setIsDualChat(newIsDual);
        if (!newIsDual) {
            setIsFightClub(false);
        }
    };

    return (
        <aside className="w-80 bg-black flex flex-col border-r border-gray-800 h-full">
            <div className="bg-gray-800 p-4 flex items-center justify-between border-b border-gray-700">
                <h2 className="text-white font-bold text-lg">BeVa-Nawd-Dee</h2>
                <div className="flex items-center gap-2">
                     <button 
                        onClick={onNewSession}
                        className="p-2 rounded-md text-gray-300 hover:bg-gray-700 transition-colors"
                        aria-label="Start New Session"
                    >
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                        </svg>
                    </button>
                    <button onClick={() => setIsSidebarOpen(false)} className="md:hidden p-2 rounded-md text-gray-300 hover:bg-gray-700 transition-colors" aria-label="Close menu">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </div>
            </div>
            
             <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                <h3 className="font-bold text-gray-400">TAG TEAM</h3>
                <label htmlFor="tag-team-toggle" className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" id="tag-team-toggle" className="sr-only peer" checked={isTagTeamMode} onChange={() => setIsTagTeamMode(!isTagTeamMode)} />
                    <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-800"></div>
                </label>
            </div>

            <div className="flex-1 overflow-y-auto">
                <PoisonPicker title="PICK YOUR POISON" activeMode={activeMode1} setMode={setActiveMode1} />
    
                <div className="p-4 border-b border-gray-700 flex items-center justify-between">
                    <h3 className="font-bold text-gray-400">DUAL CHAT</h3>
                    <label htmlFor="dual-chat-toggle" className="relative inline-flex items-center cursor-pointer">
                        <input type="checkbox" id="dual-chat-toggle" className="sr-only peer" checked={isDualChat} onChange={handleDualChatToggle} />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-800"></div>
                    </label>
                </div>
                
                <div className={`p-4 border-b border-gray-700 flex items-center justify-between transition-opacity ${!isDualChat ? 'opacity-50' : ''}`}>
                    <h3 className="font-bold text-gray-400">FIGHT CLUB</h3>
                    <label htmlFor="fight-club-toggle" className={`relative inline-flex items-center ${!isDualChat ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input 
                            type="checkbox" 
                            id="fight-club-toggle" 
                            className="sr-only peer" 
                            checked={isFightClub && isDualChat} 
                            onChange={() => setIsFightClub(!isFightClub)}
                            disabled={!isDualChat}
                        />
                        <div className="w-11 h-6 bg-gray-600 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-800"></div>
                    </label>
                </div>
                <PoisonPicker 
                    title="ECHO CHAMBER" 
                    activeMode={activeMode2} 
                    setMode={setActiveMode2}
                    disabled={!isDualChat}
                />
            </div>
        </aside>
    );
};
