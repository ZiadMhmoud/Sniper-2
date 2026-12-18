// two players through a real server: node net-check.mjs
import assert from 'assert/strict';
import { Client } from '@colyseus/sdk';
import { start } from './server.js';

const server = await start(2599), wait = ms => new Promise(r => setTimeout(r, ms));
const got = [];
const join = async () => new Client('ws://127.0.0.1:2599').joinOrCreate('duel');
const a = await join(), b = await join();
assert.equal(a.roomId, b.roomId, 'both in one room');
for (const type of ['ready', 'move', 'shot', 'left', 'reload', 'new']) b.onMessage(type, m => got.push([type, m]));
a.onMessage('*', () => {});
await wait(200);
a.send('move', { x: 1, y: 0, z: -3, yaw: 0, crouch: true });
a.send('move', { x: 'bad', y: 0, z: 0, yaw: 0 });
a.send('shot', { from: [0, 1, 0], to: [0, 1, 30], part: 'body' });
a.send('shot', { from: [0, 1, 0], to: [0, 1, 30], part: 'head' });      // too soon: rifle still cycling
await wait(300);
const of = type => got.filter(g => g[0] === type);
assert.equal(of('move').length, 1, 'bad move dropped');
assert.equal(of('shot').length, 1, 'rate of fire enforced');
assert.equal(of('shot')[0][1].part, 'body');
const third = await join();
assert.notEqual(third.roomId, a.roomId, 'a room holds two');
await third.leave();
await a.leave();
await wait(300);
assert.equal(of('left').length, 1, 'the other player is told');
console.log('net ok');
await b.leave();
await server.gracefullyShutdown(false);
process.exit(0);
