// شكل سواتر السطح: خامات مرسومة وتفاصيل. الشكل بس؛ التصادم من صناديق map.js
import * as THREE from 'three';
import { bake } from './bake.js';

// roughness variation from three.js' brick set (public/assets/three-textures): breaks up the uniform sheen
const rough = new THREE.TextureLoader().load('assets/three-textures/brick_roughness.jpg');
rough.wrapS = rough.wrapT = THREE.RepeatWrapping;
const random = (a, b) => a + Math.random() * (b - a);
function texture(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map: t, roughnessMap: rough, roughness: .95, metalness: 0 });
}
const grain = (g, size, n) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#ffffff12' : '#00000018'; g.fillRect(random(0, size), random(0, size), random(1, 4), random(1, 3)); } };
const bricks = (g, x0, y0, w, h) => {
  g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  g.fillStyle = '#b9a58c'; g.fillRect(x0, y0, w, h);
  for (let row = 0; row * 16 < h; row++) for (let x = -(row % 2) * 20; x < w; x += 40) {
    g.fillStyle = `hsl(${random(10, 18)} ${random(46, 60)}% ${random(30, 44)}%)`;
    g.fillRect(x0 + x + 2, y0 + row * 16 + 2, 37, 13);
  }
  g.restore();
};
// old plaster: blotches, rain streaks, and patches where it fell and the brick shows
const plaster = color => texture(512, (g, s) => {
  g.fillStyle = color; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 60; i++) { g.fillStyle = i % 2 ? '#ffffff0d' : '#5a40280f'; g.beginPath(); g.ellipse(random(0, s), random(0, s), random(20, 70), random(10, 40), random(0, 3), 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { g.fillStyle = '#4a352414'; g.fillRect(random(0, s), 0, random(3, 12), random(40, 220)); }
  for (const [x, y] of [[60, 330], [380, 120]]) {
    g.save(); g.beginPath();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 7; g.lineTo(x + Math.cos(a) * random(25, 60), y + Math.sin(a) * random(18, 42)); }
    g.clip(); bricks(g, x - 70, y - 50, 140, 100); g.restore();
  }
  grain(g, s, 5000);
});
const brickWall = texture(512, (g, s) => { bricks(g, 0, 0, s, s); grain(g, s, 4000); g.fillStyle = '#d9cbb033'; for (let i = 0; i < 14; i++) g.fillRect(random(0, s), random(0, s), random(20, 80), random(6, 20)); });
const concrete = texture(256, (g, s) => { g.fillStyle = '#a89f91'; g.fillRect(0, 0, s, s); grain(g, s, 3500); });
// 2 m of cement roof tiles
const tiles = texture(512, (g, s) => {
  g.fillStyle = '#8f7d63'; g.fillRect(0, 0, s, s);
  for (let x = 0; x < 5; x++) for (let y = 0; y < 5; y++) {
    g.fillStyle = `hsl(${random(32, 37)} ${random(30, 38)}% ${random(56, 63)}%)`;
    g.fillRect(x * s / 5 + 2, y * s / 5 + 2, s / 5 - 4, s / 5 - 4);
  }
  for (let i = 0; i < 24; i++) { g.fillStyle = '#4a3a2812'; g.beginPath(); g.ellipse(random(0, s), random(0, s), random(10, 60), random(8, 40), random(0, 3), 0, 7); g.fill(); }
  grain(g, s, 5000);
});
const plastic = color => texture(256, (g, s) => {
  g.fillStyle = color; g.fillRect(0, 0, s, s);
  const dust = g.createLinearGradient(0, 0, 0, s); dust.addColorStop(0, '#d8c6a044'); dust.addColorStop(.25, '#d8c6a000'); dust.addColorStop(.75, '#00000000'); dust.addColorStop(1, '#00000055');
  g.fillStyle = dust; g.fillRect(0, 0, s, s);
  for (let i = 0; i < 40; i++) { g.fillStyle = '#e6d6b01a'; g.fillRect(random(0, s), 0, random(1, 3), random(20, 130)); }
});
const flat = color => new THREE.MeshLambertMaterial({ color });
const metal = flat(0x2c2c2e), wood = flat(0x2f6b52), woodDark = flat(0x24503e), brass = flat(0xd7b24a), grey = flat(0xb9bcbb), cream = flat(0xe8dfc8);

// stretch the box UVs so one texture tile covers `tile` metres on every face
function skin(mesh, material, tile) {
  const { width: w, height: h, depth: d } = mesh.geometry.parameters, uv = mesh.geometry.attributes.uv;
  [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].forEach(([u, v], face) => {
    for (let i = face * 4; i < face * 4 + 4; i++) uv.setXY(i, uv.getX(i) * u / tile, uv.getY(i) * v / tile);
  });
  mesh.material = material;
}
const unit = new THREE.BoxGeometry(1, 1, 1);
function box(parent, x, y, z, w, h, d, material) {           // y = bottom
  const m = new THREE.Mesh(unit, material);
  m.position.set(x, y + h / 2, z); m.scale.set(w, h, d); parent.add(m);
  return m;
}
function ring(parent, x, y, z, r, thick, material) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, thick, 6, 28), material);
  m.position.set(x, y, z); m.rotation.x = Math.PI / 2; parent.add(m);
}
function tube(parent, x, y, z, r, h, material) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 24), material);
  m.position.set(x, y + h / 2, z); parent.add(m);
}

