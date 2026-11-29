// Tumbleworks physics: a small 2D rigid-body engine written for this game.
// Circles and oriented boxes, gravity, wind, springs, ropes, balloons,
// bombs and shattering glass — no library, just impulse resolution.
import { MATERIALS, WORLD } from './config.js';

let nextId = 1;

export function makeBody(shape, x, y, opts = {}) {
  const material = MATERIALS[opts.material ?? 'wood'];
  const body = {
    id: nextId++,
    shape,
    x, y,
    vx: opts.vx ?? 0, vy: opts.vy ?? 0,
    angle: opts.angle ?? 0,
    angVel: opts.angVel ?? 0,
    material: opts.material ?? 'wood',
    restitution: material.restitution,
    friction: material.friction,
    color: opts.color ?? material.color,
    dark: opts.dark ?? material.dark,
    kind: opts.kind ?? 'body',
    isStatic: !!opts.isStatic,
    removed: false,
    breakAt: material.fragile ? 520 : Infinity,
  };
  if (shape === 'circle') {
    body.r = opts.r ?? 18;
    const area = Math.PI * body.r * body.r;
    body.mass = material.density * area;
    body.inertia = 0.5 * body.mass * body.r * body.r;
  } else {
    body.hw = (opts.w ?? 60) / 2;
    body.hh = (opts.h ?? 16) / 2;
    const w = body.hw * 2, h = body.hh * 2;
    body.mass = material.density * w * h;
    body.inertia = (body.mass * (w * w + h * h)) / 12;
  }
  if (opts.massScale) {
    body.mass *= opts.massScale;
    body.inertia *= opts.massScale;
  }
  body.invMass = body.isStatic || body.mass === 0 ? 0 : 1 / body.mass;
  body.invInertia = body.isStatic || body.inertia === 0 ? 0 : 1 / body.inertia;
  return body;
}

function bodyVertices(body) {
  const c = Math.cos(body.angle), s = Math.sin(body.angle);
  const { hw, hh } = body;
  const corners = [
    [-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh],
  ];
  return corners.map(([lx, ly]) => ({
    x: body.x + lx * c - ly * s,
    y: body.y + lx * s + ly * c,
  }));
}

function projectVertices(vertices, ax, ay) {
  let min = Infinity, max = -Infinity;
  for (const v of vertices) {
    const d = v.x * ax + v.y * ay;
    if (d < min) min = d;
    if (d > max) max = d;
  }
  return { min, max };
}

export class World {
  constructor(width = WORLD.width, height = WORLD.height, groundY = WORLD.groundY) {
    this.width = width;
    this.height = height;
    this.groundY = groundY;
    this.bodies = [];
    this.springs = [];
    this.links = [];
    this.particles = [];
    this.gravityMode = 'down';
    this.gravityScale = 1;
    this.wind = 0;
    this.time = 0;
    this.flash = 0;
    this.flashX = 0;
    this.flashY = 0;
    this.stats = { collisions: 0, shattered: 0, exploded: 0 };
    this.ground = makeBody('box', width / 2, groundY + 30, { w: width + 400, h: 60, material: 'stone', isStatic: true, color: '#5b4a35', dark: '#46382a' });
    this.leftWall = makeBody('box', -30, height / 2, { w: 60, h: height * 2, material: 'stone', isStatic: true, color: '#5b4a35', dark: '#46382a' });
    this.rightWall = makeBody('box', width + 30, height / 2, { w: 60, h: height * 2, material: 'stone', isStatic: true, color: '#5b4a35', dark: '#46382a' });
    this.bodies.push(this.ground, this.leftWall, this.rightWall);
  }

  gravityVector() {
    const g = WORLD.gravity * this.gravityScale;
    switch (this.gravityMode) {
      case 'up': return { x: 0, y: -g };
      case 'left': return { x: -g, y: 0 };
      case 'right': return { x: g, y: 0 };
      case 'zero': return { x: 0, y: 0 };
      default: return { x: 0, y: g };
    }
  }

