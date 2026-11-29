-- Product images Storage + policies
-- Run in Supabase SQL Editor after creating the bucket (see instructions below)

-- Ensure product_images table exists
create table if not exists public.product_images (
  id uuid primary key default uuid_generate_v4(),
  product_id uuid references public.products(id) on delete cascade,
  url text not null,
  sort_order int default 0,
  created_at timestamptz default now()
);

alter table public.product_images enable row level security;

drop policy if exists "Read product images" on public.product_images;
drop policy if exists "Sellers insert product images" on public.product_images;
drop policy if exists "Sellers delete own product images" on public.product_images;

create policy "Read product images"
  on public.product_images for select using (true);

create policy "Sellers insert product images"
  on public.product_images for insert
  with check (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.seller_id = auth.uid()
    )
    or public.is_admin()
  );

create policy "Sellers delete own product images"
  on public.product_images for delete
  using (
    exists (
      select 1 from public.products p
      where p.id = product_id and p.seller_id = auth.uid()
    )
    or public.is_admin()
  );

-- Storage policies for bucket: product-images (create bucket in Dashboard first, public)
-- These use storage.objects

drop policy if exists "Public read product-images" on storage.objects;
drop policy if exists "Sellers upload product-images" on storage.objects;
drop policy if exists "Sellers update own product-images" on storage.objects;
drop policy if exists "Sellers delete own product-images" on storage.objects;

create policy "Public read product-images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Sellers upload product-images"
  on storage.objects for insert
  with check (
    bucket_id = 'product-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Sellers update own product-images"
  on storage.objects for update
  using (
    bucket_id = 'product-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Sellers delete own product-images"
  on storage.objects for delete
  using (
    bucket_id = 'product-images'
    and auth.role() = 'authenticated'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
