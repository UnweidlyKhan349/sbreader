-- SB Reader accounts: run this once in your Supabase project's SQL editor
-- (Dashboard -> SQL Editor -> New query -> paste -> Run).
--
-- Sign-up and login are Supabase Auth's own (email + password). These
-- tables hold what an account keeps: bookmarks, answers (for the Stats
-- page) and settings. Row-level security lets each person read and change
-- only their own rows; the anon key in js/config.js can't see anyone else's.

create table if not exists public.bookmarks (
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  question_id integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, question_id)
);

create table if not exists public.answers (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  question_id integer not null,
  mode text not null check (mode in ('solo', 'mp')),
  result text not null check (result in ('correct', 'incorrect', 'skipped')),
  subject text,
  qtype text,
  format text,
  tournament text,
  created_at timestamptz not null default now()
);
create index if not exists answers_user_created on public.answers (user_id, created_at desc);
-- Added November 2026, for the Tossup Stats / Bonus Stats and Graphs pages:
-- what the answer scored (4, 0 or -4; a wrong interrupt is result
-- 'incorrect' with -4 points) and its celerity, the share of the question
-- still unread at the buzz. A project set up from an earlier copy of this
-- file gets the columns when it's run again; until then answers are saved
-- without them (earlier answers count as 4 for a right answer and 0
-- otherwise, with no celerity).
alter table public.answers add column if not exists points smallint check (points between -4 and 4);
alter table public.answers add column if not exists celerity real check (celerity between 0 and 1);

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users (id) on delete cascade default auth.uid(),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- How big one row may be (added December 22, 2026), so one account can't fill
-- the project's storage. The site's own rows are far smaller. Rows saved
-- before are left alone (not valid).
alter table public.user_settings drop constraint if exists user_settings_size;
alter table public.user_settings add constraint user_settings_size check (octet_length(data::text) <= 100000) not valid;
alter table public.answers drop constraint if exists answers_size;
alter table public.answers add constraint answers_size check (
  char_length(coalesce(subject, '')) <= 40 and char_length(coalesce(qtype, '')) <= 40
  and char_length(coalesce(format, '')) <= 40 and char_length(coalesce(tournament, '')) <= 200) not valid;

alter table public.bookmarks enable row level security;
alter table public.answers enable row level security;
alter table public.user_settings enable row level security;

drop policy if exists "own bookmarks" on public.bookmarks;
create policy "own bookmarks" on public.bookmarks
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own answers" on public.answers;
create policy "own answers" on public.answers
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own settings" on public.user_settings;
create policy "own settings" on public.user_settings
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- Multiplayer room list (optional). Games themselves run browser to browser;
-- these two tables only let the lobby page list rooms with their player
-- counts ("12 players - 3 online"), keep a room's players (and scores) after
-- everyone has left, and tell public rooms from private ones. Players don't
-- need an account; see "Who may change what" below for how rows are
-- protected. The checks keep each row small and well formed.
create table if not exists public.mp_rooms (
  name text primary key check (name ~ '^[a-z0-9-]{1,32}$' or name ~ '^pub-[a-z]{1,16}$'),
  is_public boolean not null default true,
  is_permanent boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.mp_players (
  room text not null references public.mp_rooms (name) on delete cascade,
  pid text not null check (pid ~ '^[A-Za-z0-9_-]{8,40}$'),
  username text not null check (char_length(username) between 1 and 24),
  score integer not null default 0 check (score between -100000 and 100000),
  correct integer not null default 0 check (correct between 0 and 100000),
  incorrect integer not null default 0 check (incorrect between 0 and 100000),
  negs integer not null default 0 check (negs between 0 and 100000),
  cel_sum real not null default 0 check (cel_sum between 0 and 100000),
  cel_n integer not null default 0 check (cel_n between 0 and 100000),
  last_seen timestamptz not null default now(),
  primary key (room, pid)
);
-- Added November 2026 (negs, and celerity as a sum and count): a project
-- set up from an earlier copy of this file gets the columns when it's run
-- again.
alter table public.mp_players add column if not exists negs integer not null default 0 check (negs between 0 and 100000);
alter table public.mp_players add column if not exists cel_sum real not null default 0 check (cel_sum between 0 and 100000);
alter table public.mp_players add column if not exists cel_n integer not null default 0 check (cel_n between 0 and 100000);
-- A named room's settings when last played (added November 2026; see
-- mp_save_settings). Like everything else about a room, they last until the
-- daily reset at 08:00 UTC (mp_last_restart; mp_sweep deletes them). Until
-- November 22, 2026 they were kept for 30 days after the room was last played.
create table if not exists public.mp_room_settings (
  room text primary key check (room ~ '^[a-z0-9-]{1,32}$'),
  settings jsonb not null check (jsonb_typeof(settings) = 'object' and octet_length(settings::text) <= 8000),
  saved_at timestamptz not null default now()
);
create index if not exists mp_room_settings_saved_at on public.mp_room_settings (saved_at);
alter table public.mp_room_settings enable row level security;
revoke all on public.mp_room_settings from anon, authenticated;
create index if not exists mp_players_last_seen on public.mp_players (last_seen desc);
create index if not exists mp_rooms_updated_at on public.mp_rooms (updated_at);

