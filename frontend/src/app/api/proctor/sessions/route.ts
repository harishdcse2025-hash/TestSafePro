import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);

  if (!session?.user || (session.user.role !== "ADMIN" && session.user.role !== "EXAMINER")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const activeSessions = await prisma.examSession.findMany({
      where: {
        status: { in: ["ACTIVE", "PENDING"] }
      },
      include: {
        candidate: { select: { name: true, email: true } },
        exam: { select: { title: true, maxViolationsAllowed: true } },
        violations: { orderBy: { timestamp: "desc" } }
      },
      orderBy: { startedAt: "desc" }
    });

    return NextResponse.json(activeSessions);
  } catch (error) {
    console.error("Failed to fetch sessions", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
