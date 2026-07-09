import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcrypt";
import { logger } from "@/lib/logger";

export async function POST(req: Request) {
  try {
    const { name, email, password, role, rollNumber } = await req.json();

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    // Check roll number uniqueness if provided
    if (rollNumber) {
      const existingRoll = await prisma.user.findUnique({ where: { rollNumber } });
      if (existingRoll) {
        return NextResponse.json({ error: "Roll number already registered" }, { status: 409 });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const validRole = role === "EXAMINER" ? "EXAMINER" : "CANDIDATE";

    const user = await prisma.user.create({
      data: {
        name: name || null,
        email,
        rollNumber: rollNumber?.trim() || null,
        password: hashedPassword,
        role: validRole,
      },
    });

    logger.info("New user registered", { userId: user.id, email: user.email, role: validRole });

    return NextResponse.json(
      { message: "User registered successfully", id: user.id },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json({ error: "Failed to register user" }, { status: 500 });
  }
}
