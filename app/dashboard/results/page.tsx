'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function ResultsPage() {
  const [record, setRecord] = useState<any>(null);
  const [hrEmail, setHrEmail] = useState('');
  const [sendingEmail, setSendingEmail] = useState(false);

  // Granular Controls States
  const [selectedFlags, setSelectedFlags] = useState<number[]>([]);
  const [customProposals, setCustomProposals] = useState<{ [key: number]: string }>({});
  const [refinedProposals, setRefinedProposals] = useState<{ [key: number]: string }>({});
  const [useRefinedVersion, setUseRefinedVersion] = useState<{ [key: number]: boolean }>({});
  const [refiningCardIdx, setRefiningCardIdx] = useState<number | null>(null);

  // Additional Concerns States
  const [globalUserNotes, setGlobalUserNotes] = useState('');
  const [validationLoading, setValidationLoading] = useState(false);
  const [validationReport, setValidationReport] = useState<any>(null);
  const [useRefinedGlobal, setUseRefinedGlobal] = useState(false);

  useEffect(() => {
    const savedData = sessionStorage.getItem('current_analysis');
    if (savedData) {
      const parsed = JSON.parse(savedData);
      setRecord(parsed);

      if (parsed?.ai_analysis?.redFlags) {
        setSelectedFlags(parsed.ai_analysis.redFlags.map((_: any, idx: number) => idx));
      }
    }
  }, []);

  if (!record) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
      <p className="text-slate-400">Loading analysis report data...</p>
      </div>
    );
  }

  const analysis = record.ai_analysis;

  const getRiskColor = (level: string) => {
    if (level === 'HIGH RISK') return 'text-red-500';
    if (level === 'MEDIUM RISK') return 'text-yellow-500';
    return 'text-green-500';
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedFlags(analysis.redFlags.map((_: any, idx: number) => idx));
    } else {
      setSelectedFlags([]);
    }
  };

  const handleToggleSelect = (idx: number) => {
    if (selectedFlags.includes(idx)) {
      setSelectedFlags(selectedFlags.filter(i => i !== idx));
    } else {
      setSelectedFlags([...selectedFlags, idx]);
    }
  };

  // Trigger Dynamic Inline Clause Refinement
  const runAIRefineClause = async (idx: number) => {
    const textToRefine = customProposals[idx];
    if (!textToRefine?.trim()) return alert("Please type your adjustment notes into the text area first.");

    setRefiningCardIdx(idx);
    try {
      const res = await fetch('/api/contracts/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'refineClause',
          userInput: textToRefine,
          contextTitle: analysis.redFlags[idx].clauseTitle
        })
      });
      const data = await res.json();
      setRefinedProposals({ ...refinedProposals, [idx]: data.refined });
      setUseRefinedVersion({ ...useRefinedVersion, [idx]: true }); // Default to AI version
    } catch (err) {
      alert("Refinement failed. Check connection.");
    } finally {
      setRefiningCardIdx(null);
    }
  };

  // Trigger Additional Concerns Validation Check
  const runGlobalValidation = async () => {
    if (!globalUserNotes.trim()) return alert("Enter some additional concerns first.");
    setValidationLoading(true);
    setValidationReport(null);

    try {
      const res = await fetch('/api/contracts/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'validateGlobalNotes',
          contractText: record.raw_text,
          userInput: globalUserNotes
        })
      });
      const data = await res.json();
      setValidationReport(data);
      if (data.isValid && !data.isDuplicate) {
        setUseRefinedGlobal(true);
      }
    } catch (err) {
      alert("Validation pipeline error.");
    } finally {
      setValidationLoading(false);
    }
  };

  const handleSendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hrEmail.trim()) return alert('Please input a recipient email address.');

    setSendingEmail(true);
    try {
      const formattedProposals = analysis.redFlags
      .filter((_: any, idx: number) => selectedFlags.includes(idx))
      .map((flag: any, idx: number) => {
        let finalProposalText = flag.counterProposal; // Baseline default fallback

        if (customProposals[idx]?.trim()) {
          finalProposalText = useRefinedVersion[idx] && refinedProposals[idx]
          ? refinedProposals[idx]
          : customProposals[idx];
        }
        return `Regarding "${flag.clauseTitle}":\nProposed Amendment: ${finalProposalText}`;
      })
      .join('\n\n');

      let finalGlobalNotes = "";
      if (validationReport?.isValid && !validationReport?.isDuplicate) {
        finalGlobalNotes = useRefinedGlobal ? validationReport.refinedText : globalUserNotes;
      } else if (!validationReport) {
        finalGlobalNotes = globalUserNotes;
      }

      const response = await fetch('/api/contracts/send-webhook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipientEmail: hrEmail,
          contractTitle: record.title,
          proposalsText: formattedProposals,
          extraNotes: finalGlobalNotes
        }),
      });

      if (response.ok) {
        alert(`🚀 Counter-proposals successfully dispatched to ${hrEmail}!`);
        setHrEmail('');
        setGlobalUserNotes('');
        setValidationReport(null);
      }
    } catch (err) {
      alert("Submission pipeline error.");
    } finally {
      setSendingEmail(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6">
    <div className="max-w-5xl mx-auto">

    {/* Navigation Breadcrumb Tabs */}
    <div className="mb-6 flex justify-between items-center border-b border-slate-800 pb-4">
    <div className="flex gap-6 text-sm">
    <Link href="/dashboard/summary" className="text-slate-400 hover:text-slate-200 transition">📋 Executive Summary View</Link>
    <span className="text-blue-400 font-bold border-b-2 border-blue-500 pb-4">⚖️ Interactive Negotiation Desk</span>
    </div>
    <Link href="/dashboard" className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-lg text-sm hover:bg-slate-800 transition">
    New Analysis
    </Link>
    </div>

    {/* Report Summary Cards */}
    <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6">
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
    <span className="text-xs text-slate-500 uppercase font-bold">Audit Evaluation</span>
    <h2 className={`text-2xl font-black mt-1 ${getRiskColor(analysis.riskLevel)}`}>{analysis.riskLevel}</h2>
    </div>
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
    <span className="text-xs text-slate-500 uppercase font-bold">Safety Score</span>
    <h2 className="text-2xl font-black text-blue-400 mt-1">{analysis.safetyScore} / 100</h2>
    </div>
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col justify-between items-start">
    <span className="text-xs text-slate-500 uppercase font-bold">Total Discrepancies</span>
    <div className="w-full flex justify-between items-center mt-1">
    <h2 className="text-2xl font-black text-white">{analysis.redFlags?.length || 0} Flagged</h2>
    {analysis.redFlags?.length > 0 && (
      <label className="flex items-center gap-1.5 text-[10px] bg-slate-950 border border-slate-800 px-2 py-1 rounded cursor-pointer text-slate-400 hover:text-white">
      <input type="checkbox" checked={selectedFlags.length === analysis.redFlags.length} onChange={(e) => handleSelectAll(e.target.checked)} className="accent-blue-500" />
      Select All
      </label>
    )}
    </div>
    </div>
    </div>

    {/* Detailed Breakdown Panels */}
    <div className="space-y-6 mb-8">
    <h3 className="text-xl font-bold text-slate-300">Select & Customize Revisions</h3>

    {analysis.redFlags?.map((flag: any, idx: number) => {
      const isChecked = selectedFlags.includes(idx);
      return (
        <div key={idx} className={`bg-slate-900 border rounded-xl p-5 space-y-4 transition-all ${isChecked ? 'border-slate-700 opacity-100' : 'border-slate-900/60 opacity-50'}`}>

        {/* Checkbox Title Frame */}
        <div className="flex items-center gap-3">
        <input type="checkbox" checked={isChecked} onChange={() => handleToggleSelect(idx)} className="accent-blue-500 h-4 w-4 cursor-pointer" />
        <div className="flex items-center gap-2">
        <span className="bg-red-500/10 text-red-400 border border-red-500/20 text-xs px-2.5 py-0.5 rounded-full font-bold">
        {flag.severity} Severity
        </span>
        <h4 className="font-bold text-slate-200">{flag.clauseTitle}</h4>
        </div>
        </div>

        {/* The Classic Split Grids */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs bg-slate-950 p-4 rounded-lg border border-slate-800">
        <div>
        <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Flagged Clause Phrase</span>
        <p className="text-slate-400 italic">"{flag.originalText}"</p>
        </div>
        <div>
        <span className="text-[10px] text-slate-500 font-bold uppercase block mb-1">Why this hurts you (Plain English)</span>
        <p className="text-slate-300">{flag.plainEnglish}</p>
        </div>
        </div>

        {/* Custom Amendment Form Inputs */}
        {isChecked && (
          <div className="space-y-2 pt-1">
          <span className="text-[10px] text-blue-400 font-bold block uppercase">
          💡 Standard Solution Amendment (Default baseline, click text area to override):
          </span>

          <div className="flex flex-col sm:flex-row gap-2">
          <textarea
          placeholder={`Leave blank to use baseline recommendation: "${flag.counterProposal}"`}
          value={customProposals[idx] || ''}
          onChange={(e) => setCustomProposals({ ...customProposals, [idx]: e.target.value })}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-emerald-400 placeholder-slate-600 focus:outline-none focus:border-blue-500 min-h-[60px] resize-none"
          />
          <button
          type="button"
          onClick={() => runAIRefineClause(idx)}
          disabled={refiningCardIdx === idx || !customProposals[idx]?.trim()}
          className="bg-slate-950 border border-slate-800 hover:border-blue-500/50 disabled:opacity-40 text-xs px-4 rounded-lg text-blue-400 font-semibold transition whitespace-nowrap h-auto py-3 sm:py-0"
          >
          {refiningCardIdx === idx ? 'Optimizing...' : '🪄 Refine with AI'}
          </button>
          </div>

          {/* AI Toggle Version Cards Selection Frame */}
          {refinedProposals[idx] && (
            <div className="bg-slate-950/80 border border-slate-800/80 rounded-lg p-3 space-y-2 text-xs mt-2 animate-fadeIn">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Select Target Text Variant:</span>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-1">
            <label className={`p-2.5 rounded border cursor-pointer transition flex items-start gap-2 ${!useRefinedVersion[idx] ? 'bg-blue-950/20 border-blue-500 text-blue-300' : 'bg-slate-900/20 border-slate-800 text-slate-500'}`}>
            <input type="radio" name={`choice-${idx}`} checked={!useRefinedVersion[idx]} onChange={() => setUseRefinedVersion({ ...useRefinedVersion, [idx]: false })} className="mt-0.5" />
            <div><strong className="text-slate-300 block text-[11px]">Your Draft Notes:</strong> <span className="italic">"{customProposals[idx]}"</span></div>
            </label>
            <label className={`p-2.5 rounded border cursor-pointer transition flex items-start gap-2 ${useRefinedVersion[idx] ? 'bg-emerald-950/20 border-emerald-500 text-emerald-300' : 'bg-slate-900/20 border-slate-800 text-slate-500'}`}>
            <input type="radio" name={`choice-${idx}`} checked={useRefinedVersion[idx]} onChange={() => setUseRefinedVersion({ ...useRefinedVersion, [idx]: true })} className="mt-0.5" />
            <div><strong className="text-slate-300 block text-[11px]">✨ AI Polished Amendment:</strong> <span className="font-mono text-[11px] block mt-0.5">{refinedProposals[idx]}</span></div>
            </label>
            </div>
            </div>
          )}
          </div>
        )}

        </div>
      );
    })}
    </div>

    {/* Additional Concerns Desk & Transmission */}
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
    <h3 className="text-base font-bold text-slate-200">Include Additional Concerns</h3>

    <div className="space-y-2">
    <textarea
    placeholder="Specify additional negotiation preferences or non-contract requirements here..."
    value={globalUserNotes}
    onChange={(e) => setGlobalUserNotes(e.target.value)}
    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-slate-200 min-h-[70px] focus:outline-none focus:border-blue-500"
    />
    <button
    type="button"
    onClick={runGlobalValidation}
    disabled={validationLoading || !globalUserNotes.trim()}
    className="bg-slate-800 border border-slate-700 text-xs text-slate-300 px-4 py-2 rounded-lg hover:bg-slate-700 transition disabled:opacity-40"
    >
    {validationLoading ? 'Validating Contract Alignment...' : '🔍 Validate Constraints & Clean Text'}
    </button>
    </div>

    {/* Validation Banner Output */}
    {validationReport && (
      <div className={`p-4 rounded-xl border text-xs space-y-2 ${(!validationReport.isValid || validationReport.isDuplicate) ? 'bg-red-950/20 border-red-900/40 text-red-300' : 'bg-emerald-950/20 border-emerald-500/40'}`}>
      <div className="font-bold uppercase tracking-wider text-[10px]">Guardrail Feedback Log:</div>
      {!validationReport.isValid && <p>❌ Filtered: Input flagged as irrelevant text or formatting noise. ({validationReport.reason})</p>}
      {validationReport.isDuplicate && <p>⚠️ Redundant: This note is already specified and explicitly settled inside the agreement text. ({validationReport.reason})</p>}

      {validationReport.isValid && !validationReport.isDuplicate && (
        <div className="space-y-2 pt-1 text-slate-300">
        <p className="text-emerald-400 font-bold">✅ Context Alignment Confirmed! Choose delivery structure:</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className={`p-2 rounded border cursor-pointer transition ${!useRefinedGlobal ? 'bg-blue-950/20 border-blue-500' : 'border-slate-800'}`}>
        <input type="radio" checked={!useRefinedGlobal} onChange={() => setUseRefinedGlobal(false)} className="mr-2" />
        <strong>Your raw notes:</strong> "{globalUserNotes}"
        </label>
        <label className={`p-2 rounded border cursor-pointer transition ${useRefinedGlobal ? 'bg-emerald-950/20 border-emerald-500 text-emerald-400' : 'border-slate-800'}`}>
        <input type="radio" checked={useRefinedGlobal} onChange={() => setUseRefinedGlobal(true)} className="mr-2" />
        <strong>Refined Paragraph variant:</strong> "{validationReport.refinedText}"
        </label>
        </div>
        </div>
      )}
      </div>
    )}

    <form onSubmit={handleSendEmail} className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-slate-800/60">
    <input type="email" placeholder="hr@clientcompany.com" value={hrEmail} onChange={(e) => setHrEmail(e.target.value)} className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-blue-500" required />
    <button type="submit" disabled={sendingEmail || (validationReport && (!validationReport.isValid || validationReport.isDuplicate))} className="bg-blue-600 px-6 py-2.5 rounded-lg text-xs font-bold text-white hover:bg-blue-500 transition whitespace-nowrap shadow-lg shadow-blue-600/10">
    {sendingEmail ? 'Processing Delivery...' : 'Dispatch Amendments 🚀'}
    </button>
    </form>
    </div>

    </div>
    </div>
  );
}
