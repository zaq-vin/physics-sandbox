// Tumbleworks screenshot scenes: each one stages a real scene with the
// game's own builders and physics, then steps the world forward a fixed
// number of steps from a fixed seed — so the shot is a genuine render of
// the game, and the same every time it is taken.
import { PRESET_BUILDERS, buildBridge, buildCatapult, buildDominoes, buildTower } from './presets.js';
import { WORLD } from './config.js';

function settle(world, steps) {
  for (let i = 0; i < steps; i++) world.step(WORLD.stepDt);
}

export const SHOT_SCENES = {
  // Cover: a busy yard — tower, pyramid, bridge and balls in motion.
  play(world) {
    buildTower(world, 300, world.groundY);
    PRESET_BUILDERS.pyramid(world);
    buildBridge(world, 620, 900, 330);
    world.addCircle(480, 120, 17, 'rubber', { vx: 60 });
    world.addCircle(560, 60, 15, 'ice', { vx: -40 });
    world.addCircle(700, 100, 20, 'steel');
    settle(world, 100);
  },
  // A tower mid-collapse after a bomb goes off at its base.
  collapse(world) {
    buildTower(world, 480, world.groundY);
    buildDominoes(world, 620, world.groundY, 8);
    settle(world, 50);
    world.explode(480, world.groundY - 20, 200);
    settle(world, 58);
  },
  // The catapult arm released, ball mid-flight over a bridge.
  flight(world) {
    const built = buildCatapult(world, 350, world.groundY);
    buildBridge(world, 600, 880, 320);
    settle(world, 30);
    if (built.arm) {
      built.arm.angVel = -7;
      built.arm.vx = 30;
      built.arm.vy = -260;
    }
    const ball = world.addCircle(350 - 72, world.groundY - 120, 15, 'rubber', { vx: 260, vy: -420 });
    if (ball) ball.isShotBall = true;
    settle(world, 55);
  },
  // Building in progress: a bridge half-built, dominoes toppling, a plank
  // being laid — the toolbar and the result of the player's construction.
  build(world) {
    buildBridge(world, 150, 560, 320);
    buildDominoes(world, 600, world.groundY, 10);
    world.addBox(760, 200, 120, 14, 0.5, 'wood');
    world.addCircle(820, 120, 16, 'rubber');
    settle(world, 70);
  },
};

export function stageShot(world, name) {
  const scene = SHOT_SCENES[name] ?? SHOT_SCENES.play;
  world.clear();
  scene(world);
}
