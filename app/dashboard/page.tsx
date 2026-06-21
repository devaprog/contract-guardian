'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function DashboardPage() {
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [fileMime, setFileMime] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<any[]>([]);
  const router = useRouter();

  // Load past contract records from Supabase on component mount
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const response = await fetch('/api/contracts/history');
        if (response.ok) {
          const data = await response.json();
          setHistory(data);
        }
      } catch (err) {
        console.error("Failed to load history list:", err);
      }
    };
    fetchHistory();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setTitle(file.name.replace(/\.[^/.]+$/, ""));
    setFileMime(file.type);

    const reader = new FileReader();

    if (file.type === "text/plain") {
      reader.onload = (event) => {
        setText(event.target?.result as string);
        setFileBase64(null);
      };
      reader.readAsText(file);
    } else if (file.type === "application/pdf") {
      reader.onload = (event) => {
        const base64String = (event.target?.result as string).split(',')[1];
        setFileBase64(base64String);
        setText(`[Attachment Processed: ${file.name}] Raw layout text mapped for processing engine.`);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if (!text.trim() && !fileBase64) return alert('Please paste contract text or upload a document first.');

    setLoading(true);
    try {
      const response = await fetch('/api/contracts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim() || 'Untitled Contract',
                             raw_text: text,
                             fileData: fileBase64,
                             mimeType: fileMime
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Something went wrong');

      sessionStorage.setItem('current_analysis', JSON.stringify(data));
      router.push('/dashboard/results');
    } catch (error: any) {
      alert(`Analysis failed: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const loadPastContract = (contract: any) => {
    sessionStorage.setItem('current_analysis', JSON.stringify(contract));
    router.push('/dashboard/results');
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100">

    {/* Restored Left Sidebar - Real Analysis History */}
    <aside className="w-64 bg-slate-900 border-r border-slate-800 p-4 flex flex-col justify-between hidden md:flex">
    <div className="flex flex-col h-full overflow-hidden">
    <div className="font-bold text-lg mb-6 flex items-center gap-2">🛡️ ContractGuardian</div>
    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Analysis History</p>

    <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
    {history.length > 0 ? (
      history.map((contract) => (
        <button
        key={contract.id}
        onClick={() => loadPastContract(contract)}
        className="w-full text-left p-2.5 text-xs rounded bg-slate-800/40 border border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white transition truncate block"
        >
        📄 {contract.title}
        </button>
      ))
    ) : (
      <p className="text-xs text-slate-600 italic p-2">No past audits executed yet.</p>
    )}
    </div>
    </div>
    </aside>

    {/* Main Content Area */}
    <main className="flex-1 flex flex-col">
    <header className="h-16 border-b border-slate-800 flex items-center justify-between px-6">
    <h2 className="font-semibold text-lg">Legal Audit Terminal</h2>
    <Link href="/" className="text-sm text-slate-400 hover:text-white transition">&larr; Back Home</Link>
    </header>

    <div className="flex-1 p-6 max-w-4xl w-full mx-auto flex flex-col gap-4">
    <div>
    <h3 className="text-xl font-bold">Upload or Paste Agreement</h3>
    <p className="text-sm text-slate-400">Our machine-learning parser automatically extracts rules, risks, and counter-terms.</p>
    </div>

    <div className="border-2 border-dashed border-slate-800 rounded-xl p-4 bg-slate-900/30 flex flex-col items-center justify-center gap-2 hover:border-blue-500/50 transition">
    <span className="text-2xl">📁</span>
    <label className="text-xs text-blue-400 font-semibold cursor-pointer hover:underline">
    Upload PDF or Text File
    <input type="file" accept=".pdf,.txt" onChange={handleFileUpload} className="hidden" />
    </label>
    <span className="text-[10px] text-slate-500">Secure execution pipeline</span>
    </div>

    <input
    type="text"
    placeholder="Contract Title / Reference"
    value={title}
    onChange={(e) => setTitle(e.target.value)}
    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-4 py-2 text-sm text-slate-200 focus:outline-none focus:border-blue-500"
    />

    <textarea
    className="flex-1 min-h-[250px] w-full bg-slate-900 border border-slate-800 rounded-xl p-4 text-slate-200 placeholder-slate-600 focus:outline-none focus:border-blue-500 font-mono text-sm resize-none"
    placeholder="Or paste legal text blocks directly here..."
    value={text}
    onChange={(e) => setText(e.target.value)}
    />

    <div className="flex justify-end">
    <button
    onClick={handleAnalyze}
    disabled={loading}
    className="bg-blue-600 hover:bg-blue-500 disabled:bg-blue-800 text-white px-6 py-3 rounded-lg font-medium transition flex items-center gap-2"
    >
    {loading ? 'Running Proprietary Audit...' : 'Execute Legal Scan ⚡'}
    </button>
    </div>
    </div>
    </main>
    </div>
  );
}