const sides = { wall: brickWall, room: plaster('#cdb08a'), stairs: plaster('#cdb08a'), store: plaster('#c2ab85'), parapet: plaster('#c4a57c') };
const tankSkin = {};

// `mesh` is the collision box itself: it gets the skin, and bullet marks land on what is seen
export function dress(scene, mesh, look, c, x, z, flip = 1) {
  const extra = new THREE.Group();
  const { width: w, height: h, depth: d } = mesh.geometry.parameters;
  const lid = (y, t, over = .004) => box(extra, x ?? mesh.position.x, y, z ?? mesh.position.z, w + over, t, d + over, concrete);
  if (look === 'deck') skin(mesh, tiles, 2);
  else if (look === 'tank') {
    // a round tank is what bullets hit, so the box becomes a cylinder
    const r = Math.min(w, d) / 2;
    mesh.geometry = new THREE.CylinderGeometry(r, r, h, 28);
    mesh.material = tankSkin[c.color] ??= plastic('#' + new THREE.Color(c.color).getHexString());
    tube(extra, x, 0, z, r * 1.015, .28, concrete);                             // plinth
    for (const k of [.2, .42, .64, .86]) ring(extra, x, h * k, z, r, .035, mesh.material);
    ring(extra, x, h, z, r * .93, .06, mesh.material);
    tube(extra, x, h, z, r * .32, .09, mesh.material);                          // screw lid
    for (let i = 0; i < 8; i++) box(extra, x + Math.cos(i * .785) * r * .3, h + .09, z + Math.sin(i * .785) * r * .3, .05, .025, .05, metal);
    const front = z - flip * (r + .03);
    tube(extra, x + r * .25, .28, front + flip * .02, .035, .45, grey);          // outlet pipe and valve
    box(extra, x + r * .25, .68, front, .14, .035, .035, brass);
  } else {
    skin(mesh, sides[look], look === 'wall' || look === 'parapet' ? 2.2 : 3);
    if (look === 'parapet' || look === 'wall') lid(mesh.position.y + h / 2 - .07, .074);
    else if (look !== 'room') {
      lid(h - .02, .12, .2);                                                      // roof slab
      const face = z + flip * d / 2;                                              // the side towards the other roof
      const on = (u, y, wide, high, depth, material) => box(extra, x + u, y, face + flip * (depth / 2 - .012), wide, high, depth, material);
      if (look === 'stairs') {
        on(-.35, 0, 1.12, 2.08, .014, cream);                                     // frame
        on(-.35, 0, 1, 2, .018, wood);
        for (const y of [.2, 1.12]) on(-.35, y, .7, .68, .022, woodDark);
        on(0, 1.0, .06, .14, .03, brass);
        on(.85, 1.35, .62, .52, .02, cream); on(.85, 1.39, .52, .44, .024, metal);   // window with bars
        for (const u of [-.14, 0, .14]) on(.85 + u, 1.39, .025, .44, .03, grey);
      } else {
        on(-.45, .12, .8, .9, .016, woodDark); on(-.45, .15, .72, .84, .02, wood);  // hatch
        on(-.2, .55, .12, .04, .03, metal);
        on(.62, .75, .38, .42, .03, grey); on(.62, .2, .035, .55, .025, metal);     // electricity box and cable
      }
    }
  }
  mesh.receiveShadow = true;
  const baked = bake(extra); scene.add(baked);
  return baked;                       // so a broken cover can hide its trim
}

// a rectangular frame of four bars (y = bottom). open: no bottom bar (a doorway)
function frame(parent, cx, y, z, w, h, bar, depth, material, open = false) {
  box(parent, cx, y + h - bar, z, w, bar, depth, material);
  box(parent, cx - w / 2 + bar / 2, y, z, bar, h, depth, material);
  box(parent, cx + w / 2 - bar / 2, y, z, bar, h, depth, material);
  if (!open) box(parent, cx, y, z, w, bar, depth, material);
}
// stepped reveals round the window and the door, inside (two steps, each sticking out more) and outside (one frame)
export function roomTrim(scene, R, x0, z0, flip) {
  const extra = new THREE.Group(), zf = u => z0 + flip * u, xf = u => x0 + flip * u;
  const front = R.d / 2, inner = front - R.t, back = -R.d / 2, innerBack = back + R.t;
  const { window: w, door: d } = R;
  // window: front wall, faces +z outside / -z inside
  const wy = w.sill, ww = w.wide, wh = w.high;
  frame(extra, xf(w.u), wy - .1, zf(front + .02), ww + .2, wh + .2, .1, .04, cream);
  box(extra, xf(w.u), wy - .06, zf(front + .08), ww + .3, .05, .16, cream);                 // sill
  frame(extra, xf(w.u), wy - .16, zf(inner - .01), ww + .32, wh + .32, .08, .02, cream);   // wide step
  frame(extra, xf(w.u), wy - .08, zf(inner - .03), ww + .16, wh + .16, .08, .05, woodDark); // narrow step, sticks out more
  box(extra, xf(w.u), wy - .09, zf(inner - .06), ww + .24, .03, .11, cream);               // inner sill
  // door: back wall, faces -z outside / +z inside
  frame(extra, xf(d.u), 0, zf(back - .02), d.wide + .2, d.high + .1, .1, .04, cream, true);
  frame(extra, xf(d.u), 0, zf(innerBack + .01), d.wide + .3, d.high + .15, .08, .02, cream, true);
  frame(extra, xf(d.u), 0, zf(innerBack + .03), d.wide + .14, d.high + .07, .07, .05, woodDark, true);
  scene.add(bake(extra));
}
