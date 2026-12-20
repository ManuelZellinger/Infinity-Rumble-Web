/** Lightweight canvas arena — direction-locked, shrink, bots, death splat. */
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
    this.color = '#c026f2';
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

  start(mode) {
    this.mode = mode;
    this.scale = 1;
    this.alive = true;
    this.x = 0.5; this.y = 0.5;
    this.facing = 0;
    this.splats = [];
    this.bots = [];
    const names = ['NeonFox', 'CubePunch', 'PixelKai', 'GlowBear'];
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      this.bots.push({
        name: names[i],
        x: 0.5 + Math.cos(a) * 0.18,
        y: 0.5 + Math.sin(a) * 0.12,
        facing: a,
        alive: true,
        color: `hsl(${i * 90}, 85%, 60%)`,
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
      if (d < 0.08) {
        b.x += Math.cos(this.facing) * 0.04;
        b.y += Math.sin(this.facing) * 0.04;
      }
    }
  }

  fire() {
    // ray eliminate nearest bot in cone
    for (const b of this.bots) {
      if (!b.alive) continue;
      const dx = b.x - this.x, dy = b.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.35) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - this.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff < 0.4) {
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
    const sp = 0.007;
    this.x += Math.cos(this.facing) * this.throttle * sp;
    this.y += Math.sin(this.facing) * this.throttle * sp;

    if (this.mode !== 'colorFight') {
      this.scale = Math.max(0.12, this.scale - 0.00025);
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
      b.facing += (Math.random() - 0.5) * 0.1;
      b.x += Math.cos(b.facing) * 0.002;
      b.y += Math.sin(b.facing) * 0.002;
      if (this.mode === 'box') {
        if (Math.abs(b.x - 0.5) > halfW || Math.abs(b.y - 0.5) > halfH) this.killBot(b);
      }
    }

    const aliveBots = this.bots.filter(b => b.alive).length;
    if ((this.mode === 'box' || this.mode === 'block') && this.alive && aliveBots === 0) {
      this.onEnd?.();
    }
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050712';
    ctx.fillRect(0, 0, w, h);

    // grid
    ctx.strokeStyle = 'rgba(80,200,255,0.05)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 48) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y < h; y += 48) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const cx = w / 2, cy = h / 2;
    const aw = w * 0.8 * this.scale, ah = h * 0.45 * this.scale;
    ctx.strokeStyle = 'rgba(61,224,255,0.9)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#3de0ff';
    ctx.shadowBlur = 16;
    roundRect(ctx, cx - aw / 2, cy - ah / 2, aw, ah, 28);
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (const s of this.splats) {
      const sx = s.x * w, sy = s.y * h;
      ctx.fillStyle = hexAlpha(s.color, 0.45);
      ctx.beginPath(); ctx.arc(sx, sy, 22, 0, Math.PI * 2); ctx.fill();
    }

    for (const b of this.bots) {
      if (!b.alive) continue;
      drawBall(ctx, b.x * w, b.y * h, 18, b.color, b.facing);
    }
    if (this.alive) drawBall(ctx, this.x * w, this.y * h, 22, this.color, this.facing, this.mode === 'box');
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

function drawBall(ctx, x, y, r, color, facing, gloves = false) {
  ctx.save();
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + r * 1.05, r * 0.75, r * 0.25, 0, 0, Math.PI * 2); ctx.fill();
  // halo
  ctx.shadowColor = color; ctx.shadowBlur = 18;
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  // glass specular
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.35, r * 0.18, -0.4, 0, Math.PI * 2); ctx.fill();
  // visor
  ctx.fillStyle = 'rgba(5,5,10,0.92)';
  roundRect(ctx, x - r * 0.55, y - r * 0.15, r * 1.1, r * 0.45, 6);
  ctx.fill();
  ctx.fillStyle = '#5ef';
  ctx.fillRect(x - 10, y - 2, 7, 3);
  ctx.fillRect(x + 3, y - 2, 7, 3);
  // aim
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(facing) * (r + 16), y + Math.sin(facing) * (r + 16));
  ctx.stroke();
  if (gloves) {
    ctx.fillStyle = '#2a8cff';
    ctx.shadowColor = '#2a8cff'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(x + Math.cos(facing + 1.2) * r * 1.15, y + Math.sin(facing + 1.2) * r * 1.15, 9, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + Math.cos(facing - 1.2) * r * 1.15, y + Math.sin(facing - 1.2) * r * 1.15, 9, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

window.ArenaGame = ArenaGame;
