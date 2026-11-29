import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { generateGeminiText } from "@/utils/gemini";

export async function POST(request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Sign in to get advice" }, { status: 401 });

  const summary = await request.json().catch(() => null);
  if (!summary || ![summary.totalBudget, summary.totalIncome, summary.totalSpend].every(Number.isFinite)) {
    return NextResponse.json({ error: "Valid summary totals are required" }, { status: 400 });
  }

  const { totalBudget, totalIncome, totalSpend } = summary;
  try {
    const advice = await generateGeminiText(
      `Summarize budgeting observations in two sentences using these user-provided totals in INR. Budget: ${totalBudget}. Income: ${totalIncome}. Spending: ${totalSpend}. Give general budgeting guidance and avoid making up amounts.`,
    );
    if (advice) return NextResponse.json({ advice });
  } catch (error) {
    console.error("Advice generation failed:", error.name);
  }
  return NextResponse.json({ error: "Financial advice is currently unavailable" }, { status: 503 });
}
