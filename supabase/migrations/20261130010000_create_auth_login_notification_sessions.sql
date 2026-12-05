create table if not exists public.auth_login_notification_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.auth_login_notification_sessions enable row level security;
