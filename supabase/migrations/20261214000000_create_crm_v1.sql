create schema if not exists crm_private;
revoke all on schema crm_private from public, anon, authenticated;
grant usage on schema crm_private to authenticated;

create type public.crm_role as enum ('admin', 'staff');
create type public.crm_customer_status as enum ('new', 'following_up', 'active', 'inactive');
create type public.crm_order_status as enum ('draft', 'confirmed', 'fulfilled', 'cancelled');
create type public.crm_task_status as enum ('open', 'done');

-- Provision explicitly after inviting the user through Supabase Auth.
create table public.profiles (
  id uuid primary key references auth.users (id),
  display_name text not null check (btrim(display_name) <> ''),
  role public.crm_role not null default 'staff',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  customer_code text unique check (customer_code = btrim(customer_code) and customer_code <> ''),
  name text not null check (btrim(name) <> ''),
  status public.crm_customer_status not null default 'new',
  owner_id uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.contacts (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  name text not null check (btrim(name) <> ''),
  position text,
  email text,
  phone text,
  created_at timestamptz not null default now(),
  unique (customer_id, id)
);

create table public.activities (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  contact_id uuid,
  channel text not null check (channel in ('call', 'email', 'line', 'meeting', 'other')),
  summary text not null check (btrim(summary) <> ''),
  occurred_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  foreign key (customer_id, contact_id) references public.contacts (customer_id, id)
);

-- A follow-up belongs to the customer's current owner. Completion keeps the actual actor.
create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  title text not null check (btrim(title) <> ''),
  due_at timestamptz not null,
  status public.crm_task_status not null default 'open',
  completed_at timestamptz,
  completed_by uuid references public.profiles (id),
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  check ((status = 'done') = (completed_at is not null)),
  check (status = 'done' or completed_by is null)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers (id),
  source text not null default 'crm' check (source = btrim(source) and source <> ''),
  order_number text not null check (order_number = btrim(order_number) and order_number <> ''),
  status public.crm_order_status not null default 'draft',
  ordered_at timestamptz not null default now(),
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  unique (source, order_number)
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id),
  entity_type text not null,
  entity_id uuid not null,
  changes jsonb not null,
  created_at timestamptz not null default now()
);

create index crm_customers_owner_idx on public.customers (owner_id);
create index crm_activities_customer_time_idx on public.activities (customer_id, occurred_at desc);
create index crm_tasks_customer_due_idx on public.tasks (customer_id, due_at);
create index crm_tasks_open_due_idx on public.tasks (due_at) where status = 'open';
create index crm_orders_customer_time_idx on public.orders (customer_id, ordered_at desc);
create index crm_orders_counted_customer_idx on public.orders (customer_id)
  where status in ('confirmed', 'fulfilled');

-- Owner-scoped lookup breaks the policy dependency on profiles itself.
create function crm_private.current_role()
returns public.crm_role
language sql stable security definer set search_path = ''
as $$
  select profile.role
  from public.profiles as profile
  where profile.id = (select auth.uid()) and profile.is_active;
$$;

create function crm_private.validate_customer_owner()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and new.owner_id = old.owner_id then
    return new;
  end if;

  if not exists (
    select 1 from public.profiles where id = new.owner_id and is_active
  ) then
    raise exception 'Customer owner must be an active CRM user' using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger crm_validate_customer_owner
before insert or update of owner_id on public.customers
for each row execute function crm_private.validate_customer_owner();

create function crm_private.set_task_completion()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.status = 'done' then
    new.completed_at := statement_timestamp();
    new.completed_by := auth.uid();
  else
    new.completed_at := null;
    new.completed_by := null;
  end if;
  return new;
end;
$$;

create trigger crm_set_task_completion
before update of status on public.tasks
for each row when (old.status is distinct from new.status)
execute function crm_private.set_task_completion();

-- Store administrative changes without copying customer or contact details into the log.
create function crm_private.log_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  changed_values jsonb := '{}'::jsonb;
  field_name text;
  before_values jsonb := to_jsonb(old);
  after_values jsonb := to_jsonb(new);
  actor uuid := auth.uid();