  addBody(body) {
    if (this.bodies.filter((b) => !b.isStatic).length >= WORLD.maxBodies) return null;
    this.bodies.push(body);
    return body;
  }

  addCircle(x, y, r, material, opts = {}) {
    return this.addBody(makeBody('circle', x, y, { r, material, ...opts }));
  }

  addBox(x, y, w, h, angle, material, opts = {}) {
    return this.addBody(makeBody('box', x, y, { w, h, angle, material, ...opts }));
  }

  addBalloon(x, y) {
    const b = this.addCircle(x, y, 20, 'rubber', { kind: 'balloon', color: '#ff7a9e', dark: '#d14e73', massScale: 0.25 });
    if (b) b.balloon = true;
    return b;
  }

  addBomb(x, y) {
    const b = this.addCircle(x, y, 16, 'stone', { kind: 'bomb', color: '#2b2b33', dark: '#101014' });
    if (b) b.fuse = 2.2;
    return b;
  }

  // A spring between two bodies (or a fixed anchor point when `a` is null).
  addSpring(a, b, opts = {}) {
    const spring = {
      a: a ?? null,
      b,
      anchor: opts.anchor ?? null,
      pointA: opts.pointA ?? { x: 0, y: 0 },
      pointB: opts.pointB ?? { x: 0, y: 0 },
      rest: opts.rest ?? 90,
      stiffness: opts.stiffness ?? 0.9,
      damping: opts.damping ?? 0.12,
    };
    this.springs.push(spring);
    return spring;
  }

  // A rope: a chain of small linked circles from an anchor to a body.
  addRope(anchor, body, segments = 6) {
    const ax = anchor.x, ay = anchor.y;
    const dx = (body.x - ax) / segments, dy = (body.y - ay) / segments;
    let prev = null;
    const nodes = [];
    for (let i = 1; i <= segments; i++) {
      const node = this.addCircle(ax + dx * i, ay + dy * i, 4, 'steel', { kind: 'rope', color: '#c9a35c', dark: '#8f7339', massScale: 0.15 });
      if (!node) break;
      nodes.push(node);
      const from = prev ?? { fixed: true, x: ax, y: ay, invMass: 0 };
      this.links.push({ a: from, b: node, rest: Math.hypot(dx, dy) + 2 });
      prev = node;
    }
    if (prev) this.links.push({ a: prev, b: body, rest: Math.hypot(dx, dy) + 2 });
    return nodes;
  }

  removeBody(body) {
    body.removed = true;
    this.bodies = this.bodies.filter((b) => b !== body);
    this.springs = this.springs.filter((s) => s.a !== body && s.b !== body);
    this.links = this.links.filter((l) => l.a !== body && l.b !== body);
  }

  bodyAt(x, y) {
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.isStatic || b.removed) continue;
      if (b.shape === 'circle') {
        if (Math.hypot(x - b.x, y - b.y) <= b.r + 2) return b;
      } else {
        const c = Math.cos(-b.angle), s = Math.sin(-b.angle);
        const lx = (x - b.x) * c - (y - b.y) * s;
        const ly = (x - b.x) * s + (y - b.y) * c;
        if (Math.abs(lx) <= b.hw + 2 && Math.abs(ly) <= b.hh + 2) return b;
      }
    }
    return null;
  }

  clear() {
    this.bodies = this.bodies.filter((b) => b.isStatic);
    this.springs = [];
    this.links = [];
    this.particles = [];
    this.flash = 0;
  }

  dynamicBodies() {
    return this.bodies.filter((b) => !b.isStatic && !b.removed);
  }
}


// ---- collision detection ----

// Returns { nx, ny, depth, px, py } or null. Normal points from A to B.
function collideCircleCircle(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const dist = Math.hypot(dx, dy);
  const minDist = a.r + b.r;
  if (dist >= minDist || dist === 0) return null;
  const nx = dx / dist, ny = dy / dist;
  return { nx, ny, depth: minDist - dist, px: a.x + nx * a.r, py: a.y + ny * a.r };
}

