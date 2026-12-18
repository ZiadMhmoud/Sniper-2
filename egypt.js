// شكل الحارة المصرية: كله مرسوم بالكود، منظر بس. التصادم والرصاص من صناديق map.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { bake } from './bake.js';
import { skyline } from './skyline.js';
import { dish, laundry, shutterWindow } from './details.js';
import { block } from './blocks.js';
import { PERCH } from './map.js';
import { meadow } from './grass.js';

const cache = new Map();
const mat = color => cache.get(color) ?? cache.set(color, new THREE.MeshLambertMaterial({ color })).get(color);
const unit = new THREE.BoxGeometry(1, 1, 1);
function box(parent, x, y, z, w, h, d, color) {       // y = bottom
  const m = new THREE.Mesh(unit, color.isMaterial ? color : mat(color));
  m.position.set(x, y + h / 2, z); m.scale.set(w, h, d);
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
function cyl(parent, x, y, z, r, h, color, sides = 12, top = r) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(top, r, h, sides), mat(color));
  m.position.set(x, y + h / 2, z);
  parent.add(m);
  return m;
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
const bricks = canvasTexture(256, 256, g => {
  g.fillStyle = '#c9b49a'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 16; row++)
    for (let i = -1; i < 8; i++) {
      g.fillStyle = `hsl(${11 + Math.random() * 8} ${50 + Math.random() * 14}% ${34 + Math.random() * 14}%)`;
      g.fillRect(i * 36 + (row % 2) * 18 + 2, row * 16 + 2, 33, 13);
    }
});
// one box face = w × h metres of brick
function brickBox(parent, x, y, z, w, h, d) {
  const faces = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]].map(([u, v]) => {
    const map = bricks.clone(); map.repeat.set(u / 2.2, v / 2.2); map.needsUpdate = true;
    return new THREE.MeshLambertMaterial({ map });
  });
  const m = box(parent, x, y, z, w, h, d, faces[0]);
  m.material = faces;
  return m;
}

// red brick on a concrete frame, shuttered windows, a few balconies
function building(parent, x, base, z, w, h, d, plaster) {
  if (plaster) box(parent, x, base, z, w, h, d, plaster); else brickBox(parent, x, base, z, w, h, d);
  for (let y = base + 3; y <= base + h + .1; y += 3) box(parent, x, y - .25, z, w + .12, .22, d + .12, 0xb8ab97);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(parent, x + sx * w / 2, base, z + sz * d / 2, .35, h, .35, 0xb8ab97);
  let n = 0;
  for (let y = base + 1; y + 1.3 < base + h; y += 3)
    for (const [axis, side, len] of [['x', 1, d], ['x', -1, d], ['z', 1, w], ['z', -1, w]])
      for (let u = -len / 2 + 1.8; u <= len / 2 - 1.7; u += 3, n++) {
        // the players only ever stand on the two roofs: skip walls facing away from both
        const inFront = axis === 'x' ? side * (x + side * w / 2) < 7.2 : side > 0 ? z + d / 2 < 40.2 : z - d / 2 > -6.2;
        if (!inFront) continue;
        const face = axis === 'x' ? new THREE.Vector3(x + side * w / 2, y, z + u) : new THREE.Vector3(x + u, y, z + side * d / 2);
        const win = new THREE.Group();
        win.position.copy(face);
        win.rotation.y = axis === 'x' ? side * Math.PI / 2 : side > 0 ? 0 : Math.PI;
        parent.add(win);
        shutterWindow(win, n);
      }
}

