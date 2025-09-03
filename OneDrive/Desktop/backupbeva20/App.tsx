

import React, { useState, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { ArenaChatWindow } from './components/ArenaChatWindow';
import { ArenaLobby } from './components/ArenaLobby';
import { AIMode, ArenaSession, ArenaUser } from './types';
import { useChat } from './hooks/useChat';
import { useArenaSession } from './hooks/useArenaSession';
import { MenuIcon } from './components/Icons';
import { AppProvider } from './contexts/AppContext';
import { WelcomePrompt } from './components/WelcomePrompt';
import { ToastContainer } from './components/ToastContainer';


const FONT_CLASSES: Record<AIMode, string> = {
    Unleashed: 'font-unleashed-body',
    ZeroTrace: 'font-zerotrace',
    Overmind: 'font-overmind',
};

// --- Main App Component ---
const App = () => {
    // --- State Management ---
    const [userName, setUserName] = useState<string | null>(null);
    const [localUser, setLocalUser] = useState<ArenaUser | null>(null);

    // Sidebar/Mode State
    const [isDualChat, setIsDualChat] = useState(false);
    const [isFightClub, setIsFightClub] = useState(false);
    const [activeMode1, setActiveMode1] = useState<AIMode>('Unleashed');
    const [activeMode2, setActiveMode2] = useState<AIMode>('ZeroTrace');
    const [isTagTeamMode, setIsTagTeamMode] = useState(false);
    const [isArenaLobbyOpen, setIsArenaLobbyOpen] = useState(false);
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const [activeMobilePane, setActiveMobilePane] = useState<'pane1' | 'pane2'>('pane1');


    // Chat Hooks
    const chatState1 = useChat(userName, activeMode1);
    const chatState2 = useChat(userName, activeMode2);
    const { 
        session: arenaSession, 
        setSession: setArenaSession, 
        sendMessage: sendArenaMessage, 
        updateSettings: updateArenaSettings, 
        isLoading: isArenaLoading 
    } = useArenaSession(localUser);

    // --- Effects ---
    useEffect(() => {
        const savedUserName = localStorage.getItem('beva-preferred-name');
        if (savedUserName) {
            setUserName(savedUserName);
            const savedAvatar = localStorage.getItem('beva-avatar') || 'avatar1';
            setLocalUser({ name: savedUserName, avatar: savedAvatar });
        }
    }, []);
    
    useEffect(() => {
        if (isTagTeamMode && !arenaSession) {
            setIsArenaLobbyOpen(true);
        }
        if (!isTagTeamMode) {
            setIsArenaLobbyOpen(false);
            setArenaSession(null);
        }
    }, [isTagTeamMode, arenaSession, setArenaSession]);

    useEffect(() => {
        if (arenaSession) {
            setIsDualChat(arenaSession.isDualChat);
            setIsFightClub(arenaSession.isFightClub);
            setActiveMode1(arenaSession.activeMode1);
            setActiveMode2(arenaSession.activeMode2);
        }
    }, [arenaSession]);


    // --- Handlers ---
    const handleNameSubmit = (name: string) => {
        setUserName(name);
        localStorage.setItem('beva-preferred-name', name);
        const savedAvatar = localStorage.getItem('beva-avatar') || 'avatar1';
        setLocalUser({ name, avatar: savedAvatar });
    };

    // Destructure reset functions to create stable dependencies for useCallback
    const { resetChat: resetChat1 } = chatState1;
    const { resetChat: resetChat2 } = chatState2;
    const handleNewSession = useCallback(() => {
        if (window.confirm("Start a new session? Your current chat will be cleared.")) {
            resetChat1();
            resetChat2();
        }
    }, [resetChat1, resetChat2]);

    const handleArenaLaunch = (session: ArenaSession) => {
        setArenaSession(session);
        setIsArenaLobbyOpen(false);
    };

    // --- Render Logic ---
    if (!userName || !localUser) {
        return <WelcomePrompt onNameSubmit={handleNameSubmit} />;
    }
    
    const contextValue = {
        isDualChat,
        setIsDualChat: isTagTeamMode && arenaSession ? (val: boolean) => updateArenaSettings({ isDualChat: val }) : setIsDualChat,
        isFightClub,
        setIsFightClub: isTagTeamMode && arenaSession ? (val: boolean) => updateArenaSettings({ isFightClub: val }) : setIsFightClub,
        activeMode1,
        setActiveMode1: isTagTeamMode && arenaSession ? (val: AIMode) => updateArenaSettings({ activeMode1: val }) : setActiveMode1,
        activeMode2,
        setActiveMode2: isTagTeamMode && arenaSession ? (val: AIMode) => updateArenaSettings({ activeMode2: val }) : setActiveMode2,
        isTagTeamMode,
        setIsTagTeamMode,
        isArenaLive: !!arenaSession,
        updateArenaSettings,
        isSidebarOpen,
        setIsSidebarOpen,
    };
    
    const sendMessageContext = {
        userName,
        isDualChat,
        isFightClub,
        activeMode1,
        activeMode2,
        chatState1,
        chatState2,
    };

    const singleChatPane1 = (
        <ChatWindow
            mode={activeMode1}
            chatState={chatState1}
            onInitiateChat={(input, image) => chatState1.sendMessage(input, image, { ...sendMessageContext, partnerMode: activeMode2 })}
            chatFontClass={FONT_CLASSES[activeMode1]}
            isLoading={chatState1.isLoading}
        />
    );

    const singleChatPane2 = (
        <ChatWindow
            mode={activeMode2}
            chatState={chatState2}
            onInitiateChat={(input, image) => chatState2.sendMessage(input, image, { ...sendMessageContext, partnerMode: activeMode1 })}
            chatFontClass={FONT_CLASSES[activeMode2]}
            isLoading={chatState2.isLoading}
        />
    );


    const renderSinglePlayer = () => (
      <>
        {/* Desktop: Side-by-side */}
        <div className="hidden md:flex flex-1 min-w-0">
            {singleChatPane1}
            {isDualChat && singleChatPane2}
        </div>
        {/* Mobile: Tabbed */}
        <div className="md:hidden flex flex-col flex-1 min-w-0">
            {isDualChat && (
                <div className="flex border-b border-gray-700">
                    <button onClick={() => setActiveMobilePane('pane1')} className={`flex-1 p-3 text-sm font-bold transition-colors ${activeMobilePane === 'pane1' ? 'bg-gray-700 text-white' : 'bg-black text-gray-400'}`}>{activeMode1}</button>
                    <button onClick={() => setActiveMobilePane('pane2')} className={`flex-1 p-3 text-sm font-bold transition-colors ${activeMobilePane === 'pane2' ? 'bg-gray-700 text-white' : 'bg-black text-gray-400'}`}>{activeMode2}</button>
                </div>
            )}
             <div className="flex-1 min-h-0">
                {(!isDualChat || activeMobilePane === 'pane1') && singleChatPane1}
                {(isDualChat && activeMobilePane === 'pane2') && singleChatPane2}
            </div>
        </div>
      </>
    );

    const renderArena = () => (
        arenaSession && localUser ?
        <ArenaChatWindow 
            session={arenaSession}
            localUser={localUser}
            onSendMessage={sendArenaMessage}
            isLoading={isArenaLoading}
        />
        :
        <div className="flex-1 flex items-center justify-center bg-[#0d1117] text-gray-400">
            <p>Waiting for Arena session...</p>
        </div>
    );
    
    return (
        <AppProvider value={contextValue}>
            <div className="flex h-screen bg-black text-white antialiased relative overflow-hidden">
                <ToastContainer />
                <button onClick={() => setIsSidebarOpen(true)} className="md:hidden absolute top-3 left-3 z-40 p-2 bg-gray-800/50 rounded-full" aria-label="Open menu">
                    <MenuIcon className="w-6 h-6" />
                </button>
                
                <div className={`fixed md:relative z-50 h-full transition-transform duration-300 ease-in-out ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
                    <Sidebar onNewSession={handleNewSession} />
                </div>
                
                {isSidebarOpen && <div onClick={() => setIsSidebarOpen(false)} className="md:hidden fixed inset-0 bg-black/60 z-40" aria-hidden="true" />}

                <main className="flex flex-1 flex-col min-w-0">
                    {isTagTeamMode ? renderArena() : renderSinglePlayer()}
                </main>

                {isArenaLobbyOpen && (
                    <ArenaLobby 
                        onLaunch={handleArenaLaunch}
                        onClose={() => {
                            setIsArenaLobbyOpen(false);
                            if (!arenaSession) setIsTagTeamMode(false);
                        }}
                        currentUserName={userName}
                    />
                )}
            </div>
        </AppProvider>
    );
};

export default App;
