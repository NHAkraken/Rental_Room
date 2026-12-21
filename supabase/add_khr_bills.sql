-- Use Cambodian Riel (KHR) for electricity & water bills, with configurable KHR/USD exchange rate (default 4,000).
-- Run this once in Supabase -> SQL Editor.

alter table public.rooms add column if not exists electricity_khr numeric(12,0) not null default 0 check (electricity_khr >= 0);
alter table public.rooms add column if not exists water_khr numeric(12,0) not null default 0 check (water_khr >= 0);
alter table public.rooms add column if not exists other_fee_usd numeric(10,2) not null default 0 check (other_fee_usd >= 0);
alter table public.rooms add column if not exists khr_rate numeric(10,2) not null default 4000 check (khr_rate > 0);
