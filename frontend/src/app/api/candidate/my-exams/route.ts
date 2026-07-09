import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

/**
 * GET /api/candidate/my-exams
 * Finds all exams assigned to the logged-in candidate's roll number.
 * Auto-creates an ExamSession if one doesn't exist yet.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get the full user including rollNumber
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, rollNumber: true, name: true },
    });

    if (!user?.rollNumber) {
      return NextResponse.json({ exams: [], message: "No roll number associated with your account." });
    }

    // Find all ExamAssignments whose range includes the candidate's roll number
    // We do a string comparison — works for numeric and alphanumeric roll numbers
    const assignments = await prisma.examAssignment.findMany({
      where: {
        rollNumberStart: { lte: user.rollNumber },
        rollNumberEnd: { gte: user.rollNumber },
      },
      include: {
        exam: {
          include: {
            questions: { select: { id: true } },
          },
        },
      },
    });

    if (assignments.length === 0) {
      return NextResponse.json({ exams: [], rollNumber: user.rollNumber });
    }

    // For each assignment, find or create an ExamSession
    const examEntries = await Promise.all(
      assignments.map(async (assignment) => {
        const existingSession = await prisma.examSession.findFirst({
          where: {
            candidateId: user.id,
            examId: assignment.examId,
            status: { in: ["PENDING", "ACTIVE"] },
          },
        });

        let sessionId = existingSession?.id;

        if (!existingSession) {
          // Auto-create session for the candidate
          const newSession = await prisma.examSession.create({
            data: {
              candidateId: user.id,
              examId: assignment.examId,
              status: "PENDING",
            },
          });
          sessionId = newSession.id;
          logger.info("Auto-created ExamSession via roll number", {
            userId: user.id,
            rollNumber: user.rollNumber,
            examId: assignment.examId,
            sessionId: newSession.id,
          });
        }

        return {
          sessionId,
          examId: assignment.examId,
          examTitle: assignment.exam.title,
          totalDuration: assignment.exam.totalDuration,
          questionCount: assignment.exam.questions.length,
          label: assignment.label,
          status: existingSession?.status || "PENDING",
        };
      })
    );

    return NextResponse.json({ exams: examEntries, rollNumber: user.rollNumber });
  } catch (error) {
    logger.error("My-exams fetch error", { error: String(error) });
    return NextResponse.json({ error: "Failed to fetch exams" }, { status: 500 });
  }
}
