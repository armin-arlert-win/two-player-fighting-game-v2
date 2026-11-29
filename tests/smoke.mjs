// EMBER CLASH — 7 smoke tests. Run from the repository root:
//   node tests/smoke.mjs
// Exit 0 when every test passes, 1 otherwise. Tests 1–4 drive the pure
// game logic in Node (no browser needed); tests 5–7 check the files, the
// screenshots and the main.ts hand-in.

import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Match } from '../game/src/game.js';

const here = fileURLToPath(new URL('.', import.meta.url));
const root = join(here, '..');
let passed = 0;
let failed = 0;

function check(name, ok, detail = '') {
  if (ok) {
    passed++;
    console.log(`PASS  ${name}`);
  } else {
    failed++;
    console.log(`FAIL  ${name} ${detail}`);
  }
}

function freshFight() {
  const m = new Match(7);
  m.cpuEnabled = false;
  m.startMatch();
  m.phase = 'fight';
  m.phaseTime = 5; // past the FIGHT! banner
  m.banner = '';
  return m;
}

function step(m, seconds) {
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) m.update(1 / 60);
}

// -- 1. A punch in range lands, deals its damage and builds meter. ---------
{
  const m = freshFight();
  m.pyra.x = 500;
  m.azura.x = 600; // gap 100, inside the jab's 92 + body reach
  m.pyra.startAttack('punch');
  m.pyra.moveTime = 0.08; // inside the active frames
  step(m, 1 / 60);
  check(
    '1 punch in range hits for 6 and builds meter',
    m.azura.health === 94 && m.pyra.meter === 8,
    `(azura health ${m.azura.health}, pyra meter ${m.pyra.meter})`,
  );
}

// -- 2. Reach is real: the jab whiffs where the kick still connects. -------
{
  const m = freshFight();
  m.pyra.x = 500;
  m.azura.x = 680; // gap 180: past the jab (92), inside the kick (138)
  m.pyra.startAttack('punch');
  m.pyra.moveTime = 0.08;
  step(m, 1 / 60);
  const jabWhiffed = m.azura.health === 100;
  m.pyra.setState('idle');
  m.pyra.startAttack('kick');
  m.pyra.moveTime = 0.15; // inside the kick's active frames
  step(m, 1 / 60);
  check(
    '2 jab whiffs at 180px, kick connects',
    jabWhiffed && m.azura.health === 88,
    `(azura health ${m.azura.health})`,
  );
}

// -- 3. Blocking turns a hit into chip damage; a shard can be blocked. ----
{
  const m = freshFight();
  m.pyra.x = 500;
  m.azura.x = 600;
  m.azura.setState('block');
  m.pyra.startAttack('punch');
  m.pyra.moveTime = 0.08;
  step(m, 1 / 60);
  const chip = m.azura.health === 99 && m.azura.state === 'blockstun';
  // Now a projectile, blocked the same way.
  const m2 = freshFight();
  m2.pyra.x = 400;
  m2.azura.x = 800;
  m2.pyra.meter = 100;
  m2.pyra.startAttack('special');
  m2.spawnProjectile(m2.pyra);
  m2.azura.setState('block');
  step(m2, 1.2);
  check(
    '3 block chips 1 damage, blocked shard chips 1',
    chip && m2.azura.health === 99 && m2.projectiles.length === 0,
    `(azura health ${m2.azura.health}, projectiles left ${m2.projectiles.length})`,
  );
}

// -- 4. A K.O. ends the round, two rounds win the match, time decides. -----
{
  const m = freshFight();
  m.pyra.x = 500;
  m.azura.x = 600;
  m.azura.health = 6;
  m.pyra.startAttack('punch');
  m.pyra.moveTime = 0.08;
  step(m, 1 / 60);
  const ko = m.phase === 'roundEnd' && m.pyra.roundsWon === 1 && m.azura.state === 'ko';
  // Timeout: the healthier fighter takes the round.
  const m2 = freshFight();
  m2.pyra.health = 80;
  m2.azura.health = 50;
  m2.timeLeft = 0.01;
  step(m2, 1 / 60);
  const timeout = m2.phase === 'roundEnd' && m2.roundWinner === m2.pyra;
  // Two KOs win the match.
  const m3 = freshFight();
  m3.pyra.roundsWon = 1;
  m3.pyra.x = 500;
  m3.azura.x = 600;
  m3.azura.health = 6;
  m3.pyra.startAttack('punch');
  m3.pyra.moveTime = 0.08;
  step(m3, 1 / 60);
  check(
    '4 KO ends round, timeout picks healthier fighter, 2nd KO wins match',
    ko && timeout && m3.matchWinner === m3.pyra,
    `(ko=${ko} timeout=${timeout} winner=${m3.matchWinner?.name ?? 'none'})`,
  );
}

