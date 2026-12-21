/** WebAudio spatial panner — mono sources, works desktop/mobile/Quest browser. */
class SpatialAudio {
  constructor() {
    this.ctx = null;
    this.listener = null;
    this.buffers = new Map();
  }

  async init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      return;
    }
    this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    this.listener = this.ctx.listener;
    if (this.listener.positionX) {
      this.listener.positionX.value = 0;
      this.listener.positionY.value = 0;
      this.listener.positionZ.value = 0;
    }
    if (this.ctx.state === 'suspended') await this.ctx.resume();
  }

  async load(name, url) {
    await this.init();
    const res = await fetch(url);
    if (!res.ok) throw new Error('load ' + url);
    const arr = await res.arrayBuffer();
    const buf = await this.ctx.decodeAudioData(arr);
    this.buffers.set(name, buf);
  }

  playMM(name, xMM = 0, zMM = 0, yMM = 0, volume = 1) {
    if (!this.ctx || !this.buffers.has(name)) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();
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
}

window.SpatialAudio = SpatialAudio;
