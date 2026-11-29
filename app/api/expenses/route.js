import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import { accountRoute } from "@/utils/account";
import dbConnect from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";

export const GET = accountRoute(async (_request, _context, { owner }) => {
  await dbConnect();
  const budgets = await Budgets.find(owner).select("_id name").lean();
  const names = new Map(budgets.map(budget => [String(budget._id), budget.name]));
  const expenses = await Expenses.find({ budgetId: { $in: budgets.map(budget => budget._id) } })
    .sort({ _id: -1 })
    .lean();

  return NextResponse.json(expenses.map(expense => ({
    id: String(expense._id),
    name: expense.name,
    amount: expense.amount,
    createdAt: expense.createdAt,
    budgetName: names.get(String(expense.budgetId)) ?? "Unknown",
  })));
});

export const POST = accountRoute(async (request, _context, { owner }) => {
  const { name, amount, budgetId, createdAt } = await request.json();
  if (!isObjectIdOrHexString(budgetId)) {
    return NextResponse.json({ error: "Invalid budget ID" }, { status: 400 });
  }
  await dbConnect();
  const budget = await Budgets.findOne({ _id: budgetId, ...owner }).select("_id").lean();
  if (!budget) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

  const expense = await Expenses.create({ name, amount, budgetId: budget._id, createdAt });
  return NextResponse.json({ id: expense._id });
});

export const DELETE = accountRoute(async (request, _context, { owner }) => {
  const id = request.nextUrl.searchParams.get("expenseId");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
  }
  await dbConnect();
  const ids = await Budgets.distinct("_id", owner);
  const result = await Expenses.deleteOne({ _id: id, budgetId: { $in: ids } });
  if (!result.deletedCount) return NextResponse.json({ error: "Expense not found" }, { status: 404 });
  return NextResponse.json({ success: true });
});
