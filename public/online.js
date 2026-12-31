// Online play. The server is the referee: this file sends moves and shows what comes back.
const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((x) => abc[x % 32]).join('');
const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); } catch { /* private mode */ } };

export const ROOM = /^[A-HJ-NP-Z2-9]{5}$/;
export const player = { get name() { return read('sad-ain-player') ?? ''; }, set name(v) { write('sad-ain-player', v); } };
const myId = () => {
  let id = read('sad-ain-id') ?? sessionStorage.getItem('sad-ain-id');
  if (!id) { id = random(16); write('sad-ain-id', id); sessionStorage.setItem('sad-ain-id', id); }
  return id;
};

export function join({ code = random(5), create = false, group, onView, onStatus }) {
  let ws, tries = 0, left = false, timer = 0;
  const connect = () => {
    const query = new URLSearchParams({ id: myId(), name: player.name, ...(create ? { create: '1', group } : {}) });
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/rooms/${code}?${query}`);
    ws.onmessage = ({ data }) => {
      const view = JSON.parse(data);
      if (view.error) { left = true; onStatus({ error: view.error }); return; }
      tries = 0;
      onStatus({ connected: true });
      onView(view);
    };
    ws.onclose = () => {
      if (left) return;
      onStatus({ connected: false });
      clearTimeout(timer);
      timer = setTimeout(connect, Math.min(8000, 700 * 2 ** tries++));
    };
  };
  connect();
  return {
    code,
    send: (type, data) => { if (ws.readyState === 1) ws.send(JSON.stringify({ type, ...data })); },
    leave: () => { left = true; clearTimeout(timer); ws.close(); },
    // Coming back to the tab reconnects at once instead of waiting for the next try.
    wake: () => { if (!left && ws.readyState > 1) { clearTimeout(timer); tries = 0; connect(); } },
  };
}
