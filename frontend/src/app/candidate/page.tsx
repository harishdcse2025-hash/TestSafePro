import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function CandidateDashboard() {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "CANDIDATE") {
    redirect("/login");
  }

  // Get full user info including rollNumber
  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, rollNumber: true },
  });

  // Fetch exams connected via roll number (ExamAssignment)
  let rollNumberExams: {
    sessionId: string;
    examTitle: string;
    totalDuration: number;
    questionCount: number;
    label: string | null;
    status: string;
  }[] = [];

  if (user?.rollNumber) {
    const assignments = await prisma.examAssignment.findMany({
      where: {
        rollNumberStart: { lte: user.rollNumber },
        rollNumberEnd: { gte: user.rollNumber },
      },
      include: {
        exam: { include: { questions: { select: { id: true } } } },
      },
    });

    rollNumberExams = await Promise.all(
      assignments.map(async (a) => {
        let examSession = await prisma.examSession.findFirst({
          where: { candidateId: user.id, examId: a.examId, status: { in: ["PENDING", "ACTIVE"] } },
        });

        if (!examSession) {
          examSession = await prisma.examSession.create({
            data: { candidateId: user.id, examId: a.examId, status: "PENDING" },
          });
        }

        return {
          sessionId: examSession.id,
          examTitle: a.exam.title,
          totalDuration: a.exam.totalDuration,
          questionCount: a.exam.questions.length,
          label: a.label,
          status: examSession.status,
        };
      })
    );
  }

  // Also fetch directly assigned sessions
  const directSessions = await prisma.examSession.findMany({
    where: { candidateId: user!.id, status: { in: ["PENDING", "ACTIVE"] } },
    include: { exam: { include: { questions: { select: { id: true } } } } },
  });

  // Merge, deduplicating by sessionId
  const rollIds = new Set(rollNumberExams.map((e) => e.sessionId));
  const directOnlyExams = directSessions
    .filter((s) => !rollIds.has(s.id))
    .map((s) => ({
      sessionId: s.id,
      examTitle: s.exam.title,
      totalDuration: s.exam.totalDuration,
      questionCount: s.exam.questions.length,
      label: null as string | null,
      status: s.status,
    }));

  const allExams = [...rollNumberExams, ...directOnlyExams];

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-50 flex flex-col font-[family-name:var(--font-geist-sans)]">
      <header className="p-5 border-b border-neutral-800 bg-neutral-900/60 backdrop-blur-xl flex justify-between items-center sticky top-0 z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 flex items-center justify-center font-bold text-lg shadow-lg shadow-blue-500/20">🛡️</div>
          <div>
            <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-cyan-400">TestSafePro</h1>
            <p className="text-xs text-neutral-500 font-medium tracking-widest uppercase">Candidate Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {user?.rollNumber && (
            <span className="font-mono text-sm text-neutral-400 bg-neutral-800/80 px-3 py-1.5 rounded-lg border border-neutral-700">
              🎓 {user.rollNumber}
            </span>
          )}
          <Link href="/api/auth/signout" className="text-sm px-4 py-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 transition-all">
            Sign Out
          </Link>
        </div>
      </header>

      <main className="flex-1 p-6 overflow-y-auto">
        <div className="max-w-4xl mx-auto space-y-6">

          {/* Welcome Banner */}
          <div className="relative bg-gradient-to-r from-blue-900/40 to-cyan-900/40 border border-blue-500/20 rounded-3xl p-7 overflow-hidden">
            <div className="absolute -top-20 -right-20 w-60 h-60 bg-blue-500/10 rounded-full blur-3xl pointer-events-none"></div>
            <div className="relative z-10">
              <h2 className="text-2xl font-bold text-white mb-1">Welcome back, {user?.name || "Candidate"}!</h2>
              {user?.rollNumber ? (
                <p className="text-blue-200/80">
                  Your roll number <span className="font-mono font-bold text-cyan-400">{user.rollNumber}</span> is connected.
                  {allExams.length > 0 ? ` ${allExams.length} exam${allExams.length > 1 ? "s" : ""} assigned to you.` : " No exams assigned yet."}
                </p>
              ) : (
                <p className="text-amber-300/80">
                  ⚠️ No roll number linked to your account. Ask your coordinator or{" "}
                  <Link href="/join" className="text-cyan-400 hover:text-cyan-300 underline">look up your exam</Link>.
                </p>
              )}
            </div>
          </div>

          {/* Exam Cards */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-neutral-200 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                Your Assigned Exams
              </h3>
              <span className="text-xs bg-blue-500/10 text-blue-400 px-3 py-1 rounded-full border border-blue-500/20 font-bold">
                {allExams.length} Total
              </span>
            </div>

            {allExams.length === 0 ? (
              <div className="text-center py-16 bg-neutral-900/40 border border-neutral-800 rounded-2xl">
                <div className="text-5xl mb-4">📋</div>
                <p className="text-neutral-400 font-medium mb-2">No exams assigned yet</p>
                <p className="text-sm text-neutral-600 mb-6">Your exams will appear here when your coordinator assigns them to your roll number.</p>
                <Link href="/join">
                  <button className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium transition-all text-sm">
                    Look Up Exam by Roll Number →
                  </button>
                </Link>
              </div>
            ) : (
              <div className="grid gap-4">
                {allExams.map((exam) => (
                  <div key={exam.sessionId} className="bg-neutral-900/50 border border-neutral-800 rounded-2xl p-5 flex items-center gap-5 hover:border-blue-500/30 hover:shadow-lg hover:shadow-blue-500/5 transition-all group">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-600/20 to-cyan-600/20 border border-blue-500/20 flex items-center justify-center text-2xl flex-shrink-0">📝</div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-neutral-100 group-hover:text-blue-300 transition-colors text-lg truncate">{exam.examTitle}</h4>
                      <div className="flex items-center gap-4 mt-1">
                        {exam.label && (
                          <span className="text-xs text-violet-400 bg-violet-500/10 px-2 py-0.5 rounded-full border border-violet-500/20">{exam.label}</span>
                        )}
                        <span className="text-xs text-neutral-500">⏱ {exam.totalDuration} mins</span>
                        <span className="text-xs text-neutral-500">📝 {exam.questionCount} questions</span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <span className={`text-xs px-2.5 py-1 rounded-full font-bold ${exam.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30" : "bg-blue-500/15 text-blue-400 border border-blue-500/30"}`}>
                        {exam.status === "ACTIVE" ? "● In Progress" : "○ Pending"}
                      </span>
                      <Link href={`/exam/${exam.sessionId}`}>
                        <button className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium text-sm shadow-lg shadow-blue-500/20 transition-all whitespace-nowrap">
                          {exam.status === "ACTIVE" ? "Resume →" : "Start →"}
                        </button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
