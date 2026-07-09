"use client";
export const dynamic = "force-dynamic";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";

interface AnalyticsData {
  stats: {
    totalCandidates: number;
    totalExams: number;
    activeSessions: number;
    submittedSessions: number;
    terminatedSessions: number;
    totalViolations: number;
  };
  violationsByType: { type: string; count: number }[];
  recentExams: {
    id: string;
    title: string;
    isPublished: boolean;
    totalDuration: number;
    questionCount: number;
    sessionCount: number;
    createdAt: string;
  }[];
}

interface QuestionForm {
  questionText: string;
  choiceA: string;
  choiceB: string;
  choiceC: string;
  choiceD: string;
  correctChoice: string;
}

const defaultQuestion = (): QuestionForm => ({
  questionText: "",
  choiceA: "",
  choiceB: "",
  choiceC: "",
  choiceD: "",
  correctChoice: "A",
});

const VIOLATION_COLORS: Record<string, string> = {
  TAB_SWITCH: "bg-amber-500",
  FULLSCREEN_EXIT: "bg-red-500",
  SHORTCUT_PRESSED: "bg-orange-500",
  RIGHT_CLICK: "bg-pink-500",
  WINDOW_BLURRED: "bg-purple-500",
};

export default function AdminHub() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "create" | "assign" | "search">("overview");

  // Assign exam state
  const [assignExamId, setAssignExamId] = useState("");
  const [assignRollStart, setAssignRollStart] = useState("");
  const [assignRollEnd, setAssignRollEnd] = useState("");
  const [assignLabel, setAssignLabel] = useState("");
  const [assignments, setAssignments] = useState<{id: string; label: string | null; rollNumberStart: string; rollNumberEnd: string; exam: {title: string}}[]>([]);
  const [isAssigning, setIsAssigning] = useState(false);
  const [examsList, setExamsList] = useState<{id: string; title: string}[]>([]);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchStartDate, setSearchStartDate] = useState("");
  const [searchEndDate, setSearchEndDate] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Create exam state
  const [examTitle, setExamTitle] = useState("");
  const [examDuration, setExamDuration] = useState("60");
  const [maxViolations, setMaxViolations] = useState("3");
  const [questions, setQuestions] = useState<QuestionForm[]>([defaultQuestion()]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const fetchAnalytics = useCallback(async () => {
    try {
      const [analyticsRes, examsRes, assignmentsRes] = await Promise.all([
        fetch("/api/admin/analytics"),
        fetch("/api/admin/exams"),
        fetch("/api/admin/assignments"),
      ]);
      if (!analyticsRes.ok) throw new Error("Unauthorized");
      const [analyticsData, examsData, assignmentsData] = await Promise.all([
        analyticsRes.json(),
        examsRes.json(),
        assignmentsRes.json(),
      ]);
      setAnalytics(analyticsData);
      setExamsList(examsData.exams?.map((e: {id: string; title: string}) => ({ id: e.id, title: e.title })) || []);
      setAssignments(assignmentsData.assignments || []);
    } catch {
      toast.error("Failed to load analytics");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "unauthenticated") router.push("/login");
    if (status === "authenticated") {
      if (!["ADMIN", "EXAMINER"].includes(session?.user?.role || "")) {
        router.push("/candidate");
      } else {
        fetchAnalytics();
      }
    }
  }, [status, session, router, fetchAnalytics]);

  const handleAddQuestion = () => setQuestions([...questions, defaultQuestion()]);
  const handleRemoveQuestion = (i: number) => setQuestions(questions.filter((_, idx) => idx !== i));
  const handleQuestionChange = (i: number, field: keyof QuestionForm, value: string) => {
    const updated = [...questions];
    updated[i] = { ...updated[i], [field]: value };
    setQuestions(updated);
  };

  const handleAssignExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAssigning(true);
    const loadingToast = toast.loading("Assigning exam...");
    try {
      const res = await fetch("/api/admin/assignments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ examId: assignExamId, rollNumberStart: assignRollStart, rollNumberEnd: assignRollEnd, label: assignLabel }),
      });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok) { toast.error(data.error || "Failed to assign"); }
      else { toast.success("Exam assigned to roll number range!"); setAssignRollStart(""); setAssignRollEnd(""); setAssignLabel(""); fetchAnalytics(); }
    } catch { toast.dismiss(loadingToast); toast.error("Error assigning exam"); }
    finally { setIsAssigning(false); }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    const res = await fetch("/api/admin/assignments", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assignmentId }) });
    if (res.ok) { toast.success("Assignment removed"); fetchAnalytics(); }
    else { toast.error("Failed to remove assignment"); }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSearching(true);
    setHasSearched(true);
    
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("q", searchQuery);
      if (searchStartDate) params.append("startDate", searchStartDate);
      if (searchEndDate) params.append("endDate", searchEndDate);
      
      const res = await fetch(`/api/admin/exams?${params.toString()}`);
      if (!res.ok) throw new Error("Search failed");
      
      const data = await res.json();
      setSearchResults(data.exams || []);
    } catch {
      toast.error("Error searching exams");
    } finally {
      setIsSearching(false);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    const loadingToast = toast.loading("Creating exam...");
    try {
      const res = await fetch("/api/admin/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: examTitle,
          totalDuration: examDuration,
          maxViolationsAllowed: maxViolations,
          questions,
        }),
      });
      const data = await res.json();
      toast.dismiss(loadingToast);
      if (!res.ok) {
        toast.error(data.error || "Failed to create exam");
      } else {
        toast.success("Exam created and published!");
        setExamTitle("");
        setExamDuration("60");
        setMaxViolations("3");
        setQuestions([defaultQuestion()]);
        setActiveTab("overview");
        fetchAnalytics();
      }
    } catch {
      toast.dismiss(loadingToast);
      toast.error("An error occurred");
    } finally {
      setIsSubmitting(false);
    }
  };

  const statCards = analytics
    ? [
        { label: "Total Candidates", value: analytics.stats.totalCandidates, icon: "👥", color: "from-blue-600 to-blue-800", glow: "shadow-blue-500/20" },
        { label: "Exams Created", value: analytics.stats.totalExams, icon: "📋", color: "from-cyan-600 to-cyan-800", glow: "shadow-cyan-500/20" },
        { label: "Active Sessions", value: analytics.stats.activeSessions, icon: "🟢", color: "from-emerald-600 to-emerald-800", glow: "shadow-emerald-500/20" },
        { label: "Submitted", value: analytics.stats.submittedSessions, icon: "✅", color: "from-violet-600 to-violet-800", glow: "shadow-violet-500/20" },
        { label: "Force Terminated", value: analytics.stats.terminatedSessions, icon: "⛔", color: "from-red-600 to-red-800", glow: "shadow-red-500/20" },
        { label: "Total Violations", value: analytics.stats.totalViolations, icon: "⚠️", color: "from-amber-600 to-amber-800", glow: "shadow-amber-500/20" },
      ]
    : [];

  const maxViolationCount = analytics?.violationsByType?.[0]?.count || 1;

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen bg-neutral-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-neutral-400">Loading Admin Hub...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-[family-name:var(--font-geist-sans)]">
      {/* Header */}
      <header className="p-5 border-b border-neutral-800 bg-neutral-900/70 backdrop-blur-xl flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-700 flex items-center justify-center font-bold shadow-lg shadow-purple-500/30 text-lg">
            ⚡
          </div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-400 to-purple-400">
              Examiner Hub
            </h1>
            <p className="text-xs text-neutral-500 font-medium tracking-widest uppercase">Admin Control Panel</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/proctor" className="text-sm px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 transition-all">
            Live Monitor
          </Link>
          <Link href="/api/auth/signout" className="text-sm px-4 py-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 transition-all">
            Sign Out
          </Link>
        </div>
      </header>

      {/* Tabs */}
      <div className="border-b border-neutral-800 bg-neutral-900/30">
        <div className="max-w-7xl mx-auto px-6 flex gap-1">
          {[
            { key: "overview", label: "📊 Overview & Analytics" },
            { key: "search", label: "🔍 Search Exam Bank" },
            { key: "create", label: "✏️ Create New Exam" },
            { key: "assign", label: "🎓 Assign to Roll Numbers" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setActiveTab(key as "overview" | "create" | "assign" | "search")}
              className={`px-5 py-4 text-sm font-medium border-b-2 transition-all ${
                activeTab === key
                  ? "border-violet-500 text-violet-400"
                  : "border-transparent text-neutral-500 hover:text-neutral-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 p-6 overflow-y-auto">
        <div className="max-w-7xl mx-auto space-y-8">

          {/* ─── OVERVIEW TAB ─── */}
          {activeTab === "overview" && (
            <>
              {/* Stat Cards */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
                {statCards.map((card) => (
                  <div
                    key={card.label}
                    className={`bg-gradient-to-br ${card.color} rounded-2xl p-4 shadow-lg ${card.glow} border border-white/5`}
                  >
                    <div className="text-2xl mb-2">{card.icon}</div>
                    <div className="text-2xl font-bold text-white">{card.value}</div>
                    <div className="text-xs text-white/70 font-medium mt-1">{card.label}</div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Violations Breakdown */}
                <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                  <h2 className="text-base font-bold text-neutral-100 mb-5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-red-500"></span>
                    Security Violation Breakdown
                  </h2>
                  {analytics?.violationsByType?.length === 0 ? (
                    <p className="text-neutral-500 text-sm italic">No violations recorded yet.</p>
                  ) : (
                    <div className="space-y-4">
                      {analytics?.violationsByType?.map(({ type, count }) => {
                        const pct = Math.round((count / maxViolationCount) * 100);
                        const color = VIOLATION_COLORS[type] || "bg-neutral-500";
                        return (
                          <div key={type}>
                            <div className="flex justify-between text-sm mb-1">
                              <span className="text-neutral-300 font-medium">{type.replace(/_/g, " ")}</span>
                              <span className="text-neutral-400">{count}</span>
                            </div>
                            <div className="w-full h-2 bg-neutral-800 rounded-full overflow-hidden">
                              <div
                                className={`h-full ${color} rounded-full transition-all duration-700`}
                                style={{ width: `${pct}%` }}
                              ></div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Recent Exams Table */}
                <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                  <h2 className="text-base font-bold text-neutral-100 mb-5 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-cyan-500"></span>
                    Recent Exams
                  </h2>
                  {analytics?.recentExams?.length === 0 ? (
                    <p className="text-neutral-500 text-sm italic">
                      No exams yet.{" "}
                      <button onClick={() => setActiveTab("create")} className="text-violet-400 hover:underline">
                        Create one now.
                      </button>
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {analytics?.recentExams?.map((exam) => (
                        <div key={exam.id} className="flex items-center gap-3 p-3 bg-neutral-950/50 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-all">
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-neutral-200 truncate">{exam.title}</p>
                            <p className="text-xs text-neutral-500">{exam.questionCount} Qs · {exam.totalDuration}min · {exam.sessionCount} Sessions</p>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full font-medium ${exam.isPublished ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-400"}`}>
                            {exam.isPublished ? "Live" : "Draft"}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {/* ─── SEARCH EXAM BANK TAB ─── */}
          {activeTab === "search" && (
            <div className="space-y-6">
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                <h2 className="text-base font-bold text-neutral-100 mb-5 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  Advanced Exam Search
                </h2>
                <form onSubmit={handleSearch} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="md:col-span-2 space-y-2">
                      <label className="text-sm font-medium text-neutral-300">Search Keywords</label>
                      <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                        placeholder="e.g. MATH201, Midterm, Cybersecurity..."
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-300">From Date</label>
                      <input
                        type="date"
                        value={searchStartDate}
                        onChange={(e) => setSearchStartDate(e.target.value)}
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-300">To Date</label>
                      <input
                        type="date"
                        value={searchEndDate}
                        onChange={(e) => setSearchEndDate(e.target.value)}
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isSearching}
                    className="w-full py-3 bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/25 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSearching ? (
                      <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div> Searching...</>
                    ) : (
                      "🔍 Search Exams"
                    )}
                  </button>
                </form>
              </div>

              {hasSearched && (
                <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                  <h3 className="text-base font-bold text-neutral-100 mb-5">Search Results ({searchResults.length})</h3>
                  {searchResults.length === 0 ? (
                    <p className="text-neutral-500 text-sm text-center py-8">No exams found matching your criteria.</p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-neutral-800">
                            <th className="pb-3 text-sm font-medium text-neutral-400">Title & Code</th>
                            <th className="pb-3 text-sm font-medium text-neutral-400">Duration</th>
                            <th className="pb-3 text-sm font-medium text-neutral-400">Created At</th>
                            <th className="pb-3 text-sm font-medium text-neutral-400 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-800/50">
                          {searchResults.map((exam) => (
                            <tr key={exam.id} className="group hover:bg-neutral-800/20 transition-colors">
                              <td className="py-4 pr-4">
                                <div className="font-semibold text-neutral-200">{exam.title}</div>
                                <div className="text-xs text-neutral-500 mt-1">ID: {exam.id.slice(0, 8)}...</div>
                              </td>
                              <td className="py-4 px-4 text-sm text-neutral-300">{exam.totalDuration} min</td>
                              <td className="py-4 px-4 text-sm text-neutral-300">{new Date(exam.createdAt).toLocaleDateString()}</td>
                              <td className="py-4 pl-4 text-right">
                                <button 
                                  onClick={() => {
                                    setAssignExamId(exam.id);
                                    setActiveTab("assign");
                                  }}
                                  className="text-xs px-3 py-1.5 bg-violet-500/10 hover:bg-violet-500/20 text-violet-400 rounded-lg transition-colors border border-violet-500/20"
                                >
                                  Assign
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ─── CREATE EXAM TAB ─── */}
          {activeTab === "create" && (
            <form onSubmit={handleCreateExam} className="space-y-8">
              {/* Exam Details */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                <h2 className="text-base font-bold text-neutral-100 mb-5">Exam Details</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-1 space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Exam Title</label>
                    <input
                      value={examTitle}
                      onChange={(e) => setExamTitle(e.target.value)}
                      required
                      className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                      placeholder="e.g. JavaScript Fundamentals"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Duration (minutes)</label>
                    <input
                      type="number"
                      value={examDuration}
                      onChange={(e) => setExamDuration(e.target.value)}
                      min="5"
                      required
                      className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Max Violations Allowed</label>
                    <input
                      type="number"
                      value={maxViolations}
                      onChange={(e) => setMaxViolations(e.target.value)}
                      min="1"
                      required
                      className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    />
                  </div>
                </div>
              </div>

              {/* Questions */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-neutral-100">Questions ({questions.length})</h2>
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="text-sm px-4 py-2 rounded-lg bg-violet-500/10 hover:bg-violet-500/20 border border-violet-500/30 text-violet-400 transition-all"
                  >
                    + Add Question
                  </button>
                </div>

                {questions.map((q, i) => (
                  <div key={i} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-bold text-violet-400">Question {i + 1}</span>
                      {questions.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(i)}
                          className="text-xs text-red-400 hover:text-red-300 transition-colors"
                        >
                          ✕ Remove
                        </button>
                      )}
                    </div>
                    <textarea
                      value={q.questionText}
                      onChange={(e) => handleQuestionChange(i, "questionText", e.target.value)}
                      required
                      rows={2}
                      className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all resize-none"
                      placeholder="Enter the question..."
                    />
                    <div className="grid grid-cols-2 gap-3">
                      {(["A", "B", "C", "D"] as const).map((letter) => {
                        const field = `choice${letter}` as keyof QuestionForm;
                        return (
                          <div key={letter} className="flex items-center gap-2">
                            <span className={`w-7 h-7 flex-shrink-0 rounded-lg flex items-center justify-center text-xs font-bold border ${q.correctChoice === letter ? "bg-emerald-500/20 border-emerald-500 text-emerald-400" : "bg-neutral-800 border-neutral-700 text-neutral-400"}`}>
                              {letter}
                            </span>
                            <input
                              value={q[field]}
                              onChange={(e) => handleQuestionChange(i, field, e.target.value)}
                              required
                              className="flex-1 bg-neutral-950/70 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-violet-500/50 transition-all"
                              placeholder={`Choice ${letter}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="text-sm font-medium text-neutral-400">Correct Answer:</label>
                      <div className="flex gap-2">
                        {["A", "B", "C", "D"].map((letter) => (
                          <button
                            key={letter}
                            type="button"
                            onClick={() => handleQuestionChange(i, "correctChoice", letter)}
                            className={`w-8 h-8 rounded-lg text-sm font-bold border transition-all ${q.correctChoice === letter ? "bg-emerald-500 border-emerald-400 text-white" : "bg-neutral-800 border-neutral-700 text-neutral-400 hover:border-neutral-600"}`}
                          >
                            {letter}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-500 hover:to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-violet-500/25 transition-all transform active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed text-base"
              >
                {isSubmitting ? "Creating Exam..." : "🚀 Create & Publish Exam"}
              </button>
            </form>
          )}

          {/* ─── ASSIGN TAB ─── */}
          {activeTab === "assign" && (
            <div className="space-y-6">
              {/* Assignment Form */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                <h2 className="text-base font-bold text-neutral-100 mb-5">Assign Exam to Roll Number Range</h2>
                <form onSubmit={handleAssignExam} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium text-neutral-300">Select Exam</label>
                    <select
                      value={assignExamId}
                      onChange={(e) => setAssignExamId(e.target.value)}
                      required
                      className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                    >
                      <option value="">-- Choose an exam --</option>
                      {examsList.map((e) => (
                        <option key={e.id} value={e.id}>{e.title}</option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-300">Roll Number Start</label>
                      <input
                        value={assignRollStart}
                        onChange={(e) => setAssignRollStart(e.target.value)}
                        required
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all font-mono tracking-wider"
                        placeholder="e.g. CS2021001"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-300">Roll Number End</label>
                      <input
                        value={assignRollEnd}
                        onChange={(e) => setAssignRollEnd(e.target.value)}
                        required
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all font-mono tracking-wider"
                        placeholder="e.g. CS2021060"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium text-neutral-300">Label <span className="text-neutral-600 font-normal">(optional)</span></label>
                      <input
                        value={assignLabel}
                        onChange={(e) => setAssignLabel(e.target.value)}
                        className="w-full bg-neutral-950/70 border border-neutral-800 rounded-xl px-4 py-3 text-neutral-100 placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500 transition-all"
                        placeholder="e.g. Section A"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={isAssigning}
                    className="w-full py-3 bg-gradient-to-r from-violet-600 to-purple-700 hover:from-violet-500 hover:to-purple-600 text-white font-bold rounded-xl shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAssigning ? "Assigning..." : "🎓 Assign Exam to Roll Numbers"}
                  </button>
                </form>
              </div>

              {/* Current Assignments List */}
              <div className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-6">
                <h2 className="text-base font-bold text-neutral-100 mb-5 flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-violet-500"></span>
                  Active Assignments ({assignments.length})
                </h2>
                {assignments.length === 0 ? (
                  <p className="text-neutral-500 text-sm italic">No assignments created yet. Assign an exam above to connect it to roll numbers.</p>
                ) : (
                  <div className="space-y-3">
                    {assignments.map((a) => (
                      <div key={a.id} className="flex items-center gap-4 p-4 bg-neutral-950/50 rounded-xl border border-neutral-800 hover:border-neutral-700 transition-all">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-neutral-200 truncate">{a.exam.title}</p>
                          <p className="text-xs text-neutral-500 font-mono mt-0.5">
                            {a.rollNumberStart} → {a.rollNumberEnd}
                            {a.label && <span className="ml-2 text-violet-400 font-sans">({a.label})</span>}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDeleteAssignment(a.id)}
                          className="text-xs text-red-400 hover:text-red-300 bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 px-3 py-1.5 rounded-lg transition-all flex-shrink-0"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}
