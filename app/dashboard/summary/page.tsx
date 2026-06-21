'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function SummaryPage() {
    const [record, setRecord] = useState<any>(null);

    useEffect(() => {
        const savedData = sessionStorage.getItem('current_analysis');
        if (savedData) setRecord(JSON.parse(savedData));
    }, []);

        if (!record) {
            return (
                <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
                <p className="text-slate-400">Loading Summary Matrix...</p>
                </div>
            );
        }

        const analysis = record.ai_analysis;

        return (
            <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
            <div className="max-w-4xl mx-auto space-y-6">

            {/* Navigation / Mode Tabs */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-4">
            <div className="space-x-4">
            <span className="text-blue-400 font-bold border-b-2 border-blue-500 pb-4 text-sm">📋 Executive Summary View</span>
            <Link href="/dashboard/results" className="text-slate-400 hover:text-slate-200 text-sm transition">⚖️ Interactive Revisions</Link>
            </div>
            <Link href="/dashboard" className="text-xs bg-slate-900 border border-slate-800 px-3 py-1.5 rounded text-slate-400 hover:text-white">Dashboard</Link>
            </div>

            <div>
            <h2 className="text-2xl font-bold">{record.title}</h2>
            <p className="text-xs text-slate-500 mt-1">Full Document Digest Matrix</p>
            </div>

            {/* Executive Summary Narrative */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <h3 className="text-xs font-bold uppercase text-slate-400 mb-2 tracking-wider">Overview</h3>
            <p className="text-sm text-slate-300 leading-relaxed">{analysis.summary}</p>
            </div>

            {/* Structured Key Clauses List */}
            <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-200">Key Clauses Explained</h3>
            <div className="grid grid-cols-1 gap-3">
            {analysis.keyClauses?.map((clause: any, idx: number) => (
                <div key={idx} className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 flex gap-4 items-start">
                <span className="bg-blue-500/10 text-blue-400 rounded-lg p-2 font-mono text-xs font-bold">#{idx + 1}</span>
                <div>
                <h4 className="font-bold text-slate-200 text-sm">{clause.title}</h4>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">{clause.description}</p>
                </div>
                </div>
            ))}
            </div>
            </div>

            </div>
            </div>
        );
}
