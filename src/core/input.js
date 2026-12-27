const KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'gas',
  ArrowDown: 'brake',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'gas',
  KeyS: 'brake',
  Space: 'horn',
  KeyH: 'horn',
};

/** Keyboard, on-screen buttons and gamepads, all read as one set of controls. */
export class Input {
  constructor() {
    this.held = { left: 0, right: 0, gas: 0, brake: 0, horn: 0 };
    this.active = false;
    this.commands = {};
    this.touch = matchMedia('(pointer: coarse)').matches;
    addEventListener('keydown', (event) => this.key(event, 1));
    addEventListener('keyup', (event) => this.key(event, 0));
    addEventListener('blur', () => this.release());
  }

  key(event, down) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const control = KEYS[event.code];
    if (control && (this.active || !down)) {
      this.held[control] = down;
      if (this.active) event.preventDefault();
    }
    if (down && !event.repeat) this.commands[event.code]?.(event);
  }

  /** Wire a group of `data-control` buttons. Each finger holds its own button. */
  bindButtons(root) {
    for (const button of root.querySelectorAll('[data-control]')) {
      const set = (down) => (event) => {
        event.preventDefault();
        this.held[button.dataset.control] = down;
        button.classList.toggle('on', !!down);
      };
      button.addEventListener('pointerdown', set(1));
      for (const type of ['pointerup', 'pointercancel', 'pointerleave'])
        button.addEventListener(type, set(0));
      button.addEventListener('contextmenu', (event) => event.preventDefault());
    }
  }

  release() {
    for (const control in this.held) this.held[control] = 0;
  }

  read(autoGas) {
    const pad = navigator.getGamepads?.().find(Boolean);
    const controls = { ...this.held };
    if (pad) {
      const x = Math.abs(pad.axes[0] ?? 0) > 0.15 ? pad.axes[0] : 0;
      const pressed = (i) => (pad.buttons[i]?.pressed ? 1 : 0);
      controls.left ||= Math.max(0, -x) || pressed(14);
      controls.right ||= Math.max(0, x) || pressed(15);
      controls.gas ||= pressed(7) || pressed(0) || pressed(12);
      controls.brake ||= pressed(6) || pressed(1) || pressed(13);
      controls.horn ||= pressed(2) || pressed(3);
    }
    if (autoGas && !controls.brake) controls.gas = 1;
    return controls;
  }
}
