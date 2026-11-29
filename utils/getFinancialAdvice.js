export default async function getFinancialAdvice(totalBudget, totalIncome, totalSpend) {
  const response = await fetch("/api/assistant/advice", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ totalBudget, totalIncome, totalSpend }),
  });
  if (!response.ok) throw new Error("Financial advice is currently unavailable");
  const { advice } = await response.json();
  return advice;
}
