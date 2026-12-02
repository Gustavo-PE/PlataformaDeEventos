-- Plataforma de Eventos - initial database schema and access rules.
-- All public tables have RLS enabled. Registration writes are exposed only
-- through transactional RPCs so event capacity cannot be bypassed.

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;

create type public.app_role as enum ('client', 'admin');
create type public.event_status as enum (
  'draft',
  'published',
  'cancelled',
  'completed'
);
create type public.registration_status as enum ('registered', 'cancelled');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text,
  role public.app_role not null default 'client',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint profiles_full_name_length check (
    full_name is null or char_length(trim(full_name)) between 2 and 120
  ),
  constraint profiles_phone_length check (
    phone is null or char_length(trim(phone)) between 8 and 20
  )
);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  street text not null,
  number text,
  complement text,
  neighborhood text not null,
  city text not null,
  state text not null,
  postal_code text,
  capacity integer not null,
  is_active boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint locations_name_length check (char_length(trim(name)) between 2 and 120),
  constraint locations_state_length check (char_length(trim(state)) between 2 and 50),
  constraint locations_positive_capacity check (capacity > 0)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  location_id uuid not null references public.locations (id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  capacity integer,
  status public.event_status not null default 'draft',
  image_url text,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint events_title_length check (char_length(trim(title)) between 3 and 160),
  constraint events_description_not_blank check (char_length(trim(description)) > 0),
  constraint events_valid_period check (ends_at > starts_at),
  constraint events_positive_capacity check (capacity is null or capacity > 0)
);

create table public.event_registrations (
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_id uuid not null references public.events (id) on delete cascade,
  status public.registration_status not null default 'registered',
  registered_at timestamptz not null default timezone('utc', now()),
  cancelled_at timestamptz,
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, event_id),
  constraint registrations_cancelled_at_consistency check (
    (status = 'registered' and cancelled_at is null)
    or (status = 'cancelled' and cancelled_at is not null)
  )
);

create index events_location_id_idx on public.events (location_id);
create index events_status_starts_at_idx on public.events (status, starts_at);
create index registrations_event_status_idx
  on public.event_registrations (event_id, status);
create index registrations_user_status_idx
  on public.event_registrations (user_id, status);

-- Draft and published events reserve their location. Adjacent events are valid
-- because the end instant is excluded from the time range.
alter table public.events
  add constraint events_no_location_schedule_overlap
  exclude using gist (
    location_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  )
  where (status in ('draft', 'published'));

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger locations_set_updated_at
before update on public.locations
for each row execute function public.set_updated_at();

create trigger events_set_updated_at
before update on public.events
for each row execute function public.set_updated_at();

create trigger registrations_set_updated_at
before update on public.event_registrations
for each row execute function public.set_updated_at();

-- A browser/API user can never promote a profile by changing the role column.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'Profile roles can only be changed by a trusted server role.'
      using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger profiles_protect_role
before update on public.profiles
for each row execute function public.protect_profile_role();

-- Preserve the creator as an audit field after an event has been inserted.
create or replace function public.protect_event_creator()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.created_by is distinct from old.created_by
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'The event creator cannot be changed.' using errcode = '42501';
  end if;

  return new;
end;
$$;

create trigger events_protect_creator
before update on public.events
for each row execute function public.protect_event_creator();

-- Keep the event capacity within the physical location capacity.
create or replace function public.validate_event_location_capacity()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_location_capacity integer;
  v_location_active boolean;
begin
  if tg_op = 'UPDATE'
     and new.location_id is not distinct from old.location_id
     and new.capacity is not distinct from old.capacity then
    return new;
  end if;

  select capacity, is_active
    into v_location_capacity, v_location_active
  from public.locations
  where id = new.location_id;

  if not found then
    raise exception 'Location does not exist.' using errcode = '23503';
  end if;

  if not v_location_active then
    raise exception 'Inactive locations cannot receive new events.'
      using errcode = '23514';
  end if;

  if new.capacity is not null and new.capacity > v_location_capacity then
    raise exception 'Event capacity (%) exceeds location capacity (%).',
      new.capacity, v_location_capacity
      using errcode = '23514';
  end if;

  return new;
end;
$$;

create trigger events_validate_location_capacity
before insert or update on public.events
for each row execute function public.validate_event_location_capacity();

-- Every Auth user automatically receives a non-privileged profile.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  );

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Locking the event serializes competing registrations and guarantees that
-- the number of active registrations cannot exceed its effective capacity.
create or replace function public.register_for_event(p_event_id uuid)
returns public.event_registrations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_status public.event_status;
  v_starts_at timestamptz;
  v_capacity integer;
  v_registered_count integer;
  v_registration public.event_registrations;
