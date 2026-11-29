import { auth, currentUser } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { ownedRecords } from "./ownership.mjs";

export function accountRoute(handler) {
  return async (request, context) => {
    try {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ error: "Sign in to access your records" }, { status: 401 });
      }
      const owner = ownedRecords(userId, await currentUser());
      return await handler(request, context, { userId, owner });
    } catch (error) {
      console.error("Finance request failed:", error.name);
      return NextResponse.json({ error: "Could not complete the request" }, { status: 500 });
    }
  };
}
