"use client";

import Link from "next/link";
import { use } from "react";

export default function ExamSuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-6 font-[family-name:var(--font-geist-sans)] relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-emerald-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[400px] h-[400px] bg-cyan-600/15 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-md w-full bg-neutral-900/60 backdrop-blur-xl border border-neutral-800 rounded-3xl p-10 shadow-2xl text-center relative z-10">
        {/* Success Icon */}
        <div className="relative inline-flex items-center justify-center mb-8">
          <div className="absolute w-24 h-24 rounded-full bg-emerald-500/10 animate-ping"></div>
          <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-emerald-400 to-cyan-400 mb-3">
          Exam Submitted!
        </h1>
        <p className="text-neutral-400 mb-2 text-base">
          Your answers have been recorded successfully.
        </p>
        <p className="text-neutral-500 text-sm mb-8">
          Your responses are now locked and will be graded by the examination system. You will receive your results once they are published.
        </p>

        {/* Status Card */}
        <div className="bg-neutral-950/50 border border-emerald-500/20 rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="text-sm font-bold text-emerald-400 tracking-wide uppercase">Submission Confirmed</span>
          </div>
          <p className="text-xs text-neutral-500 font-mono">
            Session ID: {resolvedParams.id.slice(0, 8)}...
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Link href="/candidate">
            <button className="w-full py-3 bg-gradient-to-r from-emerald-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition-all transform active:scale-[0.98]">
              Return to Dashboard
            </button>
          </Link>
          <Link href="/">
            <button className="w-full py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium rounded-xl border border-neutral-700 transition-all">
              Go to Home
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
