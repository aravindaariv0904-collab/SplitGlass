-- ====================================================================
-- SPLITGLASS DATABASE SCHEMA & ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
-- Copy and run this script in your Supabase SQL Editor.
-- Make sure to create a Storage Bucket named 'receipts' under Storage in your Supabase console!
-- ====================================================================

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- Clean up existing tables and triggers if any (useful for testing/resets)
drop trigger if exists on_auth_user_created on auth.users cascade;

drop function if exists public.handle_new_user() cascade;
drop function if exists public.handle_new_group() cascade;
drop function if exists public.handle_new_member() cascade;
drop function if exists public.handle_new_expense() cascade;
drop function if exists public.is_group_member(uuid, uuid) cascade;

drop table if exists public.activities cascade;
drop table if exists public.settlements cascade;
drop table if exists public.expense_splits cascade;
drop table if exists public.expenses cascade;
drop table if exists public.group_members cascade;
drop table if exists public.groups cascade;
drop table if exists public.users cascade;

-- ==========================================
-- 1. USERS TABLE
-- ==========================================
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null unique,
  share_id text not null unique,
  created_at timestamptz default now() not null
);

-- Index for fast share_id lookup and lookup querying
create index idx_users_share_id on public.users(share_id);

-- Enable Row Level Security (RLS)
alter table public.users enable row level security;

-- ==========================================
-- 2. GROUPS TABLE
-- ==========================================
create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  share_id text unique,
  owner_id uuid references public.users(id) on delete set null,
  created_at timestamptz default now() not null
);

-- Enable RLS
alter table public.groups enable row level security;

-- ==========================================
-- 3. GROUP MEMBERS TABLE
-- ==========================================
create table public.group_members (
  group_id uuid references public.groups(id) on delete cascade,
  user_id uuid references public.users(id) on delete cascade,
  joined_at timestamptz default now() not null,
  primary key (group_id, user_id)
);

-- Enable RLS
alter table public.group_members enable row level security;

-- ==========================================
-- 4. EXPENSES TABLE
-- ==========================================
create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade not null,
  title text not null,
  description text,
  amount numeric(12, 2) not null check (amount > 0),
  paid_by uuid references public.users(id) on delete cascade not null,
  split_type text not null check (split_type in ('equal', 'percentage', 'custom')),
  receipt_url text,
  created_at timestamptz default now() not null
);

-- Enable RLS
alter table public.expenses enable row level security;

-- ==========================================
-- 5. EXPENSE SPLITS TABLE
-- ==========================================
create table public.expense_splits (
  id uuid primary key default gen_random_uuid(),
  expense_id uuid references public.expenses(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  amount numeric(12, 2) not null check (amount >= 0),
  percentage numeric(5, 2) check (percentage >= 0 and percentage <= 100),
  created_at timestamptz default now() not null,
  unique (expense_id, user_id)
);

-- Enable RLS
alter table public.expense_splits enable row level security;

-- ==========================================
-- 6. SETTLEMENTS TABLE
-- ==========================================
create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade not null,
  payer_id uuid references public.users(id) on delete cascade not null,
  payee_id uuid references public.users(id) on delete cascade not null,
  amount numeric(12, 2) not null check (amount > 0),
  created_at timestamptz default now() not null,
  check (payer_id <> payee_id)
);

-- Enable RLS
alter table public.settlements enable row level security;

-- ==========================================
-- 7. ACTIVITIES TABLE
-- ==========================================
create table public.activities (
  id uuid primary key default gen_random_uuid(),
  group_id uuid references public.groups(id) on delete cascade not null,
  user_id uuid references public.users(id) on delete cascade not null,
  type text not null check (type in ('group_created', 'user_joined', 'expense_added', 'receipt_uploaded')),
  metadata jsonb default '{}'::jsonb not null,
  created_at timestamptz default now() not null
);

-- Enable RLS
alter table public.activities enable row level security;


-- ==========================================
-- POSTGRESQL TRIGGERS FOR DATA INTEGRITY & AUTOMATION
-- ==========================================

-- Trigger: Automatically create a public.users row upon auth.users signup
create or replace function public.handle_new_user()
returns trigger as $$
declare
  new_share_id text;
  is_unique boolean := false;
begin
  while not is_unique loop
    -- Generate a unique ShareID, e.g., 'SID-A7F4K2'
    new_share_id := 'SID-' || upper(substring(md5(random()::text) from 1 for 6));
    select not exists(select 1 from public.users where share_id = new_share_id) into is_unique;
  end loop;

  insert into public.users (id, name, email, share_id)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', 'User'),
    new.email,
    new_share_id
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();


