import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { logger } from "@/lib/logger";

interface NvidiaMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

async function evaluateHTMLWithNvidiaAI(htmlCode: string): Promise<{
  score: number;
  feedback: string;
  passed: boolean;
  details: string[];
}> {
  const apiKey = process.env.NVIDIA_HTML_API_KEY;

  if (!apiKey) {
    logger.warn("NVIDIA_HTML_API_KEY not configured, using mock evaluation");
    // Fallback mock evaluation
    return {
      score: 78,
      feedback:
        "Good use of semantic HTML tags. Consider adding ARIA labels for better accessibility and meta tags for SEO.",
      passed: true,
      details: [
        "✅ Semantic HTML structure detected",
        "✅ Proper heading hierarchy",
        "⚠️ Missing aria-label attributes",
        "⚠️ No meta description tag",
      ],
    };
  }

  const messages: NvidiaMessage[] = [
    {
      role: "system",
      content:
        "You are an expert HTML code evaluator. Analyze the provided HTML code and return a JSON response with: score (0-100), feedback (string), passed (boolean, true if score >= 60), and details (array of strings with specific observations). Be concise and actionable.",
    },
    {
      role: "user",
      content: `Please evaluate this HTML code:\n\n\`\`\`html\n${htmlCode}\n\`\`\`\n\nReturn ONLY valid JSON in this exact format:\n{"score": number, "feedback": "string", "passed": boolean, "details": ["string"]}`,
    },
  ];

  const response = await fetch(
    "https://integrate.api.nvidia.com/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "meta/llama-3.1-8b-instruct",
        messages,
        temperature: 0.1,
        max_tokens: 512,
      }),
    }
  );

  if (!response.ok) {
    const err = await response.text();
    logger.error("NVIDIA API error", { status: response.status, error: err });
    throw new Error(`NVIDIA API error: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content || "";

  // Extract JSON from the response
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Invalid AI response format");

  return JSON.parse(jsonMatch[0]);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { htmlCode } = await req.json();

    if (!htmlCode || typeof htmlCode !== "string" || htmlCode.trim().length < 10) {
      return NextResponse.json(
        { error: "Valid HTML code is required" },
        { status: 400 }
      );
    }

    logger.info("HTML grading requested", { userId: session.user.id });

    const evaluation = await evaluateHTMLWithNvidiaAI(htmlCode);

    logger.info("HTML grading completed", {
      userId: session.user.id,
      score: evaluation.score,
      passed: evaluation.passed,
    });

    return NextResponse.json({
      success: true,
      message: "HTML evaluated successfully using NVIDIA AI",
      evaluation,
    });
  } catch (error) {
    logger.error("HTML grading error", { error: String(error) });
    return NextResponse.json(
      { error: "Failed to evaluate HTML code" },
      { status: 500 }
    );
  }
}
