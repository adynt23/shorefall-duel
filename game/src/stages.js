// Two original stages, painted entirely on canvas in three parallax layers.
// Each stage declares a palette, an ambient particle kind and a draw
// function per layer. Camera offset shifts far layers less than near ones,
// and a slow clock animates water, gulls and lantern sway.

import { VIEW } from './config.js';
import { makeRng } from './random.js';

export const STAGES = [
  {
    id: 'basalt',
    name: 'Basalt Steps at Low Tide',
    blurb: 'Black stone columns, teal pools, gulls over a falling tide.',
    ambient: 'spray',
    palette: {
      skyTop: '#9fd4e8', skyBottom: '#e8f3e2', far: '#5d7f8c', mid: '#3d5a66',
      near: '#26343d', ground: '#1d2a33', groundLine: '#57b8a2', pool: '#2ec4b6',
    },
  },
  {
    id: 'lantern',
    name: 'Night Market Lantern Yard',
    blurb: 'Warm paper lanterns over dark stalls, moths in the glow.',
    ambient: 'motes',
    palette: {
      skyTop: '#1b2340', skyBottom: '#3a2a4a', far: '#2a2440', mid: '#241d33',
      near: '#191423', ground: '#14101d', groundLine: '#ffb454', pool: '#ffd166',
    },
  },
];

export function stageById(id) {
  return STAGES.find((s) => s.id === id) ?? STAGES[0];
}

export function drawStage(ctx, stage, cameraX, clock) {
  if (stage.id === 'lantern') drawLanternStage(ctx, stage, cameraX, clock);
  else drawBasaltStage(ctx, stage, cameraX, clock);
}

