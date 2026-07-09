import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { title, totalDuration, maxViolationsAllowed, questions } = await req.json();

    if (!title || !totalDuration || !questions?.length) {
      return NextResponse.json(
        { error: "Title, duration, and at least one question are required." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.create({
      data: {
        title,
        totalDuration: parseInt(totalDuration),
        maxViolationsAllowed: parseInt(maxViolationsAllowed) || 3,
        isPublished: true,
        questions: {
          create: questions.map((q: {
            questionText: string;
            choiceA: string;
            choiceB: string;
            choiceC: string;
            choiceD: string;
            correctChoice: string;
          }) => ({
            questionText: q.questionText,
            choiceA: q.choiceA,
            choiceB: q.choiceB,
            choiceC: q.choiceC,
            choiceD: q.choiceD,
            correctChoice: q.correctChoice.toUpperCase(),
          })),
        },
      },
      include: { questions: true },
    });

    logger.info("New exam created", {
      examId: exam.id,
      title: exam.title,
      createdBy: session.user.id,
    });

    return NextResponse.json({ message: "Exam created successfully!", exam }, { status: 201 });
  } catch (error) {
    logger.error("Exam creation error", { error: String(error) });
    return NextResponse.json({ error: "Failed to create exam" }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || !["ADMIN", "EXAMINER"].includes(session.user.role)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const whereClause: any = {};

  if (q) {
    whereClause.title = { contains: q }; // Case-insensitive in Prisma implicitly depending on DB, but SQLite might be case-sensitive. We'll leave it as contains.
  }

  if (startDate || endDate) {
    whereClause.createdAt = {};
    if (startDate) {
      whereClause.createdAt.gte = new Date(startDate);
    }
    if (endDate) {
      // Add 1 day to include the entire end date
      const end = new Date(endDate);
      end.setUTCDate(end.getUTCDate() + 1);
      whereClause.createdAt.lt = end;
    }
  }

  const exams = await prisma.exam.findMany({
    where: Object.keys(whereClause).length > 0 ? whereClause : undefined,
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { sessions: true, questions: true } },
    },
  });

  return NextResponse.json({ exams });
}

export async function DELETE(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { examId } = await req.json();
  await prisma.exam.delete({ where: { id: examId } });

  logger.security("Exam deleted", { examId, deletedBy: session.user.id });
  return NextResponse.json({ message: "Exam deleted" });
}
