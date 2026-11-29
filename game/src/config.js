// Tumbleworks configuration: world size, materials, tools and presets.
// Everything the physics, rendering and input layers share lives here so a
// tweak in one place reaches the whole game.
export const WORLD = {
  width: 960,
  height: 540,
  groundY: 500,
  gravity: 900,
  stepDt: 1 / 120,
  substeps: 2,
  solverIterations: 4,
  maxBodies: 220,
  maxParticles: 500,
};

// Materials: density (mass per area), bounciness, grip and looks.
// Glass shatters when a hit is hard enough; rubber bounces high; ice slides.
export const MATERIALS = {
  wood:   { density: 0.0016, restitution: 0.2,  friction: 0.6,  color: '#b07a3f', dark: '#8a5c2b', label: 'Wood' },
  steel:  { density: 0.0042, restitution: 0.1,  friction: 0.4,  color: '#8d99a6', dark: '#5f6b78', label: 'Steel' },
  rubber: { density: 0.0012, restitution: 0.85, friction: 0.9,  color: '#e05252', dark: '#a83232', label: 'Rubber' },
  ice:    { density: 0.0011, restitution: 0.15, friction: 0.02, color: '#a8dcf0', dark: '#6fb6d6', label: 'Ice' },
  glass:  { density: 0.0014, restitution: 0.25, friction: 0.3,  color: '#cfeef7', dark: '#8fc7dd', label: 'Glass', fragile: true },
  stone:  { density: 0.0032, restitution: 0.05, friction: 0.7,  color: '#7a7a72', dark: '#55554e', label: 'Stone' },
};

// Spawn tools the player picks from the toolbar.
export const TOOLS = [
  { id: 'grab',    label: 'Grab',    hint: 'Drag bodies around' },
  { id: 'ball',    label: 'Ball',    hint: 'Click to drop a ball' },
  { id: 'crate',   label: 'Crate',   hint: 'Click to drop a crate' },
  { id: 'plank',   label: 'Plank',   hint: 'Drag to lay a plank' },
  { id: 'wheel',   label: 'Wheel',   hint: 'Click to drop a wheel' },
  { id: 'domino',  label: 'Domino',  hint: 'Click to stand a domino' },
  { id: 'balloon', label: 'Balloon', hint: 'Click to release a balloon' },
  { id: 'bomb',    label: 'Bomb',    hint: 'Click to plant a bomb' },
  { id: 'spring',  label: 'Spring',  hint: 'Drag from a body to another' },
  { id: 'rope',    label: 'Rope',    hint: 'Drag from a body to hang it' },
  { id: 'erase',   label: 'Erase',   hint: 'Click a body to remove it' },
];

// One-click scenes the player can build instantly.
export const PRESETS = [
  { id: 'tower',    label: 'Tower' },
  { id: 'bridge',   label: 'Bridge' },
  { id: 'catapult', label: 'Catapult' },
  { id: 'dominoes', label: 'Domino run' },
  { id: 'pyramid',  label: 'Pyramid' },
  { id: 'pendulum', label: 'Wrecking ball' },
];

export const GRAVITY_MODES = [
  { id: 'down',  label: 'Down',  gx: 0, gy: 1 },
  { id: 'up',    label: 'Up',    gx: 0, gy: -1 },
  { id: 'left',  label: 'Left',  gx: -1, gy: 0 },
  { id: 'right', label: 'Right', gx: 1, gy: 0 },
  { id: 'zero',  label: 'Zero-G', gx: 0, gy: 0 },
];
