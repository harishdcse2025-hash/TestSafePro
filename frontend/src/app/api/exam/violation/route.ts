import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { examSessionId, type, description } = await req.json();

    const examSession = await prisma.examSession.findUnique({
      where: { id: examSessionId },
      include: { exam: true }
    });

    if (!examSession) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (examSession.candidateId !== session.user.id) {
      return NextResponse.json({ error: "Session belongs to another user" }, { status: 403 });
    }

    if (examSession.status !== "ACTIVE" && examSession.status !== "PENDING") {
      return NextResponse.json({ error: "Exam is already submitted or terminated" }, { status: 400 });
    }

    // Log the violation
    await prisma.violationLog.create({
      data: {
        examSessionId,
        type,
        description
      }
    });

    // Check violation count
    const violationCount = await prisma.violationLog.count({
      where: { examSessionId }
    });

    if (violationCount >= examSession.exam.maxViolationsAllowed) {
      // Auto-fail
      const updatedSession = await prisma.examSession.update({
        where: { id: examSessionId },
        data: { status: "FORCE_TERMINATED", submittedAt: new Date() }
      });
      return NextResponse.json({ success: true, status: "FORCE_TERMINATED", session: updatedSession });
    }

    return NextResponse.json({ success: true, status: "ACTIVE" });
  } catch (error) {
    console.error("Violation logging error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
