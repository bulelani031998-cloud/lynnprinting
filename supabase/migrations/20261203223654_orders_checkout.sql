-- Extra order fields
alter table public.orders
  add column order_number bigint generated always as identity (start with 1001),
  add column contact_name text,
  add column contact_phone text,
  add column contact_email text;

alter table public.orders
  add constraint orders_order_number_key unique (order_number),
  add constraint orders_notes_len check (notes is null or char_length(notes) <= 2000),
  add constraint orders_contact_name_len check (contact_name is null or char_length(contact_name) <= 120),
  add constraint orders_contact_phone_len check (contact_phone is null or char_length(contact_phone) <= 40),
  add constraint orders_contact_email_len check (contact_email is null or char_length(contact_email) <= 200);

-- Customers can no longer insert orders directly: only through create_order()
drop policy if exists "orders_insert_own" on public.orders;
drop policy if exists "order_items_insert_own" on public.order_items;

create or replace function public.create_order(
  p_items jsonb,
  p_delivery_method text,
  p_delivery_address jsonb,
  p_notes text,
  p_contact_name text,
  p_contact_phone text
)
returns table (new_order_id uuid, new_order_number bigint)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty int;
  v_size text;
  v_color text;
  v_total numeric(10,2) := 0;
  v_unpriced boolean := false;
  v_order_id uuid;
  v_number bigint;
begin
  if v_uid is null then
    raise exception 'Please sign in to place an order.';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'Your order is empty.';
  end if;
  if jsonb_array_length(p_items) > 50 then
    raise exception 'Too many items in one order.';
  end if;
  if p_delivery_method not in ('collection', 'delivery') then
    raise exception 'Please choose collection or delivery.';
  end if;
  if p_delivery_method = 'delivery' and coalesce(p_delivery_address ->> 'street', '') = '' then
    raise exception 'Please enter a delivery address.';
  end if;
  if coalesce(trim(p_contact_name), '') = '' then
    raise exception 'Please enter your name.';
  end if;

  -- Pass 1: check every item and work out the total from the real prices
  for v_item in select jsonb_array_elements(p_items) loop
    select * into v_product
    from public.products
    where id = (v_item ->> 'product_id')::uuid and is_active;

    if not found then
      raise exception 'One of the products is no longer available.';
    end if;

    v_qty := (v_item ->> 'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 100000 then
      raise exception 'Invalid quantity.';
    end if;
    if v_qty < v_product.min_quantity then
      raise exception 'The minimum order for % is % units.', v_product.name, v_product.min_quantity;
    end if;

    v_size := nullif(v_item ->> 'size', '');
    v_color := nullif(v_item ->> 'color', '');
    if cardinality(v_product.sizes) > 0 and (v_size is null or not (v_size = any (v_product.sizes))) then
      raise exception 'Please choose a size for %.', v_product.name;
    end if;
    if cardinality(v_product.colors) > 0 and (v_color is null or not (v_color = any (v_product.colors))) then
      raise exception 'Please choose a colour for %.', v_product.name;
    end if;

    if v_product.price is null then
      v_unpriced := true;
    else
      v_total := v_total + v_product.price * v_qty;
    end if;
  end loop;

  insert into public.orders (
    user_id, delivery_method, delivery_address, notes, total,
    contact_name, contact_phone, contact_email
  )
  values (
    v_uid,
    p_delivery_method,
    case when p_delivery_method = 'delivery' then p_delivery_address else null end,
    nullif(trim(p_notes), ''),
    case when v_unpriced then null else v_total end,
    trim(p_contact_name),
    nullif(trim(p_contact_phone), ''),
    nullif(auth.jwt() ->> 'email', '')
  )
  returning id, order_number into v_order_id, v_number;

  -- Pass 2: save the items
  for v_item in select jsonb_array_elements(p_items) loop
    select * into v_product from public.products where id = (v_item ->> 'product_id')::uuid;

    insert into public.order_items (order_id, product_id, product_name, quantity, unit_price, size, color)
    values (
      v_order_id,
      v_product.id,
      v_product.name,
      (v_item ->> 'quantity')::int,
      v_product.price,
      nullif(v_item ->> 'size', ''),
      nullif(v_item ->> 'color', '')
    );
  end loop;

  return query select v_order_id, v_number;
end;
$$;

revoke all on function public.create_order(jsonb, text, jsonb, text, text, text) from public, anon;
grant execute on function public.create_order(jsonb, text, jsonb, text, text, text) to authenticated;