alter table public.mp_rooms enable row level security;
alter table public.mp_players enable row level security;

-- Who may change what (rewritten November 2026). Players have no account,
-- so ownership is a secret each browser keeps (localStorage sb_mp_secret):
-- a player row stores a hash of its browser's secret and only that secret
-- can update it; a room stores its creator's, and only the creator can make
-- it public or private. The tables can't be read or written directly any
-- more; the site calls the three functions below, which:
--   mp_list()        lists public rooms (never private ones) with counts
--   mp_totals()      active players and rooms, private ones included (below)
--   mp_roster(room)  a room's players, by its exact name (no secrets)
--   mp_heartbeat(..) adds or updates this browser's own row; the server
--                    sets last_seen, and a room's "permanent" flag follows
--                    its name (only the built-in pub-* rooms are)
--   mp_leave(..)     marks this browser's own row offline (below)
alter table public.mp_rooms add column if not exists owner_hash text;
alter table public.mp_players add column if not exists secret_hash text;

drop policy if exists "anyone reads rooms" on public.mp_rooms;
drop policy if exists "anyone lists a room" on public.mp_rooms;
drop policy if exists "anyone updates a room" on public.mp_rooms;
drop policy if exists "anyone reads players" on public.mp_players;
drop policy if exists "anyone adds a player" on public.mp_players;
drop policy if exists "anyone updates a player" on public.mp_players;
-- (With row-level security on and no policies, nobody gets at the rows
-- except through the functions.)
revoke all on public.mp_rooms, public.mp_players from anon, authenticated;

-- How long things last, as on QB Reader (rewritten November 2026). QB Reader
-- keeps rooms and players in its server's memory and restarts the server
-- every day at 08:00 UTC, so:
--   * an offline player's score stays until the next restart (no timer per
--     player), whether or not they played;
--   * a room stays until the next restart, whether or not anyone is in it
--     and however little was played in it (until November 13, 2026 a public
--     room hardly played in went 90 seconds after its last player left);
--   * the built-in rooms stay, and start each day with no players.
-- Nothing here runs on a clock: the functions that read leave out what has
-- lapsed, and every heartbeat deletes it (mp_sweep). "In the room" means a
-- heartbeat in the last 90 seconds. Players who stay in a room through
-- 08:00 UTC keep playing, with their scores.
-- (From November 13 to 14, 2026 a player who left without having heard or
-- answered a question was taken off at once, which needed a count of the
-- questions each player had heard. Both are gone.)
alter table public.mp_players drop column if exists heard;

create or replace function public.mp_last_restart()
returns timestamptz
language sql stable set search_path = public as $$
  select (date_trunc('day', (now() at time zone 'UTC') - interval '8 hours') + interval '8 hours') at time zone 'UTC';
$$;

