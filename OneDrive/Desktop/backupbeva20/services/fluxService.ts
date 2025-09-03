import { GeneratedImage, GroundingMetadata } from "../types";

const fluxFetch = async (action: string, body: object) => {
    const response = await fetch('/api/flux', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, ...body }),
    });

    if (!response.ok) {
        const errorBody = await response.json().catch(() => ({ error: 'An unknown error occurred.' }));
        throw new Error(errorBody.error || `Request failed with status ${response.status}`);
    }

    return response.json();
};

export const groundedSearch = async (prompt: string): Promise<{ text: string; groundingMetadata: GroundingMetadata; }> => {
    return fluxFetch('groundedSearch', { prompt });
};

export const generateImage = async (prompt: string): Promise<GeneratedImage> => {
    return fluxFetch('generateImage', { prompt });
};

export const editImage = async (prompt: string, image: string, mimeType: string): Promise<{ candidates: any[] }> => {
    return fluxFetch('editImage', { prompt, image, mimeType });
};

export const generateVideo = async (prompt: string, image?: { data: string, mimeType: string }): Promise<any> => {
    return fluxFetch('generateVideo', { prompt, image });
};

export const getVideoOperation = async (operation: any): Promise<any> => {
    return fluxFetch('getVideoOperation', { operation });
};
