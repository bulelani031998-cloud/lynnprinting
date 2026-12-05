-- Quote pricing + delivery fields
alter table public.quotes
  add column quote_amount numeric(10,2),
  add column quote_note text,
  add column quote_valid_until date,
  add column quote_sent_at timestamptz,
  add column accepted_at timestamptz,
  add column quote_token uuid not null default gen_random_uuid();

alter table public.quotes
  add constraint quotes_token_key unique (quote_token),
  add constraint quotes_amount_range check (quote_amount is null or (quote_amount >= 0 and quote_amount < 100000000)),
  add constraint quotes_note_len check (quote_note is null or char_length(quote_note) <= 2000);

-- Visitors may only submit the request part. They cannot fill in pricing or acceptance.
drop policy if exists "quotes_insert" on public.quotes;

create policy "quotes_insert" on public.quotes
  for insert to anon, authenticated
  with check (
    status = 'new'
    and (user_id is null or user_id = (select auth.uid()))
    and quote_amount is null
    and quote_note is null
    and quote_valid_until is null
    and quote_sent_at is null
    and accepted_at is null
  );

-- The customer's private quote page reads through this function, using the secret link.
-- It never reveals their email or phone.
create or replace function public.get_quote_by_token(p_token uuid)
returns table (
  name text,
  service text,
  description text,
  quote_amount numeric,
  quote_note text,
  quote_valid_until date,
  quote_sent_at timestamptz,
  accepted_at timestamptz,
  status text
)
language sql
security definer
stable
set search_path = ''
as $$
  select q.name, q.service, q.description, q.quote_amount, q.quote_note,
         q.quote_valid_until, q.quote_sent_at, q.accepted_at, q.status
  from public.quotes q
  where q.quote_token = p_token
    and q.quote_sent_at is not null
    and q.quote_amount is not null;
$$;

revoke all on function public.get_quote_by_token(uuid) from public;
grant execute on function public.get_quote_by_token(uuid) to anon, authenticated;