-- (Until December 22, 2026 two more functions asked this of one row at a
-- time: mp_player_live and mp_room_live.)
drop function if exists public.mp_player_live(public.mp_players);
drop function if exists public.mp_room_live(public.mp_rooms);

create or replace function public.mp_sweep()
returns void
language sql security definer set search_path = public as $$
  -- (The time of the last restart is worked out once and the index on it
  -- used, not once per row, since December 22, 2026: every heartbeat runs
  -- this, and with a few thousand players it took tens of milliseconds.)
  delete from mp_rooms where not is_permanent and updated_at < (select mp_last_restart());
  delete from mp_players where last_seen < (select mp_last_restart());
  delete from mp_room_settings where saved_at < (select mp_last_restart());
$$;

create or replace function public.mp_list()
returns table (name text, is_public boolean, is_permanent boolean, players integer, online integer)
language sql stable security definer set search_path = public as $$
  select r.name, r.is_public, r.is_permanent,
         count(p.pid)::integer,
         count(p.pid) filter (where p.last_seen > now() - interval '90 seconds')::integer
  from mp_rooms r left join mp_players p on p.room = r.name and p.last_seen >= (select mp_last_restart())
  where r.is_public and (r.is_permanent or r.updated_at >= (select mp_last_restart()))
  group by r.name, r.is_public, r.is_permanent;
$$;

-- (Dropped first: its columns changed, when heard came and went.)
drop function if exists public.mp_roster(text);
create function public.mp_roster(p_room text)
returns table (pid text, username text, score integer, correct integer, incorrect integer,
               negs integer, cel_sum real, cel_n integer, last_seen timestamptz)
language sql stable security definer set search_path = public as $$
  select p.pid, p.username, p.score, p.correct, p.incorrect, p.negs, p.cel_sum, p.cel_n, p.last_seen
  from mp_players p join mp_rooms r on r.name = p.room
  where p.room = p_room and (r.is_permanent or r.updated_at >= (select mp_last_restart())) and p.last_seen >= (select mp_last_restart());
$$;

-- The built-in rooms, by name (General and one per subject but Energy; see
-- publicLobbies in js/mp-rules.js, and add a row here with a new subject).
-- Only these are public and permanent; other "pub-" names are refused (the
-- site never makes one: SBMpRules.cleanRoomName drops the prefix), so a
-- named room can't share a built-in room's record.
create or replace function public.mp_is_builtin(p_room text)
returns boolean
language sql immutable set search_path = public as $$
  select p_room in ('pub-all', 'pub-bio', 'pub-chem', 'pub-ess', 'pub-math', 'pub-phys');
$$;

-- Records from before the allowlist: a named "pub-..." room isn't a
-- built-in one.
delete from public.mp_rooms where name like 'pub-%' and not public.mp_is_builtin(name);
update public.mp_rooms set is_permanent = public.mp_is_builtin(name), is_public = is_public or public.mp_is_builtin(name)
  where is_permanent <> public.mp_is_builtin(name);

-- A player's connection (PeerJS) ID, from their heartbeat (added November
-- 2026): someone joining asks the players in the room who's there as well
-- as the room's door, so a door on a slow connection doesn't hold them up.
-- Anyone at the door gets the same IDs, so they're no secret.
alter table public.mp_players add column if not exists peer text check (peer ~ '^[A-Za-z0-9_-]{1,64}$');

-- The version with p_heard (November 13 to 14, 2026), and the one before
-- p_peer (until November 15, 2026), are dropped.
drop function if exists public.mp_heartbeat(text, boolean, text, text, text, integer, integer, integer, integer, real, integer, integer);
drop function if exists public.mp_heartbeat(text, boolean, text, text, text, integer, integer, integer, integer, real, integer);
create or replace function public.mp_heartbeat(
  p_room text, p_is_public boolean, p_pid text, p_secret text, p_username text,
  p_score integer, p_correct integer, p_incorrect integer, p_negs integer, p_cel_sum real, p_cel_n integer,
  p_peer text default null)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  h text;
  existing text;
