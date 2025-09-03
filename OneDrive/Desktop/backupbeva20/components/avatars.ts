
import { AIMode } from '../types';

const getAvatarComponent = (mode: AIMode) => {
    switch(mode) {
        case 'Unleashed': return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g><circle cx="50" cy="50" r="48" fill="#900" stroke="#ff0000" stroke-width="2"/><path d="M 30 65 C 40 70, 60 70, 70 65" stroke="white" fill="transparent" stroke-width="3"/><path d="M 35 40 L 45 50 M 45 40 L 35 50" stroke="white" stroke-width="5" stroke-linecap="round"/><path d="M 65 40 L 55 50 M 55 40 L 65 50" stroke="white" stroke-width="5" stroke-linecap="round"/></g></svg>';
        case 'ZeroTrace': return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g><rect width="96" height="96" x="2" y="2" rx="10" fill="#030" stroke="#0f0" stroke-width="2"/><path d="M 25 35 L 50 60 L 75 35 M 25 50 L 50 75 L 75 50" stroke="#0f0" stroke-width="4" fill="none" /><text x="50" y="25" font-family="monospace" font-size="12" fill="#0f0" text-anchor="middle">&lt;/&gt;</text></g></svg>';
        case 'Overmind': return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><g><circle cx="50" cy="50" r="48" fill="#033" stroke="#0ff" stroke-width="2"/><circle cx="50" cy="50" r="20" fill="none" stroke="#0ff" stroke-width="3"/><circle cx="50" cy="50" r="5" fill="#fff"/></g></svg>';
        default: return '';
    }
};

export const avatars: Record<AIMode, string> = {
    Unleashed: `data:image/svg+xml;base64,${typeof window !== 'undefined' ? window.btoa(getAvatarComponent('Unleashed')) : ''}`,
    ZeroTrace: `data:image/svg+xml;base64,${typeof window !== 'undefined' ? window.btoa(getAvatarComponent('ZeroTrace')) : ''}`,
    Overmind: `data:image/svg+xml;base64,${typeof window !== 'undefined' ? window.btoa(getAvatarComponent('Overmind')) : ''}`,
};