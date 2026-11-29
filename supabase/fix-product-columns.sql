-- Fix: add missing product columns used by the seller form
-- Run once in Supabase SQL Editor

alter table public.products add column if not exists stock_status text default 'in_stock';
alter table public.products add column if not exists prep_days int default 0;
alter table public.products add column if not exists delivery_days int default 0;

-- If older schema used delivery_min_days / delivery_max_days, keep them too
alter table public.products add column if not exists delivery_min_days int;
alter table public.products add column if not exists delivery_max_days int;

notify pgrst, 'reload schema';
