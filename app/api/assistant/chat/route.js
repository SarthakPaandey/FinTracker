import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateGeminiText } from "@/utils/gemini";

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Sign in to use chat" }, { status: 401 });

  const body = await request.json().catch(() => null);
  const message = typeof body?.message === "string" ? body.message.trim() : "";
  if (!message || message.length > 4000) {
    return NextResponse.json({ error: "Message must contain 1–4000 characters" }, { status: 400 });
  }

  const history = Array.isArray(body.history) ? body.history.slice(-5) : [];
  const context = history
    .filter(turn => (turn?.role === "user" || turn?.role === "assistant") && typeof turn.content === "string")
    .map(turn => ({ role: turn.role, content: turn.content.slice(0, 4000) }));
  const prompt = [
    "Give clear general budgeting and financial literacy information.",
    "Use the supplied context to answer. Ask for clarification when details are missing.",
    JSON.stringify({ history: context, message }),
  ].join("\n");

  try {
    const text = await generateGeminiText(prompt);
    if (text) return NextResponse.json({ response: text, success: true });
  } catch (error) {
    console.error("Chat generation failed:", error.name);
  }
  return NextResponse.json({ error: "The assistant is currently unavailable" }, { status: 503 });
}

export async function GET() {
  const configured = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_MODEL);
  return NextResponse.json({
    message: "AI Assistant Chat API",
    status: configured ? "configured" : "unavailable",
  }, { status: configured ? 200 : 503 });
}
