// Opponent AI for solo play and the attract/demo autopilot.
// The AI thinks in short plans: approach, hold range, strike, block, retreat,
// or throw a projectile from distance. Reaction time and aggression come
// from a difficulty profile, and all randomness flows through a seeded rng
// so demo matches replay identically for a given seed.

import { emptyPad } from './input.js';
import { canAct } from './physics.js';

export const AI_PROFILES = {
  casual: { reaction: 16, aggression: 0.45, blockChance: 0.30, projectileChance: 0.35, jumpChance: 0.08, whiffChance: 0.22 },
  rival: { reaction: 10, aggression: 0.68, blockChance: 0.52, projectileChance: 0.55, jumpChance: 0.14, whiffChance: 0.10 },
  ace: { reaction: 6, aggression: 0.85, blockChance: 0.70, projectileChance: 0.70, jumpChance: 0.20, whiffChance: 0.04 },
};

export function createAi(profileName, rng) {
  const profile = AI_PROFILES[profileName] ?? AI_PROFILES.rival;
  let plan = 'approach';
  let planTicks = 0;
  let thinkCooldown = 0;
  let held = emptyPad();

  function choosePlan(self, foe) {
    const dist = Math.abs(foe.x - self.x);
    const foeAttacking = foe.move !== null;
    const roll = rng.nextFloat();
    if (foeAttacking && dist < 190 && roll < profile.blockChance) return 'block';
    if (dist > 340) return roll < profile.projectileChance && self.meter >= 30 ? 'projectile' : 'approach';
    if (dist > 150) return roll < profile.aggression ? 'approach' : 'hold';
    if (dist <= 150) {
      if (roll < 0.18) return 'retreat';
      if (roll < 0.18 + profile.jumpChance) return 'jumpin';
      return 'strike';
    }
    return 'hold';
  }

  function padFor(self, foe, tick) {
    const pad = emptyPad();
    if (!canAct(self)) {
      held = pad;
      return pad;
    }
    thinkCooldown--;
    planTicks--;
    if (thinkCooldown <= 0 || planTicks <= 0) {
      plan = choosePlan(self, foe);
      planTicks = rng.nextInt(14, 34);
      thinkCooldown = profile.reaction;
    }
    const toward = foe.x > self.x ? 'right' : 'left';
    const away = foe.x > self.x ? 'left' : 'right';
    const dist = Math.abs(foe.x - self.x);
    switch (plan) {
      case 'approach':
        pad[toward] = true;
        if (dist < 120 && rng.chance(profile.aggression * 0.5)) pad.lightPressed = true;
        break;
      case 'hold':
        if (dist > 170) pad[toward] = true;
        if (dist < 95) pad[away] = true;
        break;
      case 'retreat':
        pad[away] = true;
        break;
      case 'block':
        pad.crouch = true;
        break;
      case 'projectile':
        pad.specialPressed = true;
        plan = 'hold';
        planTicks = 20;
        break;
      case 'jumpin':
        pad.jumpPressed = true;
        pad[toward] = true;
        plan = 'airattack';
        planTicks = 12;
        break;
      case 'airattack':
        pad[toward] = true;
        if (dist < 130) pad.lightPressed = true;
        break;
      case 'strike':
      default: {
        if (dist > self.def.moves.light.range + 6) {
          pad[toward] = true;
        } else {
          const pick = rng.nextFloat();
          if (pick < profile.whiffChance) {
            pad[away] = true;
          } else if (pick < 0.55) {
            pad.lightPressed = true;
          } else if (pick < 0.82) {
            pad.heavyPressed = true;
          } else {
            pad.crouch = true;
            pad.lightPressed = true;
          }
        }
        break;
      }
    }
    held = pad;
    return pad;
  }

  return { padFor, profile, currentPlan: () => plan, lastPad: () => held };
}

export function scriptedPad(actions, tick) {
  const pad = emptyPad();
  for (const action of actions) {
    if (tick >= action.from && tick < action.to) {
      for (const key of action.keys) pad[key] = true;
      if (action.press && tick === action.from) pad[action.press] = true;
    }
  }
  return pad;
}
