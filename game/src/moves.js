// Move data: every attack both fighters can throw, with distinct reach,
// speed and recovery so the match-up rewards reading your opponent.
// Times are seconds; ranges are pixels from the fighter's centre;
// hitstun is how long the victim cannot act after the hit lands.

export const MOVES = {
  punch: {
    name: 'Ember Jab',
    startup: 0.07,
    active: 0.08,
    recovery: 0.13,
    range: 92,
    height: 34, // vertical size of the hit box, centred on the chest
    damage: 6,
    hitstun: 0.22,
    blockstun: 0.14,
    knockback: 130,
    meterGain: 8,
    hitstop: 0.05,
  },
  kick: {
    name: 'Cinder Kick',
    startup: 0.13,
    active: 0.1,
    recovery: 0.24,
    range: 132,
    height: 40,
    damage: 11,
    hitstun: 0.34,
    blockstun: 0.2,
    knockback: 280,
    meterGain: 12,
    hitstop: 0.085,
  },
  special: {
    name: 'Pyra: Fireball / Azura: Frost Shard',
    startup: 0.17,
    active: 0.05,
    recovery: 0.3,
    range: 0, // the projectile carries the hit, not the fist
    height: 0,
    damage: 9,
    hitstun: 0.3,
    blockstun: 0.18,
    knockback: 200,
    meterGain: 0,
    meterCost: 25,
    hitstop: 0.07,
  },
};

// The two fighters share the same move skeleton but feel different:
// Pyra's kick reaches a little further and hits a little harder, Azura's
// jab is faster and her shard flies a touch quicker. Small edges, same game.
export const FIGHTER_MOVES = {
  pyra: {
    punch: { ...MOVES.punch, name: 'Ember Jab' },
    kick: { ...MOVES.kick, name: 'Cinder Kick', range: 138, damage: 12 },
    special: { ...MOVES.special, name: 'Fireball', projectileSpeed: 560 },
  },
  azura: {
    punch: { ...MOVES.punch, name: 'Frost Jab', startup: 0.06, recovery: 0.11 },
    kick: { ...MOVES.kick, name: 'Glacier Kick' },
    special: { ...MOVES.special, name: 'Frost Shard', projectileSpeed: 600 },
  },
};

// A move is "active" (able to land) between startup and startup + active.
export function movePhase(move, t) {
  if (t < move.startup) return 'startup';
  if (t < move.startup + move.active) return 'active';
  return 'recovery';
}

// Total time from pressing the button until the fighter can act again.
export function moveTotalTime(move) {
  return move.startup + move.active + move.recovery;
}
