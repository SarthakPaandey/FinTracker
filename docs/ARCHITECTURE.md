# FinTracker architecture

FinTracker is a Next.js app with a browser dashboard and API routes in the same deployment. MongoDB holds budgets, income records, and expenses. Clerk supplies the session identity. Gemini supplies optional text guidance.

```mermaid
flowchart LR
    U[Browser dashboard] -->|same-origin JSON| A[Next.js route handlers]
    C[Clerk] -->|session user ID| A
    A -->|Mongoose| D[(MongoDB)]
    D -->|records and grouped totals| A
    A -->|budget summary or recent chat| G[Gemini]
    A -->|totals and optional advice| U
    U --> R[Recharts]
```

## Records and ownership

```mermaid
erDiagram
    CLERK_ACCOUNT ||..o{ BUDGET : "owns by ownerId"
    CLERK_ACCOUNT ||..o{ INCOME : "owns by ownerId"
    BUDGET ||..o{ EXPENSE : "referenced by budgetId"
    CLERK_ACCOUNT {
        string id
    }
    BUDGET {
        ObjectId _id
        string ownerId
        string name
        string amount
    }
    INCOME {
        ObjectId _id
        string ownerId
        string name
        string amount
    }
    EXPENSE {
        ObjectId _id
        ObjectId budgetId
        number amount
        string createdAt
    }
```

Clerk accounts live outside MongoDB. The diagram shows application relationships. Each new budget and income record stores the authenticated Clerk user ID. An expense is scoped through its parent budget. Existing email-owned records can be read by the matching verified primary email while they lack an owner ID. A budget edit assigns the stable ID. Migrating legacy rows should use a verified mapping from the old account to the current Clerk user ID, especially if accounts have changed email addresses.

## Expense flow

```mermaid
sequenceDiagram
    participant UI as Dashboard
    participant API as Expense and budget routes
    participant DB as MongoDB
    UI->>API: Submit amount and budget ID
    API->>DB: Find owned budget and create expense
    DB-->>API: Expense ID
    API-->>UI: Return expense ID
    UI->>API: Refresh budget list
    API->>DB: Read owned budgets and group their expenses
    DB-->>API: Budget rows, counts and sums
    API-->>UI: Totals for cards and charts
```

The budget list uses one grouped expense aggregation. Expenses remain the source of truth for spend. Budget deletion removes related expenses and the budget in separate operations. A deployment that needs atomic multi-document deletion would need a transaction and a write policy that prevents concurrent expenses being added to a closing budget.

The advice route accepts three numeric totals and requests text. The chat route sends a bounded message and recent history. Both routes use a server-only Gemini credential and return an unavailable result if the provider is unconfigured or fails. The feature can be disabled while keeping budgets and chart totals available.

## Deployment configuration

Set `MONGODB_URI` on the server. Set `GEMINI_API_KEY` and `GEMINI_MODEL` to enable AI. Use the variable names in [the example environment](../.env.example). Rotate any provider key previously included in a deployed browser build before using the new configuration.
