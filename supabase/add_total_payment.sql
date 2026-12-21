-- Add monthly utility & other fee columns for Total Payment calculation.
-- Run this once in Supabase -> SQL Editor.

alter table public.rooms add column if not exists electricity_usd numeric(10,2) not null default 0 check (electricity_usd >= 0);
alter table public.rooms add column if not exists water_usd numeric(10,2) not null default 0 check (water_usd >= 0);
alter table public.rooms add column if not exists other_fee_usd numeric(10,2) not null default 0 check (other_fee_usd >= 0);
