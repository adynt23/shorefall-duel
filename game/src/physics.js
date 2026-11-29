// Fighter state, movement physics and combat resolution.
// A fighter is a plain object stepped once per simulation tick. Attacks run
// through startup/active/recovery from the move table; a hit connects only
// during active ticks and only when hitboxReaches says the defender stands
// inside the move's range. Projectiles are separate small bodies.

import { BODY, MATCH, VIEW, clamp } from './config.js';
import { canAffordMove, hitboxReaches, isMoveActive, movePhaseAt, moveTotalTicks, resolveHit } from './moves.js';

export function createFighter(def, side, startX) {
  return {
    def,
    side,
    x: startX,
    y: VIEW.groundY,
    vx: 0,
    vy: 0,
    facing: side === 0 ? 1 : -1,
    health: def.health,
    maxHealth: def.health,
    ghostHealth: def.health,
    meter: 0,
    state: 'idle',
    stateTick: 0,
    move: null,
    moveTick: 0,
    moveHitDone: false,
    stunTicks: 0,
    blocking: false,
    crouching: false,
    airborne: false,
    specialCooldown: 0,
    flashTicks: 0,
    ko: false,
    wins: 0,
    lastMoveName: '',
    lastMoveRange: 0,
    lastMoveTick: -999,
    walkPhase: 0,
  };
}

export function resetFighterForRound(fighter, startX) {
  fighter.x = startX;
  fighter.y = VIEW.groundY;
  fighter.vx = 0;
  fighter.vy = 0;
  fighter.health = fighter.maxHealth;
  fighter.ghostHealth = fighter.maxHealth;
  fighter.state = 'idle';
  fighter.stateTick = 0;
  fighter.move = null;
  fighter.moveTick = 0;
  fighter.moveHitDone = false;
  fighter.stunTicks = 0;
  fighter.blocking = false;
  fighter.crouching = false;
  fighter.airborne = false;
  fighter.flashTicks = 0;
  fighter.ko = false;
  fighter.facing = fighter.side === 0 ? 1 : -1;
}

export function isBusy(fighter) {
  return fighter.move !== null || fighter.stunTicks > 0 || fighter.ko;
}

export function canAct(fighter) {
  return !fighter.ko && fighter.move === null && fighter.stunTicks <= 0;
}

export function startMove(fighter, kind, tick, events) {
  const move = fighter.def.moves[kind];
  if (!move || !canAct(fighter)) return false;
  if (kind === 'special') {
    if (fighter.specialCooldown > 0) return false;
    if (!canAffordMove(move, fighter.meter)) return false;
    fighter.meter -= move.meterCost;
    fighter.specialCooldown = move.cooldown;
  }
  fighter.move = move;
  fighter.moveTick = 0;
  fighter.moveHitDone = false;
  fighter.state = kind === 'special' ? 'special' : 'attack';
  fighter.stateTick = 0;
  fighter.lastMoveName = move.name;
  fighter.lastMoveRange = move.range;
  fighter.lastMoveTick = tick;
  if (move.lunge) fighter.vx += fighter.facing * move.lunge;
  events.push({ type: 'moveStart', fighter, move });
  return true;
}

export function applyHit(attacker, defender, move, tick, events) {
  const outcome = resolveHit(move, defender.blocking, defender.crouching);
  defender.health = Math.max(0, defender.health - outcome.damage);
  defender.stunTicks = outcome.stunTicks;
  defender.flashTicks = 5;
  defender.vx += attacker.facing * outcome.knockback;
  defender.state = outcome.blocked ? 'blockstun' : 'hitstun';
  defender.stateTick = 0;
  defender.move = null;
  attacker.meter = clamp(attacker.meter + move.meterGain, 0, MATCH.maxMeter);
  defender.meter = clamp(defender.meter + outcome.meterForDefender, 0, MATCH.maxMeter);
  if (defender.health <= 0) {
    defender.ko = true;
    defender.state = 'ko';
    defender.stateTick = 0;
  }
  events.push({
    type: outcome.blocked ? 'blocked' : 'hit',
    attacker, defender, move, outcome, tick,
    x: defender.x - attacker.facing * 30,
    y: defender.y - 110,
  });
  return outcome;
}

export function createProjectile(owner, move) {
  return {
    owner,
    move,
    x: owner.x + owner.facing * 52,
    y: owner.y - 118,
    vx: owner.facing * move.projectileSpeed,
    facing: owner.facing,
    size: move.projectileSize,
    life: 130,
    hitDone: false,
    spin: 0,
  };
}

export function stepProjectile(projectile, defender, tick, events) {
  projectile.x += projectile.vx;
  projectile.life--;
  projectile.spin += 0.35;
  if (projectile.life <= 0 || projectile.x < VIEW.stageLeft - 80 || projectile.x > VIEW.stageRight + 80) {
    return false;
  }
  if (!projectile.hitDone) {
    const dx = Math.abs(defender.x - projectile.x);
    const dy = Math.abs((defender.y - 100) - projectile.y);
    if (dx < projectile.size + 30 && dy < 105 && !defender.ko) {
      projectile.hitDone = true;
      applyHit(projectile.owner, defender, projectile.move, tick, events);
      return false;
    }
  }
  return true;
}

