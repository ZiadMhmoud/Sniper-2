import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/600.css';
import '@fontsource/ibm-plex-sans-arabic/700.css';
import '@fontsource/noto-kufi-arabic/800.css';
import './menu.css';
import { mountScene } from './menu-scene.js';
import { CHARS, OUTFITS, GUNS, STAT_LABELS, START } from './menu-data.js';

const $ = (id) => document.getElementById(id);
const XP_PER_LEVEL = 100;
const KEY = 'sniper.session';

mountScene($('scene'));

// The 844x390 stage scales to the window, like most landscape mobile games.
const fit = () => document.documentElement.style.setProperty('--s', Math.min(innerWidth / 844, innerHeight / 390));
addEventListener('resize', fit);
fit();

// ---- session. shortcut: browser-only stub, no server yet and no password check; swap for real auth (JWT) when the API exists.
let me = null; // the signed-in session; mutate then save()
const withDefaults = (s) => ({ ...structuredClone(START), ...s });
const getSession = () => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null'); return s && withDefaults(s); } catch { return null; } };
const save = () => localStorage.setItem(KEY, JSON.stringify(me));
const saveSession = (name) => { me = withDefaults({ name, level: 1, xp: 0, coins: 0 }); save(); return me; };

function validate(user, pass) {
  if (!/^[\p{L}\p{N}_-]{3,16}$/u.test(user)) return 'اسم المستخدم من 3 لـ16 حرف أو رقم';
  if (pass.length < 6) return 'كلمة السر لازم تكون 6 حروف على الأقل';
  return '';
}

// ---- screens
function show(id) {
  document.querySelectorAll('.screen').forEach((el) => el.classList.toggle('active', el.id === id));
  document.body.className = 'on-' + id;
}
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('on');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('on'), 1800);
}
const showCoins = () => document.querySelectorAll('.coinval').forEach((el) => (el.textContent = me.coins));
function enterHome(s) {
  me = s;
  $('name').textContent = s.name;
  $('lvl').textContent = 'المستوى ' + s.level;
  showCoins();
  $('xpfill').style.width = (s.xp / XP_PER_LEVEL) * 100 + '%';
  $('xptext').textContent = `${s.xp}/${XP_PER_LEVEL} XP`;
  show('home');
}

// ---- splash: bar fills while fonts and the hero image load (at least ~1.2s so it does not flash)
const heroReady = new Promise((res) => { const i = new Image(); i.onload = i.onerror = res; i.src = new URL('./sniper-design.png', import.meta.url).href; });
const ready = Promise.all([document.fonts.ready, heroReady]).then(() => true);
let done = false, p = 0;
ready.then(() => (done = true));
const timer = setInterval(() => {
  p = Math.min(done ? 100 : 90, p + 3 + Math.random() * 5);
  $('load').style.width = p + '%';
  if (p >= 100) { clearInterval(timer); $('tap').hidden = false; $('tap').focus(); }
}, 80);
const proceed = () => { if ($('tap').hidden) return; const s = getSession(); s ? enterHome(s) : show('login'); };
$('tap').onclick = proceed;
addEventListener('keydown', (e) => { if (e.key === 'Enter' && $('splash').classList.contains('active')) proceed(); });

// ---- login
let mode = 'login';
document.querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
  mode = b.dataset.mode;
  document.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b));
  $('submit').textContent = mode === 'login' ? 'دخول' : 'إنشاء الحساب';
  $('err').textContent = '';
}));
$('form').onsubmit = (e) => {
  e.preventDefault();
  const user = $('user').value.trim();
  const err = validate(user, $('pass').value);
  $('err').textContent = err;
  if (!err) enterHome(saveSession(user));
};

// ---- home
document.querySelectorAll('[data-soon]').forEach((b) => (b.onclick = () => toast('قريباً')));
$('gear').onclick = (e) => { e.stopPropagation(); $('dd').hidden = !$('dd').hidden; };
addEventListener('click', () => ($('dd').hidden = true));
$('logout').onclick = () => { localStorage.removeItem(KEY); $('pass').value = ''; show('login'); };

const difficulty = $('botDifficulty');
const syncDifficulty = () => { $('play').href = `./index.html?difficulty=${encodeURIComponent(difficulty.value)}`; };
syncDifficulty();
difficulty.addEventListener('change', syncDifficulty);

// ---- character / outfit / weapon screens
document.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => { showCoins(); open(b.dataset.go); }));
document.querySelectorAll('[data-back]').forEach((b) => (b.onclick = () => show('home')));

const owns = (kind, i) => me.owned[kind].includes(i);
function act(kind, list, i, after) {
  const item = list[i];
  if (!owns(kind, i)) {
    if (me.coins < item.price) return toast('عملات مش كفاية');
    me.coins -= item.price;
    me.owned[kind].push(i);
    showCoins();
  }
  me.loadout[kind] = i;
  save();
  after();
}
const status = (kind, i, price) => (me.loadout[kind] === i ? 'مجهّز' : owns(kind, i) ? 'ملكك' : price + ' عملة');
const label = (kind, i, price) => (me.loadout[kind] === i ? 'مجهّز' : owns(kind, i) ? 'تجهيز' : `شراء بـ ${price} عملة`);

let tab = 'char';
const pick = { char: 0, outfit: 0, weapon: 0 }; // highlighted card, not necessarily equipped
const LISTS = { char: CHARS, outfit: OUTFITS };

function renderChar() {
  const list = LISTS[tab];
  document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
  $('cgrid').replaceChildren(...list.map((x, i) => {
    const b = document.createElement('button');
    b.className = 'card' + (i === pick[tab] ? ' sel' : '');
    b.innerHTML = `<i style="background:${x.c}"></i><b>${x.name}</b><small>${status(tab, i, x.price)}</small>`;
    b.onclick = () => { pick[tab] = i; renderChar(); };
    return b;
  }));
  const i = pick[tab];
  $('cact').textContent = label(tab, i, list[i].price);
  $('cact').disabled = me.loadout[tab] === i;
  $('cact').onclick = () => act(tab, list, i, renderChar);
}
document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { tab = b.dataset.tab; pick[tab] = me.loadout[tab]; renderChar(); }));

function renderWeapon() {
  const i = pick.weapon, g = GUNS[i];
  $('glist').replaceChildren(...GUNS.map((x, j) => {
    const b = document.createElement('button');
    b.className = 'gun' + (j === i ? ' sel' : '');
    b.innerHTML = `<b>${x.name}</b><small>${status('weapon', j, x.price)}</small>`;
    b.onclick = () => { pick.weapon = j; renderWeapon(); };
    return b;
  }));
  const img = $('gimg');
  img.className = 'gunimg' + (g.img ? ' svd' : '');
  img.textContent = g.img ? '' : 'صورة السلاح';
  $('gstats').innerHTML = g.v.map((v, k) => `<div><span>${STAT_LABELS[k]}</span><div class="bar"><i style="width:${v}%"></i></div><b>${v}</b></div>`).join('');
  $('gact').textContent = label('weapon', i, g.price);
  $('gact').disabled = me.loadout.weapon === i;
  $('gact').onclick = () => act('weapon', GUNS, i, renderWeapon);
}

function open(id) {
  if (id === 'char') { pick[tab] = me.loadout[tab]; renderChar(); }
  else { pick.weapon = me.loadout.weapon; renderWeapon(); }
  show(id);
}
