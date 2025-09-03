import React, { createContext, useState, useContext, ReactNode, Dispatch, SetStateAction } from 'react';
import { AIMode, ArenaSession } from '../types';

// A more flexible context that holds both state and setters, passed from App.tsx
// This avoids duplicating state logic while still preventing prop drilling.
interface AppContextType {
    isDualChat: boolean;
    setIsDualChat: (value: boolean) => void;
    isFightClub: boolean;
    setIsFightClub: (value: boolean) => void;
    activeMode1: AIMode;
    setActiveMode1: (mode: AIMode) => void;
    activeMode2: AIMode;
    setActiveMode2: (mode: AIMode) => void;
    isTagTeamMode: boolean;
    setIsTagTeamMode: Dispatch<SetStateAction<boolean>>;
    isArenaLive: boolean;
    updateArenaSettings: (settings: Partial<ArenaSession>) => void;
    isSidebarOpen: boolean;
    setIsSidebarOpen: Dispatch<SetStateAction<boolean>>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{
    children: ReactNode;
    value: AppContextType;
}> = ({ children, value }) => {
    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
    const context = useContext(AppContext);
    if (context === undefined) {
        throw new Error('useAppContext must be used within an AppProvider');
    }
    return context;
};