function collideCircleBox(circle, box) {
  const c = Math.cos(-box.angle), s = Math.sin(-box.angle);
  const dx = circle.x - box.x, dy = circle.y - box.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  const cx = Math.max(-box.hw, Math.min(box.hw, lx));
  const cy = Math.max(-box.hh, Math.min(box.hh, ly));
  let nx, ny, depth, px, py;
  if (cx === lx && cy === ly) {
    // Circle centre is inside the box: push out along the smallest axis.
    const ox = box.hw - Math.abs(lx), oy = box.hh - Math.abs(ly);
    const cb = Math.cos(box.angle), sb = Math.sin(box.angle);
    if (ox < oy) {
      const sign = lx >= 0 ? 1 : -1;
      nx = cb * sign; ny = sb * sign; depth = ox + circle.r;
    } else {
      const sign = ly >= 0 ? 1 : -1;
      nx = -sb * sign; ny = cb * sign; depth = oy + circle.r;
    }
    px = circle.x; py = circle.y;
  } else {
    const wx = box.x + cx * Math.cos(box.angle) - cy * Math.sin(box.angle);
    const wy = box.y + cx * Math.sin(box.angle) + cy * Math.cos(box.angle);
    const ddx = circle.x - wx, ddy = circle.y - wy;
    const dist = Math.hypot(ddx, ddy);
    if (dist >= circle.r || dist === 0) return null;
    nx = ddx / dist; ny = ddy / dist;
    depth = circle.r - dist;
    px = wx; py = wy;
  }
  return { nx, ny, depth, px, py };
}

function collideBoxBox(a, b) {
  const vertsA = bodyVertices(a);
  const vertsB = bodyVertices(b);
  const axes = [];
  for (const body of [a, b]) {
    const c = Math.cos(body.angle), s = Math.sin(body.angle);
    axes.push({ x: c, y: s });
    axes.push({ x: -s, y: c });
  }
  let best = null;
  for (const axis of axes) {
    const pa = projectVertices(vertsA, axis.x, axis.y);
    const pb = projectVertices(vertsB, axis.x, axis.y);
    const overlap = Math.min(pa.max, pb.max) - Math.max(pa.min, pb.min);
    if (overlap <= 0) return null;
    if (!best || overlap < best.overlap) best = { axis, overlap };
  }
  // Normal must point from A to B.
  let { x: nx, y: ny } = best.axis;
  if ((b.x - a.x) * nx + (b.y - a.y) * ny < 0) { nx = -nx; ny = -ny; }
  // Contact point: the deepest vertex of each box, with its position along
  // the contact tangent clamped to the other box's span, so the point sits
  // inside the overlap — never at the far corner of a huge body, which
  // would invent a giant torque and let bodies tunnel through the floor.
  const tx = -ny, ty = nx;
  const tangentRange = (verts) => {
    let min = Infinity, max = -Infinity;
    for (const v of verts) {
      const d = v.x * tx + v.y * ty;
      if (d < min) min = d;
      if (d > max) max = d;
    }
    return { min, max };
  };
  const clampTangent = (p, range) => {
    const t = p.x * tx + p.y * ty;
    const c = Math.max(range.min, Math.min(range.max, t));
    const n = p.x * nx + p.y * ny;
    return { x: n * nx + c * tx, y: n * ny + c * ty };
  };
  const rangeA = tangentRange(vertsA), rangeB = tangentRange(vertsB);
  let deepestA = vertsA[0], deepestB = vertsB[0];
  let da = -Infinity, db = Infinity;
  for (const v of vertsA) {
    const d = v.x * nx + v.y * ny;
    if (d > da) { da = d; deepestA = v; }
  }
  for (const v of vertsB) {
    const d = v.x * nx + v.y * ny;
    if (d < db) { db = d; deepestB = v; }
  }
  const pa = clampTangent(deepestA, rangeB);
  const pb = clampTangent(deepestB, rangeA);
  return {
    nx, ny, depth: best.overlap,
    px: (pa.x + pb.x) / 2,
    py: (pa.y + pb.y) / 2,
  };
}

