
export type AIMode = 'Unleashed' | 'ZeroTrace' | 'Overmind';

export type MessagePart =
    | { type: 'text'; content: string }
    | { type: 'image_input'; content: string }
    | { type: 'image_output'; content: string };

export type ArenaUser = {
  name: string;
  avatar: string; // key from arenaAvatars
};

export type Message = {
    role: 'user' | 'model';
    parts: MessagePart[];
    author?: AIMode;
    user?: ArenaUser;
};

export type ArenaSession = {
    id: string;
    password?: string;
    users: ArenaUser[];
    messages: Message[];
    creatorName: string;
    // Shared Controls
    isDualChat: boolean;
    isFightClub: boolean;
    activeMode1: AIMode;
    activeMode2: AIMode;
};

export interface GroundingChunk {
  web?: {
    uri?: string;
    title?: string;
  };
}

export interface GroundingMetadata {
  groundingChunks?: GroundingChunk[];
}

export interface GeneratedImage {
    image?: {
        imageBytes?: string;
        mimeType?: string;
    };
}