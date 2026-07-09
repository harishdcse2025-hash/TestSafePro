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
    const { examSessionId, answers } = await req.json();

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

    const now = new Date();
    
    // Server-Driven Expiration check
    if (examSession.startedAt) {
      const elapsedMilliseconds = now.getTime() - examSession.startedAt.getTime();
      const elapsedMinutes = elapsedMilliseconds / 60000;
      
      // Add a 30 second (0.5 minute) grace period
      if (elapsedMinutes > examSession.exam.totalDuration + 0.5) {
        // Automatically reject
        await prisma.examSession.update({
          where: { id: examSessionId },
          data: { status: "FORCE_TERMINATED", submittedAt: now }
        });
        return NextResponse.json({ error: "Time limit exceeded. Submission rejected." }, { status: 400 });
      }
    }

    const updatedSession = await prisma.examSession.update({
      where: { id: examSessionId },
      data: {
        answers: JSON.stringify(answers),
        status: "SUBMITTED",
        submittedAt: now
      }
    });

    return NextResponse.json({ success: true, session: updatedSession });
  } catch (error) {
    console.error("Submit error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