begin
  if p_secret is null or char_length(p_secret) not between 16 and 128 then
    raise exception 'bad secret';
  end if;
  if p_room like 'pub-%' and not mp_is_builtin(p_room) then
    raise exception 'reserved room name';
  end if;
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  -- What has lapsed goes first (see "How long things last" above), so a
  -- room that is gone starts again as a new one, with this player as its
  -- creator.
  perform mp_sweep();
  -- The room: created by the first player to report it; only that player
  -- can change whether it's listed. Built-in rooms are always public.
  insert into mp_rooms (name, is_public, is_permanent, owner_hash, updated_at)
  values (p_room, p_is_public or mp_is_builtin(p_room), mp_is_builtin(p_room), h, now())
  on conflict (name) do update set
    is_public = case when mp_rooms.owner_hash = h and not mp_is_builtin(mp_rooms.name)
                     then excluded.is_public else mp_rooms.is_public end,
    owner_hash = coalesce(mp_rooms.owner_hash, excluded.owner_hash),
    updated_at = now();
  -- The player: this browser's own row only.
  select secret_hash into existing from mp_players where room = p_room and pid = p_pid;
  if found and existing is not null and existing <> h then
    return false;
  end if;
  if p_peer is not null and p_peer !~ '^[A-Za-z0-9_-]{1,64}$' then
    p_peer := null;
  end if;
  insert into mp_players (room, pid, username, score, correct, incorrect, negs, cel_sum, cel_n, last_seen, secret_hash, peer)
  values (p_room, p_pid, p_username, p_score, p_correct, p_incorrect, p_negs, p_cel_sum, p_cel_n, now(), h, p_peer)
  on conflict (room, pid) do update set
    username = excluded.username, score = excluded.score, correct = excluded.correct,
    incorrect = excluded.incorrect, negs = excluded.negs, cel_sum = excluded.cel_sum,
    cel_n = excluded.cel_n, last_seen = now(), secret_hash = excluded.secret_hash, peer = excluded.peer;
  return true;
end;
$$;

-- (From anon and authenticated by name too: Supabase gives both every new
-- function by default.)
revoke all on function public.mp_last_restart(), public.mp_sweep() from public, anon, authenticated;
revoke all on function public.mp_list(), public.mp_roster(text),
  public.mp_heartbeat(text, boolean, text, text, text, integer, integer, integer, integer, real, integer, text) from public;
grant execute on function public.mp_list(), public.mp_roster(text),
  public.mp_heartbeat(text, boolean, text, text, text, integer, integer, integer, integer, real, integer, text) to anon, authenticated;

-- Leaving (added November 2026): a player who closes the tab or goes back
-- to the lobby stops counting as online at once, instead of for up to 90
-- seconds after their last heartbeat, so the lobby's "N active players in
-- M active rooms" is right. Their row (and score) stays, offline.
create or replace function public.mp_leave(p_room text, p_pid text, p_secret text)
returns void
language sql security definer set search_path = public as $$
  update mp_players
  set last_seen = greatest(mp_last_restart(), now() - interval '90 seconds')
  where room = p_room and pid = p_pid
    and secret_hash = encode(sha256(convert_to(coalesce(p_secret, ''), 'UTF8')), 'hex')
    and last_seen > now() - interval '90 seconds';
$$;
revoke all on function public.mp_leave(text, text, text) from public;
grant execute on function public.mp_leave(text, text, text) to anon, authenticated;

-- Room owners (added November 2026). A named room's owner is the browser
-- that created it, as on QB Reader: it shows a crown and can ban
-- players. The owner proves who they are to the other players by signing
-- with a key only their browser holds; owner_key is its public half. These
-- columns keep a room's owner and bans after everyone has left, so the room
-- comes back the same.
--   mp_room(room)        the room's listing, owner key, bans and players, in
--                        one call (null: no such room)
--   mp_set_room(..)      the creator's browser (owner_hash) records its key
--                        and bans; creates the room if new
alter table public.mp_rooms add column if not exists owner_key text check (char_length(owner_key) <= 200);
alter table public.mp_rooms add column if not exists banned text[] not null default '{}' check (cardinality(banned) <= 500);
-- Controlled rooms (only the owner changes the settings) were taken out in
-- November 2026: their switch and the old six-argument mp_set_room go.
alter table public.mp_rooms drop column if exists controlled;
drop function if exists public.mp_set_room(text, text, boolean, text, text[], boolean);

