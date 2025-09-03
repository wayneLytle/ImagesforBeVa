import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// --- DB Configuration ---
if (getApps().length === 0) {
    initializeApp({
        credential: cert({
            projectId: process.env.FIREBASE_PROJECT_ID,
            clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
            privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
        })
    });
}
const db = getFirestore();
const arenasCollection = db.collection('arenas');

export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', ['GET']);
        return res.status(405).end('Method Not Allowed');
    }

    const { arenaName } = req.query;

    if (!arenaName || typeof arenaName !== 'string') {
        return res.status(400).json({ error: 'Arena name is required.' });
    }

    // Set headers for Server-Sent Events
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const docRef = arenasCollection.doc(arenaName);

    // Attach a listener to the Firestore document
    const unsubscribe = docRef.onSnapshot(
        (doc) => {
            if (doc.exists) {
                const data = doc.data();
                // Send data to the client, prefixed with "data: " and followed by two newlines
                res.write(`data: ${JSON.stringify(data)}\n\n`);
            } else {
                // If the document is deleted, notify the client and close the connection
                res.write(`data: ${JSON.stringify({ error: 'ARENA_DELETED' })}\n\n`);
                res.end();
            }
        },
        (error) => {
            console.error(`Listen error for arena ${arenaName}:`, error);
            res.end(); // Close connection on error
        }
    );

    // When the client closes the connection, stop listening to Firestore changes
    req.on('close', () => {
        unsubscribe();
        res.end();
    });
}