import { NextResponse } from "next/server";
import { isObjectIdOrHexString } from "mongoose";
import { accountRoute } from "@/utils/account";
import dbConnect from "@/utils/dbConfig";
import { Incomes } from "@/utils/schema";

export const GET = accountRoute(async (_request, _context, { owner }) => {
  await dbConnect();
  const incomes = await Incomes.find(owner).lean();
  return NextResponse.json(incomes.map(income => ({
    ...income,
    id: String(income._id),
    totalAmount: parseFloat(income.amount) || 0,
  })));
});

export const POST = accountRoute(async (request, _context, { userId }) => {
  const { name, amount, icon } = await request.json();
  await dbConnect();
  const income = await Incomes.create({ name, amount, icon, ownerId: userId });
  return NextResponse.json({ id: income._id });
});

export const DELETE = accountRoute(async (request, _context, { owner }) => {
  const id = request.nextUrl.searchParams.get("incomeId");
  if (!isObjectIdOrHexString(id)) {
    return NextResponse.json({ error: "Invalid income ID" }, { status: 400 });
  }
  await dbConnect();
  const result = await Incomes.deleteOne({ _id: id, ...owner });
  if (!result.deletedCount) return NextResponse.json({ error: "Income not found" }, { status: 404 });
  return NextResponse.json({ success: true });
});
