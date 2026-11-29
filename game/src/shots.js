// Staged screenshot scenes and the attract-mode demo.
// ?shot=cover|midfight|special|winner|select builds a deterministic match
// state (seeded, scripted inputs applied through the real simulation) and
// then freezes it, so screenshots show genuine play: fighters mid-move,
// sparks in the air, health already traded. ?demo=1 runs both sides on AI.

import { VIEW } from './config.js';
import { createAi } from './ai.js';
import { makeRng } from './random.js';

export function parseShotParams(search) {
  const params = new URLSearchParams(search);
  return {
    shot: params.get('shot') ?? '',
    seed: Number(params.get('seed') ?? 7) || 7,
    demo: params.get('demo') === '1',
    stage: params.get('stage') ?? '',
    p1: params.get('p1') ?? '',
    p2: params.get('p2') ?? '',
  };
}

export const SHOT_NAMES = ['cover', 'midfight', 'special', 'winner', 'select'];

export function isShotName(name) {
  return SHOT_NAMES.includes(name);
}

// Scripted pad sequences per shot: [fromTick, toTick, keys, pressKey].
// Applied through the normal step function, so physics and combat are real.
export function shotScript(shot) {
  switch (shot) {
    case 'cover':
      return {
        p1: [
          [0, 14, ['right'], null],
          [14, 15, [], 'heavyPressed'],
          [52, 78, ['right'], null],
          [78, 79, [], 'lightPressed'],
          [96, 120, ['right'], null],
          [120, 121, [], 'heavyPressed'],
        ],
        p2: [
          [0, 12, ['left'], null],
          [12, 13, [], 'lightPressed'],
          [40, 52, ['crouch'], null],
          [56, 57, [], 'lightPressed'],
          [84, 85, [], 'lightPressed'],
          [104, 126, ['crouch'], null],
        ],
        ticks: 133,
        freezeAt: 133,
      };
    case 'midfight':
      return {
        p1: [
          [0, 12, ['right'], null],
          [12, 13, [], 'lightPressed'],
          [38, 60, ['right'], null],
          [60, 61, [], 'heavyPressed'],
          [92, 110, ['right'], null],
          [110, 111, [], 'lightPressed'],
        ],
        p2: [
          [0, 10, ['left'], null],
          [30, 31, [], 'lightPressed'],
          [52, 80, ['crouch'], null],
          [96, 97, [], 'heavyPressed'],
        ],
        ticks: 116,
        freezeAt: 116,
      };
    case 'special':
      return {
        p1: [
          [0, 8, [], 'specialPressed'],
          [40, 70, ['right'], null],
        ],
        p2: [
          [0, 30, ['left'], null],
          [30, 60, ['crouch'], null],
        ],
        ticks: 34,
        freezeAt: 34,
        grantMeter: 80,
      };
    case 'winner':
      return {
        p1: [
          [0, 40, ['right'], null],
          [40, 41, [], 'heavyPressed'],
          [80, 110, ['right'], null],
          [110, 111, [], 'heavyPressed'],
        ],
        p2: [
          [0, 30, ['left'], null],
        ],
        ticks: 150,
        freezeAt: 150,
        p2Health: 14,
        p1Wins: 1,
      };
    default:
      return { p1: [], p2: [], ticks: 0, freezeAt: 0 };
  }
}

export function padFromScript(script, tick) {
  const pad = {
    left: false, right: false, jump: false, crouch: false,
    light: false, heavy: false, special: false,
    lightPressed: false, heavyPressed: false, specialPressed: false, jumpPressed: false,
  };
  for (const [from, to, keys, press] of script) {
    if (tick >= from && tick < to) {
      for (const key of keys) pad[key] = true;
      if (press && tick === from) pad[press] = true;
    }
  }
  return pad;
}

export function createDemoDrivers(seed) {
  const rng = makeRng(seed * 7919 + 13);
  return {
    p1: createAi('rival', rng.fork('demo-p1')),
    p2: createAi('rival', rng.fork('demo-p2')),
  };
}

export function shotCameraX(shot) {
  return shot === 'cover' ? 26 : 0;
}

export function shotDescription(shot) {
  const table = {
    cover: 'Mid-fight cover: both fighters trading blows with sparks and traded health',
    midfight: 'Close exchange: light and heavy moves at their declared ranges',
    special: 'Projectile special in flight, defender blocking with chip damage',
    winner: 'Round decided: KO burst, winner banner and round pips visible',
    select: 'Fighter select with move ranges, stage choice and mode toggle',
  };
  return table[shot] ?? 'Live play';
}

export { VIEW };
