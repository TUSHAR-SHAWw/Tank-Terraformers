// run while the server is up: node test.js
const WebSocket = require('ws');
const seen = [], open = () => new Promise(r => { const w = new WebSocket('ws://localhost:8080'); w.on('open', () => r(w)); w.on('message', d => seen.push(JSON.parse(d).t)); });
const wait = () => new Promise(r => setTimeout(r, 200));
(async () => {
  const p = [await open(), await open(), await open(), await open()];
  p.forEach(w => w.send(JSON.stringify({ t: 'queue', size: 4 }))); await wait();
  p[0].send('{"t":"shot"}'); p[0].send('{"t":"result"}'); await wait();
  p[1].close(); await wait();
  const ok = ['start', 'turn', 'shot', 'result', 'bot'].every(t => seen.includes(t));
  console.log(ok ? 'PASS' : 'FAIL ' + seen); process.exit(ok ? 0 : 1);
})();
