-- Add move_in_date ("date they start living") to rooms and update assign_renter.
-- Run this once in Supabase -> SQL Editor.

alter table public.rooms add column if not exists move_in_date date;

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

revoke all on function public.assign_renter(uuid, text, date) from public, anon;
grant execute on function public.assign_renter(uuid, text, date) to authenticated;
