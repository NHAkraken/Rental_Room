-- Fix "Profile not found": give every auth user a profile row (run in Supabase SQL Editor).
insert into public.profiles (id, email, role)
select u.id, lower(u.email), coalesce(u.raw_user_meta_data->>'role', 'renter')
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Make your account the admin (change the username/email):
update public.profiles set role = 'admin'
where email in ('admin@room.local');   -- <-- change

-- Check:
select email, role from public.profiles;
