-- Room Cambodia - Rental Room Management
-- Run this whole file once in Supabase -> SQL Editor (safe to re-run).
--
-- Roles:
--   owner  : creates and manages their own rooms, assigns renters, handles reports
--   renter : read-only view of the room assigned to them (price, utility rates) + can report problems
--   admin  : manages everything  (make the first admin with the SQL at the very bottom)

create extension if not exists "pgcrypto";

-- ───────────── Profiles (one row per user, holds the role) ─────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'renter' check (role in ('owner','renter','admin')),
  payment_bank text,
  payment_account_name text,
  payment_account_number text,
  payment_qr_text text,
  payment_qr_image text,
  created_at timestamptz not null default now()
);

alter table public.profiles add column if not exists payment_bank text;
alter table public.profiles add column if not exists payment_account_name text;
alter table public.profiles add column if not exists payment_account_number text;
alter table public.profiles add column if not exists payment_qr_text text;
alter table public.profiles add column if not exists payment_qr_image text;

-- new sign-ups: role comes from the sign-up form, but only owner/renter is accepted (never admin)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, role)
  values (new.id, new.email,
          case when new.raw_user_meta_data->>'role' = 'owner' then 'owner' else 'renter' end)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- users that already exist (from v1) become owners
insert into public.profiles (id, email, role)
select id, email, 'owner' from auth.users
on conflict (id) do nothing;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_owner()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('owner','admin'));
$$;

-- ───────────── Rooms table ─────────────
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 3000),
  city text not null default 'other',
  district text,
  address text,
  map_link text,
  room_type text not null default 'single' check (room_type in ('studio','single','shared','apartment','house')),
  price_usd numeric(10,2) not null check (price_usd >= 0),
  deposit_usd numeric(10,2) not null default 0 check (deposit_usd >= 0),
  electricity_rate text,
  water_rate text,
  furnished boolean not null default false,
  has_ac boolean not null default false,
  has_wifi boolean not null default false,
  has_parking boolean not null default false,
  has_laundry boolean not null default false,
  has_security boolean not null default false,
  phone text,
  telegram text,
  images text[] not null default '{}',
  status text not null default 'available' check (status in ('available','rented','hidden')),
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

-- the renter currently living in the room and the date they started living there
alter table public.rooms add column if not exists renter_id uuid references auth.users(id) on delete set null;
alter table public.rooms add column if not exists move_in_date date;
alter table public.rooms add column if not exists electricity_khr numeric(12,0) not null default 0 check (electricity_khr >= 0);
alter table public.rooms add column if not exists water_khr numeric(12,0) not null default 0 check (water_khr >= 0);
alter table public.rooms add column if not exists other_fee_usd numeric(10,2) not null default 0 check (other_fee_usd >= 0);
alter table public.rooms add column if not exists khr_rate numeric(10,2) not null default 4000 check (khr_rate > 0);

create index if not exists rooms_owner_idx  on public.rooms (owner_id);
create index if not exists rooms_renter_idx on public.rooms (renter_id);

-- non-admins cannot move a room to another owner
create or replace function public.protect_verified()
returns trigger language plpgsql as $$
begin
  if auth.uid() is not null and not public.is_admin() then
    if tg_op = 'INSERT' then
      new.verified := false;
    else
      new.verified := old.verified;
      new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end $$;

drop trigger if exists rooms_protect_verified on public.rooms;
create trigger rooms_protect_verified
before insert or update on public.rooms
for each row execute function public.protect_verified();

-- ───────────── Reports (problems sent by renters) ─────────────
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms(id) on delete cascade,
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(message) between 3 and 2000),
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
create index if not exists reports_room_idx on public.reports (room_id);

-- ───────────── Assign / remove a renter (owner or admin) ─────────────
-- pass an empty email to remove the renter
drop function if exists public.assign_renter(uuid, text);
create or replace function public.assign_renter(p_room uuid, p_email text, p_move_in_date date default current_date)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_room public.rooms;
  v_renter uuid;
