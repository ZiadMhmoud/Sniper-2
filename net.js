// الاتصال بسيرفر Colyseus. بيتحمل بس لما تفتح اللعبة بـ ?online
import { Client } from '@colyseus/sdk';

export async function connect(url, handlers) {
  const room = await new Client(url).joinOrCreate('duel');
  for (const [type, handle] of Object.entries(handlers)) room.onMessage(type, handle);
  room.onLeave(() => handlers.closed());
  return room;
}
