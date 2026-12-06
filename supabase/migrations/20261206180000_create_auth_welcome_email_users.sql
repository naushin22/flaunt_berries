create table if not exists public.auth_welcome_email_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.auth_welcome_email_users enable row level security;

insert into public.auth_welcome_email_users (user_id)
select id
from auth.users
on conflict (user_id) do nothing;