begin
  select * into v_room from public.rooms where id = p_room;
  if not found then raise exception 'Room not found'; end if;
  if v_room.owner_id <> auth.uid() and not public.is_admin() then
    raise exception 'Not allowed';
  end if;

  if p_email is null or btrim(p_email) = '' then
    update public.rooms set renter_id = null, move_in_date = null, status = 'available' where id = p_room;
    return;
  end if;

  select id into v_renter from public.profiles
  where lower(email) = lower(btrim(p_email)) and role = 'renter';
  if v_renter is null then
    raise exception 'No renter account with this username/email. Ask the admin to create a renter account first.';
  end if;

  update public.rooms
  set renter_id = v_renter,
      move_in_date = coalesce(p_move_in_date, current_date),
      status = 'rented'
  where id = p_room;
end $$;

-- ───────────── Row Level Security ─────────────
alter table public.profiles enable row level security;
alter table public.rooms    enable row level security;
alter table public.reports  enable row level security;

-- profiles
drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles
  for select to authenticated using (id = auth.uid());

drop policy if exists "admin reads all profiles" on public.profiles;
create policy "admin reads all profiles" on public.profiles
  for select to authenticated using (public.is_admin());

drop policy if exists "owner reads own renters" on public.profiles;
create policy "owner reads own renters" on public.profiles
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.renter_id = profiles.id and r.owner_id = auth.uid()));

drop policy if exists "renter reads own owner" on public.profiles;
create policy "renter reads own owner" on public.profiles
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.owner_id = profiles.id and r.renter_id = auth.uid()));

drop policy if exists "admin updates profiles" on public.profiles;
create policy "admin updates profiles" on public.profiles
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin deletes profiles" on public.profiles;
create policy "admin deletes profiles" on public.profiles
  for delete to authenticated using (public.is_admin());

-- rooms (v1 public policy removed: rooms are no longer public)
drop policy if exists "rooms are public (except hidden)" on public.rooms;
drop policy if exists "owner can insert" on public.rooms;
drop policy if exists "owner can update" on public.rooms;
drop policy if exists "owner can delete" on public.rooms;
drop policy if exists "rooms: view" on public.rooms;
drop policy if exists "rooms: insert" on public.rooms;
drop policy if exists "rooms: update" on public.rooms;
drop policy if exists "rooms: delete" on public.rooms;

create policy "rooms: view" on public.rooms
  for select to authenticated
  using (owner_id = auth.uid() or renter_id = auth.uid() or public.is_admin());

create policy "rooms: insert" on public.rooms
  for insert to authenticated
  with check (public.is_owner() and (owner_id = auth.uid() or public.is_admin()));

create policy "rooms: update" on public.rooms
  for update to authenticated
  using (owner_id = auth.uid() or public.is_admin())
  with check (owner_id = auth.uid() or public.is_admin());

create policy "rooms: delete" on public.rooms
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_admin());

-- reports
drop policy if exists "reports: view" on public.reports;
drop policy if exists "reports: insert" on public.reports;
drop policy if exists "reports: update" on public.reports;
drop policy if exists "reports: delete" on public.reports;

create policy "reports: view" on public.reports
  for select to authenticated
  using (
    reporter_id = auth.uid() or public.is_admin()
    or exists (select 1 from public.rooms r where r.id = reports.room_id and r.owner_id = auth.uid())
  );

-- a renter can only report on the room assigned to them
create policy "reports: insert" on public.reports
  for insert to authenticated
  with check (
    reporter_id = auth.uid()
    and exists (select 1 from public.rooms r where r.id = room_id and r.renter_id = auth.uid())
  );

create policy "reports: update" on public.reports
  for update to authenticated
  using (public.is_admin() or exists (select 1 from public.rooms r where r.id = reports.room_id and r.owner_id = auth.uid()))
  with check (public.is_admin() or exists (select 1 from public.rooms r where r.id = reports.room_id and r.owner_id = auth.uid()));

