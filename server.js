// سيرفر 1 ضد 1 بـ Colyseus: غرفة لاعبين، بينقل الحركة والضرب بينهم
import { Server, Room } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { pathToFileURL } from 'url';

const number = v => Number.isFinite(v) && Math.abs(v) < 500;
const point = v => Array.isArray(v) && v.length === 3 && v.every(number);
const RELOAD = 2400;                 // the rifle's cooldown is 2.5 s

// shortcut: players are trusted for where they stand and what they hit; move hit tests here before playing with strangers
class Duel extends Room {
  maxClients = 2;
  maxMessagesPerSecond = 60;

  onCreate() {
    const last = new Map();
    const pass = (from, type, data) => this.clients.forEach(c => c !== from && c.send(type, data));
    this.onMessage('move', (client, m) => {
      if (m && [m.x, m.y, m.z, m.yaw].every(number)) pass(client, 'move', { x: m.x, y: m.y, z: m.z, yaw: m.yaw, crouch: !!m.crouch });
    });
    this.onMessage('shot', (client, m) => {
      if (!m || !point(m.from) || !point(m.to) || ![null, 'head', 'body'].includes(m.part)) return;
      if (Date.now() - (last.get(client) ?? 0) < RELOAD) return;
      last.set(client, Date.now());
      pass(client, 'shot', { from: m.from, to: m.to, part: m.part });
    });
    this.onMessage('reload', client => pass(client, 'reload'));
    this.onMessage('new', client => pass(client, 'new'));
    this.onMessage('taunt', (client, m) => pass(client, 'taunt', { i: Number.isInteger(m?.i) ? m.i & 3 : 0 }));
  }
  onJoin() { if (this.clients.length === 2) this.broadcast('ready'); }
  onLeave() { this.broadcast('left'); }
}

export async function start(port) {
  const server = new Server({ transport: new WebSocketTransport(), greet: false });
  server.define('duel', Duel);
  await server.listen(port);
  return server;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await start(Number(process.env.PORT) || 2567);
  console.log('duel server ready on port', Number(process.env.PORT) || 2567);
}