function skyGradient(ctx, stage) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.groundY);
  g.addColorStop(0, stage.palette.skyTop);
  g.addColorStop(1, stage.palette.skyBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawBasaltStage(ctx, stage, cameraX, clock) {
  const p = stage.palette;
  skyGradient(ctx, stage);
  // sun disc
  ctx.fillStyle = 'rgba(255,244,190,0.9)';
  ctx.beginPath();
  ctx.arc(1050 - cameraX * 0.05, 110, 44, 0, Math.PI * 2);
  ctx.fill();
  drawClouds(ctx, cameraX, clock);
  // sea band on the horizon so columns read as shore rock, not towers
  ctx.fillStyle = 'rgba(46,196,182,0.35)';
  ctx.fillRect(0, 408, VIEW.width, 26);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  for (let x = -((cameraX * 0.2) % 90); x < VIEW.width; x += 90) {
    ctx.fillRect(x, 416 + 4 * Math.sin(clock * 0.05 + x * 0.05), 34, 3);
  }
  // far headland
  ctx.fillStyle = p.far;
  ctx.beginPath();
  ctx.moveTo(0, 430);
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.lineTo(x, 430 - 46 * Math.sin((x + cameraX * 0.15) * 0.004) - 18 * Math.cos(x * 0.011));
  }
  ctx.lineTo(VIEW.width, VIEW.groundY);
  ctx.lineTo(0, VIEW.groundY);
  ctx.closePath();
  ctx.fill();
  // mid basalt columns
  const rng = makeRng(4242);
  ctx.fillStyle = p.mid;
  for (let i = 0; i < 26; i++) {
    const baseX = ((i * 67 + rng.nextInt(-12, 12) - cameraX * 0.35) % (VIEW.width + 120) + VIEW.width + 120) % (VIEW.width + 120) - 60;
    const h = 120 + rng.nextInt(0, 150);
    const w = 26 + rng.nextInt(0, 22);
    ctx.fillRect(baseX, VIEW.groundY - h, w, h);
    // angled broken cap + strata lines break the skyline read
    ctx.beginPath();
    ctx.moveTo(baseX, VIEW.groundY - h);
    ctx.lineTo(baseX + w * 0.45, VIEW.groundY - h - 12 - rng.nextInt(0, 10));
    ctx.lineTo(baseX + w, VIEW.groundY - h - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    for (let sy = VIEW.groundY - h + 22; sy < VIEW.groundY - 14; sy += 26) {
      ctx.beginPath();
      ctx.moveTo(baseX + 3, sy);
      ctx.lineTo(baseX + w - 3, sy + 3);
      ctx.stroke();
    }
    ctx.fillStyle = p.mid;
  }
  // near steps
  ctx.fillStyle = p.near;
  for (let step = 0; step < 5; step++) {
    const y = VIEW.groundY - 34 + step * 9;
    ctx.fillRect(-40 + step * 18 - cameraX * 0.7, y, VIEW.width + 80, 10);
  }
  drawGround(ctx, stage, cameraX, clock, true);
  drawTideRocks(ctx, cameraX, clock);
  drawGulls(ctx, clock);
}

function drawGround(ctx, stage, cameraX, clock, wet) {
  const p = stage.palette;
  ctx.fillStyle = p.ground;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, VIEW.height - VIEW.groundY);
  ctx.fillStyle = p.groundLine;
  ctx.fillRect(0, VIEW.groundY, VIEW.width, 4);
  // stone seams scrolling with the camera
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 2;
  for (let x = -((cameraX * 1.0) % 120); x < VIEW.width; x += 120) {
    ctx.beginPath();
    ctx.moveTo(x, VIEW.groundY + 8);
    ctx.lineTo(x - 14, VIEW.height);
    ctx.stroke();
  }
  if (wet) {
    // tide pools with a shimmering edge
    const rng = makeRng(777);
    for (let i = 0; i < 6; i++) {
      const px = ((i * 230 + 60 - cameraX * 1.0) % (VIEW.width + 240) + VIEW.width + 240) % (VIEW.width + 240) - 120;
      const wobble = Math.sin(clock * 0.05 + i * 1.7) * 3;
      ctx.fillStyle = p.pool;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.ellipse(px, VIEW.groundY + 34 + (i % 3) * 18, 64 + wobble, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }
}

function drawGulls(ctx, clock) {
  ctx.strokeStyle = 'rgba(16,24,32,0.65)';
  ctx.lineWidth = 2.4;
  for (let i = 0; i < 5; i++) {
    const x = ((clock * (0.7 + i * 0.13) + i * 260) % (VIEW.width + 160)) - 80;
    const y = 90 + i * 26 + Math.sin(clock * 0.04 + i) * 8;
    const flap = Math.sin(clock * 0.22 + i * 2.1) * 6;
    ctx.beginPath();
    ctx.moveTo(x - 13, y + flap);
    ctx.quadraticCurveTo(x - 4, y - 4, x, y);
    ctx.quadraticCurveTo(x + 4, y - 4, x + 13, y + flap);
    ctx.stroke();
  }
}

function drawLanternStage(ctx, stage, cameraX, clock) {
  const p = stage.palette;
  skyGradient(ctx, stage);
  // moon
  ctx.fillStyle = '#f4ead8';
  ctx.beginPath();
  ctx.arc(180 - cameraX * 0.05, 96, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = p.skyTop;
  ctx.beginPath();
  ctx.arc(196 - cameraX * 0.05, 86, 30, 0, Math.PI * 2);
  ctx.fill();
  // far rooftops
  ctx.fillStyle = p.far;
  const rng = makeRng(9911);
  for (let i = 0; i < 12; i++) {
    const x = i * 124 - (cameraX * 0.18) % 124;
    const h = 150 + rng.nextInt(0, 90);
    ctx.fillRect(x, VIEW.groundY - h, 112, h);
    ctx.beginPath();
    ctx.moveTo(x - 8, VIEW.groundY - h);
    ctx.lineTo(x + 56, VIEW.groundY - h - 34);
    ctx.lineTo(x + 120, VIEW.groundY - h);
    ctx.closePath();
    ctx.fill();
  }
  // mid market stalls
  ctx.fillStyle = p.mid;
  for (let i = 0; i < 6; i++) {
    const x = i * 236 + 18 - (cameraX * 0.45) % 236;
    ctx.fillRect(x, VIEW.groundY - 150, 190, 150);
    ctx.fillStyle = i % 2 ? '#5a2e3e' : '#2e4a5a';
    ctx.beginPath();
    ctx.moveTo(x - 12, VIEW.groundY - 150);
    ctx.lineTo(x + 95, VIEW.groundY - 196);
    ctx.lineTo(x + 202, VIEW.groundY - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = p.mid;
    ctx.fillRect(x + 14, VIEW.groundY - 92, 162, 12);
  }
  drawGround(ctx, stage, cameraX, clock, false);
  // foreground market crates + barrels at the edges for depth
  ctx.fillStyle = '#0d0a14';
  for (const cx of [36 - cameraX * 1.05, VIEW.width - 110 - cameraX * 1.05]) {
    ctx.fillRect(cx, VIEW.groundY - 44, 64, 44);
    ctx.fillRect(cx + 10, VIEW.groundY - 78, 46, 36);
    ctx.fillStyle = 'rgba(255,180,84,0.35)';
    ctx.fillRect(cx, VIEW.groundY - 44, 64, 4);
    ctx.fillRect(cx + 10, VIEW.groundY - 78, 46, 4);
    ctx.fillStyle = '#0d0a14';
  }
  drawLanternStrings(ctx, cameraX, clock);
}

function drawLanternStrings(ctx, cameraX, clock) {
  const colors = ['#ffb454', '#ff7b6b', '#ffd166', '#2ec4b6', '#f4ead8'];
  for (let row = 0; row < 3; row++) {
    const yBase = 120 + row * 72;
    const sag = 26 + row * 6;
    const offset = (cameraX * (0.3 + row * 0.18)) % 220;
    ctx.strokeStyle = 'rgba(244,234,216,0.35)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let x = -220; x <= VIEW.width + 220; x += 20) {
      const local = ((x + offset) % 220) / 220;
      const y = yBase + Math.sin(local * Math.PI) * sag;
      if (x === -220) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (let i = 0; i < 14; i++) {
      const x = i * 110 + 30 - offset + Math.sin(clock * 0.03 + i + row) * 3;
      const local = ((x + offset) % 220) / 220;
      const y = yBase + Math.sin(local * Math.PI) * sag + 12;
      const glow = 0.75 + 0.25 * Math.sin(clock * 0.09 + i * 1.3 + row * 2);
      ctx.fillStyle = colors[(i + row) % colors.length];
      ctx.globalAlpha = 0.22 * glow;
      ctx.beginPath();
      ctx.arc(x, y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 9, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#101820';
      ctx.fillRect(x - 3, y - 15, 6, 4);
    }
  }
}

function drawClouds(ctx, cameraX, clock) {
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < 7; i++) {
    const x = ((i * 230 + 60 - cameraX * 0.12 + clock * 0.12) % (VIEW.width + 260) + VIEW.width + 260) % (VIEW.width + 260) - 130;
    const y = 62 + (i % 3) * 52 + 5 * Math.sin(clock * 0.02 + i);
    const s = 0.8 + (i % 3) * 0.25;
    ctx.beginPath();
    ctx.ellipse(x, y, 58 * s, 17 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 36 * s, y + 4, 42 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 38 * s, y + 5, 38 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTideRocks(ctx, cameraX, clock) {
  const rng = makeRng(31337);
  ctx.fillStyle = '#141e26';
  for (let i = 0; i < 9; i++) {
    const x = ((i * 165 + rng.nextInt(-20, 20) - cameraX * 1.05) % (VIEW.width + 160) + VIEW.width + 160) % (VIEW.width + 160) - 80;
    const w = 52 + rng.nextInt(0, 46);
    const h = 16 + rng.nextInt(0, 16);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, VIEW.groundY + 6);
    ctx.lineTo(x - w * 0.18, VIEW.groundY - h);
    ctx.lineTo(x + w * 0.28, VIEW.groundY - h - 6);
    ctx.lineTo(x + w / 2, VIEW.groundY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(46,196,182,0.5)';
    ctx.fillRect(x - w / 2, VIEW.groundY + 2 + Math.sin(clock * 0.06 + i) * 1.5, w, 3);
    ctx.fillStyle = '#141e26';
  }
}

export function stageNames() {
  return STAGES.map((s) => s.name);
}
