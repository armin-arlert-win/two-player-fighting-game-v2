// Canvas rendering for EMBER CLASH: the volcanic stage, the two fighters
// drawn as original vector characters, the HUD, the banners and the title
// screen. No images are loaded — every pixel is drawn from code.

import { ARENA, COLORS, FIGHTER, GROUND_Y, MATCH, STAGE, VIEW } from './config.js';
import { makeRng, range } from './random.js';

const W = VIEW.width;
const H = VIEW.height;

// The stage's mountain silhouettes and floor cracks are seeded once so the
// backdrop is identical in every render.
const stageRng = makeRng(20261129);
const farPeaks = [];
for (let i = 0; i <= 12; i++) {
  farPeaks.push({ x: (i / 12) * W, y: 300 + stageRng() * 130 });
}
const nearPeaks = [];
for (let i = 0; i <= 9; i++) {
  nearPeaks.push({ x: (i / 9) * W, y: 400 + stageRng() * 90 });
}
const floorCracks = [];
for (let i = 0; i < 14; i++) {
  floorCracks.push({
    x: range(stageRng, 60, 1220),
    y: range(stageRng, GROUND_Y + 12, 700),
    len: range(stageRng, 18, 60),
    ang: range(stageRng, -0.5, 0.5),
  });
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function circle(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function outlinedText(ctx, text, x, y, font, fill, stroke, lineWidth) {
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = lineWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

// ---- the stage ------------------------------------------------------------

function drawStage(ctx, match, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, STAGE.skyTop);
  sky.addColorStop(0.45, STAGE.skyMid);
  sky.addColorStop(0.8, STAGE.skyLow);
  sky.addColorStop(1, STAGE.horizon);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, GROUND_Y + 2);

  // Low sun burning on the horizon.
  const sun = ctx.createRadialGradient(640, 520, 10, 640, 520, 190);
  sun.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  sun.addColorStop(0.35, 'rgba(255, 140, 60, 0.55)');
  sun.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(380, 300, 520, 440);
  circle(ctx, 640, 520, 46, '#ffd682');

  // Far mountains, then the near ridge with its smoking volcano.
  ctx.fillStyle = STAGE.mountainFar;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (const p of farPeaks) ctx.lineTo(p.x, p.y);
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  for (const p of nearPeaks) ctx.lineTo(p.x, p.y);
  ctx.lineTo(W, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  // Volcano cone and its glowing crater.
  ctx.fillStyle = STAGE.mountainNear;
  ctx.beginPath();
  ctx.moveTo(880, GROUND_Y);
  ctx.lineTo(985, 330);
  ctx.lineTo(1090, GROUND_Y);
  ctx.closePath();
  ctx.fill();
  const crater = ctx.createRadialGradient(985, 336, 2, 985, 336, 30);
  crater.addColorStop(0, '#fff3b0');
  crater.addColorStop(0.5, STAGE.lava);
  crater.addColorStop(1, 'rgba(255, 106, 31, 0)');
  ctx.fillStyle = crater;
  ctx.fillRect(952, 302, 66, 66);

  // Lava river glowing along the back of the arena floor.
  const lava = ctx.createLinearGradient(0, GROUND_Y - 26, 0, GROUND_Y + 8);
  lava.addColorStop(0, 'rgba(255, 106, 31, 0)');
  lava.addColorStop(0.55, STAGE.lavaGlow);
  lava.addColorStop(1, STAGE.lava);
  ctx.fillStyle = lava;
  ctx.fillRect(0, GROUND_Y - 26, W, 34);

  // Stone floor with cracks and a lit front edge.
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, H);
  floor.addColorStop(0, STAGE.floorTop);
  floor.addColorStop(1, STAGE.floor);
  ctx.fillStyle = floor;
  ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y);
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (const c of floorCracks) {
    ctx.beginPath();
    ctx.moveTo(c.x, c.y);
    ctx.lineTo(c.x + Math.cos(c.ang) * c.len, c.y + Math.sin(c.ang) * c.len + 6);
    ctx.stroke();
  }
  ctx.strokeStyle = STAGE.floorLine;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(W, GROUND_Y);
  ctx.stroke();

  // Braziers at both ends of the arena.
  drawBrazier(ctx, 96, GROUND_Y, time);
  drawBrazier(ctx, 1184, GROUND_Y, time);

  // Drifting embers.
  for (const e of match.embers) {
    ctx.globalAlpha = e.a;
    circle(ctx, e.x, e.y, e.s, '#ffb347');
  }
  ctx.globalAlpha = 1;
}

