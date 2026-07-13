[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://aravind-aariv-splitglass.netlify.app)\n\n# 💎 SplitGlass — Premium Glassmorphic Expense Sharing App

SplitGlass is a production-ready, highly aesthetic expense-sharing web application inspired by Splitwise. It features a modern decoupled architecture, robust client-side state caching, and a premium glassmorphic UI.

Designed with **React 19**, **Vite 8**, **TypeScript**, **Tailwind CSS v4**, **Zustand**, **React Query (v5)**, and **Supabase**, it provides an elegant dark-mode workspace complete with interactive 3D metrics cards and seamless database syncing.

---

## ✨ Core Features

*   **🔒 Premium Supabase Authentication:** Fully secure Email and Password signup/login with automatic generation of unique, searchable **ShareIDs** (e.g. `SID-A7F4K2`) for user discovery.
*   **👥 Dynamic Assemblies (Groups):** Users can spin up groups, manage membership directories, and invite members instantly using their unique ShareIDs.
*   **📊 Advanced Ledger Split Engines:** Supports multi-modal splits:
    *   **Equal Splits:** Divides expense evenly among selected group members.
    *   **Percentage Splits:** Divides costs based on custom percentage weights (with visual sum validation).
    *   **Custom Splits:** Direct, exact dollar-value split adjustments.
*   **⚡ Greedy Debt Simplification ($O(N \log N)$):** Running ledger balances are automatically routed through an optimization engine that simplifies debts, minimizing the total number of transactions required to settle accounts.
*   **🧾 Smart Receipt Attachment:** Drag-and-drop receipt uploader that uploads files directly to Supabase Public Storage Buckets, featuring animated upload progress.
*   **📈 Real-time Activity Logs:** Group activities (group creation, new member entries, expense logging, and receipt uploads) are recorded and displayed in a real-time chronological feed.
*   **🎨 High-Aesthetic 3D UI:** 
    *   Sleek glassmorphic panels (`backdrop-filter: blur(20px)`) with glowing ambient layout rings.
    *   Cursor-reactive **3D Tilt Cards** powered by Framer Motion.
    *   Slow-floating radial gradient background orbs that bring the dark-mode layout to life.

---

## 🛠 Tech Stack

*   **Frontend Core:** React 19 (Functional Components, Hooks)
*   **Build Tool:** Vite 8 + TypeScript
*   **Styling & Design:** Tailwind CSS v4 + Vanilla CSS Custom Properties
*   **Animations:** Framer Motion (for spring physics and keyframes layout)
*   **State Management:** Zustand (for synchronous UI and Session state)
*   **Data Fetching:** TanStack React Query v5 (for cache management, mutations, and optimistic UI invalidation)
*   **Backend & DB:** Supabase (PostgreSQL, Storage, Auth, Real-time REST API)
*   **Database Client:** `pg` (Node Postgres client for migrations)

---

## 📂 Project Architecture

```mermaid
graph TD
    App[src/App.tsx] --> AuthStore[src/store/useAuthStore.ts]
    App --> UIStore[src/store/useUIStore.ts]
    App --> Views[Views & Pages]
    
    Views --> Dashboard[src/components/Dashboard.tsx]
    Views --> Groups[src/components/Groups.tsx]
    Views --> Expenses[src/components/Expenses.tsx]
    Views --> Profile[src/components/Profile.tsx]
    
    Dashboard & Groups & Expenses & Profile --> QueryHooks[React Query Hooks]
    
    QueryHooks --> useGroups[src/hooks/useGroups.ts]
    QueryHooks --> useGroupDetails[src/hooks/useGroupDetails.ts]
    QueryHooks --> useActivities[src/hooks/useActivities.ts]
    QueryHooks --> useDashboardData[src/hooks/useDashboardData.ts]
    
    useGroups & useGroupDetails & useActivities & useDashboardData --> dbService[src/lib/dbService.ts]
    
    dbService --> Supabase[Supabase API Connector]
    dbService --> LocalMock[src/lib/mockDb.ts Fallback]
```

---

## 🔒 Row Level Security (RLS) & Database Integrity

SplitGlass implements strict **Row Level Security (RLS)** on all PostgreSQL tables. To solve many-to-many lookup recursion (e.g. users querying members of groups they belong to), we utilize a `security definer` helper function that queries group memberships with database-owner privileges:

```sql
create or replace function public.is_group_member(group_id uuid, user_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.group_members gm
    where gm.group_id = is_group_member.group_id 
      and gm.user_id = is_group_member.user_id
  );
end;
$$ language plpgsql security definer;
```

This allows our RLS policies on `group_members`, `groups`, `expenses`, `expense_splits`, `settlements`, and `activities` to query membership safely without causing infinite recursion loops.

---

## 🚀 Getting Started

### 1. Prerequisites
Ensure you have **Node.js** (v18+) and **npm** installed.

### 2. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 3. Environment Variables
Create a `.env` file in the root directory:
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anonymous-key
```
*Note: If these variables are not supplied, SplitGlass automatically boots into **Demo Mode** using an in-memory `localStorage` mock database, letting you preview the UI with populated test data instantly.*

### 4. Database Schema Setup
1. Log into your [Supabase Console](https://supabase.com/).
2. Select your project and navigate to the **SQL Editor**.
3. Copy the contents of [`supabase_schema.sql`](file:///c:/Users/aravi/OneDrive/Desktop/app/supabase_schema.sql), paste them into the editor, and click **Run**.
4. Create a **Storage Bucket** named `receipts` and set its privacy to **Public** to enable receipt attachments.

### 5. Running Locally
Start the local development server:
```bash
npm run dev
```
Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 📦 Deployment

### Netlify Deployment
SplitGlass compiles into a static single-page application.
1. Build the production package:
   ```bash
   npm run build
   ```
2. Deploy the `dist` output folder to Netlify:
   ```bash
   npx netlify deploy --dir=dist --prod
   ```

---

## 📄 License
This project is open-source and available under the [MIT License](LICENSE).
