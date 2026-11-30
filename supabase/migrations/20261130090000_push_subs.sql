-- Web Push subscriptions: one row per device (browser) that turned notifications on in a room.
-- Only the `push` Edge Function (service role) reads/writes it; RLS on with no policies blocks the browser keys.
create table if not exists public.push_subs (
  endpoint   text primary key,
  room       text not null check (room ~ '^[0-9]{4,6}$'),
  role       text not null check (role in ('me', 'lan')),
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_subs_room_role on public.push_subs (room, role);
alter table public.push_subs enable row level security;
revoke all on public.push_subs from anon, authenticated;
-- This project does not grant new tables to service_role by default; the push function needs it.
grant select, insert, update, delete on public.push_subs to service_role;
