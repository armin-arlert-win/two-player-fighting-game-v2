// A fighter: position, physics, health, meter and the state machine that
// turns button presses into walks, jumps, blocks and attacks. Pure logic —
// no canvas, no DOM — so the smoke tests can drive it in Node.

import { ARENA, FIGHTER, GROUND_Y } from './config.js';
import { FIGHTER_MOVES, moveTotalTime } from './moves.js';

// States a fighter can be in. 'attack' covers punch, kick and special;
// the exact move lives in fighter.move.
export const STATES = [
  'idle', 'walk', 'jump', 'crouch', 'block', 'dash',
  'attack', 'hit', 'blockstun', 'ko', 'win',
];

export class Fighter {
  constructor(id, x, facing) {
    this.id = id; // 'pyra' | 'azura'
    this.name = id === 'pyra' ? 'Pyra' : 'Azura';
    this.title = id === 'pyra' ? 'the Ember Knight' : 'the Frost Duelist';
    this.x = x;
    this.y = GROUND_Y; // feet position
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.state = 'idle';
    this.stateTime = 0; // seconds spent in this state
    this.move = null; // key of MOVES while state === 'attack'
    this.moveTime = 0;
    this.health = FIGHTER.maxHealth;
    this.meter = 0;
    this.roundsWon = 0;
    this.onGround = true;
    this.animTime = 0; // loops forever, drives idle bob and walk cycle
    this.dashDirection = 0;
    this.lastTap = { left: -9, right: -9 }; // double-tap to dash
    this.attackHasHit = false; // one hit per swing
    this.blocking = false;
    this.hitstunTime = 0.25;
    this.blockstunTime = 0.18;
  }

  get moves() {
    return FIGHTER_MOVES[this.id];
  }

  // Can this fighter start a new action right now?
  get actionable() {
    return (
      this.state === 'idle' ||
      this.state === 'walk' ||
      this.state === 'crouch' ||
      this.state === 'block' ||
      this.state === 'jump'
    );
  }

  get busy() {
    return !this.actionable && this.state !== 'ko' && this.state !== 'win';
  }

  setState(state) {
    if (this.state === state) return;
    this.state = state;
    this.stateTime = 0;
    if (state !== 'attack') {
      this.move = null;
      this.moveTime = 0;
    }
    if (state === 'attack') this.attackHasHit = false;
  }

  startAttack(kind) {
    if (!this.actionable) return false;
    const move = this.moves[kind];
    if (kind === 'special') {
      if (this.meter < (move.meterCost ?? 0)) return false;
      this.meter -= move.meterCost ?? 0;
    }
    this.move = kind;
    this.moveTime = 0;
    this.setState('attack');
    return true;
  }

  startJump() {
    if (!this.actionable || !this.onGround) return false;
    this.vy = FIGHTER.jumpVelocity;
    this.onGround = false;
    this.setState('jump');
    return true;
  }

  startDash(direction, now) {
    if (!this.actionable || !this.onGround) return false;
    this.dashDirection = direction;
    this.vx = direction * FIGHTER.dashSpeed;
    this.setState('dash');
    return true;
  }

  // Double-tap left/right within 0.28s to dash. Returns true when a dash fired.
  tapDirection(direction, now) {
    const key = direction < 0 ? 'left' : 'right';
    if (now - this.lastTap[key] < 0.28) {
      this.lastTap[key] = -9;
      return this.startDash(direction, now);
    }
    this.lastTap[key] = now;
    return false;
  }

  // Called by the match when an attack lands on this fighter.
  // Returns the damage actually dealt (chip damage when blocked).
  takeHit(move, attacker, blocked) {
    if (this.state === 'ko') return 0;
    const damage = blocked ? 1 : move.damage;
    this.health = Math.max(0, this.health - damage);
    if (this.health <= 0) {
      this.setState('ko');
      this.vx = attacker.facing * 260;
      return damage;
    }
    if (blocked) {
      this.blockstunTime = move.blockstun;
      this.setState('blockstun');
      this.vx = attacker.facing * 60;
    } else {
      this.hitstunTime = move.hitstun;
      this.setState('hit');
      this.vx = attacker.facing * move.knockback;
      if (!this.onGround) this.vy = Math.min(this.vy, -160);
    }
    return damage;
  }

  // Horizontal distance between the fighters' centres.
  distanceTo(other) {
    return Math.abs(this.x - other.x);
  }

  // Is the attacker's active hit box overlapping this fighter?
  inRangeOf(attacker) {
    const move = attacker.moves[attacker.move];
    if (!move || move.range === 0) return false;
    const reach = move.range;
    const gap = this.distanceTo(attacker) - FIGHTER.width;
    return gap <= reach;
  }

  update(dt) {
    this.stateTime += dt;
    this.animTime += dt;

    // Attack timing: leave the attack state when the move is over.
    if (this.state === 'attack' && this.move) {
      this.moveTime += dt;
      if (this.moveTime >= moveTotalTime(this.moves[this.move])) {
        this.setState(this.onGround ? 'idle' : 'jump');
      }
    }
    if (this.state === 'hit' && this.stateTime >= this.hitstunTime) {
      this.setState('idle');
    }
    if (this.state === 'blockstun' && this.stateTime >= this.blockstunTime) {
      this.setState('idle');
    }
    if (this.state === 'dash' && this.stateTime >= FIGHTER.dashTime) {
      this.vx = 0;
      this.setState('idle');
    }

    // Gravity and landing.
    if (!this.onGround) {
      this.vy += FIGHTER.gravity * dt;
      this.y += this.vy * dt;
      if (this.y >= GROUND_Y) {
        this.y = GROUND_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') this.setState('idle');
      }
    }

    // Friction on the ground, then move.
    if (this.onGround && this.state !== 'dash' && this.state !== 'walk') {
      this.vx *= Math.max(0, 1 - 10 * dt);
      if (Math.abs(this.vx) < 4) this.vx = 0;
    }
    this.x += this.vx * dt;
    this.x = Math.max(ARENA.left, Math.min(ARENA.right, this.x));
  }
}
