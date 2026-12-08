// Keyboard and mouse input. The game reads a movement vector, a sprint flag
// and one-shot actions every frame; the world never touches the DOM itself.
export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;
export const ACTION_SWITCH = 16;

const MOVE_KEYS = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  let actions = 0;
  let pointer = { x: 640, y: 360, down: false };
  let pointerDirty = false;

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    return {
      x: (event.clientX - rect.left) * scaleX,
      y: (event.clientY - rect.top) * scaleY,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    if (event.code === 'Space' || event.code === 'KeyJ') actions |= ACTION_SHOOT;
    if (event.code === 'KeyK' || event.code === 'KeyX') actions |= ACTION_PASS;
    if (event.code === 'Enter') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyQ' || event.code === 'Tab') actions |= ACTION_SWITCH;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());

  canvas.addEventListener('pointermove', (event) => {
    pointer = { ...canvasPoint(event), down: pointer.down };
    pointerDirty = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    pointer = { ...canvasPoint(event), down: true };
    pointerDirty = true;
    // A click passes toward the pointer; on a menu screen it confirms.
    actions |= ACTION_PASS | ACTION_CONFIRM;
  });
  canvas.addEventListener('pointerup', () => {
    pointer = { ...pointer, down: false };
  });

  return {
    /** Normalised movement vector from the keys currently held. */
    moveVector() {
      let x = 0;
      let y = 0;
      for (const code of held) {
        const step = MOVE_KEYS[code];
        if (step) {
          x += step[0];
          y += step[1];
        }
      }
      const len = Math.hypot(x, y);
      if (len === 0) return { x: 0, y: 0 };
      return { x: x / len, y: y / len };
    },
    sprinting() {
      return held.has('ShiftLeft') || held.has('ShiftRight');
    },
    pointer() {
      return pointer;
    },
    pointerMoved() {
      const moved = pointerDirty;
      pointerDirty = false;
      return moved;
    },
    /** One-shot actions since the last read; reading clears them. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