-- A ban lasts 30 minutes, as on QB Reader (added November 2026; before, a
-- ban was for good). ban_times has when each began: { pid: ms since 1970 },
-- set here, by the server's clock. `banned` is kept as the list of pids.
-- Bans from before this have no time and are over.
alter table public.mp_rooms add column if not exists ban_times jsonb not null default '{}'::jsonb;
-- The room list's count leaves out a player the room's owner banned in the
-- last 30 minutes (since December 6, 2026): the room hides them, so the
-- list said one more player than the room showed. (mp_list is made again
-- here, once ban_times exists.)
create or replace function public.mp_list()
returns table (name text, is_public boolean, is_permanent boolean, players integer, online integer)
language sql stable security definer set search_path = public as $$
  select r.name, r.is_public, r.is_permanent,
         count(p.pid)::integer,
         count(p.pid) filter (where p.last_seen > now() - interval '90 seconds')::integer
  from mp_rooms r left join mp_players p on p.room = r.name and p.last_seen >= (select mp_last_restart())
    and not coalesce((r.ban_times ->> p.pid)::bigint > (extract(epoch from now()) * 1000)::bigint - 1800000, false)
  where r.is_public and (r.is_permanent or r.updated_at >= (select mp_last_restart()))
  group by r.name, r.is_public, r.is_permanent;
$$;
-- The lobby's "N active players in M active rooms" counts every room,
-- private ones too (since December 21, 2026; before, only the listed
-- rooms): the players online now, and the rooms with at least one of them.
-- Only the two numbers come back, never a private room's name.
create or replace function public.mp_totals()
returns table (players integer, rooms integer)
language sql stable security definer set search_path = public as $$
  select count(p.pid)::integer, count(distinct p.room)::integer
  from mp_rooms r join mp_players p on p.room = r.name and p.last_seen >= (select mp_last_restart())
    and not coalesce((r.ban_times ->> p.pid)::bigint > (extract(epoch from now()) * 1000)::bigint - 1800000, false)
  where (r.is_permanent or r.updated_at >= (select mp_last_restart())) and p.last_seen > now() - interval '90 seconds';
$$;
revoke all on function public.mp_totals() from public;
grant execute on function public.mp_totals() to anon, authenticated;
-- Room settings were kept on mp_rooms for a day (November 15, 2026), and so
-- went at the daily reset: what that column holds moves to mp_room_settings.
do $$
begin
  if exists (select 1 from information_schema.columns
             where table_schema = 'public' and table_name = 'mp_rooms' and column_name = 'settings') then
    execute 'insert into public.mp_room_settings (room, settings)
             select name, settings from public.mp_rooms
             where settings is not null and name ~ ''^[a-z0-9-]{1,32}$''
             on conflict (room) do nothing';
    execute 'alter table public.mp_rooms drop column settings';
  end if;
end $$;

create or replace function public.mp_room(p_room text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'is_public', r.is_public, 'owner_key', r.owner_key,
    'settings', (select s.settings from mp_room_settings s where s.room = r.name and s.saved_at >= mp_last_restart()),
    'banned', coalesce((select jsonb_agg(e.key) from jsonb_each_text(r.ban_times) e
      where e.value::bigint > (extract(epoch from now()) * 1000)::bigint - 1800000), '[]'::jsonb),
    'ban_times', coalesce((select jsonb_object_agg(e.key, e.value::bigint) from jsonb_each_text(r.ban_times) e
      where e.value::bigint > (extract(epoch from now()) * 1000)::bigint - 1800000), '{}'::jsonb),
    'players', coalesce((select jsonb_agg(jsonb_build_object(
        'pid', p.pid, 'username', p.username, 'score', p.score, 'correct', p.correct, 'incorrect', p.incorrect,
        'negs', p.negs, 'cel_sum', p.cel_sum, 'cel_n', p.cel_n, 'last_seen', p.last_seen,
        'peer', case when p.last_seen > now() - interval '90 seconds' then p.peer end))
      from mp_players p where p.room = r.name and p.last_seen >= (select mp_last_restart())), '[]'::jsonb))
  from mp_rooms r where r.name = p_room and (r.is_permanent or r.updated_at >= (select mp_last_restart()));
