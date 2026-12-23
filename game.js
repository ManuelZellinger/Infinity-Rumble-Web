/**
 * Arena: adaptive canvas, chase-cam (slightly behind + above ball),
 * solid collisions, team fill with bots that fight like players.
 */
class ArenaGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.mode = 'box';
    this.turn = 0;
    this.throttle = 0;
    this.facing = 0;
    this.x = 0.5;
    this.y = 0.55;
    this.vx = 0;
    this.vy = 0;
    this.scale = 1;
    this.alive = true;
    this.color = '#c026ff';
    this.team = 0;
    this.r = 0.028;
    this.splats = [];
    this.bots = [];
    this.running = false;
    this._raf = 0;
    this.onEnd = null;
    this.camX = 0.5;
    this.camY = 0.55;
    this.view = 1.15; // zoom: lower = closer first-person-ish, higher = more overview
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const parent = this.canvas.parentElement || document.body;
    const rw = parent.clientWidth || window.innerWidth;
    const rh = parent.clientHeight || window.innerHeight;
    this.canvas.style.width = rw + 'px';
    this.canvas.style.height = rh + 'px';
    this.canvas.width = Math.max(1, Math.floor(rw * dpr));
    this.canvas.height = Math.max(1, Math.floor(rh * dpr));
    this.dpr = dpr;
    this.cssW = rw;
    this.cssH = rh;
  }

  /**
   * teamSize e.g. 3 → 3v3. Human is team 0; remaining team0 slots + full team1 = bots.
   * Example 3v3 with 1 human: team0 gets 2 bots, team1 gets 3 bots.
   */
  start(mode, opts = {}) {
    this.mode = mode || 'box';
    this.scale = 1;
    this.alive = true;
    this.x = 0.42;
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
    const humansOnTeam0 = 1;
    const botsTeam0 = Math.max(0, teamSize - humansOnTeam0);
    const botsTeam1 = teamSize;

    const names = ['NeonFox', 'CubePunch', 'PixelKai', 'GlowBear', 'VoltRabbit', 'AquaFist', 'BlazeOrb', 'IceDrift', 'SparkKid', 'NovaBot'];
    const teamColors = ['#c026ff', '#00e8ff'];
    let ni = 0;

    const place = (team, index, total) => {
      const side = team === 0 ? -1 : 1;
      const row = index - (total - 1) / 2;
      return {
        x: 0.5 + side * 0.22,
        y: 0.5 + row * 0.07,
        facing: team === 0 ? 0 : Math.PI,
        team,
        color: teamColors[team],
        name: names[ni++ % names.length],
        alive: true,
        vx: 0,
        vy: 0,
        r: 0.026,
        ai: { think: Math.random() * 0.4 },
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
    if (!this.alive) return;
    if (this.mode === 'box') this.shove(this);
    else this.fire(this);
  }

  /** All living bodies: player + bots */
  bodies() {
    const list = [];
    if (this.alive) {
      list.push({
        isPlayer: true,
        x: this.x, y: this.y, vx: this.vx, vy: this.vy,
        r: this.r, facing: this.facing, team: this.team, color: this.color, alive: true,
      });
    }
    for (const b of this.bots) if (b.alive) list.push(b);
    return list;
  }

  shove(who) {
    const power = 0.045;
    const fx = Math.cos(who.facing) * power;
    const fy = Math.sin(who.facing) * power;
    if (who.isPlayer || who === this) {
      this.vx += fx;
      this.vy += fy;
    } else {
      who.vx = (who.vx || 0) + fx;
      who.vy = (who.vy || 0) + fy;
    }
    // hit nearest opponent in front
    for (const o of this.bodies()) {
      if (o === who || o.team === who.team) continue;
      const dx = o.x - who.x, dy = o.y - who.y;
      const d = Math.hypot(dx, dy);
      if (d > who.r + o.r + 0.04) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - who.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff > 0.9) continue;
      const push = 0.06;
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
      if (o === who || o.team === who.team || !o.alive) continue;
      const dx = o.x - who.x, dy = o.y - who.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.36) continue;
      const ang = Math.atan2(dy, dx);
      let diff = Math.abs(ang - who.facing);
      while (diff > Math.PI) diff = Math.abs(diff - Math.PI * 2);
      if (diff < 0.4) {
        this.eliminate(o);
        break;
      }
    }
  }

  eliminate(body) {
    if (body.isPlayer) {
      this.killPlayer();
      return;
    }
    body.alive = false;
    this.splats.push({ x: body.x, y: body.y, color: body.color });
  }

  killPlayer() {
    if (!this.alive) return;
    this.alive = false;
    this.splats.push({ x: this.x, y: this.y, color: this.color });
    this.onEnd?.();
  }

  /** Separate overlapping circles so nothing rolls through */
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
        // push apart equally
        const px = nx * overlap * 0.5;
        const py = ny * overlap * 0.5;
        a.x -= px; a.y -= py;
        b.x += px; b.y += py;
        // bounce velocity exchange (simple elastic-ish)
        const avx = a.vx || 0, avy = a.vy || 0;
        const bvx = b.vx || 0, bvy = b.vy || 0;
        const rel = (avx - bvx) * nx + (avy - bvy) * ny;
        if (rel > 0) continue;
        const impulse = rel * 0.85;
        a.vx = avx - impulse * nx;
        a.vy = avy - impulse * ny;
        b.vx = bvx + impulse * nx;
        b.vy = bvy + impulse * ny;
      }
    }
    // write player back
    for (const a of bodies) {
      if (a.isPlayer) {
        this.x = a.x; this.y = a.y;
        this.vx = a.vx; this.vy = a.vy;
      }
    }
  }

  tickBot(b) {
    b.ai.think -= 1 / 60;
    // pick nearest opponent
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
      b.facing += Math.max(-0.08, Math.min(0.08, diff * 0.12));
      // accelerate toward target
      const speed = 0.0032 + Math.random() * 0.0008;
      b.vx = (b.vx || 0) + Math.cos(b.facing) * speed;
      b.vy = (b.vy || 0) + Math.sin(b.facing) * speed;
      if (b.ai.think <= 0) {
        b.ai.think = 0.35 + Math.random() * 0.5;
        if (this.mode === 'box' && best < 0.12) this.shove(b);
        if (this.mode !== 'box' && best < 0.32 && Math.abs(diff) < 0.35) this.fire(b);
      }
    } else {
      b.facing += (Math.random() - 0.5) * 0.06;
      b.vx = (b.vx || 0) + Math.cos(b.facing) * 0.001;
      b.vy = (b.vy || 0) + Math.sin(b.facing) * 0.001;
    }
    // damping
    b.vx *= 0.92;
    b.vy *= 0.92;
    b.x += b.vx;
    b.y += b.vy;
  }

  tick() {
    if (this.alive) {
      // direction-locked: only face + roll forward
      this.facing += this.turn * 0.1;
      const acc = 0.0045 * this.throttle;
      this.vx += Math.cos(this.facing) * acc;
      this.vy += Math.sin(this.facing) * acc;
      this.vx *= 0.9;
      this.vy *= 0.9;
      this.x += this.vx;
      this.y += this.vy;
    }

    for (const b of this.bots) {
      if (b.alive) this.tickBot(b);
    }

    this.resolveCollisions();

    if (this.mode !== 'colorFight') {
      this.scale = Math.max(0.18, this.scale - 0.00022);
    }

    const halfW = 0.42 * this.scale;
    const halfH = 0.28 * this.scale;

    const fallCheck = (body) => {
      if (this.mode !== 'box') return;
      if (Math.abs(body.x - 0.5) > halfW || Math.abs(body.y - 0.5) > halfH) {
        this.eliminate(body.isPlayer ? { isPlayer: true } : body);
      }
    };

    if (this.alive) {
      if (this.mode === 'box') fallCheck({ isPlayer: true, x: this.x, y: this.y });
      else {
        this.x = Math.min(0.96, Math.max(0.04, this.x));
        this.y = Math.min(0.96, Math.max(0.04, this.y));
      }
    }
    for (const b of this.bots) {
      if (!b.alive) continue;
      if (this.mode === 'box') fallCheck(b);
      else {
        b.x = Math.min(0.96, Math.max(0.04, b.x));
        b.y = Math.min(0.96, Math.max(0.04, b.y));
      }
    }

    // camera: slightly behind and above the ball (overview, not pure FPS)
    if (this.alive) {
      const back = 0.055;
      const targetCamX = this.x - Math.cos(this.facing) * back;
      const targetCamY = this.y - Math.sin(this.facing) * back + 0.03;
      this.camX += (targetCamX - this.camX) * 0.12;
      this.camY += (targetCamY - this.camY) * 0.12;
    }

    // win: all enemy teams gone
    const enemiesLeft = this.bots.some((b) => b.alive && b.team !== this.team);
    if (this.alive && !enemiesLeft && (this.mode === 'box' || this.mode === 'block')) {
      this.onEnd?.();
    }
  }

  /** World → screen with chase cam */
  w2s(wx, wy) {
    const w = this.canvas.width, h = this.canvas.height;
    const aspect = w / Math.max(h, 1);
    const view = this.view;
    const sx = ((wx - this.camX) / view) * Math.min(w, h * aspect) + w / 2;
    const sy = ((wy - this.camY) / view) * Math.min(h, w / aspect) + h * 0.48;
    return [sx, sy];
  }

  draw() {
    const ctx = this.ctx;
    const w = this.canvas.width, h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // floor gradient
    const g = ctx.createRadialGradient(w / 2, h * 0.5, 20, w / 2, h * 0.5, Math.max(w, h));
    g.addColorStop(0, '#0c0830');
    g.addColorStop(1, '#03010f');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // arena border in world space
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
    ctx.strokeStyle = 'rgba(0,240,255,0.95)';
    ctx.lineWidth = 3 * (this.dpr || 1);
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 16;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,240,255,0.04)';
    ctx.fill();

    for (const s of this.splats) {
      const [sx, sy] = this.w2s(s.x, s.y);
      ctx.fillStyle = hexAlpha(s.color, 0.4);
      ctx.beginPath();
      ctx.arc(sx, sy, 20 * (this.dpr || 1), 0, Math.PI * 2);
      ctx.fill();
    }

    const scaleR = (r) => (r / this.view) * Math.min(w, h) * 0.95;

    for (const b of this.bots) {
      if (!b.alive) continue;
      const [sx, sy] = this.w2s(b.x, b.y);
      drawBall(ctx, sx, sy, scaleR(b.r), b.color, b.facing, this.mode === 'box');
    }
    if (this.alive) {
      const [sx, sy] = this.w2s(this.x, this.y);
      drawBall(ctx, sx, sy, scaleR(this.r), this.color, this.facing, this.mode === 'box');
    }
  }
}

