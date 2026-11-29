// Data-driven move tables and pure hit resolution for SHOREFALL DUEL.
// Every move declares its range, startup, active and recovery windows in
// ticks, plus damage, knockback and stun values. Combat code reads these
// tables; nothing about a move is hard-coded in the fighter update.

export const MOVE_KINDS = ['light', 'heavy', 'special', 'crouch', 'air'];

export function defineMove(spec) {
  return Object.freeze({
    kind: spec.kind,
    name: spec.name,
    range: spec.range,
    height: spec.height ?? 96,
    startup: spec.startup,
    active: spec.active,
    recovery: spec.recovery,
    damage: spec.damage,
    chipDamage: spec.chipDamage ?? Math.max(1, Math.round(spec.damage * 0.18)),
    knockback: spec.knockback,
    hitstun: spec.hitstun,
    blockstun: spec.blockstun,
    meterGain: spec.meterGain ?? 8,
    meterCost: spec.meterCost ?? 0,
    cooldown: spec.cooldown ?? 0,
    projectileSpeed: spec.projectileSpeed ?? 0,
    projectileSize: spec.projectileSize ?? 0,
    lunge: spec.lunge ?? 0,
    low: spec.low ?? false,
    overhead: spec.overhead ?? false,
  });
}

export function moveTotalTicks(move) {
  return move.startup + move.active + move.recovery;
}

export function movePhaseAt(move, tickInMove) {
  if (tickInMove < 0) return 'none';
  if (tickInMove < move.startup) return 'startup';
  if (tickInMove < move.startup + move.active) return 'active';
  if (tickInMove < moveTotalTicks(move)) return 'recovery';
  return 'done';
}

export function isMoveActive(move, tickInMove) {
  return movePhaseAt(move, tickInMove) === 'active';
}

// Pure geometry: does an attacker's active hitbox reach the defender?
// distance is the horizontal gap between body centres; facing is +1 or -1
// for the attacker, and defenderX/attackerX decide whether the defender is
// actually in front. Returns true only when the defender stands inside the
// move's declared range band.
export function hitboxReaches(move, attackerX, defenderX, facing) {
  const dx = (defenderX - attackerX) * facing;
  if (dx < 0) return false;
  return dx <= move.range;
}

// Pure outcome for one connecting hit. Blocking turns damage into chip
// damage and uses blockstun; an unblocked hit deals full damage and
// hitstun. A low move beats a standing block, an overhead beats a
// crouching block; the caller passes the defender's stance.
export function resolveHit(move, defenderBlocking, defenderCrouching) {
  let blocked = defenderBlocking;
  if (blocked && move.low && !defenderCrouching) blocked = false;
  if (blocked && move.overhead && defenderCrouching) blocked = false;
  if (blocked) {
    return {
      blocked: true,
      damage: move.chipDamage,
      stunTicks: move.blockstun,
      knockback: move.knockback * 0.55,
      meterForDefender: 3,
    };
  }
  return {
    blocked: false,
    damage: move.damage,
    stunTicks: move.hitstun,
    knockback: move.knockback,
    meterForDefender: 6,
  };
}

export function canAffordMove(move, meter) {
  return meter >= (move.meterCost ?? 0);
}

export function describeMove(move) {
  return `${move.name} - range ${move.range}, startup ${move.startup}f, damage ${move.damage}`;
}

export function validateMoveTable(table) {
  const problems = [];
  for (const kind of MOVE_KINDS) {
    const move = table[kind];
    if (!move) {
      problems.push(`missing move: ${kind}`);
      continue;
    }
    if (move.range <= 0) problems.push(`${kind}: range must be positive`);
    if (move.startup < 1) problems.push(`${kind}: startup must be at least 1 tick`);
    if (move.active < 1) problems.push(`${kind}: active must be at least 1 tick`);
    if (move.recovery < 1) problems.push(`${kind}: recovery must be at least 1 tick`);
    if (move.damage <= 0) problems.push(`${kind}: damage must be positive`);
    if (move.chipDamage > move.damage) problems.push(`${kind}: chip exceeds damage`);
  }
  const light = table.light;
  const heavy = table.heavy;
  if (light && heavy) {
    if (heavy.range <= light.range) problems.push('heavy should out-range light');
    if (heavy.startup <= light.startup) problems.push('heavy should start slower than light');
    if (heavy.damage <= light.damage) problems.push('heavy should out-damage light');
  }
  return problems;
}
