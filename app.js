/* global ArenaGame, SpatialAudio */
(function () {
  const home = document.getElementById('home');
  const gameEl = document.getElementById('game');
  const canvas = document.getElementById('arena');
  const modeLabel = document.getElementById('modeLabel');

  let mode = 'box';
  let teamSize = 3; // 3v3 default → 1 human + 2 bots vs 3 bots

  const sfx = new SpatialAudio();
  const SFX = {
    click: 'Audio/Mono/01_ui_neon_glass_click_mono_source_48k_24bit.wav',
    whoosh: 'Audio/Mono/02_menu_open_whoosh_mono_source_48k_24bit.wav',
    blaster: 'Audio/Mono/04_energy_blaster_shot_mono_source_48k_24bit.wav',
    punch: 'Audio/Mono/05_boxing_glove_punch_neon_spark_mono_source_48k_24bit.wav',
    victory: 'Audio/Mono/11_victory_triumphant_synth_stinger_mono_source_48k_24bit.wav',
  };

  async function ensureAudio() {
    try {
      await sfx.init();
      for (const [k, url] of Object.entries(SFX)) {
        if (!sfx.buffers.has(k)) await sfx.load(k, url);
      }
    } catch (_) {}
  }
  function playSfx(name) {
    try { sfx.playMM(name, 0, 0); } catch (_) {}
  }

  const game = new ArenaGame(canvas);
  game.onEnd = () => {
    playSfx('victory');
    setTimeout(showHome, 900);
  };
  const _action = game.action.bind(game);
  game.action = function () {
    _action();
    playSfx(mode === 'box' ? 'punch' : 'blaster');
  };

  document.querySelectorAll('.mode').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ensureAudio();
      playSfx('click');
      mode = btn.dataset.mode || 'box';
      document.querySelectorAll('.mode').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      modeLabel.textContent = btn.textContent.trim();
    });
  });

  function showGame() {
    ensureAudio().then(() => playSfx('whoosh'));
    home.classList.add('hidden');
    gameEl.classList.remove('hidden');
    // Fill teams: e.g. 3v3 → you + 2 bots vs 3 enemy bots
    game.start(mode, { teamSize });
    game.resize();
  }
  function showHome() {
    game.stop();
    gameEl.classList.add('hidden');
    home.classList.remove('hidden');
  }

  document.getElementById('btnPlay').addEventListener('click', showGame);
  document.getElementById('btnExit').addEventListener('click', () => {
    playSfx('click');
    showHome();
  });
  document.getElementById('btnAction').addEventListener('click', () => game.action());

  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  let dragging = false;
  function setKnob(dx, dy) {
    const max = 36;
    const len = Math.hypot(dx, dy) || 1;
    const c = Math.min(1, max / len);
    const x = dx * c, y = dy * c;
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    game.setInput(x / max, -y / max);
  }
  function resetKnob() {
    knob.style.transform = 'translate(-50%, -50%)';
    game.setInput(0, 0);
  }
  stick.addEventListener('pointerdown', (e) => {
    dragging = true;
    stick.setPointerCapture(e.pointerId);
    const r = stick.getBoundingClientRect();
    setKnob(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  });
  stick.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const r = stick.getBoundingClientRect();
    setKnob(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
  });
  stick.addEventListener('pointerup', () => { dragging = false; resetKnob(); });
  stick.addEventListener('pointercancel', () => { dragging = false; resetKnob(); });

  window.addEventListener('resize', () => {
    game.resize();
  });
  window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 100));
})();
