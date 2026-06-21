import Link from 'next/link';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col justify-between">
    {/* Navbar */}
    <header className="border-b border-slate-800 px-6 py-4 flex justify-between items-center max-w-7xl w-full mx-auto">
    <div className="text-xl font-bold tracking-tight bg-gradient-to-r from-blue-400 to-indigo-500 bg-clip-text text-transparent">
    🛡️ ContractGuardian
    </div>
    <Link href="/dashboard" className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-medium transition">
    Go to Dashboard
    </Link>
    </header>

    {/* Hero Section */}
    <main className="flex-1 flex flex-col items-center justify-center text-center px-4 max-w-3xl mx-auto">
    <h1 className="text-5xl md:text-6xl font-extrabold tracking-tight mb-6">
    Stop signing contracts <br />
    <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-500 bg-clip-text text-transparent">
    with your eyes closed.
    </span>
    </h1>
    <p className="text-lg text-slate-400 mb-8 max-w-2xl">
    Upload any agreement or paste legal legalese. Our AI instantly exposes predatory clauses, hidden fees, and unfair terms in seconds.
    </p>
    <div className="flex gap-4">
    <Link href="/dashboard" className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white px-8 py-3 rounded-lg font-semibold shadow-lg shadow-indigo-500/20 transition text-lg">
    Protect Your Contract Now
    </Link>
    </div>
    </main>

    {/* Footer */}
    <footer className="border-t border-slate-800 py-6 text-center text-sm text-slate-500">
    &copy; {new Date().getFullYear()} ContractGuardian. Built fast for Hackathon 1.0.
    </footer>
    </div>
  );
}
