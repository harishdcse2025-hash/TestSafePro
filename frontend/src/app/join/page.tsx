"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface ExamResult {
  examId: string;
  examTitle: string;
  totalDuration: number;
  questionCount: number;
  label: string | null;
}

export default function JoinExamPage() {
  const [rollNumber, setRollNumber] = useState("");
  const [exams, setExams] = useState<ExamResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNumber.trim()) return;
    setIsLoading(true);
    setSearched(false);

    try {
      const res = await fetch(`/api/exam/lookup?rollNumber=${encodeURIComponent(rollNumber.trim())}`);
      const data = await res.json();
      setExams(data.exams || []);
      setSearched(true);
    } catch {
      setExams([]);
      setSearched(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-[family-name:var(--font-geist-sans)] relative overflow-hidden">
      {/* Animated background */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-5%] left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-gradient-to-r from-blue-600/20 via-violet-600/20 to-cyan-600/20 rounded-full blur-[120px]"></div>
      </div>

      {/* Header */}
      <header className="relative z-10 p-6 border-b border-neutral-800/60 flex justify-between items-center">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center text-lg font-bold shadow-lg shadow-blue-500/20">🛡️</div>
          <span className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">TestSafePro</span>
        </Link>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm text-neutral-400 hover:text-neutral-200 transition-colors">Sign In</Link>
          <Link href="/register" className="text-sm px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-all font-medium">Register</Link>
        </div>
      </header>

      {/* Main */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-xl text-center mb-10">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-2 text-blue-400 text-sm font-medium mb-6">
            🔍 Exam Lookup
          </div>
          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Find Your <span className="bg-clip-text text-transparent bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-400">Assigned Exam</span>
          </h1>
          <p className="text-neutral-400 text-lg max-w-md mx-auto">
            Enter your roll number to instantly discover all exams assigned to you.
          </p>
        </div>

        {/* Search Card */}
        <div className="w-full max-w-xl bg-neutral-900/60 backdrop-blur-xl border border-neutral-800 rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-neutral-300">Your Roll Number</label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={rollNumber}
                  onChange={(e) => setRollNumber(e.target.value)}
                  required
                  className="flex-1 bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all text-lg tracking-wider font-mono"
                  placeholder="e.g. CS2021001"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="px-6 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 whitespace-nowrap"
                >
                  {isLoading ? "Searching..." : "Find Exam →"}
                </button>
              </div>
            </div>
          </form>

          {/* Results */}
          {searched && (
            <div className="mt-6 space-y-4">
              <div className={`h-px ${exams.length > 0 ? "bg-neutral-800" : "bg-transparent"}`}></div>

              {exams.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-3">🔎</div>
                  <p className="text-neutral-400 font-medium">No exams found for roll number <span className="text-neutral-200 font-mono">{rollNumber}</span></p>
                  <p className="text-sm text-neutral-600 mt-2">Contact your exam coordinator if you believe this is an error.</p>
                </div>
              ) : (
                <>
                  <p className="text-sm text-neutral-400">
                    Found <span className="text-white font-bold">{exams.length}</span> exam{exams.length > 1 ? "s" : ""} for roll number <span className="text-blue-400 font-mono font-bold">{rollNumber}</span>
                  </p>
                  {exams.map((exam) => (
                    <div key={exam.examId} className="p-5 bg-neutral-950/60 border border-neutral-800 border-l-4 border-l-blue-500 rounded-2xl hover:border-blue-500/40 transition-all group">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-neutral-100 group-hover:text-blue-300 transition-colors text-lg">{exam.examTitle}</h3>
                          {exam.label && <span className="text-xs text-violet-400 font-medium bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20 mt-1 inline-block">{exam.label}</span>}
                        </div>
                        <div className="text-right text-xs text-neutral-500 space-y-1">
                          <div>⏱ {exam.totalDuration} mins</div>
                          <div>📝 {exam.questionCount} questions</div>
                        </div>
                      </div>
                      <Link href={`/login?redirect=/candidate`}>
                        <button className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium shadow-lg shadow-blue-500/20 transition-all text-sm mt-2">
                          Sign In to Start Exam →
                        </button>
                      </Link>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        <p className="mt-8 text-neutral-600 text-sm">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-blue-400 hover:text-blue-300 transition-colors font-medium">
            Register here
          </Link>
        </p>
      </main>
    </div>
  );
}