$$;

create or replace function public.mp_set_room(
  p_room text, p_secret text, p_is_public boolean, p_owner_key text, p_banned text[])
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  h text;
  n integer;
  now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  bans jsonb;
begin
  if p_secret is null or char_length(p_secret) not between 16 and 128 then
    raise exception 'bad secret';
  end if;
  if p_room like 'pub-%' then
    return false; -- the built-in rooms have no owner, and no other room is named pub-*
  end if;
  if p_owner_key is not null and p_owner_key !~ '^[A-Za-z0-9_-]{20,100}\.[A-Za-z0-9_-]{20,100}$' then
    raise exception 'bad owner key';
  end if;
  if exists (select 1 from unnest(coalesce(p_banned, '{}')) b where b !~ '^[A-Za-z0-9_-]{8,40}$') then
    raise exception 'bad ban list';
  end if;
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  perform mp_sweep(); -- a room that is gone can be made again, by anyone
  -- Each ban keeps the time it began while it's still running; a new one
  -- (or one that had run out) begins now.
  select coalesce(jsonb_object_agg(x.b, coalesce(old.t, now_ms)), '{}'::jsonb) into bans
  from (select distinct b from unnest(coalesce(p_banned[1:500], '{}')) b) x
  left join lateral (
    select (r.ban_times ->> x.b)::bigint as t from mp_rooms r
    where r.name = p_room and r.ban_times ? x.b and (r.ban_times ->> x.b)::bigint > now_ms - 1800000
  ) old on true;
  insert into mp_rooms (name, is_public, is_permanent, owner_hash, owner_key, banned, ban_times, updated_at)
  values (p_room, coalesce(p_is_public, true), false, h, p_owner_key,
          coalesce(p_banned[1:500], '{}'), bans, now())
  on conflict (name) do update set
    -- The key is set once; after that only the bans change.
    owner_key = coalesce(mp_rooms.owner_key, excluded.owner_key),
    owner_hash = coalesce(mp_rooms.owner_hash, excluded.owner_hash),
    banned = excluded.banned,
    ban_times = excluded.ban_times
  where mp_rooms.owner_hash is null or mp_rooms.owner_hash = h;
  get diagnostics n = row_count;
  return n > 0;
end;
$$;

revoke all on function public.mp_room(text), public.mp_set_room(text, text, boolean, text, text[]) from public;
grant execute on function public.mp_room(text), public.mp_set_room(text, text, boolean, text, text[]) to anon, authenticated;

