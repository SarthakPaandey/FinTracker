import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import { accountRoute } from "@/utils/account";
import dbConnect from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";

export const GET = accountRoute(async (_request, { params }, { owner }) => {
  if (!isObjectIdOrHexString(params.id)) {
    return NextResponse.json({ error: "Invalid budget ID" }, { status: 400 });
  }
  await dbConnect();
  const budget = await Budgets.findOne({ _id: params.id, ...owner }).select("_id").lean();
  if (!budget) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

  const expenses = await Expenses.find({ budgetId: budget._id }).sort({ _id: -1 }).lean();
  return NextResponse.json(expenses.map(expense => ({ ...expense, id: String(expense._id) })));
});
