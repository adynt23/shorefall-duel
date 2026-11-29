// Heads-up display and screen overlays: health and meter bars, timer,
// round pips, banners, menus, select screen, help and pause.
// Everything is drawn on the game canvas so screenshots carry the full UI.

import { COLORS, FONTS, MATCH, VIEW, clamp } from './config.js';
import { describeMove } from './moves.js';
import { drawFighterPortrait } from './render.js';
import { describeControls } from './input.js';

function bar(ctx, x, y, w, h, ratio, fill, ghostRatio, flip) {
  ctx.fillStyle = 'rgba(16,24,32,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 6);
  ctx.fill();
  ctx.fillStyle = '#2a3442';
  ctx.fillRect(x, y, w, h);
  const ghostW = w * clamp(ghostRatio, 0, 1);
  const fillW = w * clamp(ratio, 0, 1);
  ctx.fillStyle = COLORS.healthGhost;
  ctx.fillRect(flip ? x + w - ghostW : x, y, ghostW, h);
  ctx.fillStyle = fill;
  ctx.fillRect(flip ? x + w - fillW : x, y, fillW, h);
  ctx.strokeStyle = 'rgba(244,234,216,0.5)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    const gx = x + (w / 4) * i;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx, y + h);
    ctx.stroke();
  }
}

export function drawHud(ctx, match) {
  const [a, b] = match.fighters;
  const barW = 470;
  const y = 26;
  const healthColor = (f) => (f.health / f.maxHealth > 0.3 ? COLORS.healthFull : COLORS.healthLow);
  bar(ctx, 36, y, barW, 26, a.health / a.maxHealth, healthColor(a), a.ghostHealth / a.maxHealth, false);
  bar(ctx, VIEW.width - 36 - barW, y, barW, 26, b.health / b.maxHealth, healthColor(b), b.ghostHealth / b.maxHealth, true);

  ctx.font = FONTS.hud;
  ctx.fillStyle = COLORS.paper;
  const namePill = (name, anchorX, align) => {
    const tw = ctx.measureText(name).width + 24;
    const px = align === 'left' ? anchorX - 6 : anchorX - tw + 6;
    ctx.fillStyle = 'rgba(16,24,32,0.88)';
    ctx.beginPath();
    ctx.roundRect(px, y + 34, tw, 30, 8);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244,234,216,0.45)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = COLORS.paper;
    ctx.textAlign = align;
    ctx.fillText(name, anchorX + (align === 'left' ? 6 : -6), y + 57);
  };
  namePill(a.def.name, 40, 'left');
  namePill(b.def.name, VIEW.width - 40, 'right');

  // timer
  const seconds = Math.max(0, Math.ceil(match.timeLeftTicks / 60));
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(16,24,32,0.85)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - 52, 14, 104, 62, 10);
  ctx.fill();
  ctx.font = '700 44px "Trebuchet MS", sans-serif';
  ctx.fillStyle = seconds <= 10 ? COLORS.danger : COLORS.paper;
  ctx.fillText(String(seconds), VIEW.width / 2, 62);
  ctx.font = '700 16px "Trebuchet MS", sans-serif';
  const roundLabel = `ROUND ${match.round}`;
  const roundW = ctx.measureText(roundLabel).width + 24;
  ctx.fillStyle = 'rgba(16,24,32,0.88)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - roundW / 2, 80, roundW, 26, 8);
  ctx.fill();
  ctx.fillStyle = COLORS.paper;
  ctx.fillText(roundLabel, VIEW.width / 2, 99);

  drawPips(ctx, a, 44, y + 84, false);
  drawPips(ctx, b, VIEW.width - 44, y + 84, true);
  drawMeter(ctx, a, 36, VIEW.height - 44, false);
  drawMeter(ctx, b, VIEW.width - 36 - 330, VIEW.height - 44, true);
  drawCooldown(ctx, a, 36, VIEW.height - 66, false);
  drawCooldown(ctx, b, VIEW.width - 36 - 330, VIEW.height - 66, true);
  ctx.font = FONTS.tiny;
  ctx.textAlign = 'center';
  const strip = 'P1 WASD+F/G/H  ·  P2 Arrows+K/L/;  ·  S/Down block  ·  Esc pause';
  const stripW = ctx.measureText(strip).width + 24;
  ctx.fillStyle = 'rgba(16,24,32,0.78)';
  ctx.beginPath();
  ctx.roundRect(VIEW.width / 2 - stripW / 2, VIEW.height - 34, stripW, 22, 7);
  ctx.fill();
  ctx.fillStyle = 'rgba(244,234,216,0.92)';
  ctx.fillText(strip, VIEW.width / 2, VIEW.height - 19);
}

