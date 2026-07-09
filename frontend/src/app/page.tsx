import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-[family-name:var(--font-geist-sans)] relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] left-1/2 -translate-x-1/2 w-[900px] h-[400px] bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-cyan-600/15 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[400px] h-[400px] bg-cyan-600/10 rounded-full blur-[100px]"></div>
      </div>

      <header className="relative z-10 p-6 flex justify-between items-center border-b border-neutral-800/60">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-500/20">
            🛡️
          </div>
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400 tracking-tight">TestSafePro</span>
        </div>
        <nav className="flex items-center gap-3">
          <Link href="/join" className="text-sm font-medium text-neutral-400 hover:text-blue-400 transition-colors">
            Join Exam
          </Link>
          <Link href="/candidate" className="text-sm font-medium text-neutral-400 hover:text-blue-400 transition-colors">
            Candidate Portal
          </Link>
          <Link href="/proctor" className="text-sm font-medium text-neutral-400 hover:text-blue-400 transition-colors">
            Proctor Dashboard
          </Link>
          <Link href="/admin" className="text-sm font-medium text-neutral-400 hover:text-blue-400 transition-colors">
            Admin Panel
          </Link>
          <Link href="/login" className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all font-medium ml-2">
            Sign In
          </Link>
        </nav>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center p-8 text-center">
        <div className="inline-flex items-center rounded-full border border-neutral-800 bg-neutral-900/50 px-4 py-1.5 text-sm font-medium text-blue-400 mb-8 backdrop-blur-sm">
          <span className="flex h-2 w-2 rounded-full bg-blue-500 mr-2 animate-pulse"></span>
          Secure Examination Platform
        </div>
        
        <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6 bg-gradient-to-br from-white via-neutral-200 to-neutral-500 bg-clip-text text-transparent max-w-4xl leading-tight">
          Secure, AI-Powered Online Exams
        </h1>
        
        <p className="text-lg md:text-xl text-neutral-400 max-w-2xl mb-12">
          Advanced lockdown security, real-time proctoring, and intelligent violation detection for safe and fair online examinations.
        </p>

        <div className="flex flex-wrap gap-4 justify-center">
          <Link href="/join" className="px-8 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold transition-all flex items-center gap-2 shadow-lg shadow-blue-500/25 transform active:scale-[0.98]">
            🎓 Join Exam with Roll Number
          </Link>
          <Link href="/login" className="px-8 py-3.5 rounded-xl bg-neutral-800/80 hover:bg-neutral-700/80 text-white font-medium transition-all border border-neutral-700 backdrop-blur-sm">
            Sign In to Your Account
          </Link>
          <Link href="/register" className="px-8 py-3.5 rounded-xl bg-neutral-900/50 hover:bg-neutral-800/50 text-neutral-300 font-medium transition-all border border-neutral-800 backdrop-blur-sm">
            Register New Account
          </Link>
        </div>

        {/* Feature Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mt-20">
          <div className="bg-neutral-900/40 border border-neutral-800 rounded-2xl p-6 text-left backdrop-blur-sm hover:border-blue-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-2xl mb-4 group-hover:bg-blue-500/20 transition-all">🔒</div>
            <h3 className="font-bold text-neutral-200 mb-2">Secure Lockdown</h3>
            <p className="text-sm text-neutral-500">Full-screen lockdown with tab-switch detection, shortcut blocking, and clipboard protection.</p>
          </div>
          <div className="bg-neutral-900/40 border border-neutral-800 rounded-2xl p-6 text-left backdrop-blur-sm hover:border-violet-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-violet-500/10 border border-violet-500/20 flex items-center justify-center text-2xl mb-4 group-hover:bg-violet-500/20 transition-all">👁️</div>
            <h3 className="font-bold text-neutral-200 mb-2">Live Proctoring</h3>
            <p className="text-sm text-neutral-500">Real-time monitoring dashboard with instant violation alerts and session control for proctors.</p>
          </div>
          <div className="bg-neutral-900/40 border border-neutral-800 rounded-2xl p-6 text-left backdrop-blur-sm hover:border-cyan-500/30 transition-all group">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-2xl mb-4 group-hover:bg-cyan-500/20 transition-all">🎓</div>
            <h3 className="font-bold text-neutral-200 mb-2">College ID Based</h3>
            <p className="text-sm text-neutral-500">Students join exams using their college roll number. Admins assign exams to entire batches at once.</p>
          </div>
        </div>
      </main>
    </div>
  );
}
