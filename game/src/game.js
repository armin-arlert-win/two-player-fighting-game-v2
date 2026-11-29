// The match: two fighters, a round clock, projectiles, particles, hitstop,
// screen shake and the CPU brain for player two. Pure logic — no canvas,
// no DOM — so the smoke tests can run a whole fight in Node.

import { ARENA, FIGHTER, GROUND_Y, MATCH, PROJECTILE } from './config.js';
import { Fighter } from './fighter.js';
import { movePhase } from './moves.js';
import { makeRng, range } from './random.js';

// Match phases: 'title' -> 'intro' -> 'fight' -> 'roundEnd' -> 'matchEnd'.
// 'roundEnd' covers both the K.O. banner and the winner pose.
export class Match {
  constructor(seed = 7) {
    this.rng = makeRng(seed);
    this.seed = seed;
    this.pyra = new Fighter('pyra', 430, 1);
    this.azura = new Fighter('azura', 850, -1);
    this.phase = 'title';
    this.phaseTime = 0;
    this.round = 1;
    this.timeLeft = MATCH.roundTime;
    this.timeScale = 1;
    this.hitstop = 0;
    this.shake = 0; // remaining shake seconds
    this.shakeMag = 0;
    this.projectiles = [];
    this.particles = [];
    this.floaters = []; // damage numbers that rise and fade
    this.banner = ''; // big centre text: ROUND 1 / FIGHT! / K.O. / name WINS
    this.bannerSub = '';
    this.roundWinner = null;
    this.matchWinner = null;
    this.cpuEnabled = true; // player two is CPU-assisted until C is pressed
    this.cpuThink = 0;
    this.cpuPlan = null;
    this.clock = 0; // total match time, drives the CPU's double-tap clock
    this.frozen = false; // screenshot scenes freeze the simulation
    this.events = []; // human-readable log of what just happened (HUD + tests)
    this.embers = [];
    for (let i = 0; i < 42; i++) {
      this.embers.push({
        x: range(this.rng, 0, 1280),
        y: range(this.rng, 0, 720),
        s: range(this.rng, 1, 3.4),
        v: range(this.rng, 8, 30),
        drift: range(this.rng, -12, 12),
        a: range(this.rng, 0.25, 0.8),
      });
    }
  }

  get fighters() {
    return [this.pyra, this.azura];
  }

  opponentOf(f) {
    return f === this.pyra ? this.azura : this.pyra;
  }

  startMatch() {
    this.pyra.roundsWon = 0;
    this.azura.roundsWon = 0;
    this.round = 1;
    this.matchWinner = null;
    this.startRound();
  }

  startRound() {
    this.pyra.x = 430;
    this.azura.x = 850;
    for (const f of this.fighters) {
      f.y = GROUND_Y;
      f.vx = 0;
      f.vy = 0;
      f.onGround = true;
      f.health = FIGHTER.maxHealth;
      f.meter = Math.min(f.meter, FIGHTER.maxMeter);
      f.setState('idle');
    }
    this.pyra.facing = 1;
    this.azura.facing = -1;
    this.projectiles = [];
    this.particles = [];
    this.floaters = [];
    this.timeLeft = MATCH.roundTime;
    this.roundWinner = null;
    this.phase = 'intro';
    this.phaseTime = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = 'First to 2 rounds takes the match';
    this.events.push(`Round ${this.round} begins`);
  }

  // A fighter throws a projectile; the match owns it from here on.
  spawnProjectile(fighter) {
    const move = fighter.moves.special;
    const speed = move.projectileSpeed ?? PROJECTILE.speed;
    this.projectiles.push({
      owner: fighter.id,
      x: fighter.x + fighter.facing * 56,
      y: fighter.y - 200, // chest height, where the thrusting hands are
      vx: fighter.facing * speed,
      life: PROJECTILE.life,
      radius: PROJECTILE.radius,
      damage: move.damage,
      hitstun: move.hitstun,
      blockstun: move.blockstun,
      kind: fighter.id,
      trail: 0,
    });
    this.burst(fighter.x + fighter.facing * 60, fighter.y - 200, fighter.id === 'pyra' ? '#ffb347' : '#9beaff', 8, 160);
  }

