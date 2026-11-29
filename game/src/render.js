// Tumbleworks rendering: a bright sky, a grassy yard, and chunky,
// readable bodies. Everything is drawn from the world's own state —
// the screenshots are real renders of the game running.
import { WORLD } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawBackground(ctx, width, height, groundY, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#7ec8f2');
  sky.addColorStop(0.62, '#cfeefb');
  sky.addColorStop(0.63, '#b5e39a');
  sky.addColorStop(1, '#8fce6e');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
  // Sun.
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.arc(830, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 217, 77, 0.35)';
  ctx.beginPath();
  ctx.arc(830, 74, 48, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  for (let i = 0; i < 3; i++) {
    const cx = ((i * 340 + time * 6) % (width + 220)) - 110;
    const cy = 56 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 46, 16, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 30, cy + 5, 34, 13, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Distant hills.
  ctx.fillStyle = '#9ed68a';
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.quadraticCurveTo(220, groundY - 90, 480, groundY);
  ctx.quadraticCurveTo(720, groundY - 70, width, groundY);
  ctx.lineTo(width, groundY + 60);
  ctx.lineTo(0, groundY + 60);
  ctx.closePath();
  ctx.fill();
  // Ground.
  ctx.fillStyle = '#5b4a35';
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = '#6fbf5a';
  ctx.fillRect(0, groundY, width, 10);
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  for (let x = 24; x < width; x += 48) {
    ctx.fillRect(x, groundY + 20, 14, 4);
    ctx.fillRect(x + 22, groundY + 32, 10, 4);
  }
}

function drawBody(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  if (b.shape === 'circle') {
    const grad = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.35, b.r * 0.2, 0, 0, b.r);
    grad.addColorStop(0, b.color);
    grad.addColorStop(1, b.dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (b.kind === 'bomb') {
      ctx.fillStyle = '#ff5a4e';
      ctx.beginPath();
      ctx.arc(0, -b.r - 3, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -b.r - 6);
      ctx.quadraticCurveTo(8, -b.r - 14, 4, -b.r - 18);
      ctx.stroke();
    } else if (b.balloon) {
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.ellipse(-b.r * 0.35, -b.r * 0.4, b.r * 0.28, b.r * 0.42, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#d14e73';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, b.r);
      ctx.lineTo(0, b.r + 14);
      ctx.stroke();
    } else {
      // A spoke so spin is visible.
      ctx.strokeStyle = 'rgba(0,0,0,0.3)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(b.r * 0.8, 0);
      ctx.stroke();
    }
  } else {
    const grad = ctx.createLinearGradient(0, -b.hh, 0, b.hh);
    grad.addColorStop(0, b.color);
    grad.addColorStop(1, b.dark);
    ctx.fillStyle = grad;
    roundRect(ctx, -b.hw, -b.hh, b.hw * 2, b.hh * 2, 4);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = 'rgba(0,0,0,0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (b.material === 'wood') {
      ctx.strokeStyle = 'rgba(90,55,20,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 6, 0);
      ctx.lineTo(b.hw - 6, 0);
      ctx.stroke();
    }
    if (b.material === 'glass') {
      ctx.strokeStyle = 'rgba(255,255,255,0.8)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-b.hw + 5, -b.hh + 5);
      ctx.lineTo(b.hw - 8, b.hh - 5);
      ctx.stroke();
    }
    if (b.material === 'steel') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath();
      ctx.arc(-b.hw + 9, -b.hh + 8, 2.5, 0, Math.PI * 2);
      ctx.arc(b.hw - 9, -b.hh + 8, 2.5, 0, Math.PI * 2);
      ctx.arc(-b.hw + 9, b.hh - 8, 2.5, 0, Math.PI * 2);
      ctx.arc(b.hw - 9, b.hh - 8, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawSpring(ctx, world, s) {
  const rot = (body, p) => {
    const c = Math.cos(body.angle), sn = Math.sin(body.angle);
    return { x: body.x + p.x * c - p.y * sn, y: body.y + p.x * sn + p.y * c };
  };
  const pa = s.a ? rot(s.a, s.pointA) : s.anchor;
  const pb = rot(s.b, s.pointB);
  const coils = 7;
  const dx = pb.x - pa.x, dy = pb.y - pa.y;
  const len = Math.hypot(dx, dy);
  if (len === 0) return;
  const nx = dx / len, ny = dy / len;
  const px = -ny, py = nx;
  ctx.strokeStyle = '#3d3d4d';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(pa.x, pa.y);
  for (let i = 1; i < coils; i++) {
    const t = i / coils;
    const off = (i % 2 === 0 ? 7 : -7);
    ctx.lineTo(pa.x + dx * t + px * off, pa.y + dy * t + py * off);
  }
  ctx.lineTo(pb.x, pb.y);
  ctx.stroke();
}

export function drawWorld(ctx, world, ui = {}) {
  const { width, height, groundY } = world;
  drawBackground(ctx, width, height, groundY, world.time);
  // Ropes and springs under the bodies.
  ctx.strokeStyle = '#8f7339';
  ctx.lineWidth = 2;
  for (const link of world.links) {
    const a = link.a, b = link.b;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const s of world.springs) drawSpring(ctx, world, s);
  for (const b of world.bodies) {
    if (b.removed) continue;
    if (b.isStatic && b !== world.ground) continue;
    drawBody(ctx, b);
  }
  // Particles on top.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Plank aim preview.
  if (ui.tool === 'plank' && ui.dragStart && ui.mouse) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.moveTo(ui.dragStart.x, ui.dragStart.y);
    ctx.lineTo(ui.mouse.x, ui.mouse.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Grab line.
  if (ui.grab && ui.mouse) {
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ui.grab.x, ui.grab.y);
    ctx.lineTo(ui.mouse.x, ui.mouse.y);
    ctx.stroke();
  }
}
