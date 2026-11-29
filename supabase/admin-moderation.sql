-- Admin marketplace moderation helpers
-- Run in Supabase SQL Editor

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and coalesce(is_suspended, false) = false
  );
$$;

grant execute on function public.is_admin() to authenticated;

-- Admin can update any profile (suspend, role demotion, etc.)
drop policy if exists "Admins update any profile" on public.profiles;
create policy "Admins update any profile"
  on public.profiles for update
  using (public.is_admin())
  with check (public.is_admin());

-- Admin can read all profiles
drop policy if exists "Admins read all profiles" on public.profiles;
create policy "Admins read all profiles"
  on public.profiles for select
  using (public.is_admin() or auth.uid() = id or true);

-- Admin product moderation
drop policy if exists "Admins manage all products" on public.products;
create policy "Admins manage all products"
  on public.products for all
  using (public.is_admin())
  with check (public.is_admin());

-- Secure suspend / unsuspend seller
create or replace function public.admin_set_user_suspended(
  target_user_id uuid,
  suspend boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  if target_user_id = auth.uid() then
    raise exception 'Cannot suspend your own admin account';
  end if;
  update public.profiles
  set is_suspended = suspend,
      updated_at = now()
  where id = target_user_id;
  -- If suspending a seller, pause their live products
  if suspend then
    update public.products
    set status = 'paused',
        updated_at = now()
    where seller_id = target_user_id
      and status = 'active';
  end if;
end;
$$;

grant execute on function public.admin_set_user_suspended(uuid, boolean) to authenticated;

-- Admin force product status
create or replace function public.admin_set_product_status(
  product_id uuid,
  new_status text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  if new_status not in ('active','paused','sold','out_of_stock','rejected','pending') then
    raise exception 'Invalid status';
  end if;
  update public.products
  set status = new_status,
      updated_at = now()
  where id = product_id;
end;
$$;

grant execute on function public.admin_set_product_status(uuid, text) to authenticated;

-- Demote seller to customer (keep account)
create or replace function public.admin_set_role(
  target_user_id uuid,
  new_role text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Not authorized';
  end if;
  if new_role not in ('customer','seller','admin') then
    raise exception 'Invalid role';
  end if;
  if target_user_id = auth.uid() and new_role <> 'admin' then
    raise exception 'Cannot remove your own admin role';
  end if;
  update public.profiles
  set role = new_role,
      updated_at = now()
  where id = target_user_id;
end;
$$;

grant execute on function public.admin_set_role(uuid, text) to authenticated;
