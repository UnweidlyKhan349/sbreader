// supabase/schema.sql on a real Postgres, set up as Supabase sets a project
// up (its roles, auth.uid() and default permissions): it runs twice without
// an error, and one account or player can't touch another's rows. Skipped
// where Postgres isn't installed (GitHub's Ubuntu runners have it).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, spawnSync } = require('child_process');

const LIB = '/usr/lib/postgresql';
const bin = (fs.existsSync(LIB) ? fs.readdirSync(LIB).sort((a, b) => b - a) : [])
  .map((v) => path.join(LIB, v, 'bin')).find((d) => fs.existsSync(path.join(d, 'initdb')));
// initdb refuses to run as root: the postgres user does it then.
const root = process.getuid && process.getuid() === 0;
const pgUser = root ? spawnSync('id', ['-u', 'postgres'], { encoding: 'utf8' }).stdout.trim() : '';
const skip = !bin || (root && !pgUser) ? 'Postgres is not installed' : false;

const SUPABASE = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; create table auth.users (id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant usage on schema auth, public to anon, authenticated;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');`;

test('the Supabase schema runs (twice) and keeps accounts, players and rooms apart', { skip }, async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sbpg-'));
  const as = root ? { uid: Number(pgUser), cwd: '/' } : {};
  if (root) fs.chownSync(dir, Number(pgUser), -1);
  const data = path.join(dir, 'd');
  const run = (cmd, args) => execFileSync(path.join(bin, cmd), args, { stdio: 'ignore', ...as });
  t.after(() => {
    try { run('pg_ctl', ['-D', data, '-m', 'immediate', 'stop']); } catch (e) { /* never started */ }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  run('initdb', ['-D', data, '-U', 'postgres', '-A', 'trust', '-N']);
  run('pg_ctl', ['-D', data, '-w', '-o', `-k ${dir} -c listen_addresses= -c fsync=off`, '-l', path.join(dir, 'log'), 'start']);
  // One statement (or script) as the owner, an anonymous visitor, or an
  // account: { out } or { error }.
  const sql = (text, who = 'postgres') => {
    const account = /^[12]$/.test(who) ? `${who.repeat(8)}-${who.repeat(4)}-${who.repeat(4)}-${who.repeat(4)}-${who.repeat(12)}` : '';
    const role = who === 'postgres' ? '' : `set role ${account ? 'authenticated' : 'anon'}; set request.jwt.claim.sub = '${account}';\n`;
    const r = spawnSync(path.join(bin, 'psql'), ['-h', dir, '-U', 'postgres', '-d', 'postgres', '-qAt', '-v', 'ON_ERROR_STOP=1'], { input: role + text, encoding: 'utf8', maxBuffer: 1 << 26 });
    return r.status === 0 ? { out: r.stdout.trim() } : { error: r.stderr };
  };
  const ok = (text, who) => { const r = sql(text, who); assert.ok(!r.error, r.error); return r.out; };
  const refused = (text, who, why) => { const r = sql(text, who); assert.ok(r.error, `not refused: ${text}`); assert.match(r.error, why, text); };

  ok(SUPABASE);
  const schema = fs.readFileSync(path.join(__dirname, '..', 'supabase', 'schema.sql'), 'utf8');
  ok(schema);
  ok(schema);

  // Accounts: only their own rows.
  ok("insert into bookmarks (question_id) values (1); insert into answers (question_id, mode, result) values (1, 'solo', 'correct'); insert into user_settings (data) values ('{\"a\":1}')", '1');
  for (const who of ['2', 'anon']) {
    assert.strictEqual(ok('select (select count(*) from bookmarks) + (select count(*) from answers) + (select count(*) from user_settings)', who), '0');
    ok("update answers set result = 'skipped'; delete from bookmarks", who);
    refused("insert into bookmarks (user_id, question_id) values ('11111111-1111-1111-1111-111111111111', 9)", who, /row-level security/);
    for (const table of ['mp_rooms', 'mp_players', 'mp_room_settings', 'question_plays']) refused(`select * from ${table}`, who, /permission denied/);
    for (const table of ['question_reports', 'answer_overrides']) assert.strictEqual(ok(`select count(*) from ${table}`, who), '0');
  }
  assert.strictEqual(ok('select result, (select count(*) from bookmarks) from answers', '1'), 'correct|1');
  refused("insert into question_reports (question_id, reason, user_id) values (1, 'other', '11111111-1111-1111-1111-111111111111')", '2', /row-level security/);
  // One row can't fill the project's storage.
  refused("insert into user_settings (data) values (jsonb_build_object('a', repeat('x', 200000)))", '2', /user_settings_size/);
  refused("insert into answers (question_id, mode, result, subject) values (1, 'solo', 'correct', repeat('x', 5000))", '2', /answers_size/);

  // Players and rooms: only with the browser's own secret.
  const beat = (room, pid, secret, name, isPublic = true, score = 0) => ok(`select mp_heartbeat('${room}', ${isPublic}, '${pid}', '${secret}', '${name}', ${score}, 0, 0, 0, 0, 0)`, 'anon');
  assert.strictEqual(beat('den', 'player-one', 'secret-of-player-one', 'Ann', false), 't');
  assert.strictEqual(beat('den', 'player-one', 'secret-of-someone-else', 'Eve', true, 999), 'f', "another browser can't take over a player");
  assert.strictEqual(ok("select username, score from mp_roster('den')", 'anon'), 'Ann|0');
  assert.strictEqual(ok('select count(*) from mp_list()', 'anon'), '0', 'a private room is not listed');
  assert.strictEqual(ok('select players, rooms from mp_totals()', 'anon'), '1|1', 'but it is counted');
  assert.strictEqual(ok("select mp_set_room('den', 'secret-of-someone-else', true, null, array['player-one'])", 'anon'), 'f', 'only the owner bans');
  assert.strictEqual(ok(`select mp_save_settings('den', 'player-one', 'secret-of-someone-else', '{"isPublic":true}')`, 'anon'), 'f');
  assert.strictEqual(ok(`select mp_save_settings('den', 'player-one', 'secret-of-player-one', '{"isPublic":true}')`, 'anon'), 't');
  assert.strictEqual(ok('select name, players, online from mp_list()', 'anon'), 'den|1|1');
  assert.strictEqual(ok("select mp_set_room('den', 'secret-of-player-one', true, null, array['player-one'])", 'anon'), 't');
  assert.strictEqual(ok('select name, players, online from mp_list()', 'anon'), 'den|0|0', 'a banned player is not counted');
  // The built-in rooms keep their own settings, and no other pub- room is made.
  assert.strictEqual(beat('pub-all', 'player-two', 'secret-of-player-two', 'Bob', false), 't');
  assert.strictEqual(ok(`select mp_save_settings('pub-all', 'player-two', 'secret-of-player-two', '{"isPublic":false}')`, 'anon'), 'f');
  assert.strictEqual(ok("select mp_room('pub-all') ->> 'is_public', mp_saved_settings('pub-all') is null", 'anon'), 'true|t');
  refused("select mp_heartbeat('pub-mine', true, 'player-two', 'secret-of-player-two', 'Bob', 0, 0, 0, 0, 0, 0)", 'anon', /reserved room name/);
  refused('select mp_sweep()', 'anon', /permission denied/);

  // The daily reset: a lapsed room and its players go at the next heartbeat;
  // a built-in room stays, empty.
  ok("update mp_players set last_seen = now() - interval '2 days'; update mp_rooms set updated_at = now() - interval '2 days'");
  assert.strictEqual(ok('select name, players from mp_list()', 'anon'), 'pub-all|0');
  assert.strictEqual(ok("select mp_room('den') is null", 'anon'), 't');
  beat('other', 'player-two', 'secret-of-player-two', 'Bob');
  assert.strictEqual(ok("select string_agg(name, ',' order by name) from mp_rooms"), 'other,pub-all');
  assert.strictEqual(ok('select count(*) from mp_players'), '1');

  // Question stats: a play is changed only with its own key.
  ok("select question_play(7, 'tossup', 'incorrect', 0.5, 'solo', 'a-key-only-they-have')", 'anon');
  assert.strictEqual(ok("select question_play_change('some-other-long-key', 'correct', 0.5), question_play_change(null, 'correct', 0.5)", 'anon'), 'f|f');
  assert.strictEqual(ok("select question_play_change('a-key-only-they-have', 'correct', 0.5)", 'anon'), 't');
  assert.strictEqual(ok('select heard, correct, cel_sum from question_stats(7)', 'anon'), '1|1|0.5');
});
