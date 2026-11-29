// Canvas rendering for fighters and projectiles.
// Every fighter is drawn from primitives each frame: legs, coat, arms, head
// and hair in the fighter's own palette, posed by state (idle bounce, walk
// cycle, crouch, jump tuck, punch extension, heavy wind-up, guard, hit
// recoil, KO fall). No images are shipped; silhouettes differ through
// height/width scale, hair style and coat colour.

import { VIEW, clamp } from './config.js';
import { movePhaseAt } from './moves.js';

function limb(ctx, x1, y1, x2, y2, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function roundRect(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

export function drawShadow(ctx, fighter) {
  const heightAbove = clamp((VIEW.groundY - fighter.y) / 260, 0, 1);
  const w = 82 * (1 - heightAbove * 0.45) * fighter.def.widthScale;
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.ellipse(fighter.x, VIEW.groundY + 8, w, 9, 0, 0, Math.PI * 2);
  ctx.fill();
}

function poseFor(fighter, clock) {
  const pose = {
    crouchDrop: 0,
    lean: 0,
    armReach: 0,
    armLift: 0,
    legSpread: 16,
    legLift: 0,
    headDrop: 0,
    guard: false,
    fallen: 0,
  };
  const t = fighter.stateTick;
  switch (fighter.state) {
    case 'idle':
      pose.lean = Math.sin(clock * 0.08 + fighter.side * 2) * 2.2;
      pose.armLift = Math.sin(clock * 0.08 + fighter.side * 2) * 2;
      break;
    case 'walk':
      pose.legSpread = 16 + Math.sin(fighter.walkPhase) * 10;
      pose.lean = fighter.facing * 3;
      break;
    case 'crouch':
    case 'blockstun':
      pose.crouchDrop = 34;
      pose.guard = true;
      pose.headDrop = 8;
      break;
    case 'air':
      pose.legLift = 16;
      pose.legSpread = 10;
      pose.armLift = -10;
      break;
    case 'attack':
    case 'special': {
      if (fighter.move) {
        const phase = movePhaseAt(fighter.move, fighter.moveTick);
        if (phase === 'startup') {
          pose.armReach = -10;
          pose.lean = -fighter.facing * 4;
        } else if (phase === 'active') {
          pose.armReach = fighter.move.kind === 'heavy' ? 52 : 40;
          pose.lean = fighter.facing * 7;
        } else {
          pose.armReach = 14;
        }
        if (fighter.move.kind === 'crouch') pose.crouchDrop = 30;
        if (fighter.move.kind === 'air') pose.legLift = 20;
      }
      break;
    }
    case 'hitstun':
      pose.lean = -fighter.facing * 9;
      pose.headDrop = 5;
      pose.armLift = 8;
      break;
    case 'ko':
      pose.fallen = clamp(t / 22, 0, 1);
      break;
    default:
      break;
  }
  return pose;
}

export function drawFighter(ctx, fighter, clock, foe = null) {
  const look = fighter.def.look;
  const s = fighter.def.heightScale * 1.32;
  const w = fighter.def.widthScale * 1.32;
  const pose = poseFor(fighter, clock);
  const f = fighter.facing;
  const baseY = fighter.y;
  const hipY = baseY - 84 * s + pose.crouchDrop;
  const shoulderY = hipY - 62 * s + pose.headDrop;
  const headY = shoulderY - 30 * s;
  const flash = fighter.flashTicks > 0;

  ctx.save();
  if (pose.fallen > 0) {
    ctx.translate(fighter.x, baseY);
    ctx.rotate(-f * pose.fallen * 1.35);
    ctx.translate(-fighter.x, -baseY);
  }

  // Portraits on the select screen sit above the arena floor; only real
  // in-match fighters (near ground level) cast a ground shadow.
  if (fighter.y > 420) drawShadow(ctx, fighter);

  // back leg then front leg
  const legColor = look.pants;
  const footBackX = fighter.x - f * pose.legSpread * w;
  const footFrontX = fighter.x + f * pose.legSpread * w;
  limb(ctx, fighter.x - 4 * w, hipY, footBackX, baseY - pose.legLift * 0.4, 13 * w, legColor);
  limb(ctx, fighter.x + 5 * w, hipY, footFrontX, baseY - pose.legLift, 13 * w, legColor);
  roundRect(ctx, footBackX - 10, baseY - 6 - pose.legLift * 0.4, 22, 8, 3, look.boots);
  roundRect(ctx, footFrontX - 10, baseY - 6 - pose.legLift, 22, 8, 3, look.boots);

  // coat torso
  const coatColor = flash ? '#ffffff' : look.coat;
  ctx.fillStyle = coatColor;
  ctx.beginPath();
  ctx.moveTo(fighter.x - 24 * w + pose.lean, shoulderY);
  ctx.lineTo(fighter.x + 24 * w + pose.lean, shoulderY);
  ctx.lineTo(fighter.x + 19 * w, hipY + 16);
  ctx.lineTo(fighter.x - 19 * w, hipY + 16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = flash ? '#ffe9a8' : look.coatDark;
  ctx.fillRect(fighter.x - 20 * w + pose.lean * 0.5, hipY + 8, 40 * w, 9);
  // scarf tail
  ctx.strokeStyle = look.scarf;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(fighter.x - f * 8 + pose.lean, shoulderY + 8);
  ctx.quadraticCurveTo(fighter.x - f * 34, shoulderY + 22 + Math.sin(clock * 0.12 + fighter.side) * 4, fighter.x - f * 42, shoulderY + 40);
  ctx.stroke();

  // arms: back arm tucked, front arm by pose
  const shoulderX = fighter.x + pose.lean;
  limb(ctx, shoulderX - f * 8 * w, shoulderY + 8, shoulderX - f * 20 * w, shoulderY + 42 + pose.armLift, 11 * w, look.coatDark);
  let handX;
  let handY;
  if (pose.guard) {
    handX = shoulderX + f * 22 * w;
    handY = shoulderY + 26;
    limb(ctx, shoulderX + f * 8 * w, shoulderY + 8, handX, handY, 12 * w, coatColor);
    // guard plate
    ctx.fillStyle = 'rgba(155,231,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(handX + f * 6, handY, 7, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    handX = shoulderX + f * (26 * w + pose.armReach);
    handY = shoulderY + 30 + pose.armLift - (pose.armReach > 20 ? 10 : 0);
    limb(ctx, shoulderX + f * 8 * w, shoulderY + 8, handX, handY, 12 * w, coatColor);
  }
  ctx.fillStyle = flash ? '#ffffff' : look.skin;
  ctx.beginPath();
  ctx.arc(handX, handY, 8, 0, Math.PI * 2);
  ctx.fill();

  // head
  ctx.fillStyle = flash ? '#ffffff' : look.skin;
  ctx.beginPath();
  ctx.arc(fighter.x + pose.lean, headY, 17 * s, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawHair(ctx, fighter, pose, headY, s);
  // eye
  ctx.fillStyle = '#101820';
  ctx.fillRect(fighter.x + pose.lean + f * 8 - 1.5, headY - 2, 3, 5);

  // active-move range arc: makes the move's reach readable on screen
  if (fighter.move && movePhaseAt(fighter.move, fighter.moveTick) === 'active' && fighter.move.kind !== 'special') {
    ctx.save();
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = '#ffd166';
    const reach = fighter.move.range;
    ctx.beginPath();
    ctx.ellipse(fighter.x + f * reach * 0.62, shoulderY + 22, reach * 0.42, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();

  // Single fresh-move caption above the head: only the most recent mover
  // shows one, so two fighters at striking distance never collide at feet.
  const isFreshest = !foe || fighter.lastMoveTick >= foe.lastMoveTick;
  if (isFreshest && fighter.move !== null && clock - fighter.lastMoveTick < 75 && fighter.lastMoveName) {
    ctx.save();
    ctx.font = '700 16px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    const label = `${fighter.lastMoveName} - RNG ${fighter.lastMoveRange}`;
    const tw = ctx.measureText(label).width + 24;
    const cx = clamp(fighter.x, tw / 2 + 8, VIEW.width - tw / 2 - 8);
    const cy = Math.max(118, headY - 104);
    ctx.fillStyle = 'rgba(16,24,32,0.88)';
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy, tw, 28, 8);
    ctx.fill();
    ctx.strokeStyle = '#ffb454';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#f4ead8';
    ctx.fillText(label, cx, cy + 20);
    ctx.restore();
  }
}

function drawHair(ctx, fighter, pose, headY, s) {
  const look = fighter.def.look;
  const x = fighter.x + pose.lean;
  const f = fighter.facing;
  ctx.fillStyle = look.hair;
  if (look.hairStyle === 'bun') {
    ctx.beginPath();
    ctx.arc(x, headY - 8 * s, 16 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x - f * 10, headY - 20 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
  } else if (look.hairStyle === 'cap') {
    ctx.fillRect(x - 17 * s, headY - 16 * s, 34 * s, 9 * s);
    ctx.fillRect(x + (f > 0 ? 6 : -26) * s, headY - 10 * s, 20 * s, 5 * s);
  } else {
    ctx.beginPath();
    ctx.arc(x, headY - 7 * s, 16 * s, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = look.hair;
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(x - f * 12, headY - 10 * s);
    ctx.quadraticCurveTo(x - f * 30, headY + 8, x - f * 26, headY + 34 * s);
    ctx.stroke();
  }
}

export function drawProjectile(ctx, projectile, clock) {
  const ownerLook = projectile.owner.def.look;
  ctx.save();
  ctx.translate(projectile.x, projectile.y);
  ctx.rotate(projectile.spin);
  ctx.fillStyle = ownerLook.accent;
  ctx.strokeStyle = '#101820';
  ctx.lineWidth = 2;
  const r = projectile.size;
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(clock * 0.4);
  ctx.fillStyle = ownerLook.accent;
  ctx.beginPath();
  ctx.arc(projectile.x, projectile.y, projectile.size * 1.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawFighterPortrait(ctx, fighterDef, x, y, scale, facing) {
  const fake = {
    def: fighterDef, side: facing > 0 ? 0 : 1, x, y, facing,
    state: 'idle', stateTick: 0, move: null, moveTick: 0, flashTicks: 0,
    walkPhase: 0, lastMoveName: '', lastMoveTick: -9999,
  };
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-x, -y);
  drawFighter(ctx, fake, 40);
  ctx.restore();
}
