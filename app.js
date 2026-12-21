/* global ArenaGame, CrossPlayClient, SpatialAudio */
(function () {
  const home = document.getElementById('home');
  const gameEl = document.getElementById('game');
  const canvas = document.getElementById('arena');
  const nameInput = document.getElementById('name');
  const modeLabel = document.getElementById('modeLabel');
  const status = document.getElementById('status');
  const connInfo = document.getElementById('connInfo');

  let mode = 'box';
  const pid = 'web-' + Math.random().toString(36).slice(2, 10);
  const buckets = 0;

  const sfx = new SpatialAudio();
  const SFX = {
    click: 'Audio/Mono/01_ui_neon_glass_click_mono_source_48k_24bit.wav',
    whoosh: 'Audio/Mono/02_menu_open_whoosh_mono_source_48k_24bit.wav',
    blaster: 'Audio/Mono/04_energy_blaster_shot_mono_source_48k_24bit.wav',
    punch: 'Audio/Mono/05_boxing_glove_punch_neon_spark_mono_source_48k_24bit.wav',
    burst: 'Audio/Mono/08_ball_burst_cartoon_energy_mono_source_48k_24bit.wav',
    victory: 'Audio/Mono/11_victory_triumphant_synth_stinger_mono_source_48k_24bit.wav',
    defeat: 'Audio/Mono/12_defeat_soft_descending_tone_mono_source_48k_24bit.wav',
  };

  async function ensureAudio() {
    try {
      await sfx.init();
      for (const [k, url] of Object.entries(SFX)) {
        if (!sfx.buffers.has(k)) await sfx.load(k, url);
      }
    } catch (e) {
      console.warn('audio', e);
    }
  }

  function playSfx(name, xMM, zMM) {
    try { sfx.playMM(name, xMM || 0, zMM || 0); } catch (_) {}
  }

  const game = new ArenaGame(canvas);
  game.onEnd = (won) => {
    playSfx(won ? 'victory' : 'defeat');
    setTimeout(showHome, 800);
  };
  // Hook action sounds inside game if available
  const _action = game.action.bind(game);
  game.action = function () {
    _action();
    if (mode === 'box') playSfx('punch', 0, -200);
    else playSfx('blaster', 50, -350);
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

  const client = new CrossPlayClient();
  client.onStatus = (s, detail) => {
    if (s === 'open') {
      status.textContent = 'Online';
      connInfo.textContent = 'verbunden';
      client.hello(pid, nameInput.value || 'WebPlayer', buckets);
    } else if (s === 'close') {
      status.textContent = 'Lokal';
      connInfo.textContent = 'offline';
    } else if (s === 'error') {
      connInfo.textContent = detail || 'Fehler';
      status.textContent = 'Lokal';
    }
  };

  document.getElementById('btnConnect').addEventListener('click', async () => {
    await ensureAudio();
    playSfx('whoosh');
    client.connect(document.getElementById('server').value.trim());
  });

  function showGame() {
    ensureAudio().then(() => playSfx('whoosh'));
    home.classList.add('hidden');
    gameEl.classList.remove('hidden');
    game.start(mode);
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
  document.getElementById('btnAction').addEventListener('click', () => {
    game.action();
    if (client.connected) client.input(game.turn, game.throttle, mode === 'box' ? 'shove' : 'fire');
  });

  const stick = document.getElementById('stick');
  const knob = document.getElementById('knob');
  let dragging = false;
  function setKnob(dx, dy) {
    const max = 32;
    const len = Math.hypot(dx, dy) || 1;
    const c = Math.min(1, max / len);
    const x = dx * c, y = dy * c;
    knob.style.transform = `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`;
    game.setInput(x / max, -y / max);
    if (client.connected) client.input(x / max, -y / max, 'none');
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
  window.addEventListener('resize', () => game.resize());
})();
