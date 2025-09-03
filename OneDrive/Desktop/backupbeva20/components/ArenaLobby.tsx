
import React, { useState } from 'react';
import { ArenaSession, ArenaUser } from '../types';
import { createArena, joinArena } from '../services/geminiService';
import { arenaAvatars } from './arenaAvatars';
import { LoadingSpinner } from './Icons';
import { useToast } from '../contexts/ToastContext';

interface ArenaLobbyProps {
    onLaunch: (session: ArenaSession) => void;
    onClose: () => void;
    currentUserName: string | null;
}

export const ArenaLobby: React.FC<ArenaLobbyProps> = ({ onLaunch, onClose, currentUserName }) => {
    const [arenaName, setArenaName] = useState('');
    const [password, setPassword] = useState('');
    const [selectedAvatar, setSelectedAvatar] = useState(localStorage.getItem('beva-avatar') || 'avatar1');
    const [isCreating, setIsCreating] = useState(false);
    const [isJoining, setIsJoining] = useState(false);
    const isLoading = isCreating || isJoining;
    const { addToast } = useToast();

    const validateAndGetUser = (): ArenaUser | null => {
        if (!currentUserName) {
            addToast('Cannot enter arena without a user name.', 'error');
            return null;
        }
        if (!arenaName.trim()) {
            addToast('Arena Name is required.', 'error');
            return null;
        }
        localStorage.setItem('beva-avatar', selectedAvatar);
        return { name: currentUserName, avatar: selectedAvatar };
    };

    const handleCreate = async () => {
        const userDetails = validateAndGetUser();
        if (!userDetails) return;
        
        setIsCreating(true);
        try {
            const session = await createArena(arenaName, password, userDetails);
            onLaunch(session);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            addToast(errorMessage, 'error');
        } finally {
            setIsCreating(false);
        }
    };

    const handleJoin = async () => {
        const userDetails = validateAndGetUser();
        if (!userDetails) return;

        setIsJoining(true);
        try {
            const session = await joinArena(arenaName, password, userDetails);
            onLaunch(session);
        } catch (err) {
            const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred.';
            addToast(errorMessage, 'error');
        } finally {
            setIsJoining(false);
        }
    };
    
    const selectedAvatarSvg = arenaAvatars.find(a => a.id === selectedAvatar)?.svgString;

    return (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm">
            <div className="bg-black border border-gray-700 rounded-lg shadow-2xl w-full max-w-md m-4">
                <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                    <h2 className="text-lg font-bold text-green-400 font-zerotrace">ARENA LOBBY</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-white">&times;</button>
                </div>
                <div className="p-4 text-white font-sans">
                    <div className="space-y-3 p-2">
                        <div>
                            <p className="text-xs text-gray-400">YOUR NAME:</p>
                            <p className="w-full bg-gray-900 p-2 rounded border border-gray-600">{currentUserName}</p>
                        </div>
                        <div>
                            <label htmlFor="arenaName" className="text-xs text-gray-400">ARENA NAME:</label>
                            <input id="arenaName" type="text" value={arenaName} onChange={(e) => setArenaName(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500" />
                        </div>
                        <div>
                            <label htmlFor="arenaPassword" className="text-xs text-gray-400">ARENA password (optional):</label>
                            <input id="arenaPassword" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-gray-700 p-2 rounded border border-gray-600 focus:outline-none focus:ring-2 focus:ring-green-500" />
                        </div>
                         <div>
                            <label className="text-xs text-gray-400 block mb-1">Select avatar:</label>
                            <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto p-1 bg-gray-900 rounded">
                                {arenaAvatars.map(avatar => (
                                    <button key={avatar.id} onClick={() => setSelectedAvatar(avatar.id)} className={`p-1 rounded transition-all ${selectedAvatar === avatar.id ? 'bg-green-500 ring-2 ring-white' : 'hover:bg-gray-700'}`}>
                                       <div className="w-full h-full" dangerouslySetInnerHTML={{ __html: avatar.svgString }} />
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                    
                    <div className="mt-4 p-2 space-y-2 bg-gray-800 rounded">
                        <div className="flex items-center gap-3">
                            {selectedAvatarSvg && <div className="w-12 h-12 bg-gray-900 rounded" dangerouslySetInnerHTML={{ __html: selectedAvatarSvg }} />}
                            <span className="text-sm">← Selected Avatar</span>
                        </div>
                         <div className="text-sm">
                            <p>(Chosen Name) {currentUserName}</p>
                            <p>Arena Name: {arenaName}</p>
                        </div>
                    </div>
                    
                    <div className="mt-4 grid grid-cols-2 gap-4">
                        <button onClick={handleCreate} disabled={isLoading} className="p-2.5 bg-gray-900 border-2 border-green-500 rounded text-green-400 font-bold hover:bg-green-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                            {isCreating && <LoadingSpinner className="w-5 h-5" />}
                            {isCreating ? 'Creating...' : 'Create Arena'}
                        </button>
                        <button onClick={handleJoin} disabled={isLoading} className="p-2.5 bg-gray-900 border-2 border-violet-500 rounded text-violet-400 font-bold hover:bg-violet-900/50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                            {isJoining && <LoadingSpinner className="w-5 h-5" />}
                            {isJoining ? 'Joining...' : 'Join Arena'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};
