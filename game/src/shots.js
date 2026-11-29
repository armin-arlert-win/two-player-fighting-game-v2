// Deterministic screenshot scenes. Each one stages the match into a fixed
// state — fighters, health, projectiles, banner — and then freezes the
// simulation, so every render of the same scene is the same frame.
// These are real states of the game's own simulation, reached by setting
// the same fields a fight would set, never a composited image.

import { FIGHTER, GROUND_Y } from './config.js';

// Stage a scene on a match that has just been constructed. `name` comes
// from the ?shot= query parameter.
export function stageShot(match, name) {
  const pyra = match.pyra;
  const azura = match.azura;

  if (name === 'cover') {
    // Mid-fight clash, round 2: Pyra's jab lands on Azura's guard, sparks
    // flying, both health bars already dented, the clock at 47.
    match.startMatch();
    match.round = 2;
    match.pyra.roundsWon = 1;
    match.phase = 'fight';
    match.phaseTime = 99; // past the FIGHT! banner
    match.banner = '';
    match.timeLeft = 47;
    pyra.x = 540;
    pyra.health = 76;
    pyra.meter = 58;
    pyra.facing = 1;
    pyra.setState('attack');
    pyra.move = 'punch';
    pyra.moveTime = 0.09; // inside the active frames
    azura.x = 710;
    azura.health = 52;
    azura.meter = 34;
    azura.facing = -1;
    azura.setState('block');
    azura.blocking = true;
    match.burst(668, GROUND_Y - 200, '#ffb347', 14, 320);
    match.burst(668, GROUND_Y - 200, '#ffffff', 6, 200);
    match.addFloater(668, GROUND_Y - 240, 'BLOCK', '#cfe8ff');
  } else if (name === 'special') {
    // Both fighters loose their projectiles at once: a fireball and a frost
    // shard race at each other across the arena, trails burning behind them.
    match.startMatch();
    match.phase = 'fight';
    match.phaseTime = 99;
    match.banner = '';
    match.timeLeft = 38;
    pyra.x = 380;
    pyra.health = 88;
    pyra.meter = 12;
    pyra.facing = 1;
    pyra.setState('attack');
    pyra.move = 'special';
    pyra.moveTime = 0.2;
    azura.x = 900;
    azura.health = 91;
    azura.meter = 6;
    azura.facing = -1;
    azura.setState('attack');
    azura.move = 'special';
    azura.moveTime = 0.2;
    match.spawnProjectile(pyra);
    match.spawnProjectile(azura);
    // Step the projectiles toward the middle so the shot catches them mid-air.
    for (const p of match.projectiles) p.x += p.vx * 0.55;
    match.projectiles[0].x = 590;
    match.projectiles[1].x = 690;
  } else if (name === 'ko') {
    // The round ends: Azura is down, Pyra stands in her victory pose under
    // the K.O. banner, the clock stopped at 23.
    match.startMatch();
    match.round = 2;
    match.pyra.roundsWon = 1;
    match.phase = 'roundEnd';
    match.phaseTime = 0.4;
    match.timeScale = 1;
    match.timeLeft = 23;
    match.banner = 'K.O.!';
    match.bannerSub = 'Pyra takes round 2';
    pyra.x = 480;
    pyra.health = 41;
    pyra.meter = 80;
    pyra.facing = 1;
    pyra.setState('win');
    azura.x = 830;
    azura.health = 0;
    azura.meter = 45;
    azura.facing = -1;
    azura.setState('ko');
    match.burst(830, GROUND_Y - 140, '#ffffff', 20, 380);
    match.burst(830, GROUND_Y - 140, '#ff6a1f', 14, 280);
  } else {
    // Anything else (including 'title') shows the title screen.
    match.phase = 'title';
    match.phaseTime = 0;
    match.banner = '';
    pyra.x = 430;
    pyra.facing = 1;
    pyra.setState('idle');
    azura.x = 850;
    azura.facing = -1;
    azura.setState('idle');
  }

  match.frozen = true;
  match.timeScale = 1;
  match.hitstop = 0;
  match.shake = 0;
}

// The shot names this game knows, in the order shots.json lists them.
export const SHOT_NAMES = ['cover', 'special', 'ko', 'title'];