function drawBrazier(ctx, x, y, time) {
  ctx.fillStyle = '#241a12';
  ctx.fillRect(x - 14, y - 52, 28, 52);
  ctx.fillStyle = '#3a2a1c';
  ctx.fillRect(x - 22, y - 58, 44, 12);
  const flick = Math.sin(time * 9 + x) * 3 + Math.sin(time * 23 + x * 2) * 2;
  const flame = ctx.createRadialGradient(x, y - 74, 2, x, y - 74, 26);
  flame.addColorStop(0, 'rgba(255, 240, 170, 0.9)');
  flame.addColorStop(0.5, 'rgba(255, 140, 40, 0.55)');
  flame.addColorStop(1, 'rgba(255, 106, 31, 0)');
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.ellipse(x, y - 74 + flick * 0.3, 16, 24 + flick, 0, 0, Math.PI * 2);
  ctx.fill();
}

// ---- the fighters ---------------------------------------------------------

function drawFighter(ctx, f, time, scale = 1.3) {
  const c = COLORS[f.id];
  const F = f.facing;
  const bob = f.state === 'idle' ? Math.sin(f.animTime * 2.4) * 3 : 0;
  const walkSwing = f.state === 'walk' ? Math.sin(f.animTime * 11) : 0;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(scale, scale);

  if (f.state === 'ko') {
    drawKnockedOut(ctx, f, c, F);
    ctx.restore();
    return;
  }

  // Soft glow behind the fighter so the silhouette reads on the stage.
  const glow = ctx.createRadialGradient(0, -110, 10, 0, -110, 130);
  glow.addColorStop(0, f.id === 'pyra' ? 'rgba(255, 120, 50, 0.20)' : 'rgba(80, 180, 255, 0.20)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-130, -240, 260, 260);

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 52, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pose: hip height and lean depend on the state.
  let hipY = -104 + bob;
  let lean = 6 * F;
  let crouchDrop = 0;
  if (f.state === 'crouch' || f.state === 'block' || f.state === 'blockstun') {
    crouchDrop = 26;
    hipY = -78 + bob * 0.5;
    lean = -4 * F;
  }
  if (f.state === 'jump') {
    hipY = -96;
    lean = 10 * F;
  }
  if (f.state === 'hit') lean = -16 * F;
  if (f.state === 'attack' && f.move === 'kick') lean = -12 * F;
  if (f.state === 'attack' && f.move === 'punch') lean = 14 * F;
  if (f.state === 'win') lean = -4 * F;

  const hip = { x: 0, y: hipY };
  const shoulder = { x: lean, y: hipY - 62 + crouchDrop * 0.4 };
  const head = { x: lean * 1.5, y: shoulder.y - 26 };

  // Legs.
  const legColor = c.cloth;
  const bootColor = f.id === 'pyra' ? '#3a0d08' : '#0a1c30';
  if (f.state === 'attack' && f.move === 'kick') {
    // Front leg extended, back leg planted.
    limb(ctx, hip.x, hip.y, -14 * F, -52, 15, legColor);
    limb(ctx, -14 * F, -52, -26 * F, 0, 13, bootColor);
    limb(ctx, hip.x, hip.y, 62 * F, -88, 15, legColor);
    limb(ctx, 62 * F, -88, 122 * F, -84, 13, bootColor);
  } else if (f.state === 'jump') {
    limb(ctx, hip.x, hip.y, -16 * F, -46, 15, legColor);
    limb(ctx, -16 * F, -46, 6 * F, -18, 13, bootColor);
    limb(ctx, hip.x, hip.y, 20 * F, -50, 15, legColor);
    limb(ctx, 20 * F, -50, 30 * F, -14, 13, bootColor);
  } else {
    const swing = walkSwing * 16;
    limb(ctx, hip.x, hip.y, -12 * F + swing, -52, 15, legColor);
    limb(ctx, -12 * F + swing, -52, -24 * F + swing * 1.4, 0, 13, bootColor);
    limb(ctx, hip.x, hip.y, 14 * F - swing, -52, 15, legColor);
    limb(ctx, 14 * F - swing, -52, 26 * F - swing * 1.4, 0, 13, bootColor);
  }

  // Torso: tapered, with a belt and a chest plate.
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.moveTo(hip.x - 20 * F, hip.y + 4);
  ctx.lineTo(shoulder.x - 24 * F, shoulder.y + 8);
  ctx.lineTo(shoulder.x + 24 * F, shoulder.y + 8);
  ctx.lineTo(hip.x + 20 * F, hip.y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(Math.min(hip.x - 20 * F, hip.x + 20 * F), hip.y - 8, 40, 10);
  circle(ctx, shoulder.x + 8 * F, shoulder.y + 26, 9, c.light);

  // Arms.
  const armColor = c.skin;
  const sleeve = c.dark;
  const guardFront = { x: shoulder.x + 26 * F, y: shoulder.y + 22 };
  const guardBack = { x: shoulder.x + 4 * F, y: shoulder.y + 14 };
  const chin = { x: head.x + 6 * F, y: head.y + 8 };
  if (f.state === 'attack' && f.move === 'punch') {
    // Front arm fully extended, fist glowing.
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 34 * F, shoulder.y + 6, 13, sleeve);
    limb(ctx, shoulder.x + 34 * F, shoulder.y + 6, shoulder.x + 78 * F, shoulder.y + 2, 11, armColor);
    drawFistGlow(ctx, shoulder.x + 80 * F, shoulder.y + 2, c);
    limb(ctx, shoulder.x, shoulder.y, chin.x - 6 * F, chin.y, 12, sleeve);
    limb(ctx, chin.x - 6 * F, chin.y, chin.x + 2 * F, chin.y + 2, 10, armColor);
  } else if (f.state === 'attack' && f.move === 'special') {
    // Both arms thrust forward, the spell gathering between the hands.
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 40 * F, shoulder.y + 4, 13, sleeve);
    limb(ctx, shoulder.x + 40 * F, shoulder.y + 4, shoulder.x + 62 * F, shoulder.y + 2, 11, armColor);
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 36 * F, shoulder.y + 18, 13, sleeve);
    limb(ctx, shoulder.x + 36 * F, shoulder.y + 18, shoulder.x + 58 * F, shoulder.y + 14, 11, armColor);
    drawFistGlow(ctx, shoulder.x + 66 * F, shoulder.y + 8, c, 1.6);
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Forearms crossed upright in front of the chest: the block reads.
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 22 * F, shoulder.y - 6, 13, sleeve);
    limb(ctx, shoulder.x + 22 * F, shoulder.y - 6, shoulder.x + 24 * F, shoulder.y - 34, 11, armColor);
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 6 * F, shoulder.y - 2, 13, sleeve);
    limb(ctx, shoulder.x + 6 * F, shoulder.y - 2, shoulder.x + 10 * F, shoulder.y - 32, 11, armColor);
  } else if (f.state === 'win') {
    // Front fist raised to the sky.
    limb(ctx, shoulder.x, shoulder.y, shoulder.x + 30 * F, shoulder.y - 26, 13, sleeve);
    limb(ctx, shoulder.x + 30 * F, shoulder.y - 26, shoulder.x + 34 * F, shoulder.y - 62, 11, armColor);
    drawFistGlow(ctx, shoulder.x + 34 * F, shoulder.y - 64, c, 1.2);
    limb(ctx, shoulder.x, shoulder.y, guardBack.x, guardBack.y + 16, 12, sleeve);
    limb(ctx, guardBack.x, guardBack.y + 16, guardBack.x + 4 * F, guardBack.y + 30, 10, armColor);
  } else if (f.state === 'hit') {
    // Arms thrown back by the impact.
    limb(ctx, shoulder.x, shoulder.y, shoulder.x - 26 * F, shoulder.y - 10, 12, sleeve);
    limb(ctx, shoulder.x - 26 * F, shoulder.y - 10, shoulder.x - 40 * F, shoulder.y - 26, 10, armColor);
    limb(ctx, shoulder.x, shoulder.y, shoulder.x - 20 * F, shoulder.y + 18, 12, sleeve);
    limb(ctx, shoulder.x - 20 * F, shoulder.y + 18, shoulder.x - 34 * F, shoulder.y + 30, 10, armColor);
  } else {
    // Guard: front fist forward at chest height, back fist at the chin.
    const bobArm = f.state === 'idle' ? Math.sin(f.animTime * 2.4) * 2 : 0;
    limb(ctx, shoulder.x, shoulder.y, guardFront.x, guardFront.y + bobArm, 12, sleeve);
    limb(ctx, guardFront.x, guardFront.y + bobArm, guardFront.x + 10 * F, guardFront.y + 4 + bobArm, 10, armColor);
    limb(ctx, shoulder.x, shoulder.y, chin.x - 8 * F, chin.y, 12, sleeve);
    limb(ctx, chin.x - 8 * F, chin.y, chin.x, chin.y + 2, 10, armColor);
  }

  // Head with the fighter's crest: flame for Pyra, ice spikes for Azura.
  circle(ctx, head.x, head.y, 17, c.skin);
  ctx.fillStyle = c.dark;
  ctx.fillRect(head.x - 17, head.y - 4, 34, 5); // headband
  if (f.id === 'pyra') {
    ctx.fillStyle = c.light;
    ctx.beginPath();
    ctx.moveTo(head.x - 14, head.y - 10);
    ctx.quadraticCurveTo(head.x - 18, head.y - 34, head.x - 4, head.y - 26);
    ctx.quadraticCurveTo(head.x - 2, head.y - 44, head.x + 8, head.y - 26);
    ctx.quadraticCurveTo(head.x + 18, head.y - 34, head.x + 14, head.y - 10);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = c.light;
    for (const dx of [-12, -2, 8]) {
      ctx.beginPath();
      ctx.moveTo(head.x + dx - 5, head.y - 8);
      ctx.lineTo(head.x + dx, head.y - 34);
      ctx.lineTo(head.x + dx + 5, head.y - 8);
      ctx.closePath();
      ctx.fill();
    }
  }
  // Eye visor: a single determined slit facing the opponent.
  ctx.fillStyle = '#1a1210';
  ctx.fillRect(head.x + (F > 0 ? 2 : -12), head.y - 3, 10, 4);

  ctx.restore();
}

