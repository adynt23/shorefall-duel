// Keyboard input for two local players plus menu navigation.
// Raw key state is tracked by physical code (KeyboardEvent.code) so layout
// differences do not move the controls. Each player gets a held-state view
// and a buffered "just pressed" view: attack presses stay valid for a few
// ticks so inputs come out when the player means them, even mid-animation.

import { INPUT_BUFFER_TICKS } from './config.js';

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  crouch: 'KeyS',
  light: 'KeyF',
  heavy: 'KeyG',
  special: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  crouch: 'ArrowDown',
  light: 'KeyK',
  heavy: 'KeyL',
  special: 'Semicolon',
};

export const MENU_KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  confirm: ['Enter', 'Space'],
  back: ['Escape'],
  pause: ['KeyP', 'Escape'],
};

export function emptyPad() {
  return {
    left: false, right: false, jump: false, crouch: false,
    light: false, heavy: false, special: false,
    lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false,
  };
}

export function createInput(target) {
  const held = new Set();
  const pressedAt = new Map();
  let tick = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressedAt.set(event.code, tick);
    if (isGameKey(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    held.delete(event.code);
    if (isGameKey(event.code)) event.preventDefault();
  }
  function isGameKey(code) {
    return code.startsWith('Arrow') || code === 'Space' || code === 'Semicolon';
  }
  function pressedRecently(code) {
    const at = pressedAt.get(code);
    return at !== undefined && tick - at <= INPUT_BUFFER_TICKS;
  }
  function consume(code) {
    pressedAt.delete(code);
  }
  function padFor(keys) {
    const pad = emptyPad();
    pad.left = held.has(keys.left);
    pad.right = held.has(keys.right);
    pad.jump = held.has(keys.jump);
    pad.crouch = held.has(keys.crouch);
    pad.light = held.has(keys.light);
    pad.heavy = held.has(keys.heavy);
    pad.special = held.has(keys.special);
    pad.lightPressed = pressedRecently(keys.light);
    pad.heavyPressed = pressedRecently(keys.heavy);
    pad.specialPressed = pressedRecently(keys.special);
    pad.jumpPressed = pressedRecently(keys.jump);
    return pad;
  }
  function menuPressed(action) {
    return MENU_KEYS[action].some((code) => pressedRecently(code));
  }
  function menuConsume(action) {
    for (const code of MENU_KEYS[action]) consume(code);
  }
  function anyPressed(codes) {
    return codes.some((code) => pressedRecently(code));
  }
  function consumePadAttacks(keys, pad) {
    if (pad.lightPressed) consume(keys.light);
    if (pad.heavyPressed) consume(keys.heavy);
    if (pad.specialPressed) consume(keys.special);
    if (pad.jumpPressed) consume(keys.jump);
  }
  function advanceTick() {
    tick++;
    for (const [code, at] of pressedAt) {
      if (tick - at > INPUT_BUFFER_TICKS + 2) pressedAt.delete(code);
    }
  }
  function clearAll() {
    held.clear();
    pressedAt.clear();
  }
  function attach() {
    target.addEventListener('keydown', onKeyDown);
    target.addEventListener('keyup', onKeyUp);
    target.addEventListener('blur', clearAll);
  }
  function detach() {
    target.removeEventListener('keydown', onKeyDown);
    target.removeEventListener('keyup', onKeyUp);
    target.removeEventListener('blur', clearAll);
  }
  return {
    attach, detach, advanceTick, clearAll,
    padFor, consumePadAttacks, menuPressed, menuConsume, anyPressed,
    isHeld: (code) => held.has(code),
    pressVirtual: (code) => { held.add(code); pressedAt.set(code, tick); },
    releaseVirtual: (code) => { held.delete(code); },
  };
}

export function describeControls() {
  return [
    { player: 'Player 1', move: 'A / D', jump: 'W', crouchBlock: 'S (hold)', light: 'F', heavy: 'G', special: 'H' },
    { player: 'Player 2', move: 'Left / Right arrows', jump: 'Up arrow', crouchBlock: 'Down arrow (hold)', light: 'K', heavy: 'L', special: '; (semicolon)' },
  ];
}
