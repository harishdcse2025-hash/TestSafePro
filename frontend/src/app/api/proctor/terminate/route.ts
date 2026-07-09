import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "EXAMINER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { examSessionId } = await req.json();

    const updatedSession = await prisma.examSession.update({
      where: { id: examSessionId },
      data: { status: "FORCE_TERMINATED", submittedAt: new Date() }
    });

    return NextResponse.json({ success: true, session: updatedSession });
  } catch (error) {
    console.error("Failed to terminate session", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
