// تفاصيل العماير القريبة: دش، حبل غسيل بيتحرك مع الهوا، وشباك/بلكونة
import * as THREE from 'three';
import { bake } from './bake.js';

function texture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}
const lambert = (color, extra) => new THREE.MeshLambertMaterial({ color, ...extra });
const noise = (g, w, h, n) => { for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#ffffff14' : '#00000016'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
const unit = new THREE.BoxGeometry(1, 1, 1);
function box(parent, x, y, z, w, h, d, material) {           // y = bottom
  const m = new THREE.Mesh(unit, material);
  m.position.set(x, y + h / 2, z); m.scale.set(w, h, d); parent.add(m);
  return m;
}
function rod(parent, a, b, r, material, sides = 3) {       // open ends: the caps are never seen         // a thin bar from a to b
  const from = new THREE.Vector3(...a), dir = new THREE.Vector3(...b).sub(from);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, dir.length(), sides, 1, true), material);
  m.position.copy(from).addScaledVector(dir, .5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  parent.add(m);
}

const iron = lambert(0x24221f), galvanised = lambert(0x8d8f8c), cable = lambert(0x151515), concrete = lambert(0xb8ab97);
const stone = lambert(0xd8cbb3), white = lambert(0xe6e2d8), pot = lambert(0xa5532f), leaf = lambert(0x3f7a39);

// ---------- satellite dish: a real parabola with rim, feed arms, receiver, mast and cable ----------
const R = .58, DEPTH = .13;
const dishFace = lambert(0xffffff, { side: THREE.DoubleSide, map: texture(256, 256, (g, w, h) => {
  g.fillStyle = '#d6d3ca'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 40; i++) { g.fillStyle = '#8a6b4a22'; g.fillRect(Math.random() * w, Math.random() * h, 3, 10 + Math.random() * 60); }
  noise(g, w, h, 2500);
}) });
const bowl = new THREE.LatheGeometry(Array.from({ length: 9 }, (_, i) => new THREE.Vector2(R * i / 5, DEPTH * (i / 5) ** 2)), 24);
const rim = new THREE.TorusGeometry(R, .018, 4, 24).rotateX(Math.PI / 2).translate(0, DEPTH, 0);
export function dish(parent, x, y, z, turn) {
  const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g);
  box(g, 0, 0, 0, .36, .09, .36, concrete);                                   // foot
  rod(g, [0, .06, 0], [0, .98, 0], .035, galvanised, 10);
  rod(g, [0, .5, 0], [0, .06, -.34], .014, iron);
  const head = new THREE.Group(); head.position.set(0, 1.12, .1); head.rotation.x = 1; g.add(head);   // looking up at the sky
  head.add(new THREE.Mesh(bowl, dishFace), new THREE.Mesh(rim, galvanised));
  rod(head, [0, -.14, 0], [0, .01, 0], .07, iron, 10);
  const feed = [0, .66, 0];
  for (const a of [Math.PI / 2, -Math.PI / 6, Math.PI * 7 / 6]) rod(head, [Math.cos(a) * R, DEPTH, Math.sin(a) * R], feed, .009, galvanised);
  rod(head, [0, .6, 0], [0, .75, 0], .045, iron, 10);                          // the receiver
  rod(head, [0, .66, .02], [0, .62, .1], .02, white, 8);
  rod(g, [0, .95, -.05], [.03, .5, -.08], .008, cable); rod(g, [.03, .5, -.08], [.03, .05, -.2], .008, cable);
}

