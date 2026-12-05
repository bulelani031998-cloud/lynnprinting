-- =====================================================
-- LYNN PRINTING: initial schema
-- =====================================================

-- ---------- PROFILES (one per signed-up user) ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

-- Helper functions (security definer = they can read profiles without recursion)
create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and role = 'admin'
  );
$$;

create or replace function public.my_role()
returns text
language sql
security definer
stable
set search_path = ''
as $$
  select role from public.profiles where id = auth.uid();
$$;

-- Auto-create a profile whenever someone signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- CATEGORIES ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------- PRODUCTS ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  slug text not null unique,
  name text not null,
  description text,
  price numeric(10,2),            -- null = "price on request / quote"
  image_url text,                 -- main Cloudinary image
  images text[] not null default '{}',
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  gsm int,
  min_quantity int not null default 1,
  is_featured boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index products_category_idx on public.products(category_id);

-- ---------- QUOTES ----------
create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  phone text,
  company text,
  service text,
  product_id uuid references public.products(id) on delete set null,
  quantity int,
  description text,
  artwork_url text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'quoted', 'won', 'lost')),
  created_at timestamptz not null default now()
);
create index quotes_status_idx on public.quotes(status);

-- ---------- ORDERS ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'proof_sent', 'approved', 'in_production', 'ready', 'delivered', 'cancelled')),
  delivery_method text not null default 'collection'
    check (delivery_method in ('collection', 'delivery')),
  delivery_address jsonb,
  total numeric(10,2),
  notes text,
  created_at timestamptz not null default now()
);
create index orders_user_idx on public.orders(user_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  quantity int not null default 1 check (quantity > 0),
  unit_price numeric(10,2),
  size text,
  color text,
  artwork_url text,
  artwork_position jsonb           -- where the logo sits on the product (Customise tool)
);
create index order_items_order_idx on public.order_items(order_id);

-- ---------- CONTENT TABLES ----------
create table public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text,
  image_url text not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb
);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.quotes enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.clients enable row level security;
alter table public.site_settings enable row level security;

-- PROFILES
create policy "profiles_select" on public.profiles
  for select using (id = (select auth.uid()) or public.is_admin());

create policy "profiles_update_own" on public.profiles
  for update using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and role = public.my_role());

create policy "profiles_admin_update" on public.profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- PUBLIC-READ, ADMIN-WRITE tables
do $$
declare t text;
begin
  foreach t in array array['categories', 'portfolio_items', 'clients', 'site_settings']
  loop
    execute format('create policy "%s_public_read" on public.%I for select using (true)', t, t);
    execute format('create policy "%s_admin_write" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t, t);
  end loop;
end $$;

-- PRODUCTS (visitors only see active ones)
create policy "products_public_read" on public.products
  for select using (is_active or public.is_admin());

create policy "products_admin_write" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- QUOTES (anyone can submit, customers see their own, admin sees all)
create policy "quotes_insert" on public.quotes
  for insert to anon, authenticated
  with check (status = 'new' and (user_id is null or user_id = (select auth.uid())));

create policy "quotes_select" on public.quotes
  for select using (public.is_admin() or user_id = (select auth.uid()));

create policy "quotes_admin_update" on public.quotes
  for update using (public.is_admin()) with check (public.is_admin());

create policy "quotes_admin_delete" on public.quotes
  for delete using (public.is_admin());

-- ORDERS
create policy "orders_insert_own" on public.orders
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'pending');

create policy "orders_select" on public.orders
  for select using (user_id = (select auth.uid()) or public.is_admin());

create policy "orders_admin_update" on public.orders
  for update using (public.is_admin()) with check (public.is_admin());

create policy "orders_admin_delete" on public.orders
  for delete using (public.is_admin());

-- ORDER ITEMS (follow the parent order)
create policy "order_items_select" on public.order_items
  for select using (
    public.is_admin() or exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

create policy "order_items_insert_own" on public.order_items
  for insert to authenticated
  with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and o.user_id = (select auth.uid())
    )
  );

create policy "order_items_admin_write" on public.order_items
  for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================
-- STARTER DATA (category slugs match the current website)
-- =====================================================
insert into public.categories (slug, name, sort_order) values
  ('embroidery-dtf',   'Embroidery & DTF',          1),
  ('sublimation',      'Sublimation',               2),
  ('printing-banners', 'Printing & Banners',        3),
  ('corporate-gifts',  'Corporate Gifts',           4),
  ('school-uniforms',  'School Uniforms',           5)
on conflict (slug) do nothing;

insert into public.site_settings (key, value) values
  ('contact', '{"phone": "", "email": "", "address": "", "whatsapp": ""}'::jsonb)
on conflict (key) do nothing;