begin
  if v_user_id is null then
    raise exception 'Authentication is required.' using errcode = '28000';
  end if;

  select e.status, e.starts_at, coalesce(e.capacity, l.capacity)
    into v_status, v_starts_at, v_capacity
  from public.events as e
  join public.locations as l on l.id = e.location_id
  where e.id = p_event_id
  for update of e;

  if not found then
    raise exception 'Event not found.' using errcode = 'P0002';
  end if;

  if v_status <> 'published' then
    raise exception 'Only published events accept registrations.'
      using errcode = '22023';
  end if;

  if v_starts_at <= now() then
    raise exception 'Registration is closed for this event.'
      using errcode = '22023';
  end if;

  if exists (
    select 1
    from public.event_registrations
    where user_id = v_user_id
      and event_id = p_event_id
      and status = 'registered'
  ) then
    raise exception 'User is already registered for this event.'
      using errcode = '23505';
  end if;

  select count(*)
    into v_registered_count
  from public.event_registrations
  where event_id = p_event_id
    and status = 'registered';

  if v_registered_count >= v_capacity then
    raise exception 'Event is full.' using errcode = 'P0001';
  end if;

  insert into public.event_registrations (
    user_id,
    event_id,
    status,
    registered_at,
    cancelled_at
  )
  values (
    v_user_id,
    p_event_id,
    'registered',
    timezone('utc', now()),
    null
  )
  on conflict (user_id, event_id) do update
  set status = 'registered',
      registered_at = excluded.registered_at,
      cancelled_at = null
  returning * into v_registration;

  return v_registration;
end;
$$;

create or replace function public.cancel_event_registration(p_event_id uuid)
returns public.event_registrations
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_registration public.event_registrations;
begin
  if v_user_id is null then
    raise exception 'Authentication is required.' using errcode = '28000';
  end if;

  update public.event_registrations
  set status = 'cancelled',
      cancelled_at = timezone('utc', now())
  where user_id = v_user_id
    and event_id = p_event_id
    and status = 'registered'
  returning * into v_registration;

  if not found then
    raise exception 'Active registration not found.' using errcode = 'P0002';
  end if;

  return v_registration;
end;
$$;

alter table public.profiles enable row level security;
alter table public.locations enable row level security;
alter table public.events enable row level security;
alter table public.event_registrations enable row level security;

create policy profiles_select_own
on public.profiles
for select
to authenticated
using (id = auth.uid());

create policy profiles_select_admin
on public.profiles
for select
to authenticated
using (public.is_admin());

create policy profiles_update_own
on public.profiles
for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

create policy locations_select_active
on public.locations
for select
to authenticated
using (is_active or public.is_admin());

create policy locations_manage_admin
on public.locations
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy events_select_published
on public.events
for select
to authenticated
using (status = 'published' or public.is_admin());

create policy events_select_registered
on public.events
for select
to authenticated
using (
  exists (
    select 1
    from public.event_registrations as registration
    where registration.event_id = events.id
      and registration.user_id = auth.uid()
  )
);

create policy events_insert_admin
on public.events
for insert
to authenticated
with check (public.is_admin() and created_by = auth.uid());

create policy events_update_admin
on public.events
for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy events_delete_admin
on public.events
for delete
to authenticated
using (public.is_admin());

create policy registrations_select_own
on public.event_registrations
for select
to authenticated
using (user_id = auth.uid());

create policy registrations_select_admin
on public.event_registrations
for select
to authenticated
using (public.is_admin());

-- Start from no implicit API access and grant only the operations used by the app.
revoke all on table public.profiles from anon, authenticated;
revoke all on table public.locations from anon, authenticated;
revoke all on table public.events from anon, authenticated;
revoke all on table public.event_registrations from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (full_name, phone) on table public.profiles to authenticated;

grant select, insert, update, delete on table public.locations to authenticated;
grant select, insert, update, delete on table public.events to authenticated;
grant select on table public.event_registrations to authenticated;

revoke all on function public.is_admin() from public, anon, authenticated;
revoke all on function public.register_for_event(uuid) from public, anon, authenticated;
revoke all on function public.cancel_event_registration(uuid) from public, anon, authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.protect_profile_role() from public, anon, authenticated;
revoke all on function public.protect_event_creator() from public, anon, authenticated;
revoke all on function public.validate_event_location_capacity() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.register_for_event(uuid) to authenticated;
grant execute on function public.cancel_event_registration(uuid) to authenticated;

comment on table public.profiles is 'Application profile for each Supabase Auth user.';
comment on table public.locations is 'Physical locations available for events.';
comment on table public.events is 'Events created and managed by administrators.';
comment on table public.event_registrations is 'Current and cancelled user registrations.';
comment on function public.register_for_event(uuid) is
  'Registers the authenticated user while enforcing publication, date and capacity rules.';
comment on function public.cancel_event_registration(uuid) is
  'Cancels the authenticated user registration without deleting its history.';
