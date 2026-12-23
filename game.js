/** Adaptive arena: team fill, FP/chase cam, slow pace, solid collisions. */
class ArenaGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'box';
    this.camMode = 'chase';
    this.turn = 0;
    this.throttle = 0;
    this.facing = 0;
    this.x = 0.42;
    this.y = 0.55;
    this.vx = 0;
    this.vy = 0;
    this.scale = 1;
    this.alive = true;
    this.frozen = false;
    this.color = '#e040ff';
    this.team = 0;
    this.r = 0.036;
    this.splats = [];
    this.bots = [];
    this.running = false;
    this._raf = 0;
    this.onEnd = null;
    this.camX = 0.5;
    this.camY = 0.55;
    this.view = 0.95;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const rw = window.innerWidth;
    const rh = window.innerHeight;
    this.canvas.style.width = rw + 'px';
    this.canvas.style.height = rh + 'px';
    this.canvas.width = Math.max(1, Math.floor(rw * dpr));
    this.canvas.height = Math.max(1, Math.floor(rh * dpr));
    this.dpr = dpr;
  }

  start(mode, opts = {}) {
    this.mode = mode || 'box';
    this.camMode = opts.camMode || 'chase';
    this.view = this.camMode === 'fp' ? 0.62 : 0.95;
    this.scale = 1;
    this.alive = true;
    this.frozen = true; // until countdown ends
    this.x = 0.4;
    this.y = 0.55;
    this.vx = 0;
    this.vy = 0;
    this.facing = 0;
    this.team = 0;
    this.splats = [];
    this.bots = [];
    this.camX = this.x;
    this.camY = this.y;

    const teamSize = Math.max(1, Math.min(10, opts.teamSize || 3));
    const botsTeam0 = Math.max(0, teamSize - 1);
    const botsTeam1 = teamSize;
    const names = ['NeonFox', 'CubePunch', 'PixelKai', 'GlowBear', 'VoltRabbit', 'AquaFist', 'BlazeOrb', 'IceDrift', 'SparkKid', 'NovaBot'];
    const teamColors = ['#e040ff', '#00e8ff'];
    let ni = 0;

    const place = (team, index, total) => {
      const side = team === 0 ? -1 : 1;
      const row = index - (total - 1) / 2;
      return {
        x: 0.5 + side * 0.2,
        y: 0.5 + row * 0.065,
        facing: team === 0 ? 0 : Math.PI,
        team,
        color: teamColors[team],
        name: names[ni++ % names.length],
        alive: true,
        vx: 0,
        vy: 0,
        r: 0.034,
        ai: { think: 0.5 + Math.random() },
      };
    };
    for (let i = 0; i < botsTeam0; i++) this.bots.push(place(0, i + 1, teamSize));
    for (let i = 0; i < botsTeam1; i++) this.bots.push(place(1, i, teamSize));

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
    if (!this.alive || this.frozen) return;
    if (this.mode === 'box') this.shove(this._playerBody());
    else this.fire(this._playerBody());
  }

  _playerBody() {
    return {
      isPlayer: true,
      x: this.x, y: this.y, vx: this.vx, vy: this.vy,
      r: this.r, facing: this.facing, team: this.team, color: this.color, alive: this.alive,
    };
  }

  bodies() {
    const list = [];
    if (this.alive) list.push(this._playerBody());
    for (const b of this.bots) if (b.alive) list.push(b);
    return list;
  }

  shove(who) {
    const power = 0.028;
    const fx = Math.cos(who.facing) * power;
    const fy = Math.sin(who.facing) * power;
    if (who.isPlayer) { this.vx += fx; this.vy += fy; }
    else { who.vx += fx; who.vy += fy; }
    for (const o of this.bodies()) {
      if (o === who || (o.team === who.team && !o.isPlayer && !who.isPlayer)) {
        // still allow physical bump via collisions; shove targets enemies preferentially
      }
      if (o.team === who.team && !(who.isPlayer && o.isPlayer)) continue;
      if (o === who) continue;
      const dx = o.x - who.x, dy = o.y - who.y;
      const d = Math.hypot(dx, dy);
      if (d > who.r + o.r + 0.05) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - who.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff > 1.0) continue;
      const push = 0.04;
      o.vx = (o.vx || 0) + Math.cos(who.facing) * push;
      o.vy = (o.vy || 0) + Math.sin(who.facing) * push;
      if (o.isPlayer) {
        this.vx += Math.cos(who.facing) * push;
        this.vy += Math.sin(who.facing) * push;
      }
    }
  }

  fire(who) {
    for (const o of this.bodies()) {
      if (o === who || o.team === who.team) continue;
      const dx = o.x - who.x, dy = o.y - who.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.34) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - who.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff < 0.38) {
        this.eliminate(o);
        break;
      }
    }
  }

  eliminate(body) {
    if (body.isPlayer) { this.killPlayer(); return; }
    body.alive = false;
    this.splats.push({ x: body.x, y: body.y, color: body.color });
  }

  killPlayer() {
    if (!this.alive) return;
    this.alive = false;
    this.splats.push({ x: this.x, y: this.y, color: this.color });
    this.onEnd?.();
  }

  resolveCollisions() {
    const bodies = this.bodies();
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i], b = bodies[j];
        let dx = b.x - a.x, dy = b.y - a.y;
        let dist = Math.hypot(dx, dy) || 0.0001;
        const minD = a.r + b.r;
        if (dist >= minD) continue;
        const nx = dx / dist, ny = dy / dist;
        const overlap = minD - dist;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const avx = a.vx || 0, avy = a.vy || 0;
        const bvx = b.vx || 0, bvy = b.vy || 0;
        const rel = (avx - bvx) * nx + (avy - bvy) * ny;
        if (rel > 0) continue;
        const impulse = rel * 0.8;
        a.vx = avx - impulse * nx;
        a.vy = avy - impulse * ny;
        b.vx = bvx + impulse * nx;
        b.vy = bvy + impulse * ny;
      }
    }
    for (const a of bodies) {
      if (a.isPlayer) {
        this.x = a.x; this.y = a.y;
        this.vx = a.vx; this.vy = a.vy;
      }
    }
  }

  tickBot(b) {
    if (this.frozen) return;
    b.ai.think -= 1 / 60;
    let target = null, best = 9;
    if (this.alive && this.team !== b.team) {
      const d = Math.hypot(this.x - b.x, this.y - b.y);
      if (d < best) { best = d; target = { x: this.x, y: this.y }; }
    }
    for (const o of this.bots) {
      if (!o.alive || o.team === b.team || o === b) continue;
      const d = Math.hypot(o.x - b.x, o.y - b.y);
      if (d < best) { best = d; target = { x: o.x, y: o.y }; }
    }
    if (target) {
      const ang = Math.atan2(target.y - b.y, target.x - b.x);
      let diff = ang - b.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      b.facing += Math.max(-0.05, Math.min(0.05, diff * 0.1));
      const speed = 0.0016;
      b.vx += Math.cos(b.facing) * speed;
      b.vy += Math.sin(b.facing) * speed;
      if (b.ai.think <= 0) {
        b.ai.think = 0.55 + Math.random() * 0.6;
        if (this.mode === 'box' && best < 0.11) this.shove(b);
        if (this.mode !== 'box' && best < 0.3 && Math.abs(diff) < 0.35) this.fire(b);
      }
    }
    b.vx *= 0.9;
    b.vy *= 0.9;
    b.x += b.vx;
    b.y += b.vy;
  }

  tick() {
    if (!this.frozen && this.alive) {
      this.facing += this.turn * 0.065;
      const acc = 0.0022 * this.throttle;
      this.vx += Math.cos(this.facing) * acc;
      this.vy += Math.sin(this.facing) * acc;
      this.vx *= 0.9;
      this.vy *= 0.9;
      this.x += this.vx;
      this.y += this.vy;
    }

    for (const b of this.bots) if (b.alive) this.tickBot(b);
    this.resolveCollisions();

    if (!this.frozen && this.mode !== 'colorFight') {
      this.scale = Math.max(0.22, this.scale - 0.00012);
    }

    const halfW = 0.42 * this.scale;
    const halfH = 0.28 * this.scale;

    if (this.alive) {
      if (this.mode === 'box') {
        if (Math.abs(this.x - 0.5) > halfW || Math.abs(this.y - 0.5) > halfH) this.killPlayer();
      } else {
        this.x = Math.min(0.96, Math.max(0.04, this.x));
        this.y = Math.min(0.96, Math.max(0.04, this.y));
      }
    }
    for (const b of this.bots) {
      if (!b.alive) continue;
      if (this.mode === 'box') {
        if (Math.abs(b.x - 0.5) > halfW || Math.abs(b.y - 0.5) > halfH) this.eliminate(b);
      } else {
        b.x = Math.min(0.96, Math.max(0.04, b.x));
        b.y = Math.min(0.96, Math.max(0.04, b.y));
      }
    }

    // camera
    if (this.alive) {
      if (this.camMode === 'fp') {
        // from inside / just behind eyes of the ball
        const back = 0.012;
        const tx = this.x - Math.cos(this.facing) * back;
        const ty = this.y - Math.sin(this.facing) * back;
        this.camX += (tx - this.camX) * 0.2;
        this.camY += (ty - this.camY) * 0.2;
        this.view = 0.58;
      } else {
        const back = 0.07;
        const tx = this.x - Math.cos(this.facing) * back;
        const ty = this.y - Math.sin(this.facing) * back + 0.04;
        this.camX += (tx - this.camX) * 0.1;
        this.camY += (ty - this.camY) * 0.1;
        this.view = 0.95;
      }
    }

    const enemiesLeft = this.bots.some((b) => b.alive && b.team !== this.team);
    if (!this.frozen && this.alive && !enemiesLeft && (this.mode === 'box' || this.mode === 'block')) {
      this.onEnd?.();
    }
  }

  w2s(wx, wy) {
    const w = this.canvas.width, h = this.canvas.height;
    const span = Math.min(w, h) / this.view;
    const sx = (wx - this.camX) * span + w / 2;
    const sy = (wy - this.camY) * span + h * 0.5;
    return [sx, sy];
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    const bg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, Math.max(w, h) * 0.7);
    bg.addColorStop(0, '#15104a');
    bg.addColorStop(1, '#040212');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // brighter grid
    ctx.strokeStyle = 'rgba(100,220,255,0.12)';
    ctx.lineWidth = 1 * (this.dpr || 1);
    const step = 40 * (this.dpr || 1);
    for (let x = 0; x < w; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const halfW = 0.42 * this.scale;
    const halfH = 0.28 * this.scale;
    const corners = [
      [0.5 - halfW, 0.5 - halfH],
      [0.5 + halfW, 0.5 - halfH],
      [0.5 + halfW, 0.5 + halfH],
      [0.5 - halfW, 0.5 + halfH],
    ].map(([x, y]) => this.w2s(x, y));
    ctx.beginPath();
    ctx.moveTo(corners[0][0], corners[0][1]);
    for (let i = 1; i < 4; i++) ctx.lineTo(corners[i][0], corners[i][1]);
    ctx.closePath();
    ctx.fillStyle = 'rgba(0, 200, 255, 0.08)';
    ctx.fill();
    ctx.strokeStyle = '#00f6ff';
    ctx.lineWidth = 4 * (this.dpr || 1);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 20;
    ctx.stroke();
    ctx.shadowBlur = 0;

    for (const s of this.splats) {
      const [sx, sy] = this.w2s(s.x, s.y);
      ctx.fillStyle = typeof s.color === 'string' && s.color.startsWith('#')
        ? s.color + '99'
        : 'rgba(200,80,255,0.45)';
      ctx.beginPath();
      ctx.arc(sx, sy, 26 * (this.dpr || 1), 0, Math.PI * 2);
      ctx.fill();
    }

    const scaleR = (r) => (r / this.view) * Math.min(w, h);

    for (const b of this.bots) {
      if (!b.alive) continue;
      const [sx, sy] = this.w2s(b.x, b.y);
      const pr = scaleR(b.r);
      drawBall(ctx, sx, sy, pr, b.color, b.facing, this.mode === 'box');
      // name tag
      ctx.font = `${Math.max(11, pr * 0.35)}px system-ui`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.fillText(b.name, sx, sy - pr - 8 * (this.dpr || 1));
    }
    if (this.alive) {
      const [sx, sy] = this.w2s(this.x, this.y);
      // in FP hide own ball almost (eyes), show slight rim
      if (this.camMode === 'fp') {
        drawBall(ctx, sx, sy, scaleR(this.r) * 0.35, this.color, this.facing, false);
      } else {
        drawBall(ctx, sx, sy, scaleR(this.r), this.color, this.facing, this.mode === 'box');
      }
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

function drawBall(ctx, x, y, r, color, facing, gloves) {
  if (r < 2) return;
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 1.15, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(10, r * 0.9);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.15, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.4, r * 0.34, r * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(5,5,12,0.94)';
  roundRect(ctx, x - r * 0.58, y - r * 0.14, r * 1.16, r * 0.44, Math.max(3, r * 0.14));
  ctx.fill();
  ctx.fillStyle = '#7fffff';
  ctx.shadowColor = '#7fffff';
  ctx.shadowBlur = 8;
  const ew = Math.max(4, r * 0.3), eh = Math.max(3, r * 0.14);
  ctx.fillRect(x - ew * 1.35, y - eh * 0.2, ew, eh);
  ctx.fillRect(x + ew * 0.35, y - eh * 0.2, ew, eh);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(2, r * 0.1);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(facing) * (r * 1.8), y + Math.sin(facing) * (r * 1.8));
  ctx.stroke();
  if (gloves) {
    ctx.fillStyle = '#3aa0ff';
    ctx.shadowColor = '#3aa0ff';
    ctx.shadowBlur = 10;
    const gr = r * 0.4;
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing + 1.2) * r * 1.25, y + Math.sin(facing + 1.2) * r * 1.25, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing - 1.2) * r * 1.25, y + Math.sin(facing - 1.2) * r * 1.25, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

window.ArenaGame = ArenaGame;
