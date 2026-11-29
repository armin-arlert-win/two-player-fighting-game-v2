// EMBER CLASH — configuration: arena, fighters, timing and balance.
// Every tunable number for the fight lives here so the rest of the game
// reads it instead of hiding magic numbers in the simulation or renderer.

export const VIEW = { width: 1280, height: 720 };
export const GROUND_Y = 612;
export const ARENA = { left: 70, right: 1210 };

export const FIGHTER = {
  width: 64, // body half-width used for push-apart and facing
  height: 196,
  walkSpeed: 265,
  dashSpeed: 660,
  dashTime: 0.16,
  jumpVelocity: -880,
  gravity: 2500,
  maxHealth: 100,
  maxMeter: 100,
  specialCost: 25,
};

export const MATCH = {
  roundTime: 60, // seconds on the clock
  roundsToWin: 2, // best of three
  introTime: 0.9, // "ROUND n" banner before "FIGHT!"
  fightTime: 0.7, // "FIGHT!" banner before control unlocks
  koSlowmo: 0.35, // time scale while the K.O. banner hangs
  koHoldTime: 1.6, // seconds the K.O. banner stays up
  roundEndTime: 2.4, // winner pose before the next round starts
  hitstopPunch: 0.05,
  hitstopKick: 0.085,
  hitstopProjectile: 0.07,
  chipDamage: 1, // damage a blocked hit still deals
};

export const PROJECTILE = {
  speed: 540,
  radius: 16,
  damage: 9,
  hitstun: 0.3,
  life: 2.2, // seconds before it fizzles out
};

export const COLORS = {
  pyra: {
    main: '#e8442a',
    dark: '#8f1d10',
    light: '#ff9a3d',
    glow: '#ffb347',
    meter: '#ffc23d',
    skin: '#f2c79b',
    cloth: '#5c1a12',
  },
  azura: {
    main: '#2fa8e8',
    dark: '#123f6e',
    light: '#7fe3ff',
    glow: '#9beaff',
    meter: '#59d6ff',
    skin: '#e8d9c4',
    cloth: '#12283f',
  },
};

export const STAGE = {
  skyTop: '#1b1033',
  skyMid: '#57244a',
  skyLow: '#c65a2e',
  horizon: '#ff9a3d',
  mountainFar: '#3a1f3d',
  mountainNear: '#241430',
  lava: '#ff6a1f',
  lavaGlow: '#ffb347',
  floorTop: '#4a3428',
  floor: '#2e2019',
  floorLine: '#6b4a33',
};
