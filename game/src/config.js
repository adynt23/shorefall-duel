// SHOREFALL DUEL — shared tuning constants.
// One place for every number the rest of the game reads, so balance tweaks
// never require hunting through modules. All distances are in canvas pixels,
// all times are in 60 Hz simulation ticks unless the name says otherwise.

export const VIEW = {
  width: 1280,
  height: 720,
  groundY: 606,
  stageLeft: 64,
  stageRight: 1216,
};

export const TICK = {
  hz: 60,
  dt: 1 / 60,
  maxFrameMs: 250,
};

export const MATCH = {
  roundsToWin: 2,
  roundSeconds: 60,
  introTicks: 95,
  roundEndTicks: 170,
  matchEndTicks: 99999,
  startHealth: 100,
  maxMeter: 100,
  specialMeterCost: 30,
  meterOnHit: 9,
  meterOnTake: 6,
  meterOnBlock: 3,
};

export const BODY = {
  gravity: 0.92,
  jumpVelocity: -16.4,
  airDrift: 0.55,
  walkSpeedScale: 1,
  bodyHalfWidth: 34,
  minSeparation: 58,
  friction: 0.72,
  knockbackDecay: 0.86,
};

export const FEEL = {
  hitStopTicks: 4,
  heavyHitStopTicks: 7,
  blockStopTicks: 2,
  shakeOnHit: 5,
  shakeOnHeavy: 9,
  shakeOnKO: 16,
  flashTicks: 5,
  koSlowTicks: 55,
};

export const INPUT_BUFFER_TICKS = 7;

export const COLORS = {
  ink: '#101820',
  paper: '#f4ead8',
  accent: '#ffb454',
  danger: '#e4572e',
  good: '#2ec4b6',
  p1: '#2ec4b6',
  p2: '#ff7b6b',
  meter: '#ffd166',
  healthFull: '#7bd88a',
  healthLow: '#e4572e',
  healthGhost: '#f4ead8',
};

export const FONTS = {
  display: '700 64px "Trebuchet MS", "Segoe UI", sans-serif',
  title: '700 92px "Trebuchet MS", "Segoe UI", sans-serif',
  hud: '700 26px "Trebuchet MS", "Segoe UI", sans-serif',
  hudSmall: '600 17px "Trebuchet MS", "Segoe UI", sans-serif',
  body: '600 20px "Trebuchet MS", "Segoe UI", sans-serif',
  small: '500 15px "Trebuchet MS", "Segoe UI", sans-serif',
  tiny: '600 12px "Trebuchet MS", "Segoe UI", sans-serif',
};

export function clamp(value, lo, hi) {
  return value < lo ? lo : value > hi ? hi : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function signOf(value) {
  return value < 0 ? -1 : 1;
}

export function ticksToSeconds(ticks) {
  return ticks / TICK.hz;
}

export function secondsToTicks(seconds) {
  return Math.round(seconds * TICK.hz);
}
