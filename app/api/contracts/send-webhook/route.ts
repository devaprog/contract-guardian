import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { recipientEmail, contractTitle, proposalsText, extraNotes } = await req.json();

        const WEBHOOK_URL = process.env.NOTIFICATION_WEBHOOK_URL || "https://hooks.zapier.com/hooks/catch/placeholder";

        // Format individual contract section changes cleanly
        let compiledBodyContent = `Hello,\n\nFollowing up regarding our contract "${contractTitle}". Based on review, here are our requested clause adjustments:\n\n${proposalsText || "No clause specific changes requested."}`;

        // Append user side custom items cleanly if they exist
        if (extraNotes) {
            compiledBodyContent += `\n\nAdditional points to include in our engagement guidelines:\n--------------------------------------------------\n${extraNotes}`;
        }

        compiledBodyContent += `\n\nBest regards,\nSent securely via ContractGuardian.`;

        const payload = {
            to: recipientEmail,
            subject: `Requested Contract Amendments: ${contractTitle}`,
            body: compiledBodyContent,
        };

        // Forward to Zapier
        await fetch(WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        });

        return NextResponse.json({ success: true });
    } catch (error: any) {
        return NextResponse.json({ error: error.message }, { status: 500 });
    }
}
