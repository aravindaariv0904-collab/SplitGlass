# Frequently Asked Questions

### 1. Can I try the app without a Supabase setup?
Yes! If the database environment variables are missing, SplitGlass automatically defaults to Demo Mode, seeding the dashboard with sample users and groups (such as 'Alex Morgan' and 'Goa Trip 2026'). Any edits or new expenses are saved to your browser's local storage.

### 2. How does SplitGlass simplify group debts?
When group expenses are loaded, the settlement module resolves balances using a greedy minimization algorithm. If User A owes User B $10, and User B owes User C $10, it simplifies the debt so User A pays User C $10 directly, reducing transaction friction.

### 3. What formats are supported for receipt attachments?
The uploader accepts standard image files (`.jpg`, `.jpeg`, `.png`) and document formats (`.pdf`) up to 5MB, saving them inside the Supabase Storage Bucket.
