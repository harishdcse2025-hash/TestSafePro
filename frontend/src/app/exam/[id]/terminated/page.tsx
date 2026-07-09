"use client";

import Link from "next/link";
import { use } from "react";

export default function ExamTerminatedPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);

  return (
    <div className="min-h-screen bg-neutral-950 flex items-center justify-center p-6 font-[family-name:var(--font-geist-sans)] relative overflow-hidden">
      {/* Decorative Background */}
      <div className="absolute top-[-10%] left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-red-600/20 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] left-[-10%] w-[400px] h-[400px] bg-orange-600/10 rounded-full blur-[120px] pointer-events-none"></div>

      <div className="max-w-md w-full bg-neutral-900/60 backdrop-blur-xl border border-neutral-800 rounded-3xl p-10 shadow-2xl text-center relative z-10">
        {/* Terminated Icon */}
        <div className="relative inline-flex items-center justify-center mb-8">
          <div className="absolute w-24 h-24 rounded-full bg-red-500/10 animate-pulse"></div>
          <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-red-500 to-orange-600 flex items-center justify-center shadow-lg shadow-red-500/30">
            <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12"></path>
            </svg>
          </div>
        </div>

        <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-red-400 to-orange-400 mb-3">
          Exam Terminated
        </h1>
        <p className="text-neutral-400 mb-2 text-base">
          Your exam session has been force-terminated.
        </p>
        <p className="text-neutral-500 text-sm mb-8">
          This may have occurred due to exceeding the maximum number of security violations (tab switching, exiting fullscreen, or using blocked shortcuts). Contact your exam coordinator if you believe this was an error.
        </p>

        {/* Status Card */}
        <div className="bg-neutral-950/50 border border-red-500/20 rounded-2xl p-5 mb-8">
          <div className="flex items-center justify-center gap-3 mb-3">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
            <span className="text-sm font-bold text-red-400 tracking-wide uppercase">Session Terminated</span>
          </div>
          <p className="text-xs text-neutral-500 font-mono">
            Session ID: {resolvedParams.id.slice(0, 8)}...
          </p>
        </div>

        {/* Security Notice */}
        <div className="bg-amber-500/5 border border-amber-500/20 rounded-xl p-4 mb-8 text-left">
          <p className="text-xs text-amber-400 font-medium mb-1">⚠️ Security Notice</p>
          <p className="text-xs text-neutral-500">
            All violations have been logged and reported to the examination authority. Your answers up to the point of termination have been saved automatically.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-3">
          <Link href="/candidate">
            <button className="w-full py-3 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 font-medium rounded-xl border border-neutral-700 transition-all">
              Return to Dashboard
            </button>
          </Link>
          <Link href="/">
            <button className="w-full py-3 bg-neutral-900 hover:bg-neutral-800 text-neutral-500 font-medium rounded-xl border border-neutral-800 transition-all text-sm">
              Go to Home
            </button>
          </Link>
        </div>
      </div>
    </div>
  );
}
