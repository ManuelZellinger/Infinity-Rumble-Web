/** Canvas arena — direction-locked roll, shrink, bots fill empty slots. */
class ArenaGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'box';
    this.turn = 0;
    this.throttle = 0;
    this.facing = 0;
    this.x = 0.5;
    this.y = 0.5;
    this.scale = 1;
    this.alive = true;
    this.color = '#c026ff';
    this.splats = [];
    this.bots = [];
    this.running = false;
    this._raf = 0;
    this.onEnd = null;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, r.width * dpr);
    this.canvas.height = Math.max(1, r.height * dpr);
    this.dpr = dpr;
  }

  /** @param {{ bots?: number }} opts — bots fill missing players */
  start(mode, opts = {}) {
    this.mode = mode || 'box';
    this.scale = 1;
    this.alive = true;
    this.x = 0.5;
    this.y = 0.5;
    this.facing = 0;
    this.splats = [];
    this.bots = [];
    const n = Math.max(1, opts.bots != null ? opts.bots : 3);
    const names = ['NeonFox', 'CubePunch', 'PixelKai', 'GlowBear', 'VoltRabbit', 'AquaFist'];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + 0.4;
      this.bots.push({
        name: names[i % names.length],
        x: 0.5 + Math.cos(a) * 0.2,
        y: 0.5 + Math.sin(a) * 0.14,
        facing: a + Math.PI,
        alive: true,
        color: `hsl(${(i * 70 + 20) % 360}, 90%, 58%)`,
      });
    }
    this.running = true;
    this.resize();
    cancelAnimationFrame(this._raf);
    const loop = () => {
      if (!this.running) return;
      this.tick();
      this.draw();
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this._raf);
  }

  setInput(turn, throttle) {
    this.turn = turn;
    this.throttle = throttle;
  }

  action() {
    if (!this.alive) return;
    if (this.mode === 'box') this.shove();
    else this.fire();
  }

  shove() {
    this.x += Math.cos(this.facing) * 0.03;
    this.y += Math.sin(this.facing) * 0.03;
    for (const b of this.bots) {
      if (!b.alive) continue;
      const d = Math.hypot(b.x - this.x, b.y - this.y);
      if (d < 0.09) {
        b.x += Math.cos(this.facing) * 0.05;
        b.y += Math.sin(this.facing) * 0.05;
      }
    }
  }

  fire() {
    for (const b of this.bots) {
      if (!b.alive) continue;
      const dx = b.x - this.x, dy = b.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.38) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - this.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff < 0.45) {
        this.killBot(b);
        break;
      }
    }
  }

  killBot(b) {
    b.alive = false;
    this.splats.push({ x: b.x, y: b.y, color: b.color });
  }

  killPlayer() {
    if (!this.alive) return;
    this.alive = false;
    this.splats.push({ x: this.x, y: this.y, color: this.color });
    this.onEnd?.();
  }

  tick() {
    if (!this.alive) return;
    this.facing += this.turn * 0.09;
    const sp = 0.0075;
    this.x += Math.cos(this.facing) * this.throttle * sp;
    this.y += Math.sin(this.facing) * this.throttle * sp;

    if (this.mode !== 'colorFight') {
      this.scale = Math.max(0.14, this.scale - 0.00028);
    }

    const halfW = 0.42 * this.scale;
    const halfH = 0.28 * this.scale;

    if (this.mode === 'box') {
      if (Math.abs(this.x - 0.5) > halfW || Math.abs(this.y - 0.5) > halfH) this.killPlayer();
    } else {
      this.x = Math.min(0.95, Math.max(0.05, this.x));
      this.y = Math.min(0.95, Math.max(0.05, this.y));
    }

    for (const b of this.bots) {
      if (!b.alive) continue;
      // simple chase / wander
      const dx = this.x - b.x, dy = this.y - b.y;
      const target = Math.atan2(dy, dx);
      let diff = target - b.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.facing += diff * 0.04 + (Math.random() - 0.5) * 0.05;
      b.x += Math.cos(b.facing) * 0.0028;
      b.y += Math.sin(b.facing) * 0.0028;
      if (this.mode === 'box') {
        if (Math.abs(b.x - 0.5) > halfW || Math.abs(b.y - 0.5) > halfH) this.killBot(b);
      }
    }

    if ((this.mode === 'box' || this.mode === 'block') && this.alive && this.bots.every((b) => !b.alive)) {
      this.onEnd?.();
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050712';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(80,200,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 48) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const cx = w / 2, cy = h / 2;
    const aw = w * 0.8 * this.scale, ah = h * 0.45 * this.scale;
    ctx.strokeStyle = 'rgba(0,240,255,0.95)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 18;
    roundRect(ctx, cx - aw / 2, cy - ah / 2, aw, ah, 28);
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (const s of this.splats) {
      const sx = s.x * w, sy = s.y * h;
      ctx.fillStyle = hexAlpha(s.color, 0.45);
      ctx.beginPath();
      ctx.arc(sx, sy, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of this.bots) {
      if (!b.alive) continue;
      drawBall(ctx, b.x * w, b.y * h, 18, b.color, b.facing, this.mode === 'box');
    }
    if (this.alive) {
      drawBall(ctx, this.x * w, this.y * h, 22, this.color, this.facing, this.mode === 'box');
    }
  }
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function hexAlpha(c, a) {
  if (c.startsWith('hsl')) return c.replace(')', `, ${a})`).replace('hsl', 'hsla');
  return c;
}

function drawBall(ctx, x, y, r, color, facing, gloves) {
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 1.05, r * 0.75, r * 0.25, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  // liquid glass layers
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.15, r * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.18, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(5,5,10,0.92)';
  roundRect(ctx, x - r * 0.55, y - r * 0.15, r * 1.1, r * 0.45, 6);
  ctx.fill();
  ctx.fillStyle = '#5ef';
  ctx.shadowColor = '#5ef';
  ctx.shadowBlur = 8;
  ctx.fillRect(x - 10, y - 2, 7, 3);
  ctx.fillRect(x + 3, y - 2, 7, 3);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(facing) * (r + 16), y + Math.sin(facing) * (r + 16));
  ctx.stroke();
  if (gloves) {
    ctx.fillStyle = '#2a8cff';
    ctx.shadowColor = '#2a8cff';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing + 1.2) * r * 1.15, y + Math.sin(facing + 1.2) * r * 1.15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing - 1.2) * r * 1.15, y + Math.sin(facing - 1.2) * r * 1.15, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

window.ArenaGame = ArenaGame;