-- Trigger: Add group creator as member, and insert "group_created" activity
create or replace function public.handle_new_group()
returns trigger as $$
begin
  -- Automatically add the creator (owner) as a group member
  insert into public.group_members (group_id, user_id)
  values (new.id, new.owner_id);
  
  -- Log activity
  insert into public.activities (group_id, user_id, type, metadata)
  values (
    new.id, 
    new.owner_id, 
    'group_created', 
    jsonb_build_object('group_name', new.name)
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_group_created
  after insert on public.groups
  for each row execute procedure public.handle_new_group();


-- Trigger: Log activity when a new user joins a group
create or replace function public.handle_new_member()
returns trigger as $$
begin
  insert into public.activities (group_id, user_id, type, metadata)
  values (
    new.group_id,
    new.user_id,
    'user_joined',
    jsonb_build_object('user_name', (select name from public.users where id = new.user_id))
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_member_joined
  after insert on public.group_members
  for each row execute procedure public.handle_new_member();


-- Trigger: Log activity when an expense is added
create or replace function public.handle_new_expense()
returns trigger as $$
begin
  -- Log expense added activity
  insert into public.activities (group_id, user_id, type, metadata)
  values (
    new.group_id,
    new.paid_by,
    'expense_added',
    jsonb_build_object(
      'expense_id', new.id,
      'expense_title', new.title,
      'amount', new.amount
    )
  );

  -- Log receipt upload activity if receipt url is attached
  if new.receipt_url is not null and new.receipt_url <> '' then
    insert into public.activities (group_id, user_id, type, metadata)
    values (
      new.group_id,
      new.paid_by,
      'receipt_uploaded',
      jsonb_build_object(
        'expense_id', new.id,
        'expense_title', new.title,
        'receipt_url', new.receipt_url
      )
    );
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_expense_created
  after insert on public.expenses
  for each row execute procedure public.handle_new_expense();


-- ==========================================
-- ROW LEVEL SECURITY POLICIES
-- ==========================================

-- A. USERS POLICIES
create policy "Users can view all other users" on public.users
  for select using (auth.role() = 'authenticated');

create policy "Users can edit their own profile" on public.users
  for update using (auth.uid() = id);

-- B. GROUPS POLICIES
create policy "Members or owners can view their groups" on public.groups
  for select using (
    owner_id = auth.uid() or
    public.is_group_member(id, auth.uid())
  );

create policy "Authenticated users can create groups" on public.groups
  for insert with check (
    auth.role() = 'authenticated' and owner_id = auth.uid()
  );

create policy "Only owners can update groups" on public.groups
  for update using (
    owner_id = auth.uid()
  );

create policy "Only owners can delete groups" on public.groups
  for delete using (
    owner_id = auth.uid()
  );

-- Helper function to check group membership without RLS recursion
create or replace function public.is_group_member(group_id uuid, user_id uuid)
returns boolean as $$
begin
  return exists (
    select 1 from public.group_members gm
    where gm.group_id = is_group_member.group_id and gm.user_id = is_group_member.user_id
  );
end;
$$ language plpgsql security definer;

-- C. GROUP MEMBERS POLICIES
create policy "Members can view membership details" on public.group_members
  for select using (
    public.is_group_member(group_id, auth.uid())
  );

create policy "Members can add others to groups" on public.group_members
  for insert with check (
    public.is_group_member(group_id, auth.uid()) or
    not exists (
      select 1 from public.group_members gm
      where gm.group_id = group_id
    )
  );

create policy "Members can remove themselves or others" on public.group_members
  for delete using (
    public.is_group_member(group_id, auth.uid())
  );

-- D. EXPENSES POLICIES
create policy "Members can view group expenses" on public.expenses
  for select using (
    public.is_group_member(group_id, auth.uid())
  );

create policy "Members can create group expenses" on public.expenses
  for insert with check (
    public.is_group_member(group_id, auth.uid()) and auth.uid() = paid_by
  );

create policy "Members can update group expenses" on public.expenses
  for update using (
    public.is_group_member(group_id, auth.uid())
  );

create policy "Members can delete group expenses" on public.expenses
  for delete using (
    public.is_group_member(group_id, auth.uid())
  );

-- E. EXPENSE SPLITS POLICIES
create policy "Members can view splits" on public.expense_splits
  for select using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_group_member(e.group_id, auth.uid())
    )
  );

create policy "Members can create splits" on public.expense_splits
  for insert with check (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_group_member(e.group_id, auth.uid())
    )
  );

create policy "Members can delete splits" on public.expense_splits
  for delete using (
    exists (
      select 1 from public.expenses e
      where e.id = expense_id and public.is_group_member(e.group_id, auth.uid())
    )
  );

-- F. SETTLEMENTS POLICIES
create policy "Members can view group settlements" on public.settlements
  for select using (
    public.is_group_member(group_id, auth.uid())
  );

create policy "Members can create settlements" on public.settlements
  for insert with check (
    public.is_group_member(group_id, auth.uid()) and (auth.uid() = payer_id or auth.uid() = payee_id)
  );

-- G. ACTIVITIES POLICIES
create policy "Members can view group activity feed" on public.activities
  for select using (
    public.is_group_member(group_id, auth.uid())
  );
