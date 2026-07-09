import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

/**
 * POST /api/admin/assignments
 * Assign an exam to a range of roll numbers.
 * When a candidate with a matching roll number logs in,
 * an ExamSession is auto-created for them.
 */
export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { examId, rollNumberStart, rollNumberEnd, label } = await req.json();

    if (!examId || !rollNumberStart || !rollNumberEnd) {
      return NextResponse.json(
        { error: "examId, rollNumberStart, and rollNumberEnd are required" },
        { status: 400 }
      );
    }

    // Verify the exam exists
    const exam = await prisma.exam.findUnique({ where: { id: examId } });
    if (!exam) {
      return NextResponse.json({ error: "Exam not found" }, { status: 404 });
    }

    const assignment = await prisma.examAssignment.create({
      data: {
        examId,
        rollNumberStart,
        rollNumberEnd,
        label: label || null,
      },
      include: { exam: true },
    });

    logger.info("Exam assignment created", {
      assignmentId: assignment.id,
      examId,
      rollNumberStart,
      rollNumberEnd,
      createdBy: session.user.id,
    });

    return NextResponse.json(
      { message: "Exam assigned successfully!", assignment },
      { status: 201 }
    );
  } catch (error) {
    logger.error("Assignment creation error", { error: String(error) });
    return NextResponse.json({ error: "Failed to create assignment" }, { status: 500 });
  }
}

/**
 * GET /api/admin/assignments
 * Returns all exam assignments.
 */
export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const assignments = await prisma.examAssignment.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      exam: { select: { id: true, title: true, totalDuration: true } },
    },
  });

  return NextResponse.json({ assignments });
}

/**
 * DELETE /api/admin/assignments
 * Remove a specific assignment.
 */
export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { assignmentId } = await req.json();
  await prisma.examAssignment.delete({ where: { id: assignmentId } });

  logger.security("Exam assignment deleted", { assignmentId, deletedBy: session.user.id });
  return NextResponse.json({ message: "Assignment deleted" });
}
