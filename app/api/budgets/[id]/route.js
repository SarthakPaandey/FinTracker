import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import { accountRoute } from "@/utils/account";
import { deleteOwnedBudget } from "@/utils/budgets";
import dbConnect from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";

export const GET = accountRoute(async (_request, { params }, { owner }) => {
  if (!isObjectIdOrHexString(params.id)) {
    return NextResponse.json({ error: "Invalid budget ID" }, { status: 400 });
  }
  await dbConnect();
  const budget = await Budgets.findOne({ _id: params.id, ...owner }).lean();
  if (!budget) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

  const expenses = await Expenses.find({ budgetId: budget._id }).lean();
  return NextResponse.json({
    ...budget,
    id: String(budget._id),
    totalSpend: expenses.reduce((sum, expense) => sum + (expense.amount || 0), 0),
    totalItem: expenses.length,
  });
});

export const DELETE = accountRoute((_request, { params }, { owner }) =>
  deleteOwnedBudget(params.id, owner)
);
