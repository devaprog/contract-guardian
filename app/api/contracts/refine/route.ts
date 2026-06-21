import { NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
    try {
        const { action, contractText, userInput, contextTitle } = await req.json();

        if (action === 'refineClause') {
            const prompt = `You are a legal editor. The user wants to rewrite a contract counter-proposal regarding "${contextTitle}".
            Clean up their raw notes, correct grammar, and write a professional, firm, contextually accurate legal amendment clause.
            User Notes: "${userInput}"
            Return ONLY the direct, polished legal clause amendment text. No conversation, no wrappers.`;

            const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
            return NextResponse.json({ refined: response.text?.trim() });
        }

        if (action === 'validateGlobalNotes') {
            const prompt = `You are a legal guardrail engine. Evaluate these additional user concerns against the original contract text.
            Original Contract: """${contractText}"""
            User Concerns: "${userInput}"

            Perform 2 checks:
            1. Is the text pure gibberish, spam, or completely irrelevant to an employment/business agreement?
            2. Is this concern already explicitly addressed and settled inside the contract text?

            Respond ONLY with a strict JSON object structure:
            {
                "isValid": boolean,
                "isDuplicate": boolean,
                "reason": "Clear explanation of why it is gibberish or where it already exists in the text, or empty string if valid.",
                "refinedText": "A professional legal paragraph version of their valid concerns, or empty string if invalid."
            }`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: prompt,
                config: { responseMimeType: 'application/json' }
            });

            let cleanText = response.text?.trim() || "";
            if (cleanText.startsWith('```')) {
                cleanText = cleanText.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
            }

            return NextResponse.json(JSON.parse(cleanText));
        }

        return NextResponse.json({ error: 'Invalid action configuration' }, { status: 400 });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
