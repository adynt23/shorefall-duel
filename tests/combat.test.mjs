// Unit tests for SHOREFALL DUEL move data and combat resolution.
// Run with: node --test tests/
// These import the game's own pure modules (no DOM), so a green run proves
// the shipped move tables are internally consistent and hit resolution
// honours ranges, blocking, chip damage and low/overhead rules.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FIGHTERS } from '../game/src/fighters.js';
import {
  canAffordMove, hitboxReaches, isMoveActive, movePhaseAt, moveTotalTicks,
  resolveHit, validateMoveTable,
} from '../game/src/moves.js';
import { createFighter, roundWinner } from '../game/src/physics.js';
import { makeRng, seedFromString } from '../game/src/random.js';
import { STAGES } from '../game/src/stages.js';

test('every fighter move table validates clean', () => {
  for (const fighter of FIGHTERS) {
    assert.deepEqual(validateMoveTable(fighter.moves), [], fighter.id);
  }
});

test('three distinct fighters with distinct reach profiles', () => {
  assert.equal(FIGHTERS.length, 3);
  const heavyRanges = FIGHTERS.map((f) => f.moves.heavy.range);
  assert.equal(new Set(heavyRanges).size, 3);
  const speeds = FIGHTERS.map((f) => f.walkSpeed);
  assert.equal(new Set(speeds).size, 3);
});

test('move phases follow startup, active, recovery in order', () => {
  const move = FIGHTERS[0].moves.light;
  assert.equal(movePhaseAt(move, 0), 'startup');
  assert.equal(movePhaseAt(move, move.startup), 'active');
  assert.equal(movePhaseAt(move, move.startup + move.active), 'recovery');
  assert.equal(movePhaseAt(move, moveTotalTicks(move)), 'done');
  assert.equal(isMoveActive(move, move.startup), true);
  assert.equal(isMoveActive(move, 0), false);
});

test('hitbox only reaches inside the declared range and in front', () => {
  const move = FIGHTERS[1].moves.heavy;
  assert.equal(hitboxReaches(move, 400, 400 + move.range - 1, 1), true);
  assert.equal(hitboxReaches(move, 400, 400 + move.range + 20, 1), false);
  assert.equal(hitboxReaches(move, 400, 300, 1), false);
  assert.equal(hitboxReaches(move, 400, 400 - move.range + 5, -1), true);
});

test('unblocked hits deal full damage, blocked hits deal chip', () => {
  const move = FIGHTERS[0].moves.heavy;
  const clean = resolveHit(move, false, false);
  assert.equal(clean.blocked, false);
  assert.equal(clean.damage, move.damage);
  const blocked = resolveHit(move, true, true);
  assert.equal(blocked.blocked, true);
  assert.equal(blocked.damage, move.chipDamage);
  assert.ok(blocked.damage < clean.damage);
  assert.ok(blocked.knockback < clean.knockback);
});

test('low moves beat a standing block, overheads beat a crouching block', () => {
  const low = FIGHTERS[2].moves.crouch;
  assert.equal(low.low, true);
  assert.equal(resolveHit(low, true, false).blocked, false);
  assert.equal(resolveHit(low, true, true).blocked, true);
  const air = FIGHTERS[2].moves.air;
  assert.equal(air.overhead, true);
  assert.equal(resolveHit(air, true, true).blocked, false);
  assert.equal(resolveHit(air, true, false).blocked, true);
});

test('specials cost meter and cannot be afforded empty', () => {
  const special = FIGHTERS[0].moves.special;
  assert.ok(special.meterCost > 0);
  assert.equal(canAffordMove(special, 0), false);
  assert.equal(canAffordMove(special, special.meterCost), true);
  assert.ok(special.projectileSpeed > 0);
  assert.ok(special.cooldown > 0);
});

test('round winner: KO decides, timeout goes to higher health', () => {
  const a = createFighter(FIGHTERS[0], 0, 300);
  const b = createFighter(FIGHTERS[1], 1, 900);
  assert.equal(roundWinner(a, b, 600), null);
  b.ko = true;
  assert.equal(roundWinner(a, b, 600), 0);
  b.ko = false;
  a.health = 40;
  b.health = 70;
  assert.equal(roundWinner(a, b, 0), 1);
  a.health = 70;
  assert.equal(roundWinner(a, b, 0), -1);
});

test('seeded rng is deterministic and forks differ', () => {
  const one = makeRng(1234);
  const two = makeRng(1234);
  assert.equal(one.nextFloat(), two.nextFloat());
  const forked = one.fork('cpu');
  assert.notEqual(forked.nextFloat(), one.nextFloat());
  assert.equal(seedFromString('shorefall'), seedFromString('shorefall'));
});

test('two stages with distinct palettes', () => {
  assert.equal(STAGES.length, 2);
  assert.notEqual(STAGES[0].palette.skyTop, STAGES[1].palette.skyTop);
  assert.notEqual(STAGES[0].ambient, STAGES[1].ambient);
});
