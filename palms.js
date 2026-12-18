// نخل بلح: جذع مايل بحراشيف، جريد بخوص بيتحرك مع الهوا، جريد ناشف، وسبايط بلح
import * as THREE from 'three';
import { bake } from './bake.js';

function texture(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
let seed = 11;
const random = (a, b) => a + (seed = seed * 16807 % 2147483647) / 2147483647 * (b - a);

// one frond seen from above: the rib along x, thin leaflets slanting toward the tip, holes between them
const frond = (rib, hues) => texture(512, 128, (g, w, h) => {
  g.lineCap = 'round';
  for (let x = 14; x < w - 40; x += 9) for (const side of [-1, 1]) {
    const reach = (h / 2 - 4) * Math.min(1, x / 90) * Math.min(1, (w - x) / 200);
    g.strokeStyle = `hsl(${random(...hues[0])} ${hues[1]}% ${random(...hues[2])}%)`; g.lineWidth = random(3.5, 6);
    g.beginPath(); g.moveTo(x, h / 2); g.quadraticCurveTo(x + 24, h / 2 + side * reach * .6, x + random(40, 62), h / 2 + side * reach); g.stroke();
  }
  g.strokeStyle = rib; g.lineWidth = 6; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w - 6, h / 2); g.stroke();
});
const leaves = (map) => new THREE.MeshLambertMaterial({ map, alphaTest: .35, side: THREE.DoubleSide });
const green = leaves(frond('#a8a24a', [[78, 105], 42, [22, 36]]));
const dry = leaves(frond('#8a6a3c', [[30, 42], 40, [34, 48]]));

const bark = new THREE.MeshLambertMaterial({ map: texture(128, 512, (g, w, h) => {
  g.fillStyle = '#6e573c'; g.fillRect(0, 0, w, h);
  for (let row = 0; row < 32; row++) for (let i = -1; i < 5; i++) {          // the stubs of old fronds
    const x = i * 32 + (row % 2) * 16, y = row * 16;
    g.fillStyle = `hsl(30 ${random(24, 34)}% ${random(26, 42)}%)`;
    g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + 16, y - 2); g.lineTo(x + 32, y + 8); g.lineTo(x + 16, y + 17); g.fill();
    g.strokeStyle = '#2d2115aa'; g.lineWidth = 2; g.stroke();
  }
}) });
const dates = new THREE.MeshLambertMaterial({ color: 0xc4761f }), stem = new THREE.MeshLambertMaterial({ color: 0xb59a3c });

// a ribbon that leaves the crown at `lift` and droops under its own weight, folded along the rib
function ribbon(length, lift, droop) {
  const g = new THREE.PlaneGeometry(1, 1, 7, 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i), side = uv.getY(i) * 2 - 1, wide = .52 * Math.sin(Math.PI * (t * .85 + .12));
    p.setXYZ(i, length * t * Math.cos(lift), length * (t * Math.sin(lift) - droop * t * t) - Math.abs(side) * wide * .35, side * wide);
  }
  g.computeVertexNormals();
  return g;
}
const greens = Array.from({ length: 6 }, (_, i) => ribbon(3.3 + i % 3 * .3, -.15 + i * .27, .55));
const dead = ribbon(2.6, -.9, .35), date = new THREE.OctahedronGeometry(.085), ball = new THREE.SphereGeometry(.34, 8, 6);

// a palm about 8 units tall, to be scaled
function palm(far) {             // far away: fewer fronds and no dates
  const tree = new THREE.Group(), lean = random(-.7, .7);
  const bend = new THREE.QuadraticBezierCurve3(new THREE.Vector3(), new THREE.Vector3(lean * .1, 3.5, 0), new THREE.Vector3(lean, 6.6, 0));
  const trunk = new THREE.CylinderGeometry(1, 1, 1, 8, 10, true), p = trunk.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) + .5, at = bend.getPoint(t), r = .24 - .07 * t + (t < .06 ? (.06 - t) * 2 : 0);
    p.setXYZ(i, at.x + p.getX(i) * r, at.y, at.z + p.getZ(i) * r);
  }
  trunk.computeVertexNormals();
  tree.add(new THREE.Mesh(trunk, bark));
  const crown = new THREE.Group(); crown.position.set(lean, 6.6, 0); tree.add(crown);
  crown.add(new THREE.Mesh(ball, bark));
  const leaf = (geometry, material, turn) => { const m = new THREE.Mesh(geometry, material); m.rotation.y = turn; crown.add(m); };
  for (let i = 0; i < (far ? 14 : 26); i++) leaf(greens[i % 6], green, i * 2.4 + random(-.2, .2));      // golden angle: no gaps
  for (let i = 0; i < (far ? 2 : 5); i++) leaf(dead, dry, i * 1.27 + random(0, .5));
  for (let i = 0; i < (far ? 0 : 4); i++) {
    const a = i * 1.57 + random(0, .6), x = Math.cos(a), z = Math.sin(a);
    const s = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, .8, 3, 1, true), stem);
    s.position.set(x * .42, -.28, z * .42); s.rotation.set(z * .7, 0, -x * .7); crown.add(s);
    for (let k = 0; k < 16; k++) {
      const d = new THREE.Mesh(date, dates);
      d.position.set(x * .66 + random(-.11, .11), -.55 - k * .022 + random(-.05, .05), z * .66 + random(-.11, .11));
      crown.add(d);
    }
  }
  return tree;
}

const time = { value: 0 };
function sway(material) {          // uv.x runs along the frond, so the tips move most
  material.onBeforeCompile = shader => {
    shader.uniforms.time = time;
    shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       float gust = uv.x * uv.x;
       transformed.y += gust * 0.12 * sin(time * 1.6 + position.x * 0.7 + position.z);
       transformed.x += gust * 0.07 * sin(time * 1.1 + position.z * 0.5);`);
  };
  material.customProgramCacheKey = () => 'palm';
}

// spots: [x, y, z, height]; anything more than 40 m out gets the light version
export function grove(scene, spots) {
  const all = new THREE.Group();
  for (const [x, y, z, h] of spots) {
    const tree = palm(Math.abs(x) > 40 || z > 75 || z < -40);
    tree.position.set(x, y, z); tree.scale.setScalar(h / 8); tree.rotation.y = random(0, 6.3);
    all.add(tree);
  }
  const merged = bake(all);
  for (const m of merged.children) if (m.material.alphaTest) {
    sway(m.material);
    m.onBeforeRender = () => time.value = performance.now() / 1000;
  }
  scene.add(merged);
}
