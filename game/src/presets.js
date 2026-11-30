// Tumbleworks presets: one-click scenes the player (or a screenshot) can
// build instantly — a tower, a bridge, a catapult, a domino run, a pyramid
// and a wrecking-ball pendulum. All built from the world's own primitives.
import { mulberry32 } from './rng.js';

export function buildTower(world, cx, baseY, rows = 6) {
  const rand = mulberry32(7);
  // A taller tower gets a wider base so it stands instead of slumping.
  const baseW = rows > 6 ? 100 : 84;
  for (let r = 0; r < rows; r++) {
    const y = baseY - 14 - r * 30;
    const w = baseW - r * 4;
    world.addBox(cx + (rand() - 0.5) * 4, y, w, 26, (rand() - 0.5) * 0.03, r % 2 ? 'wood' : 'steel');
    if (r % 2 === 0) {
      world.addBox(cx - w / 2 - 14, y - 2, 26, 26, 0, 'stone');
      world.addBox(cx + w / 2 + 14, y - 2, 26, 26, 0, 'stone');
    }
  }
  world.addCircle(cx, baseY - 14 - rows * 30 - 16, 15, 'rubber');
  return { label: 'Tower' };
}

export function buildBridge(world, x0, x1, y) {
  // Two stone pillars, then planks chained with springs across the gap,
  // the end planks anchored to the pillar tops so the bridge holds.
  world.addBox(x0, y + 60, 44, 120, 0, 'stone', { isStatic: true });
  world.addBox(x1, y + 60, 44, 120, 0, 'stone', { isStatic: true });
  const count = 7;
  const gap = (x1 - x0) / count;
  let prev = null;
  let first = null, last = null;
  for (let i = 0; i < count; i++) {
    const x = x0 + (gap * (i + 0.5));
    const plank = world.addBox(x, y, gap - 6, 12, 0, 'wood');
    if (!plank) break;
    if (!first) first = plank;
    last = plank;
    if (prev) world.addSpring(prev, plank, { rest: gap, stiffness: 14000, damping: 1000 });
    prev = plank;
  }
  if (first) world.addSpring(null, first, { anchor: { x: x0 + 4, y }, pointB: { x: -(gap - 6) / 2, y: 0 }, rest: 8, stiffness: 20000, damping: 1000 });
  if (last) world.addSpring(null, last, { anchor: { x: x1 - 4, y }, pointB: { x: (gap - 6) / 2, y: 0 }, rest: 8, stiffness: 20000, damping: 1000 });
  // A ball rolls across to prove the bridge holds (until it does not).
  world.addCircle(x0 + 30, y - 60, 16, 'rubber', { vx: 60 });
  return { label: 'Bridge' };
}

export function buildCatapult(world, cx, baseY) {
  world.addBox(cx - 70, baseY - 20, 40, 40, 0, 'stone');
  world.addBox(cx + 70, baseY - 20, 40, 40, 0, 'stone');
  const arm = world.addBox(cx, baseY - 55, 170, 14, -0.22, 'wood');
  const pivot = { fixed: true, x: cx, y: baseY - 48, invMass: 0 };
  if (arm) {
    world.links.push({ a: pivot, b: arm, rest: 0 });
    world.addSpring(null, arm, { anchor: { x: cx + 80, y: baseY - 10 }, pointB: { x: 70, y: 0 }, rest: 60, stiffness: 6000, damping: 300 });
  }
  world.addCircle(cx - 72, baseY - 78, 15, 'rubber');
  world.addCircle(cx + 130, baseY - 30, 13, 'steel');
  return { label: 'Catapult', arm };
}

export function buildDominoes(world, x0, y, count = 12) {
  for (let i = 0; i < count; i++) {
    world.addBox(x0 + i * 30, y - 21, 8, 42, 0, i % 3 === 0 ? 'rubber' : 'wood');
  }
  // The first domino gets a nudge from a rolling ball.
  world.addCircle(x0 - 46, y - 16, 15, 'steel', { vx: 200 });
  return { label: 'Domino run' };
}

export function buildPyramid(world, cx, baseY) {
  const rows = 5;
  for (let r = 0; r < rows; r++) {
    const n = rows - r;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 34;
      const y = baseY - 17 - r * 32;
      if ((r + i) % 2 === 0) world.addCircle(x, y, 16, r % 2 ? 'ice' : 'rubber');
      else world.addBox(x, y, 30, 30, 0, r % 2 ? 'wood' : 'steel');
    }
  }
  return { label: 'Pyramid' };
}

export function buildPendulum(world, ax, ay, len = 200) {
  const ball = world.addCircle(ax, ay + len, 30, 'steel', { vx: 40 });
  if (!ball) return { label: 'Wrecking ball' };
  world.addRope({ x: ax, y: ay }, ball, 7);
  // Something for the ball to smash into.
  buildTower(world, ax + 260, world.groundY);
  return { label: 'Wrecking ball', ball };
}

export const PRESET_BUILDERS = {
  tower: (w) => buildTower(w, 480, w.groundY),
  bridge: (w) => buildBridge(w, 180, 700, 300),
  catapult: (w) => buildCatapult(w, 430, w.groundY),
  dominoes: (w) => buildDominoes(w, 170, w.groundY),
  pyramid: (w) => buildPyramid(w, 480, w.groundY),
  pendulum: (w) => buildPendulum(w, 300, 60, 210),
};
