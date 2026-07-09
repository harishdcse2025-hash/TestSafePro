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

    // Auto-save logic
    await prisma.examSession.update({
      where: { id: examSessionId },
      data: {
        answers: JSON.stringify(answers),
        // If status was PENDING, update to ACTIVE and set startedAt
        ...(examSession.status === "PENDING" ? { status: "ACTIVE", startedAt: new Date() } : {})
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Heartbeat error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
