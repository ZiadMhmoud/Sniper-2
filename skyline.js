// المدينة البعيدة: عماير بواجهات مرسومة، خزانات، ونخل من palms.js. منظر بس
import * as THREE from 'three';
import { grove } from './palms.js';
import { bake } from './bake.js';
import { block } from './blocks.js';

const MODEL_RADIUS = 60;     // closer than this (metres from the street's middle) a lot gets a real model; each costs ~19k triangles
let models = 0;

let seed = 7;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;     // same city every run

// one tile = 3 × 3 metres: brick or plaster, a concrete slab and a shuttered window
function facade(wall, brick) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = wall; g.fillRect(0, 0, 128, 128);
  if (brick) {
    g.fillStyle = '#d0bda3';
    for (let row = 0; row < 16; row++) {
      g.fillRect(0, row * 8, 128, 1);
      for (let x = (row % 2) * 9; x < 128; x += 18) g.fillRect(x, row * 8, 1, 8);
    }
  }
  for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#00000018'; g.fillRect(random() * 128, random() * 128, 4, 3); }
  g.fillStyle = '#b8ab97'; g.fillRect(0, 0, 128, 10);
  g.fillStyle = '#d8cbb3'; g.fillRect(42, 40, 46, 60);
  g.fillStyle = '#2a2420'; g.fillRect(46, 44, 38, 52);
  g.fillStyle = brick ? '#2f6b52' : '#6b4a33'; g.fillRect(46, 44, 17, 52); g.fillRect(70, 44, 14, 52);
  g.fillStyle = '#00000055'; g.fillRect(40, 101, 50, 6);                     // sill shadow
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  return map;
}

export function skyline(scene, y, mid, taken) {
  const walls = [facade('#a4553a', true), facade('#b4664a', true), facade('#d3b48c'), facade('#c2a184'), facade('#bfae92')];
  const lit = (color, map) => new THREE.MeshLambertMaterial(map ? { color, map } : { color });
  const roof = lit(0xa89478), tank = lit(0x2b3540), blue = lit(0x2f5fa8), plain = lit(0xb59c7c);
  const city = new THREE.Group(), box = new THREE.BoxGeometry(1, 1, 1), barrel = new THREE.CylinderGeometry(.5, .5, 1, 8);
  const put = (geometry, material, x, base, z, w, h, d) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, base + h / 2, z); m.scale.set(w, h, d); city.add(m);
  };
  const tile = (map, u, v) => { const t = map.clone(); t.repeat.set(Math.round(u / 3) || 1, Math.round(v / 3)); return lit(0xffffff, t); };
  const palms = [], footprints = [];
  const house = (x, z, w, d, h) => {
    footprints.push([x, z, w + 1, d + 1]);
    const wall = walls[random() * walls.length | 0];
    const real = Math.hypot(x, z - mid) < MODEL_RADIUS;
    if (real) block(scene, models++ % 2 ? 'egyptian-apartment-building' : 'brick-apartment-building', x, y, z, Math.min(w, d) + 1, h, mid, false);
    else {
      put(box, [tile(wall, d, h), tile(wall, d, h), roof, roof, tile(wall, w, h), tile(wall, w, h)], x, y, z, w, h, d);
      put(box, plain, x, y + h, z, w + .3, .25, d + .3);
    }
    // the same random draws either way, so the city keeps its layout
    if (random() < .7) { const c = random() < .5 ? tank : blue; if (!real) put(barrel, c, x + w * .2, y + h + .25, z - d * .2, 1.6, 1.5, 1.6); }
    if (random() < .5 && !real) put(box, plain, x - w * .22, y + h + .25, z + d * .2, 2.6, 2, 2.2);
  };
  const storeys = () => 3 * (2 + (random() * 3.4 | 0));
  // both sides of the far stretch of the street, then a block across each end
  for (const end of [-1, 1]) {
    for (let x = 46; x <= 90; x += 10.5)
      for (const side of [-1, 1]) house(end * x, mid + side * 15.5, 9 + random(), 8 + random() * 2, storeys());
    for (const k of [-1, 0, 1]) house(end * 110, mid + k * 11, 10, 11, k ? 12 : 18);
    for (const k of [-1, 1]) {                                  // beyond the side street, and closing it
      for (const z of [23, 35]) house(end * 110, mid + k * z, 10, 11, storeys());
      house(end * 100, mid + k * 51, 11, 9, 15);
    }
  }
  for (let gx = -143; gx <= 143; gx += 13)
    for (let gz = -105; gz <= 170; gz += 13) {
      const x = gx + random() * 3 - 1.5, z = gz + random() * 3 - 1.5;
      if (taken(x, z)) continue;
      if (random() < .1) { palms.push([x, z, 5 + random() * 4]); continue; }
      const w = 7 + random() * 4, d = 7 + random() * 4;
      house(x, z, w, d, storeys());
      if (random() < .2) palms.push([x + w / 2 + 2, z, 4 + random() * 3]);
    }
  scene.add(bake(city));
  grove(scene, palms.map(([x, z, h]) => [x, y, z, h + 2]));
  return footprints;
}