-- Room settings (added November 2026): a named room keeps its settings
-- (filters, switches, reading speed, public or private, locked or not) in
-- mp_room_settings and opens with them again, until the daily reset at
-- 08:00 UTC. Saving them also sets whether the room is listed. Any player now in the
-- room (their own live row, by their browser's secret) can save them; the
-- coordinator does after each change. Built-in rooms keep their fixed
-- settings and save nothing.
--   mp_save_settings(..)     saves them
--   mp_saved_settings(room)  reads them, for a room nobody is in (mp_room
--                            has them for one that's open)
create or replace function public.mp_save_settings(p_room text, p_pid text, p_secret text, p_settings jsonb)
returns boolean
language plpgsql security definer set search_path = public as $$
declare
  h text;
begin
  if p_secret is null or char_length(p_secret) not between 16 and 128 then
    raise exception 'bad secret';
  end if;
  if p_room is null or p_room !~ '^[a-z0-9-]{1,32}$' or p_room like 'pub-%' then
    return false;
  end if;
  if p_settings is null or jsonb_typeof(p_settings) <> 'object' or octet_length(p_settings::text) > 8000 then
    raise exception 'bad settings';
  end if;
  h := encode(sha256(convert_to(p_secret, 'UTF8')), 'hex');
  if not exists (select 1 from mp_players p where p.room = p_room and p.pid = p_pid and p.secret_hash = h
                 and p.last_seen > now() - interval '90 seconds') then
    return false;
  end if;
  insert into mp_room_settings (room, settings, saved_at) values (p_room, p_settings, now())
  on conflict (room) do update set settings = excluded.settings, saved_at = now();
  -- Whether the room is listed (added November 24, 2026): in a room any
  -- player can make it public or private, so the room's record follows the
  -- settings it is saved with, not only its creator's heartbeat. Before, a
  -- room someone else made private stayed on the lobby's list.
  if jsonb_typeof(p_settings -> 'isPublic') = 'boolean' then
    update mp_rooms set is_public = (p_settings ->> 'isPublic')::boolean
    where name = p_room and not is_permanent and is_public <> (p_settings ->> 'isPublic')::boolean;
  end if;
  return true;
end;
$$;
revoke all on function public.mp_save_settings(text, text, text, jsonb) from public;
grant execute on function public.mp_save_settings(text, text, text, jsonb) to anon, authenticated;

create or replace function public.mp_saved_settings(p_room text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select s.settings from mp_room_settings s
  where s.room = p_room and s.saved_at >= mp_last_restart();
$$;
revoke all on function public.mp_saved_settings(text) from public;
grant execute on function public.mp_saved_settings(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Problem reports and "I was right" clicks (added November 2026).
-- Anyone can add a row (logged in or not); nobody can read them through the
-- site: read them in the dashboard (Table Editor, or the queries in the
-- README's "Reports" section). Running this file again is safe.

create table if not exists public.question_reports (
  id bigint generated always as identity primary key,
  question_id integer not null check (question_id > 0),
  reason text not null check (reason in ('answer', 'question', 'figure', 'subject', 'other')),
  note text check (char_length(note) <= 500),
  page text check (char_length(page) <= 40),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists question_reports_question on public.question_reports (question_id);

-- A player overrode a wrong grade to correct: what they typed and the key.
-- An answer that keeps showing up here belongs in the accept list.
create table if not exists public.answer_overrides (
  id bigint generated always as identity primary key,
  question_id integer not null check (question_id > 0),
  typed text not null check (char_length(typed) between 1 and 200),
  answer_key text check (char_length(answer_key) <= 300),
  mode text not null check (mode in ('solo', 'mp')),
  user_id uuid references auth.users (id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists answer_overrides_question on public.answer_overrides (question_id);

alter table public.question_reports enable row level security;
alter table public.answer_overrides enable row level security;

-- Insert only, and only as yourself (or as nobody, logged out).
drop policy if exists "anyone reports" on public.question_reports;
create policy "anyone reports" on public.question_reports
  for insert with check (user_id is null or user_id = auth.uid());
drop policy if exists "anyone logs an override" on public.answer_overrides;
create policy "anyone logs an override" on public.answer_overrides
  for insert with check (user_id is null or user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Community question stats (added November 2026), as on QB Reader: every
-- play of a question (in Play, and your own buzzes in Multiplayer), with or
-- without an account, for the Stats link on question cards. Nobody reads or
-- writes the table directly: question_play adds a row and question_stats
-- sums one question's rows. No account is stored with a play. Running this
-- file again is safe.

create table if not exists public.question_plays (
  id bigint generated always as identity primary key,
  question_id integer not null check (question_id > 0),
  qtype text not null check (qtype in ('tossup', 'bonus')),
  result text not null check (result in ('correct', 'incorrect', 'neg', 'unanswered')),
  celerity real check (celerity between 0 and 1),
  mode text not null check (mode in ('solo', 'mp')),
  created_at timestamptz not null default now()
);
create index if not exists question_plays_question on public.question_plays (question_id);
alter table public.question_plays enable row level security;
revoke all on public.question_plays from anon, authenticated;
-- A play can be changed later by whoever sent it, and nobody else (an "I
-- was right" on an earlier question; added November 22, 2026): the page
-- sends a random key with the play and keeps it, and only its hash is
-- stored. question_play_change takes the key, for a day after the play.
alter table public.question_plays add column if not exists change_hash text;
create index if not exists question_plays_change on public.question_plays (change_hash) where change_hash is not null;

create or replace function public.question_play(p_question_id integer, p_qtype text, p_result text, p_celerity real, p_mode text)
returns void
language sql security definer set search_path = public as $$
  insert into question_plays (question_id, qtype, result, celerity, mode)
  values (p_question_id, p_qtype, p_result, case when p_result = 'correct' then p_celerity end, p_mode);
$$;
-- The same, with the key that lets the sender change it later.
create or replace function public.question_play(p_question_id integer, p_qtype text, p_result text, p_celerity real, p_mode text, p_key text)
returns void
language sql security definer set search_path = public as $$
  insert into question_plays (question_id, qtype, result, celerity, mode, change_hash)
  values (p_question_id, p_qtype, p_result, case when p_result = 'correct' then p_celerity end, p_mode,
          case when char_length(p_key) between 16 and 64 then encode(sha256(convert_to(p_key, 'UTF8')), 'hex') end);
$$;
-- Changes the play sent with this key (within a day): its result and, for a
-- right answer, its celerity. True when a play was changed.
create or replace function public.question_play_change(p_key text, p_result text, p_celerity real)
returns boolean
language sql security definer set search_path = public as $$
  with changed as (
    update question_plays
       set result = p_result,
           celerity = case when p_result = 'correct' and p_celerity between 0 and 1 then p_celerity end
     where char_length(p_key) between 16 and 64
       and p_result in ('correct', 'incorrect', 'neg', 'unanswered')
       and change_hash = encode(sha256(convert_to(p_key, 'UTF8')), 'hex')
       and created_at > now() - interval '1 day'
    returning 1
  )
  select exists (select 1 from changed);
$$;

create or replace function public.question_stats(p_question_id integer)
returns table (heard integer, correct integer, incorrect integer, negs integer, unanswered integer, cel_sum real, cel_n integer)
language sql stable security definer set search_path = public as $$
  select count(*)::integer,
         count(*) filter (where result = 'correct')::integer,
         count(*) filter (where result = 'incorrect')::integer,
         count(*) filter (where result = 'neg')::integer,
         count(*) filter (where result = 'unanswered')::integer,
         coalesce(sum(celerity) filter (where result = 'correct' and celerity is not null), 0)::real,
         count(celerity) filter (where result = 'correct')::integer
  from question_plays where question_id = p_question_id;
$$;

revoke all on function public.question_play(integer, text, text, real, text) from public;
revoke all on function public.question_play(integer, text, text, real, text, text) from public;
revoke all on function public.question_play_change(text, text, real) from public;
grant execute on function public.question_play(integer, text, text, real, text, text) to anon, authenticated;
grant execute on function public.question_play_change(text, text, real) to anon, authenticated;
revoke all on function public.question_stats(integer) from public;
grant execute on function public.question_play(integer, text, text, real, text) to anon, authenticated;
grant execute on function public.question_stats(integer) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Schema version (added November 2026). The site asks for it (js/account.js)
-- and says in the browser console when the database is behind what it
-- expects, so a missed re-run of this file shows up instead of the site
-- quietly doing without. It's made last: a run that stops partway through
-- leaves the old number. Raise it (here and SCHEMA_VERSION in
-- js/account.js, to the date) whenever this file gains something the site
-- uses.
create or replace function public.sb_schema_version()
returns integer
language sql immutable as $$
  select 20261221;
$$;
revoke all on function public.sb_schema_version() from public;
grant execute on function public.sb_schema_version() to anon, authenticated;
