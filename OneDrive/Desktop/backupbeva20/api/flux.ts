import { GoogleGenAI, HarmCategory, HarmBlockThreshold, Modality } from "@google/genai";
import type { VercelRequest, VercelResponse } from '@vercel/node';

// --- AI Configuration ---
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY! });

// --- UNRESTRICTED SAFETY SETTINGS ---
const UNRESTRICTED_SAFETY_SETTINGS = [
    { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_NONE },
    { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_NONE },
];

// --- API Handler ---
export default async function handler(req: VercelRequest, res: VercelResponse) {
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }
    
    try {
        const { action, ...body } = req.body;

        switch (action) {
            case 'groundedSearch': {
                const { prompt } = body;
                if (!prompt) return res.status(400).json({ error: 'Prompt is required.' });

                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash',
                    contents: prompt,
                    config: {
                        tools: [{ googleSearch: {} }],
                        safetySettings: UNRESTRICTED_SAFETY_SETTINGS,
                    },
                });

                return res.status(200).json({
                    text: response.text,
                    groundingMetadata: response.candidates?.[0]?.groundingMetadata ?? {}
                });
            }

            case 'generateImage': {
                const { prompt } = body;
                if (!prompt) return res.status(400).json({ error: 'Prompt is required.' });

                // --- IMPORTANT GUIDE FOR UNRESTRICTED IMAGE GENERATION ---
                // This section is designed to call a custom, self-hosted Python API running the 
                // uncensored model (e.g., 'Flux-Uncensored-V2') you found on GitHub.
                //
                // HOW TO DEPLOY YOUR MODEL:
                // 1. Fork the `Nextusos/Flux-Uncensored-V2` repository on GitHub.
                // 2. Sign up for a GPU hosting service like Replicate, RunPod, or Hugging Face Spaces.
                // 3. Follow their instructions to deploy a model from your forked GitHub repository.
                //    - You will need to provide a Python script and a config file that tells the service how to 
                //      load the model and run the `diffusers` pipeline.
                // 4. Once deployed, the service will give you a unique API endpoint URL.
                //
                // HOW TO CONNECT IT TO THIS APP:
                // 1. Go to your Vercel project settings.
                // 2. Add a new Environment Variable named `FLUX_IMAGE_API_URL`.
                // 3. Set its value to the API endpoint URL you received from the hosting service.
                // 4. Redeploy your Vercel application.
                //
                // This code will then automatically use your custom, uncensored model.
                // -------------------------------------------------------------

                const customImageApiUrl = process.env.FLUX_IMAGE_API_URL;

                if (!customImageApiUrl) {
                     throw new Error('FLUX_IMAGE_API_URL environment variable is not set. Cannot generate images with the custom FLUX model. Please follow the deployment guide in the code comments.');
                }
                
                console.log(`Forwarding FLUX image generation request to: ${customImageApiUrl}`);

                // This calls your external Python API, not Google's.
                const apiResponse = await fetch(`${customImageApiUrl}/generate-image`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    // The body can be customized based on your Python API's requirements.
                    body: JSON.stringify({ prompt: prompt }), 
                });

                if (!apiResponse.ok) {
                    const errorBody = await apiResponse.json().catch(() => ({ error: 'The custom image API returned an invalid response.' }));
                    throw new Error(`Custom image API failed: ${errorBody.error || apiResponse.statusText}`);
                }

                const data = await apiResponse.json();
                
                // We expect the Python API to return data in the same format our frontend needs.
                return res.status(200).json(data);
            }

            case 'editImage': {
                const { prompt, image, mimeType } = body;
                if (!prompt || !image || !mimeType) {
                    return res.status(400).json({ error: 'Prompt, image, and mimeType are required.' });
                }

                // NOTE: Image editing still uses Google's model ('gemini-2.5-flash-image-preview'). 
                // This could also be replaced with a custom img2img or inpainting pipeline in your Python API.
                const response = await ai.models.generateContent({
                    model: 'gemini-2.5-flash-image-preview',
                    contents: {
                        parts: [
                            { inlineData: { data: image, mimeType } },
                            { text: prompt },
                        ],
                    },
                    config: {
                        responseModalities: [Modality.IMAGE, Modality.TEXT],
                        safetySettings: UNRESTRICTED_SAFETY_SETTINGS,
                    },
                });
                return res.status(200).json(response);
            }
            
            case 'generateVideo': {
                const { prompt, image } = body; // image is { data: base64, mimeType: string }
                 if (!prompt) return res.status(400).json({ error: 'Prompt is required.' });

                const operation = await ai.models.generateVideos({
                    model: 'veo-2.0-generate-001',
                    prompt,
                    image: image ? { imageBytes: image.data, mimeType: image.mimeType } : undefined,
                    // FIX: The `safetySettings` property is not valid in the `generateVideos` config. It has been removed.
                    config: {
                        numberOfVideos: 1,
                    },
                });
                return res.status(200).json(operation);
            }

            case 'getVideoOperation': {
                const { operation } = body;
                if (!operation) return res.status(400).json({ error: 'Operation data is required.' });

                const updatedOperation = await ai.operations.getVideosOperation({ operation });
                return res.status(200).json(updatedOperation);
            }

            default:
                return res.status(400).json({ error: `Invalid action: ${action}` });
        }
    } catch (error) {
        console.error(`Error in /api/flux for action "${req.body.action}":`, error);
        const errorMessage = error instanceof Error ? error.message : 'An internal server error occurred.';
        return res.status(500).json({ error: errorMessage });
    }
}