// Tumbleworks input: mouse tools and keyboard shortcuts.
// Clicks spawn bodies, drags lay planks, springs and ropes, and the grab
// tool pulls a body around on a spring. All positions are canvas pixels.

export class Input {
  constructor(world, canvas, hooks) {
    this.world = world;
    this.canvas = canvas;
    this.hooks = hooks;
    this.tool = 'grab';
    this.material = 'wood';
    this.mouse = { x: 0, y: 0, down: false };
    this.dragStart = null;
    this.grabbed = null;
    this.grabSpring = null;
    this.windKey = 0;
    canvas.addEventListener('mousedown', (e) => this.onDown(e));
    canvas.addEventListener('mousemove', (e) => this.onMove(e));
    window.addEventListener('mouseup', (e) => this.onUp(e));
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => this.onKey(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
  }

  canvasPos(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * this.world.width,
      y: ((e.clientY - rect.top) / rect.height) * this.world.height,
    };
  }

  onMove(e) {
    this.mouse = { ...this.canvasPos(e), down: this.mouse.down };
  }

  onDown(e) {
    const pos = this.canvasPos(e);
    this.mouse = { ...pos, down: true };
    this.hooks.sound();
    if (this.tool === 'grab') {
      const body = this.world.bodyAt(pos.x, pos.y);
      if (body) {
        this.grabbed = body;
        this.grabSpring = this.world.addSpring(null, body, {
          anchor: pos, rest: 0, stiffness: 6000, damping: 500,
        });
      }
      return;
    }
    if (this.tool === 'erase') {
      const body = this.world.bodyAt(pos.x, pos.y);
      if (body) this.world.removeBody(body);
      return;
    }
    if (this.tool === 'bomb') {
      const bomb = this.world.addBomb(pos.x, pos.y);
      if (bomb) this.hooks.onSpawn('Bomb planted — it blows in about 2 seconds');
      return;
    }
    if (this.tool === 'balloon') {
      const b = this.world.addBalloon(pos.x, pos.y);
      if (b) this.hooks.onSpawn('Balloon released');
      return;
    }
    if (this.tool === 'ball') {
      const b = this.world.addCircle(pos.x, pos.y, 18, this.material);
      if (b) this.hooks.onSpawn('Ball dropped');
      return;
    }
    if (this.tool === 'wheel') {
      const b = this.world.addCircle(pos.x, pos.y, 24, 'rubber');
      if (b) this.hooks.onSpawn('Wheel dropped');
      return;
    }
    if (this.tool === 'crate') {
      const b = this.world.addBox(pos.x, pos.y, 40, 40, 0, this.material);
      if (b) this.hooks.onSpawn('Crate dropped');
      return;
    }
    if (this.tool === 'domino') {
      const b = this.world.addBox(pos.x, pos.y, 9, 44, 0, this.material);
      if (b) this.hooks.onSpawn('Domino stood up');
      return;
    }
    if (this.tool === 'plank' || this.tool === 'spring' || this.tool === 'rope') {
      this.dragStart = pos;
    }
  }

  onUp(e) {
    const pos = this.canvasPos(e);
    this.mouse = { ...pos, down: false };
    if (this.grabSpring) {
      this.world.springs = this.world.springs.filter((s) => s !== this.grabSpring);
      this.grabSpring = null;
      this.grabbed = null;
    }
    if (!this.dragStart) return;
    const start = this.dragStart;
    this.dragStart = null;
    if (this.tool === 'plank') {
      const dx = pos.x - start.x, dy = pos.y - start.y;
      const len = Math.hypot(dx, dy);
      if (len < 24) return;
      const angle = Math.atan2(dy, dx);
      const b = this.world.addBox((start.x + pos.x) / 2, (start.y + pos.y) / 2, Math.min(len, 240), 14, angle, this.material);
      if (b) this.hooks.onSpawn('Plank laid');
      return;
    }
    if (this.tool === 'spring') {
      const a = this.world.bodyAt(start.x, start.y);
      const b = this.world.bodyAt(pos.x, pos.y);
      if (a && b && a !== b) {
        this.world.addSpring(a, b, { rest: Math.hypot(pos.x - start.x, pos.y - start.y), stiffness: 8000, damping: 400 });
        this.hooks.onSpawn('Spring connected');
      } else if (b) {
        this.world.addSpring(null, b, { anchor: start, rest: 80, stiffness: 8000, damping: 400 });
        this.hooks.onSpawn('Spring anchored');
      }
      return;
    }
    if (this.tool === 'rope') {
      const b = this.world.bodyAt(pos.x, pos.y);
      if (b) {
        this.world.addRope(start, b, 6);
        this.hooks.onSpawn('Rope hung');
      }
    }
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    if (k === ' ') { e.preventDefault(); this.hooks.togglePause(); return; }
    if (k === 'm') { this.hooks.toggleMute(); return; }
    if (k === 'c') { this.hooks.clear(); return; }
    if (k === 'g') { this.hooks.cycleGravity(); return; }
    if (k === 'arrowleft') { this.windKey = -1; this.hooks.setWind(-1); return; }
    if (k === 'arrowright') { this.windKey = 1; this.hooks.setWind(1); return; }
    const toolKeys = { 1: 'grab', 2: 'ball', 3: 'crate', 4: 'plank', 5: 'wheel', 6: 'domino', 7: 'balloon', 8: 'bomb', 9: 'spring', 0: 'rope' };
    if (toolKeys[k]) this.hooks.setTool(toolKeys[k]);
  }

  onKeyUp(e) {
    const k = e.key.toLowerCase();
    if ((k === 'arrowleft' && this.windKey === -1) || (k === 'arrowright' && this.windKey === 1)) {
      this.windKey = 0;
      this.hooks.setWind(0);
    }
  }
}
