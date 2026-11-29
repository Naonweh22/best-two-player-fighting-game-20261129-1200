// Ember Clash — input.js
// Keyboard state for both players plus the mouse buttons drawn on the title
// screen and the pause button. Keys are tracked by code so layouts stay stable.

export class KeyboardInput {
  constructor() {
    this.down = new Set();
    this.pressed = new Set();
    this.onKeyDown = (event) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!this.down.has(event.code)) this.pressed.add(event.code);
      this.down.add(event.code);
    };
    this.onKeyUp = (event) => {
      this.down.delete(event.code);
    };
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  isDown(code) {
    return this.down.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }
}

// Player 1: A/D move, W jump, S block/crouch, F jab, G kick, H special.
// Player 2: arrows move/jump/block, J jab, K kick, L special.
export const PLAYER_KEYS = {
  p1: { left: 'KeyA', right: 'KeyD', jump: 'KeyW', block: 'KeyS', jab: 'KeyF', kick: 'KeyG', special: 'KeyH' },
  p2: { left: 'ArrowLeft', right: 'ArrowRight', jump: 'ArrowUp', block: 'ArrowDown', jab: 'KeyJ', kick: 'KeyK', special: 'KeyL' },
};

export function readPlayerIntent(input, keys) {
  return {
    left: input.isDown(keys.left),
    right: input.isDown(keys.right),
    jump: input.wasPressed(keys.jump),
    block: input.isDown(keys.block),
    jab: input.wasPressed(keys.jab),
    kick: input.wasPressed(keys.kick),
    special: input.wasPressed(keys.special),
  };
}

// A clickable rectangle on the canvas, used by the title screen and pause UI.
export class CanvasButton {
  constructor(x, y, w, h, label, action) {
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.label = label;
    this.action = action;
    this.hover = false;
  }

  contains(px, py) {
    return px >= this.x && px <= this.x + this.w && py >= this.y && py <= this.y + this.h;
  }

  handleClick(px, py) {
    if (this.contains(px, py)) {
      this.action();
      return true;
    }
    return false;
  }

  handleHover(px, py) {
    this.hover = this.contains(px, py);
  }
}

export function canvasMousePosition(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}