function collide(a, b) {
  if (a.shape === 'circle' && b.shape === 'circle') return collideCircleCircle(a, b);
  if (a.shape === 'circle' && b.shape === 'box') {
    const hit = collideCircleBox(a, b);
    if (hit) { hit.nx = -hit.nx; hit.ny = -hit.ny; }
    return hit;
  }
  if (a.shape === 'box' && b.shape === 'circle') return collideCircleBox(b, a);
  return collideBoxBox(a, b);
}

// ---- impulse resolution ----

function applyImpulse(body, ix, iy, px, py) {
  if (body.invMass === 0) return;
  body.vx += ix * body.invMass;
  body.vy += iy * body.invMass;
  const rx = px - body.x, ry = py - body.y;
  body.angVel += body.invInertia * (rx * iy - ry * ix);
}

function resolveContact(a, b, hit) {
  const { nx, ny, px, py } = hit;
  const rax = px - a.x, ray = py - a.y;
  const rbx = px - b.x, rby = py - b.y;
  const vax = a.vx - a.angVel * ray, vay = a.vy + a.angVel * rax;
  const vbx = b.vx - b.angVel * rby, vby = b.vy + b.angVel * rbx;
  const rvx = vbx - vax, rvy = vby - vay;
  const vn = rvx * nx + rvy * ny;
  if (vn >= 0) return 0;
  const e = vn < -30 ? Math.max(a.restitution, b.restitution) : 0;
  const raCrossN = rax * ny - ray * nx;
  const rbCrossN = rbx * ny - rby * nx;
  const massSum = a.invMass + b.invMass
    + raCrossN * raCrossN * a.invInertia
    + rbCrossN * rbCrossN * b.invInertia;
  if (massSum === 0) return 0;
  const jn = (-(1 + e) * vn) / massSum;
  const ix = jn * nx, iy = jn * ny;
  applyImpulse(a, -ix, -iy, px, py);
  applyImpulse(b, ix, iy, px, py);
  // Friction, clamped by the normal impulse.
  const tx = -ny, ty = nx;
  const vt = rvx * tx + rvy * ty;
  const mu = Math.sqrt(a.friction * b.friction);
  const raCrossT = rax * ty - ray * tx;
  const rbCrossT = rbx * ty - rby * tx;
  const massT = a.invMass + b.invMass
    + raCrossT * raCrossT * a.invInertia
    + rbCrossT * rbCrossT * b.invInertia;
  if (massT > 0) {
    let jt = -vt / massT;
    jt = Math.max(-mu * jn, Math.min(mu * jn, jt));
    applyImpulse(a, -jt * tx, -jt * ty, px, py);
    applyImpulse(b, jt * tx, jt * ty, px, py);
  }
  // Positional correction: push the pair apart a little each pass.
  const percent = 0.25, slop = 0.5;
  const correction = (Math.max(hit.depth - slop, 0) / (a.invMass + b.invMass)) * percent;
  if (correction > 0) {
    a.x -= nx * correction * a.invMass;
    a.y -= ny * correction * a.invMass;
    b.x += nx * correction * b.invMass;
    b.y += ny * correction * b.invMass;
  }
  return Math.abs(jn);
}


// ---- stepping, constraints, particles (prototype methods) ----

World.prototype.spawnParticles = function spawnParticles(x, y, opts = {}) {
  const count = opts.count ?? 12;
  const colors = opts.colors ?? ['#ffd166', '#ff9f43', '#ffffff'];
  for (let i = 0; i < count; i++) {
    if (this.particles.length >= WORLD.maxParticles) break;
    const a = Math.random() * Math.PI * 2;
    const speed = (opts.speed ?? 220) * (0.3 + Math.random() * 0.7);
    this.particles.push({
      x, y,
      vx: Math.cos(a) * speed + (opts.vx ?? 0),
      vy: Math.sin(a) * speed + (opts.vy ?? 0),
      life: 0,
      max: (opts.life ?? 0.7) * (0.6 + Math.random() * 0.6),
      size: (opts.size ?? 3) * (0.6 + Math.random() * 0.8),
      color: colors[Math.floor(Math.random() * colors.length)],
      grav: opts.grav ?? 500,
    });
  }
};

