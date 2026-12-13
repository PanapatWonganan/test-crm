create table public.products (
  id uuid primary key default gen_random_uuid(),
  sku text not null unique check (sku = btrim(sku) and char_length(sku) between 1 and 64),
  name text not null check (char_length(btrim(name)) between 1 and 200),
  pack_size text check (char_length(btrim(pack_size)) between 1 and 100),
  unit_price numeric(10, 2) not null check (unit_price between 0 and 99999999.99),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id),
  product_id uuid not null references public.products (id),
  product_sku text not null,
  product_name text not null,
  pack_size text,
  quantity integer not null check (quantity between 1 and 9999),
  unit_price numeric(10, 2) not null check (unit_price between 0 and 99999999.99),
  line_total numeric(14, 2) generated always as (quantity * unit_price) stored,
  created_at timestamptz not null default now()
);

create index crm_products_name_idx on public.products (name, id);
create index crm_order_items_order_idx on public.order_items (order_id, created_at, id);

alter table public.products enable row level security;
alter table public.order_items enable row level security;

create policy crm_products_read on public.products for select to authenticated
using ((select crm_private.current_role()) in ('admin', 'staff'));

create policy crm_products_insert on public.products for insert to authenticated
with check ((select crm_private.current_role()) = 'admin');

create policy crm_products_update on public.products for update to authenticated
using ((select crm_private.current_role()) = 'admin')
with check ((select crm_private.current_role()) = 'admin');

create policy crm_order_items_read on public.order_items for select to authenticated
using (exists (select 1 from public.orders where id = order_items.order_id));

create policy crm_order_items_insert on public.order_items for insert to authenticated
with check ((select crm_private.current_role()) = 'admin');

create function crm_private.snapshot_order_product()
returns trigger
language plpgsql security invoker set search_path = ''
as $$
begin
  select product.sku, product.name, product.pack_size
  into strict new.product_sku, new.product_name, new.pack_size
  from public.products as product
  where product.id = new.product_id;
  return new;
end;
$$;

create trigger crm_snapshot_order_product
before insert on public.order_items
for each row execute function crm_private.snapshot_order_product();

revoke execute on function crm_private.snapshot_order_product() from public, anon, authenticated;

-- An old order may receive its original lines once. Lock its header to serialize retries.
create function public.add_crm_order_items(
  p_order_id uuid,
  p_items jsonb,
  p_use_catalog_price boolean default false
)
returns void
language plpgsql security invoker set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if (select crm_private.current_role()) is distinct from 'admin' then
    raise exception 'CRM administrator required' using errcode = '42501';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be an array' using errcode = '22023';
  end if;
  if jsonb_array_length(p_items) not between 1 and 25 then
    raise exception 'Provide between 1 and 25 order items' using errcode = '22023';
  end if;

  perform 1 from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.order_items where order_id = p_order_id) then
    raise exception 'Order already has items' using errcode = '23505';
  end if;

  insert into public.order_items (order_id, product_id, quantity, unit_price)
  select p_order_id, product.id, item.quantity, coalesce(item.unit_price, product.unit_price)
  from jsonb_to_recordset(p_items) as item(product_id uuid, quantity integer, unit_price numeric)
  join public.products as product on product.id = item.product_id
  where (p_use_catalog_price and product.is_active)
     or (not p_use_catalog_price and item.unit_price is not null);

  get diagnostics inserted_count = row_count;
  if inserted_count <> jsonb_array_length(p_items) then
    raise exception 'Unknown or inactive product, or missing historical price' using errcode = '22023';
  end if;
end;
$$;

-- The order header and its lines are committed together.
create function public.create_crm_order(
  p_customer_id uuid,
  p_order_number text,
  p_status public.crm_order_status,
  p_ordered_at timestamptz,
  p_items jsonb
)
returns uuid
language plpgsql security invoker set search_path = ''
as $$
declare
  new_order_id uuid;
begin
  insert into public.orders (customer_id, order_number, status, ordered_at)
  values (p_customer_id, btrim(p_order_number), p_status, coalesce(p_ordered_at, now()))
  returning id into new_order_id;

  perform public.add_crm_order_items(new_order_id, p_items, true);
  return new_order_id;
end;
$$;

revoke all on table public.products, public.order_items from public, anon, authenticated;
grant select on table public.products, public.order_items to authenticated;
grant insert (sku, name, pack_size, unit_price, is_active),
  update (sku, name, pack_size, unit_price, is_active) on public.products to authenticated;
grant insert (order_id, product_id, quantity, unit_price) on public.order_items to authenticated;

revoke execute on function public.add_crm_order_items(uuid, jsonb, boolean) from public, anon, authenticated;
revoke execute on function public.create_crm_order(uuid, text, public.crm_order_status, timestamptz, jsonb)
  from public, anon, authenticated;
grant execute on function public.add_crm_order_items(uuid, jsonb, boolean) to authenticated;
grant execute on function public.create_crm_order(uuid, text, public.crm_order_status, timestamptz, jsonb)
  to authenticated;
