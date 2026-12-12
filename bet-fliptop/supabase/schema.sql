-- BET by Mark Balen — FlipTop battle predictions (virtual points only)
-- Run this whole file once in Supabase -> SQL Editor.

-- ───────── Tables ─────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  points integer not null default 1000 check (points >= 0),
  wins integer not null default 0,
  total_predictions integer not null default 0,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index if not exists profiles_username_key on public.profiles (lower(username));

create table if not exists public.battles (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  event_label text,
  event_date timestamptz not null,
  fighter_a text not null,
  fighter_b text not null,
  odds_a numeric(5,2) not null check (odds_a > 1 and odds_a <= 99),
  odds_b numeric(5,2) not null check (odds_b > 1 and odds_b <= 99),
  status text not null default 'open' check (status in ('open','locked','settled','cancelled')),
  winner text check (winner in ('a','b')),
  image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  battle_id uuid not null references public.battles(id) on delete restrict,
  pick text not null check (pick in ('a','b')),
  stake integer not null check (stake >= 10),
  odds numeric(5,2) not null,
  status text not null default 'pending' check (status in ('pending','won','lost','refunded')),
  payout integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, battle_id)
);
create index if not exists predictions_battle_idx on public.predictions (battle_id);

-- ───────── Helpers ─────────
create or replace function public.is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare base text; uname text;
begin
  base := regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email, '@', 1)), '[^A-Za-z0-9_]', '', 'g');
  if char_length(base) < 3 then base := 'user' || base; end if;
  base := left(base, 20);
  uname := base;
  while exists (select 1 from public.profiles where lower(username) = lower(uname)) loop
    uname := base || floor(random() * 9000 + 1000)::int;
  end loop;
  insert into public.profiles (id, username) values (new.id, uname);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.guard_battle_update() returns trigger
language plpgsql as $$
begin
  if old.status in ('settled','cancelled') and (
       new.status <> old.status or new.winner is distinct from old.winner
       or new.odds_a <> old.odds_a or new.odds_b <> old.odds_b) then
    raise exception 'Closed battles cannot be modified';
  end if;
  if new.status in ('settled','cancelled') and old.status not in ('settled','cancelled')
     and coalesce(current_setting('app.settling', true), '') <> '1' then
    raise exception 'Use the settle or cancel action';
  end if;
  return new;
end $$;

drop trigger if exists battles_guard on public.battles;
create trigger battles_guard before update on public.battles
  for each row execute function public.guard_battle_update();

-- ───────── Row level security ─────────
alter table public.profiles enable row level security;
alter table public.battles enable row level security;
alter table public.predictions enable row level security;

drop policy if exists "profiles readable" on public.profiles;
create policy "profiles readable" on public.profiles for select using (true);

drop policy if exists "battles readable" on public.battles;
create policy "battles readable" on public.battles for select using (true);
drop policy if exists "battles admin insert" on public.battles;
create policy "battles admin insert" on public.battles for insert
  with check (public.is_admin() and status in ('open','locked'));
drop policy if exists "battles admin update" on public.battles;
create policy "battles admin update" on public.battles for update
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "battles admin delete" on public.battles;
create policy "battles admin delete" on public.battles for delete using (public.is_admin());

drop policy if exists "predictions own or admin" on public.predictions;
create policy "predictions own or admin" on public.predictions for select
  using (user_id = auth.uid() or public.is_admin());

-- Clients never write profiles or predictions directly; only the functions below do.
revoke insert, update, delete on public.profiles from anon, authenticated;
revoke insert, update, delete on public.predictions from anon, authenticated;

-- ───────── Game functions ─────────
create or replace function public.place_prediction(p_battle uuid, p_pick text, p_stake integer)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); b public.battles; o numeric;
begin
  if uid is null then raise exception 'Please log in first'; end if;
  if p_pick not in ('a','b') then raise exception 'Invalid pick'; end if;
  if p_stake is null or p_stake < 10 then raise exception 'Minimum stake is 10 points'; end if;
  select * into b from public.battles where id = p_battle for share;
  if not found then raise exception 'Battle not found'; end if;
  if b.status <> 'open' then raise exception 'Predictions are closed for this battle'; end if;
  if exists (select 1 from public.predictions where user_id = uid and battle_id = p_battle) then
    raise exception 'You already predicted this battle';
  end if;
  update public.profiles set points = points - p_stake, total_predictions = total_predictions + 1
    where id = uid and points >= p_stake;
  if not found then raise exception 'Not enough points'; end if;
  o := case when p_pick = 'a' then b.odds_a else b.odds_b end;
  insert into public.predictions (user_id, battle_id, pick, stake, odds) values (uid, p_battle, p_pick, p_stake, o);