World.prototype.explode = function explode(x, y, radius = 170) {
  this.stats.exploded++;
  this.flash = 1;
  this.flashX = x;
  this.flashY = y;
  this.spawnParticles(x, y, { count: 42, speed: 420, life: 0.9, size: 4, colors: ['#ffd166', '#ff6b35', '#f7fff7', '#8d99a6'] });
  this.spawnParticles(x, y, { count: 16, speed: 90, life: 1.4, size: 7, colors: ['#9aa0a6', '#6b7280'], grav: -60 });
  for (const b of this.bodies) {
    if (b.isStatic || b.removed) continue;
    const dx = b.x - x, dy = b.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= radius || d === 0) continue;
    const power = 1050 * (1 - d / radius) * (1 / (1 + b.mass * 0.0012));
    b.vx += (dx / d) * power;
    b.vy += (dy / d) * power - 120;
    b.angVel += (Math.random() - 0.5) * 6;
  }
};

World.prototype.shatter = function shatter(body) {
  if (body.removed) return;
  this.stats.shattered++;
  this.spawnParticles(body.x, body.y, { count: 16, speed: 260, life: 0.8, size: 3, colors: ['#cfeef7', '#8fc7dd', '#ffffff'] });
  this.removeBody(body);
};

World.prototype.solveSprings = function solveSprings(dt) {
  for (const s of this.springs) {
    const rot = (body, p) => {
      const c = Math.cos(body.angle), sn = Math.sin(body.angle);
      return { x: body.x + p.x * c - p.y * sn, y: body.y + p.x * sn + p.y * c };
    };
    const pa = s.a ? rot(s.a, s.pointA) : s.anchor;
    const pb = rot(s.b, s.pointB);
    const dx = pb.x - pa.x, dy = pb.y - pa.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) continue;
    const nx = dx / len, ny = dy / len;
    const relVx = s.b.vx - (s.a ? s.a.vx : 0);
    const relVy = s.b.vy - (s.a ? s.a.vy : 0);
    const stretch = len - s.rest;
    // Hooke's law + damping, as a force: F = -k * stretch - c * vAlong.
    // stiffness is k in force-per-pixel, damping in force-per-velocity.
    // The damping is clamped so one step can remove at most 80% of the
    // relative velocity: an unclamped damper on a light body flips the
    // velocity past zero every step and the spring explodes.
    const invSum = (s.a ? s.a.invMass : 0) + s.b.invMass;
    const damp = Math.min(s.damping, invSum > 0 ? 0.8 / (invSum * dt) : s.damping);
    const force = -s.stiffness * stretch - damp * (relVx * nx + relVy * ny);
    const fx = force * nx, fy = force * ny;
    if (s.a && s.a.invMass > 0) { s.a.vx -= fx * s.a.invMass * dt; s.a.vy -= fy * s.a.invMass * dt; }
    if (s.b.invMass > 0) { s.b.vx += fx * s.b.invMass * dt; s.b.vy += fy * s.b.invMass * dt; }
  }
};

