-- Add owner payment method & QR code support (run once in Supabase -> SQL Editor).

alter table public.profiles add column if not exists payment_bank text;
alter table public.profiles add column if not exists payment_account_name text;
alter table public.profiles add column if not exists payment_account_number text;
alter table public.profiles add column if not exists payment_qr_text text;
alter table public.profiles add column if not exists payment_qr_image text;

-- Allow renters to read their assigned room's owner profile (so they can see payment method & QR code)
drop policy if exists "renter reads own owner" on public.profiles;
create policy "renter reads own owner" on public.profiles
  for select to authenticated
  using (exists (select 1 from public.rooms r where r.owner_id = profiles.id and r.renter_id = auth.uid()));

-- Safe RPC for owners (or admins for any owner) to save payment method & QR code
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

revoke all on function public.save_payment_method(text, text, text, text, text, uuid) from public, anon;
grant execute on function public.save_payment_method(text, text, text, text, text, uuid) to authenticated;
