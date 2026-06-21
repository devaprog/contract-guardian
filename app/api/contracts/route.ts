import { NextResponse } from 'next/server';
import { getAuth } from '@clerk/nextjs/server';
import { supabase } from '@/lib/supabase';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: Request) {
    try {
        const { userId } = getAuth(req as any);
        if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const { raw_text, title, fileData, mimeType } = await req.json();

        const systemInstruction = `
        You are an elite corporate legal intelligence system. Analyze the document and return a valid JSON object matching this structure:
        {
            "riskLevel": "HIGH RISK",
            "safetyScore": 45,
            "summary": "Executive summary here",
            "keyClauses": [
                { "title": "Clause name", "description": "Concise plain-English summary of what this clause means, even if safe." }
            ],
            "redFlags": [
                {
                    "clauseTitle": "Title",
                    "severity": "High",
                    "originalText": "Quote from text",
                    "plainEnglish": "Explanation text",
                    "counterProposal": "Alternative professional language"
                }
            ]
        }
        `;

        let contentsPayload: any[] = [];
        if (fileData && mimeType === "application/pdf") {
            contentsPayload.push({ inlineData: { data: fileData, mimeType: mimeType } });
            contentsPayload.push("Analyze this document completely.");
        } else {
            contentsPayload.push(`Analyze this contract text:\n\n${raw_text}`);
        }

        const aiResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: contentsPayload,
            config: { systemInstruction, responseMimeType: 'application/json' }
        });

        let aiTextResult = aiResponse.text?.trim() || "";
        if (aiTextResult.startsWith('```')) {
            aiTextResult = aiTextResult.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
        }

        let parsedAnalysis = JSON.parse(aiTextResult);

        const { data, error } = await supabase
        .from('contracts')
        .insert([{
            user_id: userId,
            title: title || 'Untitled Document Audit',
            raw_text: raw_text || 'Document Upload Source',
            ai_analysis: parsedAnalysis,
        }])
        .select();

        if (error) throw error;
        return NextResponse.json(data[0]);
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
