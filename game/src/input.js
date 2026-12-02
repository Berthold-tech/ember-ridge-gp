// Ember Ridge GP — input: keyboard driving + mouse clicks on menu buttons.
// One job: read keys and clicks, expose state, call back into main.js.
// Arrow keys / WASD drive; Enter starts; R restarts; P pauses; M mutes.
import { MENU_BUTTONS } from './hud.js';

const KEYMAP = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

export function createInput(canvas, handlers) {
  const state = { left: false, right: false, up: false, down: false };

  function keyDown(e) {
    if (KEYMAP[e.code] !== undefined) {
      state[KEYMAP[e.code]] = true;
      e.preventDefault();
      return;
    }
    if (e.code === 'Enter') handlers.onEnter?.();
    if (e.code === 'KeyR') handlers.onRestart?.();
    if (e.code === 'KeyP') handlers.onPause?.();
    if (e.code === 'KeyM') handlers.onMute?.();
  }

  function keyUp(e) {
    if (KEYMAP[e.code] !== undefined) {
      state[KEYMAP[e.code]] = false;
      e.preventDefault();
    }
  }

  function click(e) {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left) * (canvas.width / rect.width);
    const y = (e.clientY - rect.top) * (canvas.height / rect.height);
    handlers.onClick?.(x, y);
  }

  window.addEventListener('keydown', keyDown);
  window.addEventListener('keyup', keyUp);
  canvas.addEventListener('click', click);

  return state;
}

// Which menu button (if any) sits under a click, in canvas coordinates.
export function menuButtonAt(x, y) {
  for (const [name, r] of Object.entries(MENU_BUTTONS)) {
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return name;
  }
  return null;
}