function drawFistGlow(ctx, x, y, c, scale = 1) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, 26 * scale);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, c.glow);
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, 26 * scale, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, x, y, 8 * scale, '#ffffff');
}

function drawKnockedOut(ctx, f, c, F) {
  // Lying flat on the arena floor, one arm flung out, crest askew.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 4, 86, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  const dir = F; // head points away from the winner
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(0);
  // Body stretched along the ground.
  ctx.fillStyle = c.main;
  ctx.beginPath();
  ctx.ellipse(-30 * dir, 0, 62, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.cloth;
  ctx.beginPath();
  ctx.ellipse(-96 * dir, 2, 34, 13, 0.15 * dir, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = c.dark;
  ctx.fillRect(-58 * dir - 6, -8, 12, 16);
  // Head, tilted back, eyes closed (an X for the eye).
  circle(ctx, 44 * dir, -4, 16, c.skin);
  ctx.strokeStyle = '#1a1210';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(44 * dir - 5, -9);
  ctx.lineTo(44 * dir + 5, 1);
  ctx.moveTo(44 * dir + 5, -9);
  ctx.lineTo(44 * dir - 5, 1);
  ctx.stroke();
  // Flung-out arm.
  limb(ctx, -10 * dir, -6, 26 * dir, -34, 11, c.skin);
  ctx.restore();
}

// ---- projectiles, particles, floating text --------------------------------

function drawProjectiles(ctx, match) {
  for (const p of match.projectiles) {
    if (p.kind === 'pyra') {
      const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 34);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.3, '#ffb347');
      g.addColorStop(0.7, '#ff6a1f');
      g.addColorStop(1, 'rgba(255, 106, 31, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 34, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, p.x, p.y, 13, '#fff3b0');
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.vx > 0 ? 0.5 : -0.5);
      const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 30);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.4, '#9beaff');
      g.addColorStop(1, 'rgba(89, 214, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(26, 0);
      ctx.lineTo(0, -13);
      ctx.lineTo(-22, 0);
      ctx.lineTo(0, 13);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
}

function drawParticles(ctx, match) {
  for (const pt of match.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    circle(ctx, pt.x, pt.y, pt.size, pt.color);
  }
  ctx.globalAlpha = 1;
  for (const fl of match.floaters) {
    ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife);
    outlinedText(ctx, fl.text, fl.x, fl.y, 'bold 26px Arial, sans-serif', fl.color, 'rgba(0,0,0,0.85)', 5);
  }
  ctx.globalAlpha = 1;
}

