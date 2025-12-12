import { GoogleGenAI, Type, FunctionDeclaration, LiveServerMessage, Modality } from "@google/genai";
import { Product } from "../types";

// Ensure API key is present
const apiKey = process.env.API_KEY || '';
if (!apiKey) {
    console.error("API_KEY is missing from environment variables.");
}

const ai = new GoogleGenAI({ apiKey });

// --- Chatbot ---
export const createChatSession = (systemInstruction: string) => {
    return ai.chats.create({
        model: 'gemini-3-pro-preview',
        config: { systemInstruction }
    });
};

// --- Image Generation ---
export const generateProductImage = async (productName: string, size: '1K' | '2K' | '4K' = '1K') => {
    // Check if user needs to select key for Veo/Pro models (simulated check as per requirements, although usually for video)
    // For this demo we assume env key is sufficient or already selected.
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-3-pro-image-preview',
            contents: {
                parts: [{ text: `Professional studio photography of a beverage product named ${productName}. White background, high commercial quality.` }]
            },
            config: {
                imageConfig: {
                    aspectRatio: "1:1",
                    imageSize: size
                }
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (error) {
        console.error("Image generation failed:", error);
        throw error;
    }
};

// --- Image Editing ---
export const editProductImage = async (base64Image: string, prompt: string) => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    {
                        inlineData: {
                            data: base64Image.split(',')[1], // Remove data:image/...;base64, prefix
                            mimeType: 'image/png'
                        }
                    },
                    { text: prompt }
                ]
            }
        });

        for (const part of response.candidates?.[0]?.content?.parts || []) {
            if (part.inlineData) {
                return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
        return null;
    } catch (error) {
        console.error("Image editing failed:", error);
        throw error;
    }
};


// --- Live API Helpers ---
export const connectToLiveAPI = async (
    onOpen: () => void,
    onMessage: (msg: LiveServerMessage) => void,
    onError: (e: ErrorEvent) => void,
    onClose: (e: CloseEvent) => void,
    tools: FunctionDeclaration[] = []
) => {
    return await ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks: { onopen: onOpen, onmessage: onMessage, onerror: onError, onclose: onClose },
        config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
            },
            systemInstruction: "You are a helpful AI sales assistant for a B2B store. You help users add items to their cart. Speak spanish.",
            tools: tools.length > 0 ? [{ functionDeclarations: tools }] : undefined
        }
    });
};

export const cartToolDeclaration: FunctionDeclaration = {
    name: 'addToCart',
    parameters: {
        type: Type.OBJECT,
        description: 'Add a product to the shopping cart.',
        properties: {
            productName: {
                type: Type.STRING,
                description: 'The name of the product to add (e.g., Coca Cola, Postobon).',
            },
            quantity: {
                type: Type.NUMBER,
                description: 'The quantity of the product.',
            },
        },
        required: ['productName', 'quantity'],
    },
};