  burst(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const a = this.rng() * Math.PI * 2;
      const v = range(this.rng, speed * 0.3, speed);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 40,
        life: range(this.rng, 0.25, 0.6),
        maxLife: 0.6,
        size: range(this.rng, 2, 5.5),
        color,
        gravity: 500,
      });
    }
  }

  addFloater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  // Resolve one attacker's active frames against the other fighter.
  resolveMelee(attacker) {
    if (attacker.state !== 'attack' || !attacker.move || attacker.attackHasHit) return;
    const move = attacker.moves[attacker.move];
    if (move.range === 0) return; // specials hit through their projectile
    if (movePhase(move, attacker.moveTime) !== 'active') return;
    const victim = this.opponentOf(attacker);
    if (victim.state === 'ko') return;
    if (!victim.inRangeOf(attacker)) return;
    attacker.attackHasHit = true;
    this.landHit(attacker, victim, move);
  }

  landHit(attacker, victim, move) {
    const blocked = victim.state === 'block' || victim.state === 'blockstun';
    const damage = victim.takeHit(move, attacker, blocked);
    attacker.meter = Math.min(FIGHTER.maxMeter, attacker.meter + move.meterGain);
    this.hitstop = Math.max(this.hitstop, move.hitstop);
    this.shake = 0.16;
    this.shakeMag = move.damage >= 11 ? 7 : 4;
    const hx = victim.x - victim.facing * 30;
    const hy = victim.y - 130;
    if (blocked) {
      this.burst(hx, hy, '#cfe8ff', 6, 120);
      this.addFloater(hx, hy - 20, 'BLOCK', '#cfe8ff');
      this.events.push(`${victim.name} blocks ${attacker.name}'s ${move.name}`);
    } else {
      this.burst(hx, hy, attacker.id === 'pyra' ? '#ffb347' : '#9beaff', 14, 320);
      this.addFloater(hx, hy - 20, `-${damage}`, '#ffffff');
      this.events.push(`${attacker.name}'s ${move.name} hits ${victim.name} for ${damage}`);
      if (victim.state === 'ko') this.onKnockout(attacker, victim);
    }
  }

  onKnockout(winner, loser) {
    this.roundWinner = winner;
    winner.roundsWon += 1;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.timeScale = MATCH.koSlowmo;
    this.banner = 'K.O.!';
    this.bannerSub = `${winner.name} takes round ${this.round}`;
    this.burst(loser.x, loser.y - 100, '#ffffff', 26, 420);
    this.burst(loser.x, loser.y - 100, winner.id === 'pyra' ? '#ff6a1f' : '#59d6ff', 20, 300);
    this.shake = 0.5;
    this.shakeMag = 10;
    this.events.push(`${winner.name} KOs ${loser.name} in round ${this.round}`);
    if (winner.roundsWon >= MATCH.roundsToWin) {
      this.matchWinner = winner;
    }
  }

  onTimeOut() {
    const winner = this.pyra.health === this.azura.health
      ? null
      : this.pyra.health > this.azura.health ? this.pyra : this.azura;
    if (!winner) {
      // A drawn round: replay it, nobody scores.
      this.banner = 'DRAW';
      this.bannerSub = 'Nobody takes the round — fight it again';
      this.phase = 'roundEnd';
      this.phaseTime = 0;
      this.roundWinner = null;
      this.events.push(`Round ${this.round} ends in a draw`);
      return;
    }
    winner.roundsWon += 1;
    this.roundWinner = winner;
    this.phase = 'roundEnd';
    this.phaseTime = 0;
    this.banner = 'TIME!';
    this.bannerSub = `${winner.name} takes round ${this.round} on health`;
    this.events.push(`${winner.name} wins round ${this.round} on time (${winner.health} vs ${this.opponentOf(winner).health})`);
    if (winner.roundsWon >= MATCH.roundsToWin) this.matchWinner = winner;
  }

  // Feed one fighter's held keys for this frame. Keys are the logical names
  // from input.js: left, right, jump, block, punch, kick, special.
  applyInput(fighter, keys, now) {
    if (this.phase !== 'fight' || fighter.state === 'ko' || fighter.state === 'win') return;
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    fighter.blocking = !!keys.block && fighter.onGround;
    if (keys.punch) fighter.startAttack('punch');
    else if (keys.kick) fighter.startAttack('kick');
    else if (keys.special) {
      if (fighter.startAttack('special')) this.spawnProjectile(fighter);
    } else if (keys.jump) {
      fighter.startJump();
    }

    if (fighter.state === 'idle' || fighter.state === 'walk') {
      if (fighter.blocking) {
        fighter.setState('block');
        fighter.vx = 0;
      } else if (dir !== 0) {
        fighter.setState('walk');
        fighter.vx = dir * FIGHTER.walkSpeed;
      } else {
        fighter.setState('idle');
        fighter.vx = 0;
      }
    }
    if (dir !== 0 && fighter.onGround && (fighter.state === 'idle' || fighter.state === 'walk')) {
      fighter.tapDirection(dir, now);
    }
    if (keys.crouch && fighter.onGround && fighter.actionable) {
      fighter.setState('crouch');
    }
  }

  // ---- CPU brain for player two -------------------------------------------
  cpuStep(dt) {
    if (!this.cpuEnabled || this.phase !== 'fight') return;
    const cpu = this.azura;
    const foe = this.pyra;
    if (cpu.state === 'ko' || cpu.state === 'win') return;
    this.cpuThink -= dt;
    if (this.cpuThink > 0 && this.cpuPlan) {
      this.applyInput(cpu, this.cpuPlan, this.clock);
      return;
    }
    const gap = Math.abs(cpu.x - foe.x);
    const foeAttacking = foe.state === 'attack';
    const keys = { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false, crouch: false };
    const toward = cpu.x < foe.x ? 'right' : 'left';
    const roll = this.rng();
    if (foeAttacking && gap < 200 && roll < 0.45) {
      keys.block = true; // read the incoming swing and guard
    } else if (gap > 300 && cpu.meter >= FIGHTER.specialCost && roll < 0.3) {
      keys.special = true; // zone with a shard from range
    } else if (gap > 150) {
      keys[toward] = true; // walk in
      if (roll < 0.08) keys.jump = true;
    } else if (gap <= 150) {
      if (roll < 0.45) keys.punch = true;
      else if (roll < 0.75) keys.kick = true;
      else if (roll < 0.85) keys.block = true;
      else keys[toward === 'left' ? 'right' : 'left'] = true; // step back, reset spacing
    }
    this.cpuPlan = keys;
    this.cpuThink = 0.14 + this.rng() * 0.26;
    this.applyInput(cpu, keys, this.clock);
  }

  update(rawDt) {
    if (this.frozen) return;
    // Hitstop freezes the world for a few frames after a clean hit.
    let dt = rawDt;
    if (this.hitstop > 0) {
      this.hitstop -= rawDt;
      dt = 0;
    }
    dt *= this.timeScale;
    this.clock += dt;
    this.phaseTime += rawDt;

    // Ambient embers always drift, even on the title screen.
    for (const e of this.embers) {
      e.y -= e.v * dt;
      e.x += e.drift * dt;
      if (e.y < -6) { e.y = 726; e.x = range(this.rng, 0, 1280); }
      if (e.x < -6) e.x = 1286;
      if (e.x > 1286) e.x = -6;
    }

    if (this.phase === 'intro') {
      if (this.phaseTime >= MATCH.introTime) {
        this.phase = 'fight';
        this.phaseTime = 0;
        this.banner = 'FIGHT!';
        this.bannerSub = '';
      }
      return;
    }
    if (this.phase === 'fight') {
      if (this.phaseTime < MATCH.fightTime) {
        // Banner hangs, fighters hold their ground.
      } else if (this.phaseTime - rawDt < MATCH.fightTime) {
        this.banner = '';
      }
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.onTimeOut();
        return;
      }
      this.cpuStep(dt);
    }
    if (this.phase === 'roundEnd') {
      if (this.phaseTime > MATCH.koHoldTime && this.timeScale !== 1) {
        this.timeScale = 1; // slow motion ends, the winner pose plays out
      }
      if (this.phaseTime >= MATCH.koHoldTime + MATCH.roundEndTime) {
        if (this.matchWinner) {
          this.phase = 'matchEnd';
          this.phaseTime = 0;
          this.matchWinner.setState('win');
          this.opponentOf(this.matchWinner).setState('ko');
          this.banner = `${this.matchWinner.name.toUpperCase()} WINS!`;
          this.bannerSub = 'Press ENTER or click Rematch to fight again';
        } else {
          this.round += 1;
          this.startRound();
        }
        return;
      }
    }

    // Face each other whenever both are standing.
    for (const f of this.fighters) {
      const foe = this.opponentOf(f);
      if (f.onGround && f.state !== 'ko' && f.state !== 'win' && foe.state !== 'ko') {
        f.facing = f.x < foe.x ? 1 : -1;
      }
    }

    // Melee resolution, then movement.
    for (const f of this.fighters) this.resolveMelee(f);
    for (const f of this.fighters) f.update(dt);

    // Push the fighters apart so they never overlap.
    const minGap = FIGHTER.width + 26;
    const gap = this.azura.x - this.pyra.x;
    if (Math.abs(gap) < minGap && this.pyra.state !== 'ko' && this.azura.state !== 'ko') {
      const push = (minGap - Math.abs(gap)) / 2;
      const sign = gap >= 0 ? 1 : -1;
      this.pyra.x = Math.max(ARENA.left, this.pyra.x - push * sign);
      this.azura.x = Math.min(ARENA.right, this.azura.x + push * sign);
    }

    // Projectiles: fly, clash, get blocked, or land.
    for (const p of this.projectiles) {
      p.x += p.vx * dt;
      p.life -= dt;
      p.trail += dt;
      if (this.rng() < 0.6) {
        this.particles.push({
          x: p.x, y: p.y + range(this.rng, -8, 8),
          vx: -p.vx * 0.05, vy: range(this.rng, -20, 20),
          life: 0.3, maxLife: 0.3,
          size: range(this.rng, 2, 4),
          color: p.kind === 'pyra' ? '#ffb347' : '#9beaff',
          gravity: 0,
        });
      }
    }
    const alive = [];
    for (const p of this.projectiles) {
      const victim = p.owner === 'pyra' ? this.azura : this.pyra;
      const owner = p.owner === 'pyra' ? this.pyra : this.azura;
      const hitVictim = victim.state !== 'ko' &&
        Math.abs(p.x - victim.x) < FIGHTER.width * 0.8 &&
        p.y > victim.y - 270 && p.y < victim.y - 20;
      const hitOwner = false;
      if (hitVictim) {
        const blocked = victim.state === 'block' || victim.state === 'blockstun';
        const move = owner.moves.special;
        const damage = victim.takeHit(move, owner, blocked);
        this.hitstop = Math.max(this.hitstop, move.hitstop);
        this.burst(p.x, p.y, p.kind === 'pyra' ? '#ff6a1f' : '#59d6ff', 12, 260);
        this.addFloater(p.x, p.y - 24, blocked ? 'BLOCK' : `-${damage}`, '#ffffff');
        if (victim.state === 'ko') this.onKnockout(owner, victim);
        continue;
      }
      if (p.life <= 0 || p.x < 20 || p.x > 1260) {
        this.burst(p.x, p.y, p.kind === 'pyra' ? '#ffb347' : '#9beaff', 6, 120);
        continue;
      }
      alive.push(p);
    }
    // Two projectiles that meet head-on cancel each other out.
    const pyraShots = alive.filter((p) => p.owner === 'pyra');
    const azuraShots = alive.filter((p) => p.owner === 'azura');
    let clash = false;
    for (const a of pyraShots) {
      for (const b of azuraShots) {
        if (Math.abs(a.x - b.x) < 30 && Math.abs(a.y - b.y) < 40) {
          clash = true;
          this.burst((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffffff', 18, 300);
          this.addFloater((a.x + b.x) / 2, (a.y + b.y) / 2 - 20, 'CLASH!', '#ffffff');
        }
      }
    }
    this.projectiles = clash
      ? alive.filter((p) => !pyraShots.includes(p) && !azuraShots.includes(p))
      : alive;

    // Particles and floating text age out.
    this.particles = this.particles.filter((pt) => {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += pt.gravity * dt;
      return pt.life > 0;
    });
    this.floaters = this.floaters.filter((f) => {
      f.life -= dt;
      f.y -= 42 * dt;
      return f.life > 0;
    });
    if (this.shake > 0) this.shake -= rawDt;
  }
}
