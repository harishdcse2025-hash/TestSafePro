"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function ProctorDashboard() {
  const [sessions, setSessions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSessions = async () => {
      try {
        const res = await fetch("/api/proctor/sessions");
        if (res.ok) {
          const data = await res.json();
          setSessions(data);
        }
      } catch (e) {
        console.error("Failed to fetch sessions", e);
      } finally {
        setLoading(false);
      }
    };

    fetchSessions();
    const interval = setInterval(fetchSessions, 3000); // Poll every 3 seconds
    return () => clearInterval(interval);
  }, []);

  const forceTerminate = async (sessionId: string) => {
    if (!confirm("Are you sure you want to FORCE TERMINATE this exam session? The candidate will be locked out immediately.")) return;

    try {
      const res = await fetch("/api/proctor/terminate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examSessionId: sessionId })
      });
      if (res.ok) {
        setSessions(prev => prev.filter(s => s.id !== sessionId));
      } else {
        alert("Failed to terminate session");
      }
    } catch (e) {
      console.error("Failed to terminate", e);
    }
  };

  const getRiskLevel = (violationCount: number, maxAllowed: number) => {
    const ratio = violationCount / maxAllowed;
    if (ratio >= 0.8) return { label: "CRITICAL RISK", color: "rose" };
    if (ratio >= 0.5) return { label: "HIGH RISK", color: "orange" };
    if (ratio > 0) return { label: "MODERATE RISK", color: "amber" };
    return { label: "LOW RISK", color: "emerald" };
  };

  const allViolations = sessions.flatMap(s => s.violations.map((v: any) => ({ ...v, session: s }))).sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-[family-name:var(--font-geist-sans)]">
      <header className="p-6 border-b border-neutral-800 bg-neutral-900/50 backdrop-blur flex justify-between items-center shadow-lg sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-500 to-orange-600 flex items-center justify-center font-bold shadow-lg shadow-rose-500/20">
            P
          </div>
          <div>
            <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-rose-400 to-orange-400">Proctor Control Center</h1>
            <div className="flex items-center gap-2 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse"></span>
              <p className="text-xs text-rose-400/80 font-medium tracking-wide uppercase">Live Monitoring Active</p>
            </div>
          </div>
        </div>
        <Link href="/" className="text-sm bg-neutral-800/80 px-5 py-2.5 rounded-lg hover:bg-neutral-700 hover:shadow-lg transition-all border border-neutral-700/50">
          Exit to Home
        </Link>
      </header>

      <main className="flex-1 p-8 overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 h-full max-w-screen-2xl mx-auto">
          {/* Live Candidates List */}
          <div className="col-span-1 bg-neutral-900/40 border border-neutral-800/60 rounded-2xl p-6 backdrop-blur-sm shadow-xl flex flex-col h-[calc(100vh-160px)]">
            <h2 className="text-sm font-bold text-neutral-400 uppercase tracking-wider mb-4 flex justify-between items-center">
              Active Sessions
              <span className="bg-neutral-800 text-neutral-300 px-2.5 py-0.5 rounded-full text-xs">{sessions.length}</span>
            </h2>
            <div className="flex-1 overflow-y-auto pr-2 space-y-3 custom-scrollbar">
              {loading ? (
                 <p className="text-neutral-500 text-sm">Loading sessions...</p>
              ) : sessions.length === 0 ? (
                 <p className="text-neutral-500 text-sm">No active sessions.</p>
              ) : sessions.map(session => {
                const risk = getRiskLevel(session.violations.length, session.exam.maxViolationsAllowed);
                const confidence = Math.max(0, 100 - (session.violations.length * 25));
                return (
                  <div key={session.id} className={`p-4 bg-${risk.color}-950/20 border border-${risk.color}-900/50 border-l-4 border-l-${risk.color}-500 rounded-xl hover:bg-${risk.color}-900/30 transition-all group relative`}>
                    <div className="flex justify-between items-start mb-3">
                      <div>
                        <h3 className={`font-semibold text-${risk.color}-300`}>{session.candidate?.name || "Unknown"}</h3>
                        <p className="text-xs text-neutral-500 mt-1">{session.exam?.title}</p>
                      </div>
                      <span className={`text-[10px] font-bold px-2 py-1 bg-${risk.color}-500/20 text-${risk.color}-400 border border-${risk.color}-500/30 rounded-md`}>
                        {risk.label}
                      </span>
                    </div>
                    <div className="mb-3">
                       <div className="w-full bg-neutral-900 rounded-full h-1.5 mb-1 overflow-hidden">
                         <div className={`bg-${risk.color}-500 h-1.5 rounded-full`} style={{ width: `${confidence}%`}}></div>
                       </div>
                       <div className="flex justify-between items-center">
                         <p className="text-[10px] text-neutral-500">Trust Score</p>
                         <p className="text-[10px] text-neutral-400 font-mono">{session.violations.length}/{session.exam.maxViolationsAllowed} Violations</p>
                       </div>
                    </div>
                    <button 
                      onClick={() => forceTerminate(session.id)}
                      className="w-full py-1.5 bg-rose-600/20 hover:bg-rose-600/40 text-rose-400 text-xs font-semibold rounded border border-rose-500/30 transition-colors"
                    >
                      FORCE TERMINATE
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Incident Timeline */}
          <div className="col-span-3 flex flex-col gap-6 h-[calc(100vh-160px)]">
            <div className="flex-1 bg-neutral-900/40 border border-neutral-800/60 rounded-2xl p-6 backdrop-blur-sm shadow-xl flex flex-col">
              <div className="flex justify-between items-center mb-4 border-b border-neutral-800 pb-3">
                <h3 className="text-sm font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-2">
                  <svg className="w-4 h-4 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
                  Global Incident Timeline
                </h3>
              </div>
              
              <div className="space-y-4 overflow-y-auto flex-1 pr-2 custom-scrollbar">
                {allViolations.length === 0 && !loading ? (
                  <p className="text-neutral-500 text-sm italic">No violations recorded yet.</p>
                ) : allViolations.map((v: any) => (
                  <div key={v.id} className="flex items-start gap-4 text-sm group">
                    <span className="text-neutral-500 font-mono w-20 text-xs mt-0.5">
                      {new Date(v.timestamp).toLocaleTimeString([], { hour12: false })}
                    </span>
                    <div className="flex-1 bg-orange-950/20 border border-orange-900/30 p-3 rounded-lg group-hover:border-orange-500/30 transition-all">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-orange-400 font-medium text-xs uppercase tracking-wide">
                          {v.type.replace(/_/g, ' ')}
                        </span>
                        <span className="text-xs font-mono text-neutral-400 bg-neutral-900 px-2 py-0.5 rounded">
                          {v.session.candidate?.name || 'Unknown'}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500">{v.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
