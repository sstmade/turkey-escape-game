// Keyboard and pointer input. Actions are edge-triggered: the game asks
// "was jump pressed since the last frame?" so a held key never double
// fires, and a held jump still gives the variable-height float.

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW']);
const DASH_KEYS = new Set(['ShiftLeft', 'ShiftRight', 'KeyX']);
const DUCK_KEYS = new Set(['ArrowDown', 'KeyS']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);
const MUTE_KEYS = new Set(['KeyM']);
const RESTART_KEYS = new Set(['KeyR']);

export class Input {
  constructor(canvas) {
    this.down = new Set();
    this.pressed = new Set();
    this.onFirstGesture = null;
    window.addEventListener('keydown', (e) => {
      if (JUMP_KEYS.has(e.code) || DUCK_KEYS.has(e.code) || e.code === 'Space') e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      if (this.onFirstGesture) this.onFirstGesture();
    });
    window.addEventListener('keyup', (e) => this.down.delete(e.code));
    window.addEventListener('blur', () => this.down.clear());
    canvas.addEventListener('pointerdown', () => {
      this.pressed.add('Pointer');
      if (this.onFirstGesture) this.onFirstGesture();
    });
  }

  heldJump() {
    return this.down.has('Space') || this.down.has('ArrowUp') || this.down.has('KeyW');
  }

  heldDuck() {
    return this.down.has('ArrowDown') || this.down.has('KeyS');
  }

  takePressed(codes) {
    for (const c of codes) {
      if (this.pressed.has(c)) {
        this.pressed.delete(c);
        return true;
      }
    }
    return false;
  }

  jumpPressed() { return this.takePressed([...JUMP_KEYS, 'Pointer']); }
  dashPressed() { return this.takePressed(DASH_KEYS); }
  pausePressed() { return this.takePressed(PAUSE_KEYS); }
  mutePressed() { return this.takePressed(MUTE_KEYS); }
  restartPressed() { return this.takePressed(RESTART_KEYS); }
  anyPressed() { return this.pressed.size > 0; }

  endFrame() {
    this.pressed.clear();
  }
}
