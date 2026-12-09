-- Email on profiles, so admins can search users
alter table public.profiles add column if not exists email text;

update public.profiles p
set email = u.email
from auth.users u
where u.id = p.id and p.email is null;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, new.raw_user_meta_data ->> 'full_name', new.email);
  return new;
end;
$$;

-- Nobody can change a profile's email from the browser
create or replace function public.lock_profile_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := old.email;
  return new;
end;
$$;

drop trigger if exists profiles_lock_email on public.profiles;
create trigger profiles_lock_email
  before update on public.profiles
  for each row execute function public.lock_profile_email();

-- The last admin can never be demoted
create or replace function public.protect_last_admin()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.role = 'admin' and new.role <> 'admin' then
    if (select count(*) from public.profiles where role = 'admin') <= 1 then
      raise exception 'You cannot remove the last admin.';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_last_admin on public.profiles;
create trigger profiles_protect_last_admin
  before update on public.profiles
  for each row execute function public.protect_last_admin();

-- Last sign-in info for the Users page (admins only)
create or replace function public.admin_user_activity()
returns table (user_id uuid, last_sign_in_at timestamptz, email_confirmed_at timestamptz)
language plpgsql
security definer
stable
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed.';
  end if;

  return query
    select u.id, u.last_sign_in_at, u.email_confirmed_at from auth.users u;
end;
$$;

revoke all on function public.admin_user_activity() from public, anon;
grant execute on function public.admin_user_activity() to authenticated;