create policy "reports: delete" on public.reports
  for delete to authenticated
  using (public.is_admin() or exists (select 1 from public.rooms r where r.id = reports.room_id and r.owner_id = auth.uid()));

-- ───────────── Admin-only user management ─────────────
-- Public sign-up is not used. The admin creates every owner / renter account in the Admin page.
-- (Also turn OFF  Authentication -> Providers -> Email -> "Allow new users to sign up"  in Supabase.)

create or replace function public.admin_create_user(p_email text, p_password text, p_role text)
returns uuid language plpgsql security definer set search_path = public, auth, extensions as $$
declare
  v_id uuid := gen_random_uuid();
  v_email text := lower(btrim(p_email));
begin
  if not public.is_admin() then raise exception 'Only an admin can create users'; end if;
  if p_role not in ('owner','renter','admin') then raise exception 'Invalid role'; end if;
  if p_password is null or char_length(p_password) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'This email already exists'; end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new)
  values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    crypt(p_password, gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', jsonb_build_object('role', p_role), now(), now(),
    '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now());

  -- the sign-up trigger already made the profile; make sure the role is exactly what the admin chose
  insert into public.profiles (id, email, role) values (v_id, v_email, p_role)
  on conflict (id) do update set role = excluded.role;
  return v_id;
end $$;

create or replace function public.admin_set_password(p_id uuid, p_password text)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can change passwords'; end if;
  if p_password is null or char_length(p_password) < 6 then raise exception 'Password must be at least 6 characters'; end if;
  update auth.users set encrypted_password = crypt(p_password, gen_salt('bf')), updated_at = now() where id = p_id;
end $$;

create or replace function public.admin_delete_user(p_id uuid)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
begin
  if not public.is_admin() then raise exception 'Only an admin can delete users'; end if;
  if p_id = auth.uid() then raise exception 'You cannot delete yourself'; end if;
  delete from auth.users where id = p_id;
end $$;

create or replace function public.save_payment_method(
  p_bank text,
  p_account_name text,
  p_account_number text,
  p_qr_text text,
  p_qr_image text,
  p_owner_id uuid default null
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_target uuid := coalesce(p_owner_id, auth.uid());
begin
  if not public.is_owner() then raise exception 'Only owners or admins can set payment methods'; end if;
  if v_target <> auth.uid() and not public.is_admin() then raise exception 'Not allowed'; end if;
  if p_qr_image is not null and char_length(p_qr_image) > 500000 then
    raise exception 'QR image is too large. Please use a smaller image.';
  end if;

  update public.profiles
  set payment_bank = nullif(btrim(p_bank), ''),
      payment_account_name = nullif(btrim(p_account_name), ''),
      payment_account_number = nullif(btrim(p_account_number), ''),
      payment_qr_text = nullif(btrim(p_qr_text), ''),
      payment_qr_image = nullif(btrim(p_qr_image), '')
  where id = v_target;
end $$;

revoke all on function public.admin_create_user(text, text, text) from public, anon;
revoke all on function public.admin_set_password(uuid, text) from public, anon;
revoke all on function public.admin_delete_user(uuid) from public, anon;
revoke all on function public.assign_renter(uuid, text, date) from public, anon;
revoke all on function public.save_payment_method(text, text, text, text, text, uuid) from public, anon;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.rooms    to authenticated;
grant select, insert, update, delete on public.reports  to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.assign_renter(uuid, text, date) to authenticated;
grant execute on function public.save_payment_method(text, text, text, text, text, uuid) to authenticated;
grant execute on function public.admin_create_user(text, text, text) to authenticated;
grant execute on function public.admin_set_password(uuid, text) to authenticated;
grant execute on function public.admin_delete_user(uuid) to authenticated;

-- ───────────── Make yourself the admin ─────────────
-- The very first admin must be created by hand (nobody else exists yet to create it):
-- 1) Supabase -> Authentication -> Users -> Add user (email + password, tick Auto Confirm)
-- 2) run this (change the email):
--
--   update public.profiles set role = 'admin' where email = 'you@example.com';
--
-- After that, log in and create all other users from the Admin page.