// ---------- laundry: clothes cut to shape, on a sagging line, swaying ----------
const fabric = texture(128, 128, (g, w, h) => {
  for (let x = 0; x < w; x++) { const v = 222 + Math.sin(x / w * Math.PI * 6) * 26 + Math.sin(x / w * Math.PI * 14) * 7; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, h); }
  noise(g, w, h, 1800);
});
const fabrics = [0xe8e2d4, 0xa33a33, 0x35587f, 0xd7a23a, 0x4f7d55, 0x8a8f98, 0xc98a9a].map(color => lambert(color, { map: fabric, side: THREE.DoubleSide }));
const shape = points => new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))));
const garments = [   // hung from y = 0 downwards
  { w: .72, cut: shape([[-.18, 0], [-.07, -.05], [.07, -.05], [.18, 0], [.36, -.12], [.28, -.27], [.19, -.2], [.21, -.72], [-.21, -.72], [-.19, -.2], [-.28, -.27], [-.36, -.12]]) },   // تيشيرت
  { w: .46, cut: shape([[-.2, 0], [.2, 0], [.23, -1], [.05, -1], [0, -.32], [-.05, -1], [-.23, -1]]) },                                                                                  // بنطلون
  { w: .5, cut: shape([[-.25, 0], [.25, 0], [.24, -.66], [.08, -.7], [-.09, -.65], [-.25, -.69]]) },                                                                                     // فوطة
  { w: .66, cut: shape([[-.14, 0], [.14, 0], [.33, -.14], [.27, -.5], [.19, -.46], [.27, -1.15], [-.27, -1.15], [-.19, -.46], [-.27, -.5], [-.33, -.14]]) },                              // جلابية
  { w: 1, cut: shape([[-.5, 0], [.5, 0], [.49, -.85], [.2, -.9], [-.1, -.84], [-.49, -.89]]) },                                                                                          // ملاية
];
const LINE = 2.05, time = { value: 0 };
export function laundry(world, x, y, z, len) {
  const clothes = new THREE.Group(), fixed = new THREE.Group();
  const sag = u => y + LINE - .1 * (1 - (2 * u / len) ** 2);
  for (const s of [-1, 1]) {
    rod(fixed, [x + s * len / 2, y, z], [x + s * len / 2, y + LINE + .08, z], .035, galvanised, 8);
    rod(fixed, [x + s * len / 2, y + LINE, z - .2], [x + s * len / 2, y + LINE, z + .2], .02, galvanised);
  }
  for (let i = 0; i < 12; i++) {
    const a = -len / 2 + i * len / 12, b = a + len / 12;
    rod(fixed, [x + a, sag(a), z], [x + b, sag(b), z], .008, cable, 4);
  }
  for (let u = -len / 2 + .15, i = 0; ; i++) {
    const item = garments[(i * 2 + 1) % garments.length];
    if (u + item.w > len / 2 - .1) break;
    const mid = u + item.w / 2, m = new THREE.Mesh(item.cut, fabrics[(i * 3) % fabrics.length]);
    m.position.set(x + mid, sag(mid), z);
    m.rotation.z = Math.atan((sag(mid + .2) - sag(mid - .2)) / .4);
    clothes.add(m);
    for (const s of [-1, 1]) box(fixed, x + mid + s * item.w * .2, sag(mid + s * item.w * .2) - .05, z, .025, .09, .035, pot);   // pegs
    u += item.w + .09;
  }
  const hung = bake(clothes);
  for (const m of hung.children) {
    // the further below the line, the more the wind moves it
    m.material = m.material.clone();
    m.material.onBeforeCompile = shader => {
      shader.uniforms.time = time;
      shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\n transformed.z += max(0.0, ${(y + LINE).toFixed(2)} - transformed.y) * (0.09 * sin(time * 1.7 + transformed.x * 2.3) + 0.03 * sin(time * 4.1 + transformed.x * 7.0));`);
    };
    m.material.customProgramCacheKey = () => 'sway' + (y + LINE);
    m.onBeforeRender = () => time.value = performance.now() / 1000;
  }
  world.add(hung, bake(fixed));
}

// ---------- windows: stone surround, glass and curtain, louvred shutters, some with a balcony ----------
const louvre = color => lambert(color, { map: texture(64, 128, (g, w, h) => {
  g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
  for (let y = 10; y < h - 8; y += 8) { g.fillStyle = '#00000070'; g.fillRect(8, y, w - 16, 3); g.fillStyle = '#ffffff60'; g.fillRect(8, y + 3, w - 16, 2); }
  g.strokeStyle = '#00000055'; g.lineWidth = 6; g.strokeRect(0, 0, w, h);
  g.fillStyle = '#00000040'; g.fillRect(0, h / 2 - 3, w, 6);
  noise(g, w, h, 500);
}) });
const shutters = [louvre(0x3d7a5e), louvre(0x7d5940), louvre(0x47718f)];
const glass = lambert(0xffffff, { map: texture(64, 64, g => {
  const sky = g.createLinearGradient(0, 0, 64, 64); sky.addColorStop(0, '#6d7f8a'); sky.addColorStop(.45, '#2a2f33'); sky.addColorStop(1, '#14120f');
  g.fillStyle = sky; g.fillRect(0, 0, 64, 64);
}) });
const curtains = [lambert(0xc9b48c), lambert(0x8d5a50), lambert(0xd9d4c6)];

// drawn in the window's own space: x along the wall, +z out of it
export function shutterWindow(win, n) {
  box(win, 0, -.02, .02, 1.2, 1.42, .04, stone);
  box(win, 0, 1.36, .07, 1.36, .12, .14, stone);                                // lintel
  box(win, 0, -.1, .09, 1.34, .09, .18, stone);                                 // sill
  box(win, 0, .04, .045, 1, 1.3, .02, glass);
  if (n % 3 !== 1) box(win, n % 2 ? .28 : -.28, .06, .058, .36, 1.22, .008, curtains[n % 3]);
  for (const u of [-.49, 0, .49]) box(win, u, .04, .065, .045, 1.3, .03, white);
  for (const h of [.04, .9, 1.31]) box(win, 0, h, .065, 1, .045, .03, white);
  const open = n % 4 !== 0, paint = shutters[n % 3];
  for (const s of [-1, 1]) {
    const leaf_ = box(win, s * (open ? .78 : .25), .04, open ? .08 : .1, .48, 1.3, .045, paint);
    if (open) leaf_.rotation.y = s * .18 * (1 + n % 3);
    for (const h of [.2, 1.1]) box(win, s * (open ? .55 : .49), h, .1, .05, .09, .03, iron);
  }
  if (n % 5 === 2) {
    box(win, 0, -.2, .47, 1.9, .12, .94, concrete);
    for (const u of [-.75, .75]) rod(win, [u, -.5, .02], [u, -.2, .6], .04, concrete);
    const rail = (a, b) => {
      for (const h of [.04, .72]) rod(win, [a[0], h, a[1]], [b[0], h, b[1]], h > .5 ? .028 : .016, iron);
      const posts = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .22);
      for (let i = 0; i <= posts; i++) { const px = a[0] + (b[0] - a[0]) * i / posts, pz = a[1] + (b[1] - a[1]) * i / posts; rod(win, [px, -.08, pz], [px, .72, pz], .012, iron); }
    };
    rail([-.92, .9], [.92, .9]); rail([-.92, .02], [-.92, .9]); rail([.92, .02], [.92, .9]);
    for (const u of [-.6, .55]) {
      box(win, u, -.08, .7, .2, .2, .2, pot);
      for (let i = 0; i < 3; i++) box(win, u + Math.sin(i * 2.4) * .08, .1 + i * .045, .7 + Math.cos(i * 2.4) * .08, .11, .07, .11, leaf);
    }
  }
  if (n % 7 === 3) {                                                            // air conditioner
    box(win, 1.35, -.15, .19, .62, .44, .36, white);
    for (let h = -.08; h < .24; h += .06) box(win, 1.3, h, .375, .42, .02, .01, galvanised);
    rod(win, [1.55, -.15, .15], [1.55, -.6, .05], .012, cable);
  }
}
