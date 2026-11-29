// Keyboard and mouse input. Two players share one keyboard:
//   Player 1 (Pyra):  A/D move, W jump, S block, F punch, G kick, H special
//   Player 2 (Azura): arrows move/jump/block, , punch, . kick, / special
// Both dash by double-tapping their move direction. Enter starts the
// fight and rematches, C toggles the CPU assist for player two, M mutes.
// Movement keys are held; attack keys are edge-triggered (one press,
// one swing) and consumed once per frame by the game loop.

const P1_KEYS = {
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'jump',
  KeyS: 'block',
  KeyF: 'punch',
  KeyG: 'kick',
  KeyH: 'special',
};

const P2_KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'jump',
  ArrowDown: 'block',
  Comma: 'punch',
  Period: 'kick',
  Slash: 'special',
};

const HELD = new Set(['left', 'right', 'jump', 'block']);

function emptyKeys() {
  return {
    left: false, right: false, jump: false, block: false,
    punch: false, kick: false, special: false,
  };
}

export class Input {
  constructor() {
    this.p1 = emptyKeys();
    this.p2 = emptyKeys();
    this.p1Pressed = emptyKeys(); // edge-triggered, cleared each frame
    this.p2Pressed = emptyKeys();
    this.pressed = new Set(); // one-shot action keys: Enter, KeyC, KeyM
    this.mouse = { x: 0, y: 0, clicked: false, clickedX: 0, clickedY: 0 };
    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onMouseMove = this._onMouseMove.bind(this);
    this._onMouseDown = this._onMouseDown.bind(this);
  }

  attach(target) {
    target.addEventListener('keydown', this._onKeyDown);
    target.addEventListener('keyup', this._onKeyUp);
    target.addEventListener('mousemove', this._onMouseMove);
    target.addEventListener('mousedown', this._onMouseDown);
  }

  _onKeyDown(event) {
    if (event.code === 'Enter' || event.code === 'KeyC' || event.code === 'KeyM') {
      if (!event.repeat) this.pressed.add(event.code);
      event.preventDefault();
      return;
    }
    const p1 = P1_KEYS[event.code];
    if (p1) {
      if (HELD.has(p1)) this.p1[p1] = true;
      else if (!event.repeat) this.p1Pressed[p1] = true;
      event.preventDefault();
      return;
    }
    const p2 = P2_KEYS[event.code];
    if (p2) {
      if (HELD.has(p2)) this.p2[p2] = true;
      else if (!event.repeat) this.p2Pressed[p2] = true;
      event.preventDefault();
    }
  }

  _onKeyUp(event) {
    const p1 = P1_KEYS[event.code];
    if (p1 && HELD.has(p1)) this.p1[p1] = false;
    const p2 = P2_KEYS[event.code];
    if (p2 && HELD.has(p2)) this.p2[p2] = false;
  }

  _onMouseMove(event) {
    const rect = event.target.getBoundingClientRect();
    this.mouse.x = event.clientX - rect.left;
    this.mouse.y = event.clientY - rect.top;
  }

  _onMouseDown(event) {
    const rect = event.target.getBoundingClientRect();
    this.mouse.clicked = true;
    this.mouse.clickedX = event.clientX - rect.left;
    this.mouse.clickedY = event.clientY - rect.top;
  }

  // Snapshot the held + pressed state for one frame, then clear the edges.
  frame() {
    const out = {
      p1: { ...this.p1, ...this.p1Pressed },
      p2: { ...this.p2, ...this.p2Pressed },
      actions: new Set(this.pressed),
      mouse: { ...this.mouse },
    };
    this.p1Pressed = emptyKeys();
    this.p2Pressed = emptyKeys();
    this.pressed.clear();
    this.mouse.clicked = false;
    return out;
  }
}

// A hit-test helper for the clickable buttons the renderer draws.
export function inside(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}
