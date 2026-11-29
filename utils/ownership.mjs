export function ownedRecords(userId, profile) {
  if (!userId) throw new Error("A signed-in user is required");

  const owner = { ownerId: userId };
  const primaryEmail = profile?.id === userId
    ? profile.emailAddresses.find(address => address.id === profile.primaryEmailAddressId)
    : undefined;
  if (primaryEmail?.verification?.status !== "verified" || !primaryEmail.emailAddress) {
    return owner;
  }

  // Existing records without an ownerId use the account's verified primary email.
  return {
    $or: [owner, { ownerId: { $exists: false }, createdBy: primaryEmail.emailAddress }],
  };
}