// -- 5. The game ships as local files only; the entry layout is complete. --
{
  const required = [
    'game/index.html', 'game/src/main.js', 'game/src/config.js', 'game/src/moves.js',
    'game/src/fighter.js', 'game/src/game.js', 'game/src/input.js', 'game/src/render.js',
    'game/src/audio.js', 'game/src/shots.js', 'main.ts', 'serve.ts', 'shots.json',
    'LICENSE', 'README.md', 'vendor/makefun-game.ts', '.makefun/owner.json',
  ];
  const missing = required.filter((f) => !existsSync(join(root, f)));
  let external = [];
  const sources = readdirSync(join(root, 'game/src')).map((f) => join(root, 'game/src', f));
  sources.push(join(root, 'game/index.html'));
  for (const file of sources) {
    const text = readFileSync(file, 'utf8');
    const hits = text.match(/https?:\/\/[^\s"'`)]+/g) ?? [];
    if (hits.length > 0) external.push(`${file.split('/').pop()}: ${hits.join(', ')}`);
  }
  const readme = readFileSync(join(root, 'README.md'), 'utf8');
  const badgesOk =
    readme.includes('best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/reward.svg') &&
    readme.includes('best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/rank.svg') &&
    readme.includes('best-two-player-fighting-game-20261129-1200/armin-arlert-win/two-player-fighting-game-v2/leaderboard.svg');
  check(
    '5 all entry files present, no external URLs, 3 correct badges',
    missing.length === 0 && external.length === 0 && badgesOk,
    `(missing: ${missing.join(', ') || 'none'}; external: ${external.join('; ') || 'none'}; badges: ${badgesOk})`,
  );
}

// -- 6. Four screenshots, each a 1280x720 JPEG under 256 KiB. ---------------
function jpegSize(buffer) {
  // Walk the JPEG markers to the first Start-Of-Frame segment.
  let i = 2;
  while (i < buffer.length - 1) {
    if (buffer[i] !== 0xff) { i++; continue; }
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buffer.readUInt16BE(i + 5), width: buffer.readUInt16BE(i + 7) };
    }
    const len = buffer.readUInt16BE(i + 2);
    i += 2 + len;
  }
  return null;
}
{
  const shots = ['1-cover.jpg', '2-special.jpg', '3-ko.jpg', '4-title.jpg'];
  const problems = [];
  for (const name of shots) {
    const file = join(root, 'screenshots', name);
    if (!existsSync(file)) { problems.push(`${name} missing`); continue; }
    const buf = readFileSync(file);
    if (buf[0] !== 0xff || buf[1] !== 0xd8) problems.push(`${name} is not a JPEG`);
    const size = jpegSize(buf);
    if (!size) problems.push(`${name} has no SOF marker`);
    else if (size.width !== 1280 || size.height !== 720) problems.push(`${name} is ${size.width}x${size.height}`);
    if (buf.length > 262144) problems.push(`${name} is ${buf.length} bytes (max 262144)`);
  }
  check('6 four 1280x720 JPEG screenshots under 256 KiB', problems.length === 0, `(${problems.join('; ')})`);
}

// -- 7. main.ts runs twice and writes byte-identical output. ----------------
{
  let ok = false;
  let detail = '';
  try {
    execSync('rm -rf /tmp/ember-out1 /tmp/ember-out2', { stdio: 'ignore' });
    execSync('mkdir -p /tmp/ember-out1 /tmp/ember-out2', { stdio: 'ignore' });
    execSync('MAKEFUN_OUTPUT_DIR=/tmp/ember-out1 node main.ts', { cwd: root, stdio: 'pipe' });
    execSync('MAKEFUN_OUTPUT_DIR=/tmp/ember-out2 node main.ts', { cwd: root, stdio: 'pipe' });
    const hashTree = (dir) => {
      const h = createHash('sha256');
      const walk = (d) => {
        for (const name of readdirSync(d).sort()) {
          const full = join(d, name);
          if (statSync(full).isDirectory()) walk(full);
          else { h.update(name); h.update(readFileSync(full)); }
        }
      };
      walk(dir);
      return h.digest('hex');
    };
    const dossier = JSON.parse(readFileSync('/tmp/ember-out1/dossier.json', 'utf8'));
    const same = hashTree('/tmp/ember-out1') === hashTree('/tmp/ember-out2');
    ok = same && typeof dossier === 'object' && dossier !== null;
    detail = `(identical=${same}, dossier keys=${Object.keys(dossier).join(',')})`;
  } catch (err) {
    detail = `(${String(err.message).split('\n')[0]})`;
  }
  check('7 main.ts runs twice, byte-identical, dossier.json valid', ok, detail);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
