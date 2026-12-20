/** Shared protocol with Swift & Android (CROSSPLAY.md). */
export function encode(type, payload) {
  return JSON.stringify({ type, payload });
}

export function decode(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}

export class CrossPlayClient {
  constructor() {
    this.ws = null;
    this.connected = false;
    this.seq = 0;
    this.onMessage = null;
    this.onStatus = null;
  }

  connect(url) {
    this.disconnect();
    try {
      this.ws = new WebSocket(url);
    } catch (e) {
      this.onStatus?.('error', String(e));
      return;
    }
    this.ws.onopen = () => {
      this.connected = true;
      this.onStatus?.('open');
    };
    this.ws.onclose = () => {
      this.connected = false;
      this.onStatus?.('close');
    };
    this.ws.onerror = () => this.onStatus?.('error', 'WebSocket error');
    this.ws.onmessage = (ev) => {
      const msg = decode(ev.data);
      if (msg) this.onMessage?.(msg);
    };
  }

  disconnect() {
    try { this.ws?.close(); } catch {}
    this.ws = null;
    this.connected = false;
  }

  send(type, payload) {
    if (!this.ws || this.ws.readyState !== 1) return;
    this.ws.send(encode(type, payload));
  }

  hello(playerId, name, buckets) {
    this.send('hello', {
      platform: 'web',
      playerId,
      name,
      buckets,
      version: '1.0',
    });
  }

  join(mode, lobby = 'onlineOnly', teamCount = 2, perTeam = 3) {
    this.send('join', { mode, lobby, teamCount, perTeam });
  }

  input(turn, throttle, action = 'none') {
    this.seq += 1;
    this.send('input', { turn, throttle, action, seq: this.seq });
  }
}

// Also attach to window for non-module script tags
window.CrossPlayClient = CrossPlayClient;
