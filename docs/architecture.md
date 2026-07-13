# System Architecture & Mock Database Fallback

This document details the client-side database fallback architecture, data schemas, and ledger calculations of SplitGlass.

## Architecture & Data Flows

SplitGlass is built to work seamlessly offline or in sandbox guest demo sessions by maintaining a unified abstraction layer over storage engines:

```mermaid
graph TD
    Client[React App] --> DBService[dbService Abstraction]
    DBService --> Check{Supabase configured?}
    Check -->|Yes| Supabase[Supabase Cloud API]
    Check -->|No / Offline| MockDB[Local Storage mockDb]
```

### 1. Unified Service Interface (`src/lib/dbService.ts`)
The application accesses data exclusively through the `dbService` API. It asserts if Supabase is initialized. If credentials are missing, it diverts database reads/writes to `mockDb.ts`, storing data in browser `localStorage`.

### 2. Greedy Debt Simplification Algorithm (`src/lib/calculations.ts`)
Running balances between group members form a complex network of multi-directional transactions. To simplify settlements:
1. Calculates net cash balances (credit/debit) for every group member.
2. Divides members into two lists: debtors and creditors.
3. Iteratively settles the largest debtor with the largest creditor using a greedy $O(N \log N)$ algorithm, minimizing total settlement transaction steps.
