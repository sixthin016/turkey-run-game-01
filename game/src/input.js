// Keyboard and mouse input, read once a frame. Keys are tracked by their physical
// code so WASD and arrows both work; clicks are reported with canvas coordinates
// so menu buttons work with the mouse too.

export function createInput(canvas) {
  const keys = new Set();
  const pressed = new Set();
  let click = null;

  const down = (event) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
    if (!event.repeat) pressed.add(event.code);
    keys.add(event.code);
  };
  const up = (event) => keys.delete(event.code);
  const blur = () => {
    keys.clear();
    pressed.clear();
  };
  const onClick = (event) => {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    };
  };

  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  window.addEventListener('blur', blur);
  canvas.addEventListener('pointerdown', onClick);

  return {
    held(code) {
      return keys.has(code);
    },
    get jump() {
      return this.held('Space') || this.held('ArrowUp') || this.held('KeyW');
    },
    get downKey() {
      return this.held('ArrowDown') || this.held('KeyS');
    },
    get dash() {
      return this.held('ShiftLeft') || this.held('ShiftRight') || this.held('KeyX');
    },
    get left() {
      return this.held('ArrowLeft') || this.held('KeyA');
    },
    get right() {
      return this.held('ArrowRight') || this.held('KeyD');
    },
    /** True once for each physical key press, then cleared at the end of the frame. */
    wasPressed(code) {
      return pressed.has(code);
    },
    get anyKey() {
      return pressed.size > 0;
    },
    /** The last click in canvas coordinates, or null; cleared at the end of the frame. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
    endFrame() {
      pressed.clear();
      click = null;
    },
  };
}
