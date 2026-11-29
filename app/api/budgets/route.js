import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import { accountRoute } from "@/utils/account";
import { deleteOwnedBudget } from "@/utils/budgets";
import dbConnect from "@/utils/dbConfig";
import { Budgets, Expenses } from "@/utils/schema";

export const GET = accountRoute(async (_request, _context, { owner }) => {
  await dbConnect();
  const budgets = await Budgets.find(owner).sort({ _id: -1 }).lean();
  const totals = await Expenses.aggregate([
    { $match: { budgetId: { $in: budgets.map(budget => budget._id) } } },
    { $group: { _id: "$budgetId", totalSpend: { $sum: "$amount" }, totalItem: { $sum: 1 } } },
  ]);
  const totalsByBudget = new Map(totals.map(row => [String(row._id), row]));

  return NextResponse.json(budgets.map(budget => {
    const id = String(budget._id);
    const total = totalsByBudget.get(id);
    return { ...budget, id, totalSpend: total?.totalSpend ?? 0, totalItem: total?.totalItem ?? 0 };
  }));
});

export const POST = accountRoute(async (request, _context, { userId }) => {
  const { name, amount, icon } = await request.json();
  await dbConnect();
  const budget = await Budgets.create({ name, amount, icon, ownerId: userId });
  return NextResponse.json({ id: budget._id });
});

export const PUT = accountRoute(async (request, _context, { userId, owner }) => {
  const { id, name, amount, icon } = await request.json();
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid budget ID" }, { status: 400 });
  }

  await dbConnect();
  const budget = await Budgets.findOneAndUpdate(
    { _id: id, ...owner },
    { name, amount, icon, ownerId: userId },
    { new: true, runValidators: true },
  );
  if (!budget) return NextResponse.json({ error: "Budget not found" }, { status: 404 });
  return NextResponse.json({ success: true, budget });
});

export const DELETE = accountRoute((request, _context, { owner }) =>
  deleteOwnedBudget(request.nextUrl.searchParams.get("budgetId"), owner)
);