// ---- HUD ------------------------------------------------------------------

function healthBar(ctx, x, y, w, h, frac, color, flip) {
  ctx.fillStyle = 'rgba(10, 6, 10, 0.85)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3a0d0d';
  ctx.fillRect(x, y, w, h);
  const fw = Math.max(0, w * frac);
  // The gradient spans only the filled part, so a half-full bar stays red.
  const grad = flip
    ? ctx.createLinearGradient(x + w - fw, y, x + w, y)
    : ctx.createLinearGradient(x, y, x + fw, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffffff');
  ctx.fillStyle = grad;
  if (flip) ctx.fillRect(x + w - fw, y, fw, h);
  else ctx.fillRect(x, y, fw, h);
  ctx.strokeStyle = '#f5e9d0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 2, y - 2, w + 4, h + 4);
}

function drawHud(ctx, match) {
  const barW = 500;
  const barY = 30;
  // Health bars drain toward the centre.
  healthBar(ctx, 40, barY, barW, 26, match.pyra.health / 100, '#e8442a', false);
  healthBar(ctx, 740, barY, barW, 26, match.azura.health / 100, '#2fa8e8', true);
  // Names and round pips.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = '#ffd9a0';
  ctx.fillText('PYRA', 40, barY - 8);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#bfe9ff';
  ctx.fillText('AZURA', 1240, barY - 8);
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    circle(ctx, 52 + i * 26, barY + 40, 8, i < match.pyra.roundsWon ? '#ffc23d' : 'rgba(255,255,255,0.25)');
    circle(ctx, 1228 - i * 26, barY + 40, 8, i < match.azura.roundsWon ? '#59d6ff' : 'rgba(255,255,255,0.25)');
  }
  // Meter bars under the health.
  ctx.fillStyle = 'rgba(10, 6, 10, 0.85)';
  ctx.fillRect(40, barY + 54, 300, 10);
  ctx.fillRect(940, barY + 54, 300, 10);
  ctx.fillStyle = '#ffc23d';
  ctx.fillRect(40, barY + 54, 300 * (match.pyra.meter / 100), 10);
  ctx.fillStyle = '#59d6ff';
  ctx.fillRect(1240 - 300 * (match.azura.meter / 100), barY + 54, 300 * (match.azura.meter / 100), 10);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.textAlign = 'left';
  ctx.fillText('METER — H for Fireball', 40, barY + 80);
  ctx.textAlign = 'right';
  ctx.fillText('METER — / for Frost Shard', 1240, barY + 80);

  // Round clock in the middle.
  circle(ctx, 640, 44, 32, 'rgba(10, 6, 10, 0.85)');
  ctx.strokeStyle = '#f5e9d0';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(640, 44, 32, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(Math.ceil(match.timeLeft)), 640, 46);

  // Control hints along the bottom during a fight.
  if (match.phase === 'fight') {
    ctx.font = '13px Arial, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.textAlign = 'center';
    ctx.fillText(
      'P1 Pyra — A/D move · W jump · S block · F punch · G kick · H fireball · double-tap to dash',
      640, 692,
    );
    ctx.fillText(
      'P2 Azura — ←/→ move · ↑ jump · ↓ block · , punch · . kick · / shard · C toggles CPU assist',
      640, 708,
    );
  }
}