function column(parent, x, y, z) {                    // the floor that is "coming next year"
  box(parent, x, y, z, .35, 1.6, .35, 0xb8ab97);
  for (const [dx, dz] of [[-.1, -.1], [.1, -.1], [-.1, .1], [.1, .1]]) box(parent, x + dx, y + 1.6, z + dz, .025, .7, .025, 0x6e3b24);
}
// ---------- the street: painted textures, one mesh per surface ----------
const speckle = (g, w, h, n, colors, size = 2) => {
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(Math.random() * w, Math.random() * h, size, size); }
};
// 512px = 8 m of road
const asphalt = canvasTexture(512, 512, g => {
  g.fillStyle = '#45423f'; g.fillRect(0, 0, 512, 512);
  speckle(g, 512, 512, 14000, ['#57534e', '#36332f', '#4c4945', '#65605a']);
  for (const y of [70, 190, 322, 442]) { g.fillStyle = '#0000001c'; g.fillRect(0, y - 17, 512, 34); }   // tyre tracks
  g.fillStyle = '#38363399'; g.fillRect(60, 280, 110, 80); g.fillRect(350, 90, 80, 60);                  // repairs
  g.strokeStyle = '#1f1d1b'; g.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    let x = Math.random() * 512, y = Math.random() * 512;
    g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 6; j++) g.lineTo(x += Math.random() * 30 - 8, y += Math.random() * 30 - 15);
    g.stroke();
  }
  g.fillStyle = '#d9d2c0cc';
  g.fillRect(0, 14, 512, 8); g.fillRect(0, 490, 512, 8);                       // edge lines
  for (let x = 20; x < 512; x += 192) g.fillRect(x, 251, 110, 10);             // dashed centre
  speckle(g, 512, 512, 2500, ['#45423f99'], 3);                                // worn paint
});
// 256px = 2 m of pavement
const paving = canvasTexture(256, 256, g => {
  g.fillStyle = '#8d8273'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) {
    g.fillStyle = `hsl(${28 + Math.random() * 10} ${14 + Math.random() * 10}% ${52 + Math.random() * 10}%)`;
    g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 32 + 2, 60, 28);
  }
  speckle(g, 256, 256, 900, ['#6f6557', '#b3a794']);
});
const kerbPaint = canvasTexture(128, 32, g => {      // black and white kerb stones
  g.fillStyle = '#e4ded0'; g.fillRect(0, 0, 64, 32);
  g.fillStyle = '#262422'; g.fillRect(64, 0, 64, 32);
  speckle(g, 128, 32, 200, ['#00000044', '#ffffff33']);
});
// 256px = 9 m of ground: dry-ish grass with bare patches
const sand = canvasTexture(256, 256, g => {
  g.fillStyle = '#6e8a3c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 14; i++) { g.fillStyle = i % 3 ? '#7b8f43' : '#8f8a4f'; g.beginPath(); g.arc(Math.random() * 256, Math.random() * 256, 12 + Math.random() * 26, 0, 7); g.fill(); }
  speckle(g, 256, 256, 5200, ['#5b7a2e', '#86a047', '#6a8438', '#a3a860', '#4f6c27'], 2);
  speckle(g, 256, 256, 260, ['#a08c62', '#8c7a52'], 3);
});
function surface(scene, map, x, y, z, w, d, tileW, tileD) {
  const t = map.clone(); t.repeat.set(w / tileW, d / tileD); t.anisotropy = 8; t.needsUpdate = true;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ map: t }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true;
  scene.add(m);
  return m;
}
function street(scene, y, mid) {
  surface(scene, asphalt, 0, y + .025, mid, 222, 8, 8, 8);
  for (const side of [-1, 1]) {
    surface(scene, paving, 0, y + .035, mid + side * 7.4, 222, 6.8, 2, 2);
    for (const [x, len] of [[0, 192], [-107.5, 7], [107.5, 7]]) {     // open where the side streets cross
      const top = kerbPaint.clone(); top.repeat.set(len / 1.6, 1); top.needsUpdate = true;
      box(scene, x, y, mid + side * 4.12, len, .16, .24, new THREE.MeshLambertMaterial({ map: top }));
    }
  }
  for (const x of [-100, 100]) surface(scene, asphalt, x, y + .045, mid, 92, 8, 8, 8).rotation.z = Math.PI / 2;
  // zebra crossings and manhole covers
  for (const x of [-12, 16]) for (let z = -3.5; z <= 3.5; z += 1) box(scene, x, y + .026, mid + z, 2.6, .004, .5, 0xd9d2c0);
  for (const [x, z] of [[-27, -1.8], [-3, 1.9], [8, -2.2], [29, 1.5]]) {
    cyl(scene, x, y + .026, mid + z, .45, .006, 0x2b2927, 16);
    cyl(scene, x, y + .03, mid + z, .34, .006, 0x57524b, 16);
  }
}

