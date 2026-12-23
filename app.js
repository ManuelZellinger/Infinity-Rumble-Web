/* global ArenaGame, SpatialAudio */
(function () {
  const home = document.getElementById('home');
  const gameEl = document.getElementById('game');
  const canvas = document.getElementById('arena');
  const modeLabel = document.getElementById('modeLabel');
  const teamLabel = document.getElementById('teamLabel');
  const countdownEl = document.getElementById('countdown');

  let mode = 'box';
  let teamSize = 3;
  let camMode = 'chase'; // chase | fp
  let keys = { l: 0, r: 0, u: 0, d: 0 };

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
    setTimeout(showHome, 1000);
  };
  const _action = game.action.bind(game);
  game.action = function () {
    if (game.frozen) return;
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

  document.querySelectorAll('.team-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ensureAudio();
      playSfx('click');
      teamSize = parseInt(btn.dataset.size, 10) || 3;
      document.querySelectorAll('.team-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      teamLabel.textContent = teamSize + ' vs ' + teamSize;
    });
  });

  document.querySelectorAll('.cam-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await ensureAudio();
      playSfx('click');
      camMode = btn.dataset.cam || 'chase';
      document.querySelectorAll('.cam-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
    });
  });

  function applyKeyboardInput() {
    const turn = (keys.r ? 1 : 0) + (keys.l ? -1 : 0);
    const throttle = (keys.u ? 1 : 0) + (keys.d ? -0.35 : 0);
    // stick may override; merge lightly if no stick drag
    if (!dragging) game.setInput(turn, Math.max(0, Math.min(1, throttle)));
  }

  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'a'].includes(k) || k === 'arrowleft') { keys.l = 1; e.preventDefault(); }
    if (['arrowright', 'd'].includes(k) || k === 'arrowright') { keys.r = 1; e.preventDefault(); }
    if (['arrowup', 'w'].includes(k) || k === 'arrowup') { keys.u = 1; e.preventDefault(); }
    if (['arrowdown', 's'].includes(k) || k === 'arrowdown') { keys.d = 1; e.preventDefault(); }
    if (k === ' ' || k === 'enter' || k === 'e') {
      e.preventDefault();
      if (!gameEl.classList.contains('hidden')) game.action();
    }
    applyKeyboardInput();
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.toLowerCase();
    if (['arrowleft', 'a'].includes(k) || k === 'arrowleft') keys.l = 0;
    if (['arrowright', 'd'].includes(k) || k === 'arrowright') keys.r = 0;
    if (['arrowup', 'w'].includes(k) || k === 'arrowup') keys.u = 0;
    if (['arrowdown', 's'].includes(k) || k === 'arrowdown') keys.d = 0;
    applyKeyboardInput();
  });

  function runCountdown(done) {
    const steps = ['3', '2', '1', 'LOS!'];
    let i = 0;
    countdownEl.classList.remove('hidden');
    countdownEl.textContent = steps[0];
    game.frozen = true;
    const id = setInterval(() => {
      i++;
      if (i >= steps.length) {
        clearInterval(id);
        countdownEl.classList.add('hidden');
        game.frozen = false;
        done();
        return;
      }
      countdownEl.textContent = steps[i];
    }, 700);
  }

  function showGame() {
    ensureAudio().then(() => playSfx('whoosh'));
    home.classList.add('hidden');
    gameEl.classList.remove('hidden');
    teamLabel.textContent = teamSize + ' vs ' + teamSize;
    modeLabel.textContent = mode === 'box' ? 'Box' : mode === 'block' ? 'Schießen' : 'Farbe';
    game.start(mode, { teamSize, camMode });
    game.resize();
    runCountdown(() => {});
  }
  function showHome() {
    game.stop();
    gameEl.classList.add('hidden');
    countdownEl.classList.add('hidden');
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
    const max = 40;
    const len = Math.hypot(dx, dy) || 1;
    const c = Math.min(1, max / len);
    const x = dx * c, y = dy * c;
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    game.setInput(x / max, Math.max(0, -y / max));
  }
  function resetKnob() {
    knob.style.transform = 'translate(-50%, -50%)';
    applyKeyboardInput();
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

  window.addEventListener('resize', () => game.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => game.resize(), 150));
})();
