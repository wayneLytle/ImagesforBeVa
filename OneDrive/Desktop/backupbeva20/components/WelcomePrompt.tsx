
import React, { useState } from 'react';
import { BevaIcon } from './Icons';

interface WelcomePromptProps {
    onNameSubmit: (name: string) => void;
}

export const WelcomePrompt: React.FC<WelcomePromptProps> = ({ onNameSubmit }) => {
    const [name, setName] = useState('');
    const [error, setError] = useState('');

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError('A name is required to enter.');
            return;
        }
        onNameSubmit(name.trim());
    };

    return (
        <div className="h-screen w-screen bg-black text-white flex flex-col items-center justify-center font-title p-4">
            <BevaIcon className="w-24 h-24 text-gold mb-6" />
            <h1 className="text-5xl font-bold text-gold mb-2 text-center">BeVa-Nawd-Dee</h1>
            <p className="text-lg text-secondary mb-8 text-center">What should the AI call you?</p>
            <form onSubmit={handleSubmit} className="w-full max-w-sm">
                <input
                    type="text"
                    value={name}
                    onChange={(e) => {
                        setName(e.target.value);
                        setError('');
                    }}
                    placeholder="Enter Your Preferred Name"
                    className="w-full px-4 py-3 bg-bg-secondary border border-border-color rounded-lg text-center text-lg text-white focus:outline-none focus:ring-2 focus:ring-text-gold transition-all"
                    aria-label="Preferred Name"
                />
                <button type="submit" className="w-full mt-4 px-4 py-3 bg-text-gold text-bg-primary font-bold rounded-lg hover:bg-yellow-300 transition-colors">
                    Enter The Vault
                </button>
                {error && <p className="text-red-500 text-sm mt-4 text-center">{error}</p>}
            </form>
        </div>
    );
};
