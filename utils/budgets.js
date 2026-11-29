import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import dbConnect from "./dbConfig";
import { Budgets, Expenses } from "./schema";

export async function deleteOwnedBudget(id, owner) {
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid budget ID" }, { status: 400 });
  }
  await dbConnect();
  const budget = await Budgets.findOne({ _id: id, ...owner }).select("_id").lean();
  if (!budget) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

  await Expenses.deleteMany({ budgetId: budget._id });
  await Budgets.deleteOne({ _id: budget._id, ...owner });
  return NextResponse.json({ success: true });
}
