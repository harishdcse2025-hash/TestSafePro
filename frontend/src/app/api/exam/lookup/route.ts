import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

/**
 * GET /api/exam/lookup?rollNumber=CS2021001
 * Public endpoint: Find exams assigned to a given roll number.
 * Does NOT require login — used on the public Join Exam page.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rollNumber = searchParams.get("rollNumber")?.trim();

  if (!rollNumber) {
    return NextResponse.json({ error: "Roll number is required" }, { status: 400 });
  }

  const assignments = await prisma.examAssignment.findMany({
    where: {
      rollNumberStart: { lte: rollNumber },
      rollNumberEnd: { gte: rollNumber },
    },
    include: {
      exam: {
        select: {
          id: true,
          title: true,
          totalDuration: true,
          isPublished: true,
          _count: { select: { questions: true } },
        },
      },
    },
  });

  const publishedExams = assignments
    .filter((a) => a.exam.isPublished)
    .map((a) => ({
      examId: a.exam.id,
      examTitle: a.exam.title,
      totalDuration: a.exam.totalDuration,
      questionCount: a.exam._count.questions,
      label: a.label,
    }));

  return NextResponse.json({ rollNumber, exams: publishedExams });
}