export function stepFighter(fighter, foe, pad, tick, events, projectiles) {
  fighter.stateTick++;
  if (fighter.flashTicks > 0) fighter.flashTicks--;
  if (fighter.specialCooldown > 0) fighter.specialCooldown--;
  if (fighter.ghostHealth > fighter.health) {
    fighter.ghostHealth = Math.max(fighter.health, fighter.ghostHealth - 0.35);
  } else {
    fighter.ghostHealth = fighter.health;
  }

  const onGround = fighter.y >= VIEW.groundY - 0.01;
  fighter.airborne = !onGround;

  if (!fighter.ko && !fighter.airborne && fighter.move === null && fighter.stunTicks <= 0) {
    fighter.facing = foe.x >= fighter.x ? 1 : -1;
  }

  fighter.blocking = false;
  fighter.crouching = false;

  if (fighter.stunTicks > 0) {
    fighter.stunTicks--;
    if (fighter.stunTicks <= 0 && !fighter.ko) fighter.state = 'idle';
  } else if (fighter.move) {
    fighter.moveTick++;
    const phase = movePhaseAt(fighter.move, fighter.moveTick);
    if (fighter.move.kind === 'special' && fighter.moveTick === fighter.move.startup) {
      projectiles.push(createProjectile(fighter, fighter.move));
      events.push({ type: 'projectile', fighter, move: fighter.move, tick });
    }
    if (fighter.move.kind !== 'special' && isMoveActive(fighter.move, fighter.moveTick) && !fighter.moveHitDone) {
      if (hitboxReaches(fighter.move, fighter.x, foe.x, fighter.facing) && verticalOverlap(fighter, foe)) {
        fighter.moveHitDone = true;
        applyHit(fighter, foe, fighter.move, tick, events);
      }
    }
    if (phase === 'done' || fighter.moveTick >= moveTotalTicks(fighter.move)) {
      fighter.move = null;
      fighter.moveTick = 0;
      if (!fighter.ko) fighter.state = fighter.airborne ? 'air' : 'idle';
    }
  } else if (!fighter.ko) {
    readPad(fighter, pad, tick, events);
  }

  fighter.vy += BODY.gravity;
  fighter.y += fighter.vy;
  if (fighter.y >= VIEW.groundY) {
    fighter.y = VIEW.groundY;
    fighter.vy = 0;
  }
  fighter.x += fighter.vx;
  fighter.vx *= onGround ? BODY.friction : BODY.knockbackDecay;
  if (Math.abs(fighter.vx) < 0.05) fighter.vx = 0;
  fighter.x = clamp(fighter.x, VIEW.stageLeft, VIEW.stageRight);
  if (!fighter.ko && !fighter.airborne && fighter.move === null && fighter.stunTicks <= 0 && !fighter.crouching) {
    if (fighter.state !== 'walk') fighter.state = Math.abs(fighter.vx) > 0.4 ? 'walk' : 'idle';
  }
  if (fighter.airborne && !fighter.ko && fighter.move === null && fighter.stunTicks <= 0) {
    fighter.state = 'air';
  }
}

function verticalOverlap(attacker, defender) {
  const attackY = attacker.y - 105;
  const defendY = defender.y - 105;
  return Math.abs(attackY - defendY) < 150;
}

function readPad(fighter, pad, tick, events) {
  const onGround = fighter.y >= VIEW.groundY - 0.01;
  if (pad.crouch && onGround) {
    fighter.crouching = true;
    fighter.blocking = true;
    fighter.state = 'crouch';
    if (pad.lightPressed) startMove(fighter, 'crouch', tick, events);
    else if (pad.specialPressed) startMove(fighter, 'special', tick, events);
    return;
  }
  if (!onGround) {
    if (pad.left) fighter.vx -= BODY.airDrift;
    if (pad.right) fighter.vx += BODY.airDrift;
    if (pad.lightPressed || pad.heavyPressed) startMove(fighter, 'air', tick, events);
    return;
  }
  let walking = false;
  if (pad.left) { fighter.vx -= fighter.def.walkSpeed * 0.34; walking = true; }
  if (pad.right) { fighter.vx += fighter.def.walkSpeed * 0.34; walking = true; }
  fighter.vx = clamp(fighter.vx, -fighter.def.walkSpeed, fighter.def.walkSpeed);
  if (walking) {
    fighter.state = 'walk';
    fighter.walkPhase += 0.22;
  } else {
    fighter.state = 'idle';
  }
  if (pad.jumpPressed) {
    fighter.vy = BODY.jumpVelocity * fighter.def.jumpScale;
    fighter.state = 'air';
    events.push({ type: 'jump', fighter, tick });
    return;
  }
  if (pad.lightPressed) startMove(fighter, 'light', tick, events);
  else if (pad.heavyPressed) startMove(fighter, 'heavy', tick, events);
  else if (pad.specialPressed) startMove(fighter, 'special', tick, events);
}

export function separateBodies(a, b) {
  const dx = b.x - a.x;
  const overlap = BODY.minSeparation - Math.abs(dx);
  if (overlap > 0 && Math.abs(a.y - b.y) < 120) {
    const push = (overlap / 2) * (dx >= 0 ? 1 : -1);
    a.x = clamp(a.x - push, VIEW.stageLeft, VIEW.stageRight);
    b.x = clamp(b.x + push, VIEW.stageLeft, VIEW.stageRight);
  }
}

export function roundWinner(a, b, timeLeftTicks) {
  if (a.ko && b.ko) return -1;
  if (a.ko) return 1;
  if (b.ko) return 0;
  if (timeLeftTicks <= 0) {
    if (a.health === b.health) return -1;
    return a.health > b.health ? 0 : 1;
  }
  return null;
}
