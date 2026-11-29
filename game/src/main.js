// EMBER CLASH — bootstrap and game loop. Wires the canvas, the input, the
// sound bank and the match together, steps the simulation on a fixed
// 60 Hz clock, and hands the screenshot scenes to shots.js when the page
// is opened with ?shot=<name>.

import { VIEW } from './config.js';
import { Match } from './game.js';
import { Input } from './input.js';
import { drawFrame } from './render.js';
import { stageShot } from './shots.js';
import { SoundBank } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? '7') || 7;
const shot = params.get('shot');
const match = new Match(seed);
const input = new Input();
const sounds = new SoundBank();
input.attach(window);

if (shot) {
  stageShot(match, shot);
} else {
  match.phase = 'title';
}

let last = performance.now();
let announced = '';

function announce(text) {
  if (text === announced) return;
  announced = text;
  status.textContent = text;
}

function frame(now) {
  const frameInput = input.frame();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  sounds.unlock();
  if (frameInput.actions.has('KeyM')) sounds.muted = !sounds.muted;
  if (frameInput.actions.has('KeyC') && match.phase === 'fight') {
    match.cpuEnabled = !match.cpuEnabled;
  }

  // Mouse clicks on the title screen and the match-end screen.
  const click = frameInput.mouse.clicked
    ? { x: frameInput.mouse.clickedX, y: frameInput.mouse.clickedY }
    : null;
  const clickedStart = click && match.phase === 'title';
  const clickedRematch = click && match.phase === 'matchEnd';

  if (match.phase === 'title' && (frameInput.actions.has('Enter') || clickedStart)) {
    sounds.click();
    sounds.bell();
    match.startMatch();
  } else if (match.phase === 'matchEnd' && (frameInput.actions.has('Enter') || clickedRematch)) {
    sounds.click();
    match.startMatch();
  }

  // Feed the fighters their keys; the match turns them into moves.
  if (match.phase === 'fight') {
    match.applyInput(match.pyra, frameInput.p1, match.clock);
    if (!match.cpuEnabled) match.applyInput(match.azura, frameInput.p2, match.clock);
  }

  // Sound effects follow the match's own event log.
  const events = match.events.splice(0, match.events.length);
  for (const e of events) {
    if (/KOs/.test(e)) sounds.ko();
    else if (/hits/.test(e) && /Kick/.test(e)) sounds.kick();
    else if (/hits/.test(e)) sounds.punch();
    else if (/blocks/.test(e)) sounds.block();
    else if (/Round \d+ begins/.test(e)) sounds.bell();
  }
  if (match.phase === 'fight' && match.banner === 'FIGHT!' && match.phaseTime < dt * 2) {
    sounds.bell();
  }

  match.update(dt);
  drawFrame(ctx, match, now / 1000);

  // Screen-reader status line: the phase and the score, in words.
  announce(
    match.phase === 'title'
      ? 'Ember Clash title screen. Press Enter to fight.'
      : match.phase === 'matchEnd'
        ? `${match.matchWinner ? match.matchWinner.name : 'Nobody'} wins the match. Press Enter for a rematch.`
        : `Round ${match.round}. Pyra ${match.pyra.health} health, ${match.pyra.roundsWon} rounds. ` +
          `Azura ${match.azura.health} health, ${match.azura.roundsWon} rounds. ${Math.ceil(match.timeLeft)} seconds left.`,
  );

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
