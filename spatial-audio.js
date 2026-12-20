/** WebAudio spatial panner — works on desktop, mobile, Quest browser. */
export class SpatialAudio {
  constructor() {
    this.ctx = null;
    this.listener = null;
    this.buffers = new Map();
    this.metersPerPixel = 0.001;
  }

  async init() {
    if (this.ctx) return;
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.listener = this.ctx.listener;
    if (this.listener.positionX) {
      this.listener.positionX.value = 0;
      this.listener.positionY.value = 0;
      this.listener.positionZ.value = 0;
    }
  }

  async load(name, url) {
    await this.init();
    const res = await fetch(url);
    const arr = await res.arrayBuffer();
    const buf = await this.ctx.decodeAudioData(arr);
    this.buffers.set(name, buf);
  }

  /** xMM, zMM relative to listener */
  playMM(name, xMM = 0, zMM = 0, yMM = 0, volume = 1) {
    if (!this.ctx || !this.buffers.has(name)) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffers.get(name);
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 0.15;
    panner.maxDistance = 25;
    panner.rolloffFactor = 1.2;
    const x = xMM * 0.001, y = yMM * 0.001, z = zMM * 0.001;
    if (panner.positionX) {
      panner.positionX.value = x;
      panner.positionY.value = y;
      panner.positionZ.value = z;
    } else {
      panner.setPosition(x, y, z);
    }
    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1, volume));
    src.connect(panner);
    panner.connect(gain);
    gain.connect(this.ctx.destination);
    src.start();
  }

  playAtArena(name, worldX, worldY, listenerX, listenerY) {
    const xMM = (worldX - listenerX);
    const zMM = -(worldY - listenerY);
    this.playMM(name, xMM, zMM);
  }
}