begin
  foreach field_name in array tg_argv loop
    if before_values -> field_name is distinct from after_values -> field_name then
      changed_values := changed_values || jsonb_build_object(
        field_name, jsonb_build_object('before', before_values -> field_name, 'after', after_values -> field_name)
      );
    end if;
  end loop;

  if changed_values <> '{}'::jsonb then
    insert into public.audit_logs (actor_id, entity_type, entity_id, changes)
    values ((select id from public.profiles where id = actor), tg_table_name, new.id, changed_values);
  end if;
  return new;
end;
$$;

create trigger crm_log_profile_access_change
after update of role, is_active on public.profiles
for each row execute function crm_private.log_change('role', 'is_active');

create trigger crm_log_customer_transfer
after update of owner_id on public.customers
for each row execute function crm_private.log_change('owner_id');

create trigger crm_log_order_change
after update of status, customer_id on public.orders
for each row execute function crm_private.log_change('status', 'customer_id');

revoke execute on function crm_private.current_role() from public, anon, authenticated;
revoke execute on function crm_private.validate_customer_owner() from public, anon, authenticated;
revoke execute on function crm_private.set_task_completion() from public, anon, authenticated;
revoke execute on function crm_private.log_change() from public, anon, authenticated;
grant execute on function crm_private.current_role() to authenticated;

alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.contacts enable row level security;
alter table public.activities enable row level security;
alter table public.tasks enable row level security;
alter table public.orders enable row level security;
alter table public.audit_logs enable row level security;

create policy crm_profiles_read on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select crm_private.current_role()) = 'admin');

create policy crm_customers_access on public.customers for all to authenticated
using (
  (select crm_private.current_role()) = 'admin'
  or ((select crm_private.current_role()) = 'staff' and owner_id = (select auth.uid()))
)
with check (
  (select crm_private.current_role()) = 'admin'
  or ((select crm_private.current_role()) = 'staff' and owner_id = (select auth.uid()))
);

-- Each subquery is subject to the customers RLS policy.
create policy crm_contacts_access on public.contacts for all to authenticated
using (exists (select 1 from public.customers where id = contacts.customer_id))
with check (exists (select 1 from public.customers where id = contacts.customer_id));

create policy crm_activities_access on public.activities for all to authenticated
using (exists (select 1 from public.customers where id = activities.customer_id))
with check (exists (select 1 from public.customers where id = activities.customer_id));

create policy crm_tasks_access on public.tasks for all to authenticated
using (exists (select 1 from public.customers where id = tasks.customer_id))
with check (exists (select 1 from public.customers where id = tasks.customer_id));

create policy crm_orders_read on public.orders for select to authenticated
using (exists (select 1 from public.customers where id = orders.customer_id));

create policy crm_orders_insert on public.orders for insert to authenticated
with check ((select crm_private.current_role()) = 'admin');

create policy crm_orders_update on public.orders for update to authenticated
using ((select crm_private.current_role()) = 'admin')
with check ((select crm_private.current_role()) = 'admin');

create policy crm_audit_read on public.audit_logs for select to authenticated
using ((select crm_private.current_role()) = 'admin');

create view public.customer_order_summary
with (security_invoker = true)
as
select
  customer.id as customer_id,
  customer.customer_code,
  customer.name,
  customer.status,
  customer.owner_id,
  customer.created_at,
  count(customer_order.customer_id) as order_count
from public.customers as customer
left join public.orders as customer_order
  on customer_order.customer_id = customer.id
  and customer_order.status in ('confirmed', 'fulfilled')
group by customer.id;

revoke all on table public.profiles, public.customers, public.contacts, public.activities,
  public.tasks, public.orders, public.audit_logs, public.customer_order_summary
from public, anon, authenticated;

grant select on public.profiles, public.customers, public.contacts, public.activities,
  public.tasks, public.orders, public.audit_logs, public.customer_order_summary to authenticated;
grant insert (customer_code, name, status, owner_id),
  update (customer_code, name, status, owner_id) on public.customers to authenticated;
grant insert (customer_id, name, position, email, phone),
  update (name, position, email, phone) on public.contacts to authenticated;
grant insert (customer_id, contact_id, channel, summary, occurred_at) on public.activities to authenticated;
grant insert (customer_id, title, due_at), update (title, due_at, status) on public.tasks to authenticated;
grant insert (customer_id, source, order_number, status, ordered_at),
  update (customer_id, source, order_number, status, ordered_at) on public.orders to authenticated;

-- Explicit access for a trusted server workflow that provisions CRM profiles.
grant select, insert, update on public.profiles to service_role;
