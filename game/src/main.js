// Tumbleworks boot: builds the toolbar, runs the loop, wires tools,
// presets, gravity and sound. In ?shot= mode it stages one deterministic
// scene and renders it once for the screenshots.
import { World } from './physics.js';
import { drawWorld } from './render.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { stageShot } from './shots.js';
import { mulberry32 } from './rng.js';
import { GRAVITY_MODES, MATERIALS, PRESETS, TOOLS, WORLD } from './config.js';
import { PRESET_BUILDERS } from './presets.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = WORLD.width * dpr;
canvas.height = WORLD.height * dpr;
ctx.scale(dpr, dpr);

const world = new World();
const sounds = new SoundBank();
const statusEl = document.getElementById('status');
const hintEl = document.getElementById('hint');
const toolbarEl = document.getElementById('toolbar');

const state = {
  paused: false,
  slowmo: false,
  tool: 'grab',
  material: 'wood',
  gravityIndex: 0,
  muted: false,
  lastCollisions: 0,
  lastExploded: 0,
  lastShattered: 0,
  frames: 0,
  fpsTime: performance.now(),
  fps: 60,
};

function setHint(text) {
  hintEl.textContent = text;
}

function setTool(id) {
  state.tool = id;
  input.tool = id;
  const tool = TOOLS.find((t) => t.id === id);
  setHint(tool ? tool.hint : '');
  document.querySelectorAll('#toolbar [data-tool]').forEach((b) => {
    b.classList.toggle('active', b.dataset.tool === id);
  });
}

function setMaterial(id) {
  state.material = id;
  input.material = id;
  document.querySelectorAll('#toolbar [data-material]').forEach((b) => {
    b.classList.toggle('active', b.dataset.material === id);
  });
  setHint(`${MATERIALS[id].label} selected — click to drop it`);
}

function cycleGravity() {
  state.gravityIndex = (state.gravityIndex + 1) % GRAVITY_MODES.length;
  const mode = GRAVITY_MODES[state.gravityIndex];
  world.gravityMode = mode.id;
  document.querySelectorAll('#toolbar [data-gravity]').forEach((b) => {
    b.classList.toggle('active', b.dataset.gravity === mode.id);
  });
  setHint(`Gravity: ${mode.label}`);
}

function buildToolbar() {
  const group = (title, items) => {
    const span = document.createElement('span');
    span.className = 'group-label';
    span.textContent = title;
    toolbarEl.appendChild(span);
    for (const item of items) toolbarEl.appendChild(item);
  };
  const button = (label, attrs, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    for (const [k, v] of Object.entries(attrs)) b.dataset[k] = v;
    b.addEventListener('click', onClick);
    return b;
  };
  group('Tools', TOOLS.map((t) => button(t.label, { tool: t.id }, () => setTool(t.id))));
  group('Material', Object.entries(MATERIALS).map(([id, m]) => button(m.label, { material: id }, () => setMaterial(id))));
  group('Build', PRESETS.map((p) => button(p.label, { preset: p.id }, () => {
    PRESET_BUILDERS[p.id](world);
    sounds.pop();
    setHint(`${p.label} built — watch it tumble`);
  })));
  group('Gravity', GRAVITY_MODES.map((g) => button(g.label, { gravity: g.id }, () => {
    state.gravityIndex = GRAVITY_MODES.findIndex((m) => m.id === g.id);
    world.gravityMode = g.id;
    document.querySelectorAll('#toolbar [data-gravity]').forEach((b) => b.classList.toggle('active', b.dataset.gravity === g.id));
    setHint(`Gravity: ${g.label}`);
  })));
  const pauseBtn = button('Pause', { action: 'pause' }, () => togglePause());
  const slowBtn = button('Slow-mo', { action: 'slow' }, () => {
    state.slowmo = !state.slowmo;
    slowBtn.classList.toggle('active', state.slowmo);
    setHint(state.slowmo ? 'Slow motion on' : 'Normal speed');
  });
  const soundBtn = button('Sound on', { action: 'sound' }, () => {
    state.muted = !state.muted;
    sounds.muted = state.muted;
    soundBtn.textContent = state.muted ? 'Muted' : 'Sound on';
    soundBtn.classList.toggle('active', !state.muted);
  });
  const clearBtn = button('Clear', { action: 'clear' }, () => clearAll());
  group('Play', [pauseBtn, slowBtn, soundBtn, clearBtn]);
  document.querySelector('[data-tool="grab"]').classList.add('active');
  document.querySelector('[data-material="wood"]').classList.add('active');
  document.querySelector('[data-gravity="down"]').classList.add('active');
  soundBtn.classList.add('active');
}

