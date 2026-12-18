// الخصم: يختار ساتر يخبيه منك ويشوفك منه، يطل ويضرب، يهرب لو اتكشف، وساعات يخدعك
// كل الإحداثيات على السطح الأول؛ اللعبة بتعكسها على سطحه (+z ناحيتك)
const LANE = -4.7;                       // ممر فاضي ورا كل السواتر
const BRIDGE_WAY = [[-5, -1], [-9.5, -1], [-15.9, -1], [-15.9, 3]];
export const SPOTS = [
  { hide: [-2.5, -1.75], peek: [-2.5, -1.75], crouch: true,  path: [] },
  { hide: [-6, .5],     peek: [-4.5, .5],   crouch: false, path: [] },
  { hide: [2.8, -4],    peek: [1.2, -4],  crouch: false, path: [] },
  { hide: [-3.5, 1.1],  peek: [-3.5, 1.1],  crouch: true,  path: [[-4.7, .4]] },
  { hide: [-1.4, 5.55], peek: [-1.4, 5.55], crouch: true,  path: [[.5, .5], [-1.4, 1.2]] },   // ورا السور القدامي
  // سطح العمارة اللي جنبه (عبر الكوبري): ورا سورها القدامي
  { hide: [-17, 4.25],  peek: [-17, 4.25],  crouch: true,  path: BRIDGE_WAY },
  { hide: [-19.3, 4.25], peek: [-19.3, 4.25], crouch: true, path: BRIDGE_WAY },
];
const between = (a, b) => a + Math.random() * (b - a);

export function makeBot() {
  // skill: 1 normal, higher reacts faster. rate(spot): how good a spot is right now (given by the game)
  const bot = { spot: 0, state: 'hide', wait: 4, route: [], skill: 1, rate: null, alert: 0, recent: [] };
  const go = next => {
    const from = SPOTS[bot.spot], to = SPOTS[next];
    // back to the hiding point, out to the lane, along it, and in
    bot.route = [from.hide, ...[...from.path].reverse(), [(from.path[0] ?? from.hide)[0], LANE],
      [(to.path[0] ?? to.hide)[0], LANE], ...to.path, to.hide];
    bot.recent = [bot.spot, ...bot.recent].slice(0, 2);         // remembered, so it does not shuttle between the same two spots
    bot.spot = next; bot.state = 'move';
  };
  // best rated spot, with some luck so it cannot be predicted
  const relocate = () => {
    const options = SPOTS.map((spot, i) => ({ i, score: (bot.rate?.(spot) ?? 0) + Math.random() * 1.8 + (spot.path === BRIDGE_WAY ? 1.2 : 0) - (bot.recent.includes(i) ? 1.6 : 0) })).filter(o => o.i !== bot.spot);
    go(options.sort((a, b) => b.score - a.score)[0].i);
  };
  const duck = seconds => { bot.state = 'hide'; bot.wait = seconds; };
  // wounded: always run. a near miss: get down, and maybe move
  bot.scare = wounded => {
    if (bot.state === 'move') return;
    bot.alert = 1;                                     // a shot close to it: it peeks faster for a while
    if (wounded || Math.random() < .5) relocate();
    else duck(between(1, 2.5));
  };
  bot.reset = () => Object.assign(bot, { state: 'hide', wait: between(2, 4), route: [], alert: 0, recent: [] });

  // pos: position on the first roof. world: sees() = clear line to the player,
  // watched() = the player's scope is on the bot, shoot() = fire once
  bot.think = (dt, pos, world) => {
    const spot = SPOTS[bot.spot];
    bot.alert = Math.max(0, bot.alert - dt / 12);
    // a second shot right behind the first, if you are still in sight
    if (bot.queued && (bot.queued -= dt) <= 0) { bot.queued = 0; if (world.sees()) world.shoot(); }
    // shot cover or a good spot gone bad: do not sit in the open waiting to be found
    if (bot.state === 'hide' && bot.hidden && (bot.check = (bot.check ?? 0) - dt) <= 0) {
      bot.check = .6;
      if (!bot.hidden(spot)) { bot.check = 6; return relocate(), { x: 0, z: 0, run: false, crouch: false }; }   // not again for a while: some spots are never hidden
    }
    let target = bot.state === 'aim' ? spot.peek : spot.hide;
    if (bot.state === 'move') {
      target = bot.route[0];
      if (Math.hypot(target[0] - pos.x, target[1] - pos.z) < .2) bot.route.shift();
      if (!bot.route.length) { duck(between(.8, 2) / bot.skill); target = spot.hide; }
      else target = bot.route[0];
    } else if (bot.state === 'hide') {
      if ((bot.wait -= dt) <= 0) {
        bot.state = 'aim';
        bot.wait = between(1.2, 2.2) / bot.skill;
        bot.fake = Math.random() < .2 ? between(.5, .8) : 0;     // a quick look, no shot
        bot.patience = 4;
      }
    } else {                                 // aim: the delay is the player's chance to shoot first
      if (world.watched?.() && Math.random() < .35 * bot.skill * dt) { duck(between(.8, 1.8)); if (Math.random() < .6) relocate(); }   // spotted: duck, then come back from somewhere else
      else if (bot.fake && (bot.fake -= dt) <= 0) duck(between(.6, 1.4));
      else {
        if (world.sees()) bot.wait -= dt * (1 + .7 * bot.alert + (world.moving?.() ? .3 : 0));   // alert or an exposed mover: it takes the shot sooner
        if (bot.wait <= 0) {
          world.shoot();
          if (Math.random() < .3 * bot.skill) bot.queued = .28;
          duck(between(1.2, 2.6) / bot.skill);
          if (Math.random() < .55) relocate();
        } else if ((bot.patience -= dt) <= 0) relocate();         // cannot see you from here
      }
    }
    const dx = target[0] - pos.x, dz = target[1] - pos.z, far = Math.hypot(dx, dz) > .12;
    return {
      x: far ? dx : 0, z: far ? dz : 0, run: bot.state === 'move',
      crouch: spot.crouch && bot.state === 'hide',
    };
  };
  return bot;
}
