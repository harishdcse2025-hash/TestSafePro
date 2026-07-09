import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: examSessionId } = await params;

  const examSession = await prisma.examSession.findUnique({
    where: { id: examSessionId },
    include: {
      exam: {
        include: {
          questions: true,
        }
      }
    },
  });

  if (!examSession || !examSession.exam) {
    return NextResponse.json({ error: "Exam not found" }, { status: 404 });
  }

  const exam = examSession.exam;

  if (examSession.candidateId !== session.user.id) {
    return NextResponse.json({ error: "Unauthorized access to this session" }, { status: 403 });
  }

  if (!exam.isPublished && session.user.role === "CANDIDATE") {
    return NextResponse.json({ error: "Exam is not available" }, { status: 403 });
  }

  // Auto-activate PENDING sessions so the timer starts immediately
  if (examSession.status === "PENDING") {
    await prisma.examSession.update({
      where: { id: examSessionId },
      data: { status: "ACTIVE", startedAt: new Date() },
    });
  }

  // Anti-Leak Payload: Remove correctChoice from questions
  const safeQuestions = exam.questions.map((q) => {
    const { correctChoice, ...safeQuestion } = q;
    return safeQuestion;
  });

  const safeExam = {
    ...exam,
    questions: safeQuestions,
  };

  return NextResponse.json(safeExam);
}
