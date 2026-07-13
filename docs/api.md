# API Reference

This document covers SQL database schemas and local service structures inside SplitGlass.

---

## 1. Supabase Database Schema

The database uses PostgreSQL mapping user accounts, expense categories, transactions, settlements, and activity logs.

### Users Table
- `id` (uuid, primary key)
- `name` (text, required)
- `email` (text, unique)
- `share_id` (text, unique)
- `avatar_url` (text)

### Groups Table
- `id` (uuid, primary key)
- `name` (text)
- `description` (text)
- `avatar_url` (text)

---

## 2. Row Level Security Policies (RLS)

All tables enforce strict PostgreSQL RLS:
- **`is_group_member`**: A helper function using `security definer` is called to verify if a user has access rights for a specific group before allowing data reads:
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
- **Read policy**: Allowed only if `is_group_member(group_id, auth.uid())` returns true.