function togglePause() {
  state.paused = !state.paused;
  document.querySelector('[data-action="pause"]').textContent = state.paused ? 'Resume' : 'Pause';
  setHint(state.paused ? 'Paused — press Space to resume' : 'Playing');
}

function clearAll() {
  world.clear();
  setHint('Yard cleared — build something new');
}

const input = new Input(world, canvas, {
  sound: () => sounds.ensure(),
  onSpawn: (msg) => { sounds.pop(); setHint(msg); },
  togglePause,
  toggleMute: () => {
    state.muted = !state.muted;
    sounds.muted = state.muted;
    const b = document.querySelector('[data-action="sound"]');
    b.textContent = state.muted ? 'Muted' : 'Sound on';
  },
  clear: clearAll,
  cycleGravity,
  setWind: (w) => { world.wind = w; },
  setTool,
});

// Demo scene so the yard is never empty on first open.
PRESET_BUILDERS.tower(world);
PRESET_BUILDERS.dominoes(world);
world.addCircle(700, 80, 18, 'rubber', { vx: -30 });
world.addBalloon(850, 380);

function frame(now) {
  const dt = state.slowmo ? WORLD.stepDt * 0.35 : WORLD.stepDt;
  if (!state.paused) {
    if (input.grabSpring) {
      input.grabSpring.anchor = { x: input.mouse.x, y: input.mouse.y };
    }
    world.step(dt);
    if (world.stats.collisions - state.lastCollisions >= 10) sounds.thud(0.5);
    if (world.stats.exploded > state.lastExploded) sounds.boom();
    if (world.stats.shattered > state.lastShattered) sounds.shatter();
    state.lastCollisions = world.stats.collisions;
    state.lastExploded = world.stats.exploded;
    state.lastShattered = world.stats.shattered;
  }
  drawWorld(ctx, world, {
    tool: state.tool,
    mouse: input.mouse,
    dragStart: input.dragStart,
    grab: input.grabbed,
  });
  state.frames++;
  if (now - state.fpsTime >= 500) {
    state.fps = Math.round((state.frames * 1000) / (now - state.fpsTime));
    state.frames = 0;
    state.fpsTime = now;
    statusEl.textContent = `Bodies: ${world.dynamicBodies().length} · Springs: ${world.springs.length} · ${state.fps} fps · Gravity ${GRAVITY_MODES[state.gravityIndex].label}`;
  }
  requestAnimationFrame(frame);
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) {
  // Seed the one unseeded source of randomness (explosion and shatter
  // particles) so a screenshot scene replays exactly, shot after shot.
  const seed = parseInt(params.get('seed') ?? '1', 10);
  Math.random = mulberry32(Number.isFinite(seed) ? seed : 1);
  buildToolbar();
  stageShot(world, shot);
  drawWorld(ctx, world, { tool: 'grab', mouse: { x: 0, y: 0 }, dragStart: null, grab: null });
  statusEl.textContent = `Tumbleworks · ${shot} scene · Bodies: ${world.dynamicBodies().length}`;
  setHint('Screenshot scene — staged by the game itself');
} else {
  buildToolbar();
  setHint('Drag to grab · 1–0 pick a tool · G gravity · Space pause · M mute · C clear');
  requestAnimationFrame(frame);
}
