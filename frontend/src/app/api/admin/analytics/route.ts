import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const [totalCandidates, totalExams, activeSessions, submittedSessions, violationsByType] =
      await Promise.all([
        prisma.user.count({ where: { role: "CANDIDATE" } }),
        prisma.exam.count(),
        prisma.examSession.count({ where: { status: "ACTIVE" } }),
        prisma.examSession.count({ where: { status: "SUBMITTED" } }),
        prisma.violationLog.groupBy({
          by: ["type"],
          _count: { type: true },
          orderBy: { _count: { type: "desc" } },
        }),
      ]);

    const totalViolations = violationsByType.reduce(
      (acc, v) => acc + v._count.type,
      0
    );

    // Recent exams
    const recentExams = await prisma.exam.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      include: {
        _count: { select: { sessions: true, questions: true } },
      },
    });

    // Force-terminated sessions (security incidents)
    const terminatedSessions = await prisma.examSession.count({
      where: { status: "FORCE_TERMINATED" },
    });

    logger.info("Admin analytics fetched", { userId: session.user.id });

    return NextResponse.json({
      stats: {
        totalCandidates,
        totalExams,
        activeSessions,
        submittedSessions,
        terminatedSessions,
        totalViolations,
      },
      violationsByType: violationsByType.map((v) => ({
        type: v.type,
        count: v._count.type,
      })),
      recentExams: recentExams.map((e) => ({
        id: e.id,
        title: e.title,
        isPublished: e.isPublished,
        totalDuration: e.totalDuration,
        questionCount: e._count.questions,
        sessionCount: e._count.sessions,
        createdAt: e.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    logger.error("Admin analytics error", { error: String(error) });
    return NextResponse.json({ error: "Failed to fetch analytics" }, { status: 500 });
  }
}
