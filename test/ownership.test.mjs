import assert from "node:assert/strict";
import test from "node:test";
import { ownedRecords } from "../utils/ownership.mjs";

function profile(id, status) {
  return {
    id,
    primaryEmailAddressId: "primary",
    emailAddresses: [
      { id: "secondary", emailAddress: "secondary@example.com", verification: { status: "verified" } },
      { id: "primary", emailAddress: "owner@example.com", verification: { status } },
    ],
  };
}

test("uses the Clerk ID for new records and scopes old records to a verified primary email", () => {
  assert.deepEqual(ownedRecords("user_a", profile("user_a", "verified")), {
    $or: [
      { ownerId: "user_a" },
      { ownerId: { $exists: false }, createdBy: "owner@example.com" },
    ],
  });
});

test("does not trust an unverified email or a profile for another account", () => {
  assert.deepEqual(ownedRecords("user_a", profile("user_a", "unverified")), { ownerId: "user_a" });
  assert.deepEqual(ownedRecords("user_a", profile("user_b", "verified")), { ownerId: "user_a" });
});

test("a missing profile still allows ID-only ownership, and a missing session fails closed", () => {
  assert.deepEqual(ownedRecords("user_a", null), { ownerId: "user_a" });
  assert.throws(() => ownedRecords(null, null), /signed-in user/);
});
