// Particle system: hit sparks, block sparks, dust, splashes and KO bursts.
// Particles are plain objects in one pooled array; emitters push bursts and
// the renderer draws them as streaks, rings and soft dots. Ambient stage
// particles (sea spray, lantern motes) share the same pool.

import { clamp } from './config.js';

export function createParticles() {
  const pool = [];

  function spawn(x, y, vx, vy, life, size, color, kind) {
    pool.push({ x, y, vx, vy, life, maxLife: life, size, color, kind, rot: Math.random() * Math.PI * 2 });
  }

  function burst(x, y, count, color, speed, life, kind) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.85);
      spawn(x, y, Math.cos(angle) * v, Math.sin(angle) * v - 1.2, life * (0.6 + Math.random() * 0.7), 2 + Math.random() * 3.4, color, kind);
    }
  }

  function hitSparks(x, y, heavy) {
    burst(x, y, heavy ? 22 : 13, heavy ? '#ffd166' : '#fff3d6', heavy ? 6.2 : 4.4, 22, 'spark');
    burst(x, y, heavy ? 8 : 5, '#e4572e', 3.2, 16, 'spark');
    spawn(x, y, 0, 0, 10, heavy ? 30 : 20, '#ffffff', 'ring');
  }

  function blockSparks(x, y) {
    burst(x, y, 9, '#9be7ff', 3.4, 16, 'spark');
    spawn(x, y, 0, 0, 9, 18, '#9be7ff', 'ring');
  }

  function dust(x, y, count) {
    for (let i = 0; i < count; i++) {
      spawn(x + (Math.random() - 0.5) * 40, y - Math.random() * 6, (Math.random() - 0.5) * 1.6, -0.4 - Math.random() * 0.8, 26 + Math.random() * 20, 3 + Math.random() * 5, 'rgba(244,234,216,0.5)', 'dust');
    }
  }

  function koBurst(x, y) {
    burst(x, y, 42, '#ffd166', 7.5, 34, 'spark');
    burst(x, y, 24, '#e4572e', 5.2, 28, 'spark');
    spawn(x, y, 0, 0, 16, 52, '#ffffff', 'ring');
    spawn(x, y, 0, 0, 22, 34, '#ffd166', 'ring');
  }

  function projectileTrail(x, y, color) {
    spawn(x, y, (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.7, 14, 3.4, color, 'dust');
  }

  function ambient(kind, width, groundY) {
    if (kind === 'spray') {
      spawn(Math.random() * width, groundY + 40 + Math.random() * 30, 0.4 + Math.random() * 0.8, -0.5 - Math.random() * 0.7, 70, 2.2, 'rgba(190,235,255,0.55)', 'dust');
    } else if (kind === 'motes') {
      spawn(Math.random() * width, 120 + Math.random() * 300, 0.25, 0.18 + Math.random() * 0.3, 110, 2.0, 'rgba(255,209,102,0.6)', 'dust');
    }
  }

  function step() {
    for (let i = pool.length - 1; i >= 0; i--) {
      const p = pool[i];
      p.life--;
      if (p.life <= 0) {
        pool.splice(i, 1);
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark') p.vy += 0.16;
      p.vx *= 0.96;
      p.rot += 0.08;
    }
  }

  function draw(ctx) {
    for (const p of pool) {
      const alpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.kind === 'ring') {
        const grow = (1 - alpha) * p.size + 4;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, grow, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'spark') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.vy * 2.2);
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha + 0.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function clear() {
    pool.length = 0;
  }

  return { hitSparks, blockSparks, dust, koBurst, projectileTrail, ambient, step, draw, clear, count: () => pool.length };
}