function drawBanner(ctx, match) {
  if (!match.banner) return;
  const big = match.phase === 'roundEnd' && match.banner === 'K.O.!'
    ? '150px "Arial Black", Arial, sans-serif'
    : '96px "Arial Black", Arial, sans-serif';
  const y = match.banner === 'K.O.!' ? 250 : 280;
  const fill = match.banner === 'K.O.!' ? '#ff2e1f' : '#ffffff';
  const stroke = match.banner === 'K.O.!' ? '#ffd23d' : 'rgba(20, 8, 8, 0.9)';
  outlinedText(ctx, match.banner, 640, y, big, fill, stroke, 14);
  if (match.bannerSub) {
    outlinedText(ctx, match.bannerSub, 640, y + 88, 'bold 26px Arial, sans-serif', '#ffe9b0', 'rgba(20, 8, 8, 0.9)', 6);
  }
}

// ---- title screen ---------------------------------------------------------

function drawTitle(ctx, match, time) {
  ctx.fillStyle = 'rgba(12, 6, 20, 0.62)';
  ctx.fillRect(0, 0, W, H);
  const grad = ctx.createLinearGradient(180, 0, 1100, 0);
  grad.addColorStop(0, '#ff9a3d');
  grad.addColorStop(0.5, '#ffffff');
  grad.addColorStop(1, '#7fe3ff');
  ctx.font = '96px "Arial Black", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(20, 8, 8, 0.9)';
  ctx.lineWidth = 16;
  ctx.strokeText('EMBER CLASH', 640, 120);
  ctx.fillStyle = grad;
  ctx.fillText('EMBER CLASH', 640, 120);
  outlinedText(ctx, 'A TWO-PLAYER FIGHTING GAME — BEST OF THREE ROUNDS', 640, 182,
    'bold 22px Arial, sans-serif', '#ffe9b0', 'rgba(20, 8, 8, 0.9)', 5);

  // The two rivals, posed on either side of the versus mark. The match's
  // own fighters are not drawn on the title screen — these posed copies
  // are the ones the player sees.
  const pyraPose = { ...match.pyra, state: 'idle', x: 330, y: GROUND_Y, facing: 1, animTime: time };
  const azuraPose = { ...match.azura, state: 'idle', x: 950, y: GROUND_Y, facing: -1, animTime: time };
  drawFighter(ctx, pyraPose, time, 1.35);
  drawFighter(ctx, azuraPose, time, 1.35);
  outlinedText(ctx, 'VS', 640, 470, '84px "Arial Black", Arial, sans-serif', '#ffffff', 'rgba(20, 8, 8, 0.9)', 10);

  outlinedText(ctx, 'PYRA — the Ember Knight', 330, 618, 'bold 22px Arial, sans-serif', '#ffd9a0', 'rgba(20, 8, 8, 0.9)', 5);
  outlinedText(ctx, 'AZURA — the Frost Duelist', 950, 618, 'bold 22px Arial, sans-serif', '#bfe9ff', 'rgba(20, 8, 8, 0.9)', 5);

  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.globalAlpha = pulse;
  outlinedText(ctx, 'PRESS ENTER OR CLICK START TO FIGHT', 640, 656, 'bold 24px Arial, sans-serif', '#ffffff', 'rgba(20, 8, 8, 0.9)', 6);
  ctx.globalAlpha = 1;
  ctx.font = '15px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.textAlign = 'center';
  ctx.fillText('P1: A/D move · W jump · S block · F punch · G kick · H fireball', 640, 686);
  ctx.fillText('P2: ←/→ move · ↑ jump · ↓ block · , punch · . kick · / frost shard · C toggles CPU assist', 640, 706);
}