function drawPips(ctx, fighter, x, y, flip) {
  for (let i = 0; i < MATCH.roundsToWin; i++) {
    const px = flip ? x - i * 30 : x + i * 30;
    ctx.beginPath();
    ctx.arc(px, y, 10, 0, Math.PI * 2);
    ctx.fillStyle = i < fighter.wins ? COLORS.accent : 'rgba(244,234,216,0.25)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(16,24,32,0.7)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function drawMeter(ctx, fighter, x, y, flip) {
  const w = 330;
  const h = 16;
  ctx.fillStyle = 'rgba(16,24,32,0.85)';
  ctx.beginPath();
  ctx.roundRect(x - 3, y - 3, w + 6, h + 6, 5);
  ctx.fill();
  ctx.fillStyle = '#2a3442';
  ctx.fillRect(x, y, w, h);
  const fillW = w * clamp(fighter.meter / MATCH.maxMeter, 0, 1);
  ctx.fillStyle = fighter.meter >= MATCH.specialMeterCost ? COLORS.meter : '#8a7a4a';
  ctx.fillRect(flip ? x + w - fillW : x, y, fillW, h);
  ctx.fillStyle = 'rgba(16,24,32,0.9)';
  ctx.fillRect(x + w * (MATCH.specialMeterCost / MATCH.maxMeter), y, 2, h);
  ctx.font = FONTS.tiny;
  ctx.fillStyle = COLORS.paper;
  ctx.textAlign = flip ? 'right' : 'left';
  const label = fighter.meter >= MATCH.specialMeterCost ? 'SPECIAL READY' : 'METER';
  ctx.fillText(label, flip ? x + w : x, y - 8);
}

function drawCooldown(ctx, fighter, x, y, flip) {
  if (fighter.specialCooldown <= 0) return;
  ctx.font = FONTS.tiny;
  ctx.fillStyle = 'rgba(244,234,216,0.75)';
  ctx.textAlign = flip ? 'right' : 'left';
  ctx.fillText(`special recharging ${Math.ceil(fighter.specialCooldown / 60)}s`, flip ? x + 330 : x, y);
}

export function drawBanner(ctx, text, sub, alpha) {
  ctx.save();
  ctx.globalAlpha = clamp(alpha, 0, 1);
  ctx.textAlign = 'center';
  ctx.font = FONTS.title;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(16,24,32,0.9)';
  ctx.strokeText(text, VIEW.width / 2, 330);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(text, VIEW.width / 2, 330);
  if (sub) {
    ctx.font = FONTS.hud;
    ctx.lineWidth = 5;
    ctx.strokeText(sub, VIEW.width / 2, 378);
    ctx.fillStyle = COLORS.paper;
    ctx.fillText(sub, VIEW.width / 2, 378);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, clock, demoActive) {
  ctx.fillStyle = 'rgba(10,14,22,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONTS.title;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(16,24,32,0.95)';
  ctx.strokeText('SHOREFALL DUEL', VIEW.width / 2, 210);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('SHOREFALL DUEL', VIEW.width / 2, 210);
  ctx.font = FONTS.hud;
  ctx.fillStyle = COLORS.paper;
  ctx.fillText('Two fighters. One keyboard. Best of three rounds.', VIEW.width / 2, 262);
  const pulse = 0.65 + 0.35 * Math.sin(clock * 0.07);
  ctx.globalAlpha = pulse;
  ctx.font = FONTS.hud;
  ctx.fillText('Press ENTER to choose your fighter', VIEW.width / 2, 640);
  ctx.globalAlpha = 1;
  ctx.font = FONTS.small;
  ctx.fillText(demoActive ? 'Demo match playing - press any key to take over' : 'P1: WASD + F/G/H    P2: Arrows + K/L/;    Hold S / Down to block', VIEW.width / 2, 676);
}

export function drawSelectScreen(ctx, select, fighters, stages) {
  ctx.fillStyle = 'rgba(10,14,22,0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONTS.display;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('CHOOSE YOUR FIGHTER', VIEW.width / 2, 84);

  fighters.forEach((def, i) => {
    const x = 210 + i * 430;
    const chosen1 = select.p1 === i;
    const chosen2 = select.p2 === i;
    ctx.fillStyle = 'rgba(244,234,216,0.08)';
    ctx.beginPath();
    ctx.roundRect(x - 180, 120, 360, 330, 14);
    ctx.fill();
    if (chosen1 || chosen2) {
      ctx.strokeStyle = chosen1 ? COLORS.p1 : COLORS.p2;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    drawFighterPortrait(ctx, def, x, 400, 1.15, 1);
    ctx.font = FONTS.hud;
    ctx.fillStyle = COLORS.paper;
    ctx.fillText(`${def.name} ${def.title}`, x, 480);
    ctx.font = FONTS.small;
    wrapText(ctx, def.blurb, x, 506, 330, 20);
    ctx.font = FONTS.tiny;
    ctx.fillStyle = 'rgba(244,234,216,0.85)';
    ctx.fillText(`HP ${def.health} - SPD ${def.walkSpeed.toFixed(1)}`, x, 560);
    if (chosen1) tag(ctx, 'P1', x - 150, 150, COLORS.p1);
    if (chosen2) tag(ctx, select.mode === 'ai' ? 'CPU' : 'P2', x + 150, 150, COLORS.p2);
  });

  const focusDef = fighters[select.focusSide === 0 ? select.p1 : select.p2];
  ctx.textAlign = 'left';
  ctx.font = FONTS.hudSmall;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(`MOVES - ${focusDef.name} (ranges in px, startup in frames)`, 70, 592);
  ctx.font = FONTS.small;
  ctx.fillStyle = COLORS.paper;
  const lines = [
    `Light: ${describeMove(focusDef.moves.light)}`,
    `Heavy: ${describeMove(focusDef.moves.heavy)}`,
    `Special: ${describeMove(focusDef.moves.special)} (costs 30 meter)`,
    `Crouch: ${describeMove(focusDef.moves.crouch)} - hits low`,
  ];
  lines.forEach((line, i) => ctx.fillText(line, 70, 618 + i * 20));

  ctx.textAlign = 'right';
  ctx.font = FONTS.hudSmall;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('STAGE', VIEW.width - 70, 600);
  ctx.font = FONTS.small;
  ctx.fillStyle = COLORS.paper;
  stages.forEach((stage, i) => {
    ctx.fillText(`${select.stage === i ? '>' : ' '} ${stage.name}`, VIEW.width - 70, 626 + i * 22);
  });
  ctx.fillText(`MODE: ${select.mode === 'ai' ? 'VS CPU' : '2 PLAYERS'} (M)`, VIEW.width - 70, 676);
  if (select.mode === 'ai') {
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(`CPU LEVEL: ${(select.aiLevel ?? 'rival').toUpperCase()} (C)`, VIEW.width - 70, 698);
    ctx.fillStyle = COLORS.paper;
  }
  ctx.textAlign = 'center';
  ctx.font = FONTS.small;
  ctx.fillStyle = 'rgba(244,234,216,0.8)';
  ctx.fillText('P1 picks with A/D, P2 or CPU picks with Left/Right - T changes stage - ENTER starts the fight', VIEW.width / 2, 706);
}

function tag(ctx, text, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x - 26, y - 16, 52, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#101820';
  ctx.font = '700 15px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, x, y + 3);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      yy += lineHeight;
      line = word;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = 'rgba(10,14,22,0.88)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONTS.display;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('HOW TO PLAY', VIEW.width / 2, 110);
  ctx.font = FONTS.body;
  ctx.fillStyle = COLORS.paper;
  const lines = [
    'Win two rounds to take the match. Each round lasts 60 seconds.',
    'Light attacks are fast and short. Heavy attacks reach farther and hit harder.',
    'Specials throw a projectile and cost 30 meter. Land hits to build meter.',
    'Hold crouch to block: blocked hits deal small chip damage instead.',
    'Crouch attacks hit low and beat a standing guard. Jump attacks hit overhead.',
    'Reading your opponent beats mashing: heavy moves are easy to punish on whiff.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 170 + i * 32));
  const rows = describeControls();
  ctx.font = FONTS.hudSmall;
  ctx.fillStyle = COLORS.accent;
  ctx.fillText('CONTROLS', VIEW.width / 2, 400);
  ctx.font = FONTS.body;
  ctx.fillStyle = COLORS.paper;
  rows.forEach((row, i) => {
    ctx.fillText(`${row.player}: move ${row.move} - jump ${row.jump} - crouch/block ${row.crouchBlock} - light ${row.light} - heavy ${row.heavy} - special ${row.special}`, VIEW.width / 2, 440 + i * 34);
  });
  ctx.font = FONTS.small;
  ctx.fillText('Esc pauses. On the select screen: T changes stage, M toggles VS CPU / 2 players.', VIEW.width / 2, 540);
  ctx.fillText('Press ESC or ENTER to return', VIEW.width / 2, 660);
}

export function drawPauseOverlay(ctx) {
  ctx.fillStyle = 'rgba(10,14,22,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONTS.display;
  ctx.fillStyle = COLORS.paper;
  ctx.fillText('PAUSED', VIEW.width / 2, 320);
  ctx.font = FONTS.body;
  ctx.fillText('ESC resume - Q quit to title - M mute sound', VIEW.width / 2, 372);
}

export function drawMatchEnd(ctx, match) {
  const winner = match.fighters[match.matchWinner];
  ctx.fillStyle = 'rgba(10,14,22,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = FONTS.title;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(16,24,32,0.9)';
  const text = `${winner.def.name} WINS`;
  ctx.strokeText(text, VIEW.width / 2, 280);
  ctx.fillStyle = COLORS.accent;
  ctx.fillText(text, VIEW.width / 2, 280);
  ctx.font = FONTS.hud;
  ctx.fillStyle = COLORS.paper;
  ctx.fillText(`${match.fighters[0].def.name} ${match.fighters[0].wins} - ${match.fighters[1].wins} ${match.fighters[1].def.name}`, VIEW.width / 2, 336);
  ctx.font = FONTS.body;
  ctx.fillText('ENTER rematch - ESC back to fighter select', VIEW.width / 2, 640);
}
