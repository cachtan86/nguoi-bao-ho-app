-- Room codes are 12 random letters/digits since 30/11 (older 5-digit codes still valid).
alter table public.push_subs drop constraint if exists push_subs_room_check;
alter table public.push_subs add constraint push_subs_room_check check (room ~ '^[a-z0-9]{4,16}$');