// ---- the frame ------------------------------------------------------------

export function drawFrame(ctx, match, time) {
  ctx.save();
  if (match.shake > 0) {
    const m = match.shakeMag;
    ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
  }
  drawStage(ctx, match, time);
  drawProjectiles(ctx, match);
  // The fighter further back draws first so the nearer one overlaps. On the
  // title screen the posed copies in drawTitle are the ones shown.
  if (match.phase !== 'title') {
    const [first, second] = match.pyra.x < match.azura.x
      ? [match.pyra, match.azura]
      : [match.azura, match.pyra];
    drawFighter(ctx, first, time);
    drawFighter(ctx, second, time);
  }
  drawParticles(ctx, match);
  if (match.phase !== 'title') {
    drawHud(ctx, match);
    drawBanner(ctx, match);
  }
  if (match.phase === 'matchEnd') {
    outlinedText(ctx, 'Press ENTER or click Rematch to fight again', 640, 420,
      'bold 24px Arial, sans-serif', '#ffffff', 'rgba(20, 8, 8, 0.9)', 6);
  }
  if (match.phase === 'title') drawTitle(ctx, match, time);
  ctx.restore();

  // Vignette to keep the eye on the fighters.
  const vig = ctx.createRadialGradient(640, 360, 260, 640, 360, 720);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}
