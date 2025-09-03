
import { AIMode, ArenaSession, ArenaUser, Message } from "../types";

// --- Robust Timeout Logic ---
const TIMEOUT_MS = 15000; // 15 seconds
const TIMEOUT_ERROR = new Error('Request timed out. The Arena server may be unavailable or slow to respond, which can occur in certain testing environments. Please try again later.');

// Creates a promise that rejects after a specified time.
const timeout = <T,>(): Promise<T> => {
    return new Promise<T>((_, reject) => 
        setTimeout(() => reject(TIMEOUT_ERROR), TIMEOUT_MS)
    );
};


// --- Single Player Chat ---
export const sendMessage = async (message: string, history: Message[], userName: string, mode: AIMode, imageBase64: string | null, isFightClub: boolean, partnerMode?: AIMode): Promise<Response> => {
    return fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sendMessage', message, history, userName, mode, image: imageBase64, isFightClub, partnerMode }),
    });
};

export const getSuggestions = async (history: Message[], userName: string): Promise<string[]> => {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'getSuggestions', history: history.slice(-6), userName }),
    });
    if (!response.ok) return [];
    const data = await response.json();
    return data.suggestions || [];
};

export const generateImage = async (prompt: string) => {
    const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generateImage', prompt }),
    });
    if (!response.ok) throw new Error('Failed to generate image');
    return response.json();
};

// --- Arena (Tag Team) Services ---

export const createArena = async (arenaName: string, password: string, user: ArenaUser): Promise<ArenaSession> => {
    const fetchPromise = fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'createArena', arenaName, password, user }),
    });

    // Race the fetch request against a 15-second timeout.
    const response = await Promise.race([fetchPromise, timeout<Response>()]);
    
    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to create arena');
    }
    return response.json();
};

export const joinArena = async (arenaName: string, password: string, user: ArenaUser): Promise<ArenaSession> => {
    const fetchPromise = fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'joinArena', arenaName, password, user }),
    });
    
    // Race the fetch request against a 15-second timeout.
    const response = await Promise.race([fetchPromise, timeout<Response>()]);

    if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || 'Failed to join arena');
    }
    return response.json();
};

export const updateArenaSettings = async (arenaName: string, settings: Partial<ArenaSession>): Promise<void> => {
     const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'updateArenaSettings', arenaName, settings }),
    });
    if (!response.ok) throw new Error('Failed to update settings');
};


export const sendArenaMessage = async (arenaName: string, message: string, user: ArenaUser, author: AIMode): Promise<Response> => {
    return fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sendArenaMessage', arenaName, message, user, author }),
    });
};
