// The three original fighters of SHOREFALL DUEL.
// Each fighter owns a silhouette (proportions, hair, outfit colours), a
// walk speed and health pool, and a full data-driven move table built with
// defineMove from moves.js. Render code reads the look; combat reads the
// numbers; the select screen reads the descriptions.

import { defineMove } from './moves.js';

export const FIGHTERS = [
  {
    id: 'mira',
    name: 'MIRA',
    title: 'the Netmancer',
    blurb: 'Fast hands, short reach. Wins by staying close and never letting go.',
    health: 96,
    walkSpeed: 4.6,
    jumpScale: 1.05,
    heightScale: 0.96,
    widthScale: 0.88,
    look: {
      skin: '#c98a5e',
      hair: '#14323f',
      hairStyle: 'bun',
      coat: '#1f7a8c',
      coatDark: '#155263',
      pants: '#243447',
      boots: '#101820',
      accent: '#ffd166',
      scarf: '#e4572e',
    },
    moves: {
      light: defineMove({
        kind: 'light', name: 'Net Snap', range: 92, startup: 5, active: 4, recovery: 9,
        damage: 6, knockback: 3.2, hitstun: 13, blockstun: 8, meterGain: 7,
      }),
      heavy: defineMove({
        kind: 'heavy', name: 'Harbour Hook', range: 118, startup: 11, active: 5, recovery: 18,
        damage: 12, knockback: 7.5, hitstun: 20, blockstun: 12, meterGain: 10, lunge: 2.2,
      }),
      special: defineMove({
        kind: 'special', name: 'Casting Net', range: 640, startup: 14, active: 2, recovery: 22,
        damage: 10, knockback: 4.5, hitstun: 18, blockstun: 11, meterGain: 0, meterCost: 30,
        cooldown: 70, projectileSpeed: 7.6, projectileSize: 17,
      }),
      crouch: defineMove({
        kind: 'crouch', name: 'Low Sweep', range: 98, startup: 7, active: 4, recovery: 13,
        damage: 7, knockback: 4.2, hitstun: 15, blockstun: 9, meterGain: 7, low: true,
      }),
      air: defineMove({
        kind: 'air', name: 'Gull Kick', range: 96, startup: 6, active: 6, recovery: 8,
        damage: 8, knockback: 4.8, hitstun: 16, blockstun: 9, meterGain: 8, overhead: true,
      }),
    },
  },
  {
    id: 'oskar',
    name: 'OSKAR',
    title: 'the Anchorhand',
    blurb: 'Slow feet, enormous reach. One clean heavy hit changes the round.',
    health: 112,
    walkSpeed: 3.4,
    jumpScale: 0.92,
    heightScale: 1.06,
    widthScale: 1.22,
    look: {
      skin: '#e0aa7e',
      hair: '#3a2a1c',
      hairStyle: 'cap',
      coat: '#c75b2a',
      coatDark: '#8f3d1a',
      pants: '#2e2a26',
      boots: '#101820',
      accent: '#f4ead8',
      scarf: '#2ec4b6',
    },
    moves: {
      light: defineMove({
        kind: 'light', name: 'Rope Jab', range: 108, startup: 7, active: 4, recovery: 12,
        damage: 7, knockback: 4.4, hitstun: 15, blockstun: 9, meterGain: 8,
      }),
      heavy: defineMove({
        kind: 'heavy', name: 'Anchor Drop', range: 146, startup: 15, active: 6, recovery: 24,
        damage: 16, knockback: 10.5, hitstun: 24, blockstun: 14, meterGain: 12, lunge: 1.4,
      }),
      special: defineMove({
        kind: 'special', name: 'Thrown Anchor', range: 640, startup: 18, active: 2, recovery: 28,
        damage: 13, knockback: 7.0, hitstun: 21, blockstun: 13, meterGain: 0, meterCost: 30,
        cooldown: 90, projectileSpeed: 6.2, projectileSize: 22,
      }),
      crouch: defineMove({
        kind: 'crouch', name: 'Keel Kick', range: 116, startup: 9, active: 5, recovery: 16,
        damage: 9, knockback: 6.0, hitstun: 17, blockstun: 10, meterGain: 8, low: true,
      }),
      air: defineMove({
        kind: 'air', name: 'Mast Slam', range: 112, startup: 8, active: 6, recovery: 10,
        damage: 10, knockback: 6.4, hitstun: 18, blockstun: 10, meterGain: 9, overhead: true,
      }),
    },
  },
  {
    id: 'tika',
    name: 'TIKA',
    title: 'the Cartographer',
    blurb: 'Balanced at every distance. Reads the map, then reads you.',
    health: 102,
    walkSpeed: 4.0,
    jumpScale: 1.0,
    heightScale: 1.0,
    widthScale: 1.0,
    look: {
      skin: '#8a5a3b',
      hair: '#1c1c22',
      hairStyle: 'ponytail',
      coat: '#7a3b69',
      coatDark: '#55284a',
      pants: '#1f2a3a',
      boots: '#101820',
      accent: '#2ec4b6',
      scarf: '#ffd166',
    },
    moves: {
      light: defineMove({
        kind: 'light', name: 'Compass Tap', range: 100, startup: 6, active: 4, recovery: 10,
        damage: 6, knockback: 3.8, hitstun: 14, blockstun: 8, meterGain: 7,
      }),
      heavy: defineMove({
        kind: 'heavy', name: 'Meridian Arc', range: 132, startup: 13, active: 5, recovery: 20,
        damage: 13, knockback: 8.4, hitstun: 21, blockstun: 12, meterGain: 11, lunge: 1.8,
      }),
      special: defineMove({
        kind: 'special', name: 'Ink Squall', range: 640, startup: 16, active: 2, recovery: 24,
        damage: 11, knockback: 5.2, hitstun: 19, blockstun: 11, meterGain: 0, meterCost: 30,
        cooldown: 80, projectileSpeed: 7.0, projectileSize: 19,
      }),
      crouch: defineMove({
        kind: 'crouch', name: 'Contour Cut', range: 106, startup: 8, active: 4, recovery: 14,
        damage: 8, knockback: 5.0, hitstun: 16, blockstun: 9, meterGain: 7, low: true,
      }),
      air: defineMove({
        kind: 'air', name: 'Latitude Leap', range: 104, startup: 7, active: 6, recovery: 9,
        damage: 9, knockback: 5.4, hitstun: 17, blockstun: 10, meterGain: 8, overhead: true,
      }),
    },
  },
];

export function fighterById(id) {
  return FIGHTERS.find((f) => f.id === id) ?? FIGHTERS[0];
}

export function fighterIndexById(id) {
  const i = FIGHTERS.findIndex((f) => f.id === id);
  return i < 0 ? 0 : i;
}

export function moveTableFor(fighter) {
  return fighter.moves;
}

export function reachSummary(fighter) {
  const m = fighter.moves;
  return `light ${m.light.range} / heavy ${m.heavy.range} / special ${m.special.range}`;
}