World.prototype.solveLinks = function solveLinks() {
  // Links are ropes (and the catapult's fixed pivot): they only resist
  // being stretched, never being slack. Two things the old solver got
  // wrong: it split the correction by inverse mass, so a heavy ball on
  // light rope nodes barely moved and the rope stretched until the ball
  // hit the floor; and it never touched velocity, so the ball kept
  // accelerating away while the rope was taut. Now the pair shares the
  // correction equally (a fixed anchor never moves), and while a rope is
  // taut the separating velocity along it is removed, so a wrecking ball
  // hangs and swings instead of falling through its own rope.
  for (const link of this.links) {
    const a = link.a, b = link.b;
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len === 0 || len <= link.rest) continue;
    const nx = dx / len, ny = dy / len;
    const wA = a.fixed ? 0 : 1;
    const wB = 1;
    const sum = wA + wB;
    if (sum === 0) continue;
    const diff = (len - link.rest) / len;
    const corrX = dx * diff, corrY = dy * diff;
    if (!a.fixed) { a.x += corrX * (wA / sum); a.y += corrY * (wA / sum); }
    b.x -= corrX * (wB / sum);
    b.y -= corrY * (wB / sum);
    const avx = a.fixed ? 0 : (a.vx ?? 0), avy = a.fixed ? 0 : (a.vy ?? 0);
    const rvx = (b.vx ?? 0) - avx, rvy = (b.vy ?? 0) - avy;
    const vn = rvx * nx + rvy * ny;
    if (vn > 0) {
      const ix = vn * nx, iy = vn * ny;
      if (!a.fixed) { a.vx = (a.vx ?? 0) + ix * (wA / sum); a.vy = (a.vy ?? 0) + iy * (wA / sum); }
      b.vx -= ix * (wB / sum);
      b.vy -= iy * (wB / sum);
    }
  }
};

World.prototype.step = function step(dt) {
  const g = this.gravityVector();
  const sub = WORLD.substeps;
  const h = dt / sub;
  for (let s = 0; s < sub; s++) {
    this.time += h;
    // Forces: gravity, wind, balloon lift, springs.
    for (const b of this.bodies) {
      if (b.isStatic || b.removed) continue;
      b.vx += g.x * h;
      b.vy += g.y * h;
      if (this.wind !== 0) b.vx += this.wind * 420 * h;
      if (b.balloon) b.vy -= 1150 * h;
      if (b.kind === 'bomb' && b.fuse !== undefined) {
        b.fuse -= h;
        if (b.fuse <= 0 && !b.removed) {
          const bx = b.x, by = b.y;
          this.removeBody(b);
          this.explode(bx, by, 180);
          continue;
        }
      }
      // Gentle damping so stacks settle instead of jittering forever.
      b.vx *= 0.999;
      b.vy *= 0.999;
      b.angVel *= 0.995;
    }
    this.solveSprings(h);
    // Integrate positions.
    for (const b of this.bodies) {
      if (b.isStatic || b.removed) continue;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.angle += b.angVel * h;
      // Kill tiny motion so towers stand still.
      if (Math.abs(b.vx) < 0.6) b.vx = 0;
      if (Math.abs(b.vy) < 0.6) b.vy = 0;
      if (Math.abs(b.angVel) < 0.01) b.angVel = 0;
    }
    // Collisions, several passes for stable stacks.
    for (let it = 0; it < WORLD.solverIterations; it++) {
      const bodies = this.bodies;
      for (let i = 0; i < bodies.length; i++) {
        for (let j = i + 1; j < bodies.length; j++) {
          const a = bodies[i], b = bodies[j];
          if (a.invMass === 0 && b.invMass === 0) continue;
          if (a.removed || b.removed) continue;
          const hit = collide(a, b);
          if (!hit) continue;
          this.stats.collisions++;
          const impact = resolveContact(a, b, hit);
          // Hard hits shatter glass.
          for (const body of [a, b]) {
            if (body.breakAt !== Infinity && impact > body.breakAt * 0.35) {
              this.shatter(body);
            }
          }
        }
      }
      this.solveLinks();
    }
    // Balloons pop at the ceiling.
    for (const b of [...this.bodies]) {
      if (b.balloon && b.y < 26) {
        this.spawnParticles(b.x, b.y, { count: 10, speed: 120, life: 0.5, size: 3, colors: ['#ff7a9e', '#ffffff'] });
        this.removeBody(b);
      }
    }
    // Particles.
    for (const p of this.particles) {
      p.life += h;
      p.vy += p.grav * h;
      p.x += p.vx * h;
      p.y += p.vy * h;
      p.vx *= 0.99;
    }
    this.particles = this.particles.filter((p) => p.life < p.max && p.y < this.height + 40);
    // The explosion flash fades fast so a shot catches it bright.
    this.flash = Math.max(0, this.flash - h * 1.6);
  }
};
