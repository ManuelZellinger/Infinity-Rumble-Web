/** Soft looping arena silhouette behind the home menu (game glimpse). */
(function () {
  const canvas = document.getElementById('preview');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let w = 0, h = 0, t = 0;
  const balls = [
    { x: 0.28, y: 0.42, r: 22, color: '#c026ff', phase: 0 },
    { x: 0.62, y: 0.38, r: 18, color: '#00e8ff', phase: 1.2 },
    { x: 0.48, y: 0.58, r: 16, color: '#ff2bd6', phase: 2.4 },
    { x: 0.75, y: 0.55, r: 14, color: '#b8ff3d', phase: 0.6 },
  ];

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function ball(x, y, r, color, facing) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(x, y + r * 1.1, r * 0.8, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = color;
    ctx.shadowBlur = 22;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // glass tint zones
    ctx.globalAlpha = 0.25;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x - r * 0.25, y - r * 0.2, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(x - r * 0.28, y - r * 0.38, r * 0.32, r * 0.16, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // visor
    ctx.fillStyle = 'rgba(4,4,12,0.9)';
    const vx = x - r * 0.55, vy = y - r * 0.12, vw = r * 1.1, vh = r * 0.42;
    ctx.beginPath();
    ctx.moveTo(vx + 6, vy);
    ctx.arcTo(vx + vw, vy, vx + vw, vy + vh, 6);
    ctx.arcTo(vx + vw, vy + vh, vx, vy + vh, 6);
    ctx.arcTo(vx, vy + vh, vx, vy, 6);
    ctx.arcTo(vx, vy, vx + vw, vy, 6);
    ctx.fill();
    ctx.fillStyle = '#5ef';
    ctx.shadowColor = '#5ef';
    ctx.shadowBlur = 8;
    ctx.fillRect(x - 9, y - 2, 6, 3);
    ctx.fillRect(x + 3, y - 2, 6, 3);
    ctx.shadowBlur = 0;
    // gloves
    ctx.fillStyle = '#2a9fff';
    ctx.shadowColor = '#2a9fff';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing + 1.15) * r * 1.2, y + Math.sin(facing + 1.15) * r * 1.2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + Math.cos(facing - 1.15) * r * 1.2, y + Math.sin(facing - 1.15) * r * 1.2, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function frame(now) {
    t = now * 0.001;
    ctx.clearRect(0, 0, w, h);
    // deep arena
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.7);
    g.addColorStop(0, '#12083a');
    g.addColorStop(0.45, '#08041c');
    g.addColorStop(1, '#02010a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // neon platform
    const aw = Math.min(w * 0.72, 520);
    const ah = Math.min(h * 0.28, 200);
    const ax = (w - aw) / 2;
    const ay = h * 0.42;
    ctx.strokeStyle = 'rgba(0,240,255,0.85)';
    ctx.lineWidth = 3;
    ctx.shadowColor = '#00f0ff';
    ctx.shadowBlur = 18;
    round(ax, ay, aw, ah, 28);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(0,240,255,0.04)';
    round(ax, ay, aw, ah, 28);
    ctx.fill();

    // soft grid
    ctx.strokeStyle = 'rgba(0,200,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 56) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }

    for (const b of balls) {
      const ox = Math.sin(t * 0.7 + b.phase) * 18;
      const oy = Math.cos(t * 0.55 + b.phase) * 10;
      const facing = t * 0.4 + b.phase;
      ball(b.x * w + ox, b.y * h + oy, b.r, b.color, facing);
    }

    requestAnimationFrame(frame);
  }

  function round(x, y, ww, hh, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + ww, y, x + ww, y + hh, r);
    ctx.arcTo(x + ww, y + hh, x, y + hh, r);
    ctx.arcTo(x, y + hh, x, y, r);
    ctx.arcTo(x, y, x + ww, y, r);
    ctx.closePath();
  }

  resize();
  windowAnimationFrame(frame);
  window.addEventListener('resize', resize);
})();
