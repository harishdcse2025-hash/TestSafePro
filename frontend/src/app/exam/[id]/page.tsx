"use client";

import { useEffect, useState, useRef, use } from "react";
import { useExamLockdown } from "@/hooks/useExamLockdown";
import { useRouter } from "next/navigation";

export default function ExamSessionPage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const resolvedParams = use(params);
  const examId = resolvedParams.id;
  const [exam, setExam] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState<number | null>(null);

  const { enterFullscreen, isLockedDown, isFullscreen, warnings } = useExamLockdown({
    examSessionId: examId,
    maxWarnings: 3,
    onTerminated: () => {
      // Handled in hook
    }
  });

  const answersRef = useRef(answers);
  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  // Fetch Exam Data
  useEffect(() => {
    const fetchExam = async () => {
      try {
        const res = await fetch(`/api/exam/${examId}`);
        if (!res.ok) {
          router.push("/");
          return;
        }
        const data = await res.json();
        setExam(data);
        if (data.totalDuration) {
          setTimeLeft(data.totalDuration * 60);
        }
      } catch (e) {
        console.error("Failed to fetch exam", e);
      } finally {
        setLoading(false);
      }
    };
    fetchExam();
  }, [examId, router]);

  // Timer logic
  useEffect(() => {
    if (!isLockedDown || timeLeft === null) return;
    
    if (timeLeft <= 0) {
      submitExam(true);
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft(prev => (prev ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isLockedDown, timeLeft]);

  // Heartbeat logic
  useEffect(() => {
    if (!isLockedDown) return;

    const interval = setInterval(async () => {
      try {
        await fetch("/api/exam/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            examSessionId: examId,
            answers: answersRef.current
          })
        });
      } catch (e) {
        console.error("Heartbeat failed", e);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isLockedDown, examId]);

  const submitExam = async (auto = false) => {
    try {
      const res = await fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examSessionId: examId,
          answers: answersRef.current
        })
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/exam/${examId}/success`);
      } else {
        alert(data.error || "Submission failed");
        if (data.error?.includes("Time limit exceeded")) {
           router.push(`/exam/${examId}/terminated`);
        }
      }
    } catch (e) {
      console.error("Submission failed", e);
    }
  };

  const handleSelect = (questionId: string, choice: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: choice }));
  };

  if (loading) {
    return <div className="min-h-screen bg-black flex items-center justify-center text-white">Loading Secure Environment...</div>;
  }

  if (!exam) return null;

  if (!isLockedDown) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-neutral-50 p-6">
        <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-8 shadow-2xl text-center">
          <svg className="w-16 h-16 text-blue-500 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
          </svg>
          <h1 className="text-2xl font-bold text-white mb-2">Secure Exam Mode</h1>
          <p className="text-neutral-400 mb-8 text-sm">
            This exam requires a strict lockdown environment. Exiting fullscreen, switching tabs, or attempting to use unauthorized tools will result in immediate termination.
          </p>
          <button 
            onClick={enterFullscreen}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 transition-all"
          >
            Enter Secure Exam Mode
          </button>
        </div>
      </div>
    );
  }

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-[family-name:var(--font-geist-sans)] selection:bg-blue-200">
      {/* Fixed Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-neutral-200 px-8 flex justify-between items-center z-50">
        <div className="flex items-center gap-4">
          <h1 className="font-bold text-lg text-neutral-800">{exam.title}</h1>
          {warnings > 0 && (
            <span className="px-3 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold border border-rose-200 animate-pulse">
              WARNINGS: {warnings}/3
            </span>
          )}
        </div>
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-neutral-100 px-4 py-1.5 rounded-lg border border-neutral-200">
            <svg className="w-5 h-5 text-neutral-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path>
            </svg>
            <span className={`font-mono font-bold text-lg ${timeLeft! < 300 ? 'text-rose-600' : 'text-neutral-700'}`}>
              {timeLeft !== null ? formatTime(timeLeft) : '--:--'}
            </span>
          </div>
          <button 
            onClick={() => submitExam(false)}
            className="bg-neutral-900 hover:bg-neutral-800 text-white px-6 py-2 rounded-lg font-medium transition-colors"
          >
            Submit Exam
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="pt-24 pb-32 px-8 max-w-4xl mx-auto">
        {!isFullscreen && (
          <div className="fixed inset-0 bg-black/90 z-[100] flex items-center justify-center p-6 backdrop-blur-sm">
            <div className="bg-neutral-900 border border-neutral-800 p-8 rounded-2xl max-w-md w-full text-center">
              <svg className="w-16 h-16 text-rose-500 mx-auto mb-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
              </svg>
              <h2 className="text-2xl font-bold text-white mb-2">Fullscreen Exited</h2>
              <p className="text-neutral-400 mb-6 text-sm">
                You have exited fullscreen mode. This has been logged as a violation. Please return to fullscreen immediately to continue your exam.
              </p>
              <button 
                onClick={enterFullscreen}
                className="w-full bg-rose-600 hover:bg-rose-500 text-white font-semibold py-3 px-4 rounded-xl shadow-lg transition-all"
              >
                Return to Exam
              </button>
            </div>
          </div>
        )}

        <div className="space-y-12">
          {exam.questions.map((q: any, idx: number) => (
            <div key={q.id} className="bg-white p-8 rounded-2xl border border-neutral-200 shadow-sm">
              <h3 className="text-lg font-medium text-neutral-800 mb-6">
                <span className="text-neutral-400 mr-2">{idx + 1}.</span>
                {q.questionText}
              </h3>
              <div className="space-y-3">
                {['A', 'B', 'C', 'D'].map((letter) => {
                  const choiceText = q[`choice${letter}`];
                  const isSelected = answers[q.id] === letter;
                  return (
                    <label 
                      key={letter}
                      className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all ${
                        isSelected 
                          ? 'bg-blue-50 border-blue-500 shadow-sm' 
                          : 'bg-white border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                      }`}
                    >
                      <input 
                        type="radio" 
                        name={`q-${q.id}`} 
                        value={letter}
                        checked={isSelected}
                        onChange={() => handleSelect(q.id, letter)}
                        className="mt-1 w-4 h-4 text-blue-600 border-neutral-300 focus:ring-blue-500"
                      />
                      <span className={`text-sm ${isSelected ? 'text-blue-900 font-medium' : 'text-neutral-700'}`}>
                        <span className="font-mono text-neutral-400 mr-2">{letter}.</span>
                        {choiceText}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