end $$;

create or replace function public.settle_battle(p_battle uuid, p_winner text)
returns void language plpgsql security definer set search_path = public as $$
declare b public.battles;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_winner not in ('a','b') then raise exception 'Invalid winner'; end if;
  select * into b from public.battles where id = p_battle for update;
  if not found then raise exception 'Battle not found'; end if;
  if b.status in ('settled','cancelled') then raise exception 'Battle is already closed'; end if;
  perform set_config('app.settling', '1', true);
  update public.predictions
     set status = case when pick = p_winner then 'won' else 'lost' end,
         payout = case when pick = p_winner then floor(stake * odds)::int else 0 end
   where battle_id = p_battle and status = 'pending';
  update public.profiles p set points = p.points + x.payout, wins = p.wins + 1
    from public.predictions x
   where x.battle_id = p_battle and x.status = 'won' and x.user_id = p.id;
  update public.battles set status = 'settled', winner = p_winner where id = p_battle;
end $$;

create or replace function public.cancel_battle(p_battle uuid)
returns void language plpgsql security definer set search_path = public as $$
declare b public.battles;
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  select * into b from public.battles where id = p_battle for update;
  if not found then raise exception 'Battle not found'; end if;
  if b.status in ('settled','cancelled') then raise exception 'Battle is already closed'; end if;
  perform set_config('app.settling', '1', true);
  update public.profiles p set points = p.points + x.stake, total_predictions = greatest(p.total_predictions - 1, 0)
    from public.predictions x
   where x.battle_id = p_battle and x.status = 'pending' and x.user_id = p.id;
  update public.predictions set status = 'refunded', payout = stake
   where battle_id = p_battle and status = 'pending';
  update public.battles set status = 'cancelled' where id = p_battle;
end $$;

create or replace function public.admin_set_admin(p_user uuid, p_value boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  if p_user = auth.uid() and not p_value then raise exception 'You cannot remove your own admin access'; end if;
  update public.profiles set is_admin = p_value where id = p_user;
end $$;

create or replace function public.admin_grant_points(p_user uuid, p_amount integer)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Admins only'; end if;
  update public.profiles set points = greatest(points + p_amount, 0) where id = p_user;
end $$;

create or replace function public.battle_stats(p_battle uuid)
returns table (pick text, total bigint, staked bigint)
language sql security definer stable set search_path = public as $$
  select pick, count(*), coalesce(sum(stake), 0)::bigint from public.predictions where battle_id = p_battle group by pick
$$;

revoke all on function public.place_prediction(uuid, text, integer) from public, anon;
revoke all on function public.settle_battle(uuid, text) from public, anon;
revoke all on function public.cancel_battle(uuid) from public, anon;
revoke all on function public.admin_set_admin(uuid, boolean) from public, anon;
revoke all on function public.admin_grant_points(uuid, integer) from public, anon;
grant execute on function public.place_prediction(uuid, text, integer) to authenticated;
grant execute on function public.settle_battle(uuid, text) to authenticated;
grant execute on function public.cancel_battle(uuid) to authenticated;
grant execute on function public.admin_set_admin(uuid, boolean) to authenticated;
grant execute on function public.admin_grant_points(uuid, integer) to authenticated;
grant execute on function public.battle_stats(uuid) to anon, authenticated;

-- ───────── Seed: the battle from the poster ─────────
insert into public.battles (event_name, event_label, event_date, fighter_a, fighter_b, odds_a, odds_b, status, image_url)
select 'Ahon 17', 'Ahon 17, December 19 - 20, 2026', '2026-12-19T12:00:00+08', 'Loonie', 'Mhot', 1.60, 2.00, 'open', '/poster.jpg'
where not exists (select 1 from public.battles where event_name = 'Ahon 17' and fighter_a = 'Loonie' and fighter_b = 'Mhot');