// ---------- landmarks: no fog on them, the haze is already in their colours ----------
const far = new Map();
const stone = color => far.get(color) ?? far.set(color, new THREE.MeshLambertMaterial({ color, fog: false })).get(color);
const WALL = 0xc7a27e, TRIM = 0xdfc6a2, SHADE = 0x6d4f42, GOLD = 0xd9a93a;
function put(parent, geometry, color, x, y, z) {
  const m = new THREE.Mesh(geometry, color.isMaterial ? color : stone(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}
const tube = (parent, x, y, z, bottom, top, h, color, sides = 16) =>   // y = bottom
  put(parent, new THREE.CylinderGeometry(top, bottom, h, sides), color, x, y + h / 2, z);
function crescent(parent, x, y, z, size) {
  tube(parent, x, y, z, size * .08, size * .08, size * 1.4, GOLD, 6);
  put(parent, new THREE.SphereGeometry(size * .28, 8, 6), GOLD, x, y + size * .5, z);
  const moon = put(parent, new THREE.TorusGeometry(size * .5, size * .11, 6, 20, Math.PI * 1.5), GOLD, x, y + size * 1.8, z);
  moon.rotation.z = Math.PI * .75;
}
// pointed dome with ribs
function dome(parent, x, y, z, r, color) {
  const profile = [[1, 0], [1.06, .22], [1.02, .48], [.88, .76], [.62, 1], [.32, 1.18], [.06, 1.34], [0, 1.36]].map(([u, v]) => new THREE.Vector2(u * r, v * r));
  put(parent, new THREE.LatheGeometry(profile, 32), color, x, y, z);
  const rib = new THREE.TubeGeometry(new THREE.SplineCurve(profile).getSpacedPoints(12).reduce((c, p) => (c.points.push(new THREE.Vector3(p.x * 1.005, p.y, 0)), c), new THREE.CatmullRomCurve3()), 16, r * .022, 5);
  for (let i = 0; i < 12; i++) put(parent, rib, TRIM, x, y, z).rotation.y = i / 12 * Math.PI * 2;
  crescent(parent, x, y + r * 1.34, z, r * .2);
}
function balcony(parent, x, y, z, r) {
  tube(parent, x, y, z, r, r * 1.7, r * .7, TRIM, 8);                       // corbels
  tube(parent, x, y + r * .7, z, r * 1.75, r * 1.75, r * .18, SHADE, 8);
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2;
    tube(parent, x + Math.cos(a) * r * 1.6, y + r * .88, z + Math.sin(a) * r * 1.6, r * .08, r * .08, r * .6, TRIM, 4);
  }
  put(parent, new THREE.TorusGeometry(r * 1.6, r * .09, 4, 24), TRIM, x, y + r * 1.5, z).rotation.x = Math.PI / 2;
}
function minaret(parent, x, y, z, h) {
  const r = h * .055;
  put(parent, new THREE.BoxGeometry(r * 2.8, h * .3, r * 2.8), WALL, x, y + h * .15, z);
  tube(parent, x, y + h * .3, z, r * 1.15, r, h * .34, WALL, 8);
  balcony(parent, x, y + h * .6, z, r);
  tube(parent, x, y + h * .64, z, r * .8, r * .72, h * .22, TRIM, 8);
  balcony(parent, x, y + h * .83, z, r * .72);
  for (let i = 0; i < 8; i++) {                                              // open lantern
    const a = i / 8 * Math.PI * 2;
    tube(parent, x + Math.cos(a) * r * .55, y + h * .86, z + Math.sin(a) * r * .55, r * .09, r * .09, h * .08, TRIM, 6);
  }
  dome(parent, x, y + h * .94, z, r * .75, TRIM);
  for (let i = 0; i < 4; i++) {                                              // slit windows
    const a = i / 4 * Math.PI * 2;
    put(parent, new THREE.BoxGeometry(r * .35, h * .07, r * .35), SHADE, x + Math.cos(a) * r, y + h * .46, z + Math.sin(a) * r);
  }
}
// "Domed Stone Mosque" from mint.gg (CC0), one download cloned for both places
const mosqueModel = new GLTFLoader().loadAsync('assets/city/mosque.glb');
function mosque(parent, x, y, z, scale) {
  mosqueModel.then(({ scene }) => {
    const m = scene.clone();
    m.scale.setScalar(scale);
    m.position.set(x, y - new THREE.Box3().setFromObject(m).min.y, z);
    m.traverse(o => { if (o.isMesh) o.material.fog = false; });
    parent.add(m);
  }, e => console.error(e));
}
const blocks = canvasTexture(256, 256, g => {
  g.fillStyle = '#c99a6b'; g.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 32; row++) {
    g.fillStyle = '#8d664655'; g.fillRect(0, row * 8, 256, 2);              // courses of stone
    for (let x = (row % 2) * 9; x < 256; x += 14 + (row * 7 + x) % 9) g.fillRect(x, row * 8, 2, 8);
  }
  for (let i = 0; i < 1600; i++) { g.fillStyle = i % 2 ? '#e3bd8c44' : '#7a553a44'; g.fillRect(Math.random() * 256, Math.random() * 256, 5, 3); }
});
function pyramid(parent, x, y, z, r) {
  const map = blocks.clone(); map.repeat.set(4, r / 9); map.needsUpdate = true;
  const sides = new THREE.MeshLambertMaterial({ map, fog: false, flatShading: true });
  const h = r * .9;
  put(parent, new THREE.ConeGeometry(r, h, 4, 1, true), sides, x, y + h / 2, z).rotation.y = .3;
  put(parent, new THREE.ConeGeometry(r * .09, h * .09, 4, 1, true), TRIM, x, y + h * .957, z).rotation.y = .3;   // casing left at the tip
}

