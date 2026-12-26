'use strict';
const http = require('http');
const { WebSocketServer } = require('ws');
const TURN_MS = +process.env.TURN_MS || 30000, SETTLE_MS = 45000;
const rooms = new Map(), queues = { 2: [], 4: [] };

const web = http.createServer((q, r) => r.end('ok'));
const wss = new WebSocketServer({ server: web, maxPayload: 2 * 1024 * 1024 });
const send = (ws, m) => ws && ws.readyState === 1 && ws.send(JSON.stringify(m));
const all = (room, m, not) => room.seats.forEach(s => s.ws !== not && send(s.ws, m));
const list = room => room.seats.map((s, i) => ({ seat: i, team: i % 2, name: s.name, bot: !s.ws }));
const driver = room => room.seats.findIndex(s => s.ws);   // this player's game runs the bots

function code() {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c;
  do c = Array.from({ length: 5 }, () => A[Math.random() * A.length | 0]).join(''); while (rooms.has(c));
  return c;
}
function makeRoom(size) {
  const room = { code: code(), size, seats: [], started: false, turn: 0, shot: false, timer: null };
  rooms.set(room.code, room); return room;
}
function join(ws, room, name) {
  ws.room = room; ws.seat = room.seats.push({ ws, name: String(name || 'Player').slice(0, 12) }) - 1;
  send(ws, { t: 'joined', code: room.code, seat: ws.seat, size: room.size });
  all(room, { t: 'players', players: list(room) });
  if (room.seats.length === room.size) {
    room.started = true;
    all(room, { t: 'start', seed: Math.random() * 1e9 | 0, players: list(room), turnMs: TURN_MS });
    beginTurn(room);
  }
}
function beginTurn(room) {
  clearTimeout(room.timer); room.shot = false;
  const bot = !room.seats[room.turn].ws;
  all(room, { t: 'turn', seat: room.turn, bot, driver: driver(room), ms: TURN_MS });
  room.timer = setTimeout(() => { all(room, { t: 'timeout', seat: room.turn }); next(room); }, TURN_MS);
}
function next(room) { room.turn = (room.turn + 1) % room.size; beginTurn(room); }   // seats alternate teams
function leave(ws) {
  for (const k in queues) queues[k] = queues[k].filter(p => p.ws !== ws);
  const room = ws.room; if (!room) return; ws.room = null;
  if (!room.started) {
    room.seats.splice(ws.seat, 1); room.seats.forEach((s, i) => { s.ws.seat = i; send(s.ws, { t: 'joined', code: room.code, seat: i, size: room.size }); });
    all(room, { t: 'players', players: list(room) });
  } else {
    room.seats[ws.seat].ws = null;   // bot takes over
    all(room, { t: 'bot', seat: ws.seat, driver: driver(room) });
  }
  if (driver(room) < 0) { clearTimeout(room.timer); rooms.delete(room.code); }
  else if (room.started && !room.shot) beginTurn(room);
}
wss.on('connection', ws => {
  ws.alive = true; ws.on('pong', () => ws.alive = true); ws.on('error', () => {});
  ws.on('close', () => leave(ws));
  ws.on('message', raw => {
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;
    const room = ws.room, size = m.size === 4 ? 4 : 2;
    if (m.t === 'leave') return leave(ws);
    if (!room) {
      if (queues[2].concat(queues[4]).some(p => p.ws === ws)) return;
      if (m.t === 'create') join(ws, makeRoom(size), m.name);
      else if (m.t === 'join') {
        const r = rooms.get(String(m.code || '').toUpperCase());
        if (!r || r.started) send(ws, { t: 'error', msg: 'Room not found or already started' }); else join(ws, r, m.name);
      } else if (m.t === 'queue') {
        const q = queues[size]; q.push({ ws, name: m.name }); send(ws, { t: 'queued', size });
        if (q.length >= size) { const r = makeRoom(size); q.splice(0, size).forEach(p => join(p.ws, r, p.name)); }
      }
      return;
    }
    if (!room.started) return;
    const mine = ws.seat === room.turn || (!room.seats[room.turn].ws && ws.seat === driver(room));
    if (m.t === 'aim' && mine) all(room, m, ws);
    else if (m.t === 'shot' && mine && !room.shot) {
      room.shot = true; clearTimeout(room.timer); all(room, m, ws);
      room.timer = setTimeout(() => next(room), SETTLE_MS);
    } else if (m.t === 'result' && mine && room.shot) { all(room, m, ws); next(room); }
  });
});
setInterval(() => wss.clients.forEach(ws => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 15000);
web.listen(process.env.PORT || 8080);
