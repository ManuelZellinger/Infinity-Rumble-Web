(function () {
  const pid = localStorage.getItem('ir_pid') || Math.random().toString(36).slice(2, 10).toUpperCase();
  localStorage.setItem('ir_pid', pid);
  document.getElementById('pid').textContent = pid;

  let mode = 'box';
  let buckets = Number(localStorage.getItem('ir_buckets') || 0);
  const setBuckets = (n) => {
    buckets = n;
    localStorage.setItem('ir_buckets', String(n));
    document.getElementById('buckets').textContent = n;
    document.getElementById('statBuckets').textContent = n;
  };
  setBuckets(buckets);

  const nameInput = document.getElementById('name');
  const syncAvatar = () => {
    document.getElementById('avatar').textContent = (nameInput.value || 'R').slice(0, 1).toUpperCase();
  };
  nameInput.addEventListener('input', syncAvatar);
  syncAvatar();

  const modeLabelStat = document.getElementById('statMode');
  document.querySelectorAll('.mode').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      mode = btn.dataset.mode;
      modeLabelStat.textContent = btn.textContent.replace(/[^A-Za-zÄÖÜäöüß]+/g, '').slice(0, 8) || mode;
    });
  });

  const client = new CrossPlayClient();
  const status = document.getElementById('status');
  const connInfo = document.getElementById('connInfo');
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
  document.getElementById('btnConnect').addEventListener('click', () => {
    client.connect(document.getElementById('server').value.trim());
    connInfo.textContent = 'verbindet…';
  });

  const home = document.getElementById('home');
  const gameSec = document.getElementById('game');
  const canvas = document.getElementById('arena');
  const game = new ArenaGame(canvas);

  function showGame() {
    home.classList.add('hidden');
    gameSec.classList.remove('hidden');
    document.getElementById('modeLabel').textContent = mode;
    requestAnimationFrame(() => {
      game.start(mode);
      if (client.connected) client.join(mode);
    });
  }
  function showHome() {
    game.stop();
    gameSec.classList.add('hidden');
    home.classList.remove('hidden');
  }
  game.onEnd = () => {
    setBuckets(buckets + 5);
    setTimeout(showHome, 500);
  };

  document.getElementById('btnPlay').addEventListener('click', showGame);
  document.getElementById('btnExit').addEventListener('click', showHome);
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