export function egypt(world, { ROOF, ROOF_GAP, STREET_Y }) {
  const scene = new THREE.Group();   // everything still here is static, merged at the end
  const floors = -STREET_Y - .04;
  for (const [z, back] of [[0, -1], [ROOF_GAP, 1]]) {
    building(scene, 0, STREET_Y, z, ROOF.x * 2, floors, ROOF.z * 2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) column(scene, sx * (ROOF.x + .05), 0, z + sz * (ROOF.z + .05));
    dish(scene, -ROOF.x + .6, .9, z + back * (ROOF.z - .1), back > 0 ? 2.6 : .5);
    dish(scene, ROOF.x - .7, .9, z + back * (ROOF.z - .1), back > 0 ? 3.6 : -.5);
    laundry(world, 0, 0, z + back * (ROOF.z + .45), 6);
  }

  // street between the two buildings
  // ground: grasslight-big.jpg from three.js examples (CC-BY 3.0, see CREDITS.md). One tile = 12 m
  const ground = surface(world, sand, 0, STREET_Y, ROOF_GAP / 2, 460, 460, 9, 9);
  new THREE.TextureLoader().load('assets/ground/grasslight-big.jpg', t => {
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(460 / 12, 460 / 12); t.anisotropy = 8;
    ground.material.map = t; ground.material.needsUpdate = true;
  });
  street(scene, STREET_Y, ROOF_GAP / 2);
  // kiosk with a striped awning
  box(scene, 7.5, STREET_Y, ROOF_GAP / 2 - 6.8, 2.6, 2.3, 1.6, 0x7a5a38);
  for (let i = 0; i < 9; i++) box(scene, 6.3 + i * .3, STREET_Y + 2.3, ROOF_GAP / 2 - 5.8, .3, .08, 1.2, i % 2 ? 0xf2ead8 : 0xb2332b);

  // neighbours
  const plaster = [null, 0xd9b98c, null, 0xc99a7a, null, 0xbfae92];
  const near = [[-19, 1, 9, 10 + PERCH.y], [19, -2, 10, 14], [-20, 35, 10, 13], [19, 33, 9, 10 + PERCH.y], [-32, -6, 9, 16], [32, -6, 10, 12],
   [-13, 55, 12, 8], [3, 57, 14, 11], [20, 55, 11, 7], [-5, -24, 14, 9], [14, -23, 11, 13], [-34, 50, 12, 18]];
  // the ones that can fall down: the first four hold the bridge perches and stay
  const neighbours = [];
  near
    .forEach(([x, z, w, h], i) => {
      block(world, i % 3 ? 'egyptian-apartment-building' : 'brick-apartment-building', x, STREET_Y, z, w, h, ROOF_GAP / 2, i < 4)
        .then(mesh => { if (i >= 4) neighbours.push({ mesh, box: new THREE.Box3().setFromObject(mesh), fallen: false }); });
    });

  // skyline: two mosques, a few lone minarets and the pyramids
  mosque(world, -30, STREET_Y, 85, 18);
  mosque(world, 22, STREET_Y, 100, 22);
  for (const [x, z, h] of [[-48, 76, 30], [38, 88, 28], [60, 40, 24], [-70, -12, 28]]) minaret(scene, x, STREET_Y, z, h);
  for (const [x, z, r] of [[62, 150, 36], [104, 135, 26], [130, 112, 16]]) pyramid(scene, x, STREET_Y, z, r);
  world.add(bake(scene));

  // the rest of the city: keep clear of the play area, the street and the landmarks
  const spots = [[-30, 85, 26], [22, 100, 30], [-48, 76, 7], [38, 88, 7], [60, 40, 7], [-70, -12, 7], [62, 150, 40], [104, 135, 30], [130, 112, 20]];
  const city = skyline(world, STREET_Y, ROOF_GAP / 2, (x, z) => (Math.abs(x) < 44 && z > -36 && z < 70)
    || Math.abs(z - ROOF_GAP / 2) < 23 || (Math.abs(Math.abs(x) - 100) < 13 && Math.abs(z - ROOF_GAP / 2) < 57) || spots.some(([a, b, r]) => Math.hypot(x - a, z - b) < r));

  // grass on every bit of ground that is not street, building or roof (they cost nothing where they would be hidden)
  const mid = ROOF_GAP / 2;
  meadow(world, STREET_Y + .02, (x, z) => Math.abs(z - mid) < 11 || (Math.abs(Math.abs(x) - 100) < 5.5 && Math.abs(z - mid) < 47)
    || (Math.abs(x) < 9 && (Math.abs(z) < 8 || Math.abs(z - ROOF_GAP) < 8))
    || near.some(([a, b, w]) => Math.abs(x - a) < w / 2 + 3 && Math.abs(z - b) < w / 2 + 3)
    || city.some(([a, b, w, d]) => Math.abs(x - a) < w / 2 + .5 && Math.abs(z - b) < d / 2 + .5));
  return { neighbours };
}