function hexAlpha(c, a) {
  if (c.startsWith('hsl')) return c.replace(')', `, ${a})`).replace('hsl', 'hsla');
  return c;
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
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(x, y + r * 1.1, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(8, r * 0.8);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(x - r * 0.2, y - r * 0.15, r * 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.28, y - r * 0.38, r * 0.32, r * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(5,5,10,0.92)';
  roundRect(ctx, x - r * 0.55, y - r * 0.12, r * 1.1, r * 0.42, Math.max(3, r * 0.15));
  ctx.fill();
  ctx.fillStyle = '#5ef';
  ctx.shadowColor = '#5ef';
  ctx.shadowBlur = 6;
  const ew = Math.max(3, r * 0.28), eh = Math.max(2, r * 0.12);
  ctx.fillRect(x - ew * 1.3, y - eh * 0.3, ew, eh);
  ctx.fillRect(x + ew * 0.3, y - eh * 0.3, ew, eh);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = Math.max(1.5, r * 0.08);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(facing) * (r + r * 0.7), y + Math.sin(facing) * (r + r * 0.7));
  ctx.stroke();
  if (gloves) {
    ctx.fillStyle = '#2a8cff';
    ctx.shadowColor = '#2a8cff';
    ctx.shadowBlur = 8;
    const gr = r * 0.38;
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing + 1.2) * r * 1.2, y + Math.sin(facing + 1.2) * r * 1.2, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing - 1.2) * r * 1.2, y + Math.sin(facing - 1.2) * r * 1.2, gr, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

window.ArenaGame = ArenaGame;
