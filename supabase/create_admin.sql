-- Create the FIRST admin (run once in Supabase -> SQL Editor, after schema.sql).
-- Change v_username and v_password below, then Run. Log in with that username + password.
do $$
declare
  v_username text := 'panha';          -- <-- change
  v_password text := 'admin@123';    -- <-- change (min 6 chars)
  v_email    text := lower(btrim(v_username)) || '@room.local';
  v_id       uuid := gen_random_uuid();
begin
  if exists (select 1 from auth.users where lower(email) = v_email) then
    -- already exists: just make sure it is an admin and reset the password
    update auth.users set encrypted_password = extensions.crypt(v_password, extensions.gen_salt('bf')), updated_at = now()
      where lower(email) = v_email;
    update public.profiles set role = 'admin' where lower(email) = v_email;
    return;
  end if;

  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new)
  values (
    '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
    extensions.crypt(v_password, extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{"role":"admin"}', now(), now(),
    '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
    jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now());

  insert into public.profiles (id, email, role) values (v_id, v_email, 'admin')
  on conflict (id) do update set role = 'admin';
end $$;

-- Check:  select email, role from public.profiles where role = 'admin';
