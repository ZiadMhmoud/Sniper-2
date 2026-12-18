// عشب وزهور حقيقية: الأشكال من مكتبة WeedsJS (MIT، من GitHub، موجودة في vendor/weedsjs)
// الهوا بنضيفه إحنا في الشيدر، لأن مكتبتهم المتحركة محتاجة WebGPU ولعبتنا WebGL
import * as THREE from 'three';
import { createPlantGeometry } from './vendor/weedsjs/src/geometry.js';

let seed = 99;
const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;

const time = { value: 0 };
const material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
material.onBeforeCompile = shader => {
  shader.uniforms.time = time;
  shader.vertexShader = 'uniform float time;\n' + shader.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     vec2 spot = instanceMatrix[3].xz;
     float bend = clamp(position.y * 2.4, 0.0, 1.6); bend *= bend;
     transformed.x += bend * (0.07 * sin(time * 1.9 + spot.x * 0.30 + spot.y * 0.17) + 0.025 * sin(time * 4.6 + spot.x * 1.3));
     transformed.z += bend * 0.035 * sin(time * 1.5 + spot.y * 0.35);`);
};
material.customProgramCacheKey = () => 'meadow';

const plant = (species, lod, variant) => createPlantGeometry(species, { lod, variant });
const tint = (mesh, i, c, lo, hi) => mesh.setColorAt(i, c.setScalar(lo + random() * (hi - lo)));

// blocked(x, z): true where there is a street, a building or a roof. Grass goes everywhere else
export function meadow(scene, y, blocked, count = 14000) {
  const heads = ['mid', 'far'].map(lod => [0, 1, 2].map(v => plant('meadow', lod, v)));   // [lod][variant]
  const tall = [plant('hay', 'far', 0), plant('hay', 'far', 1)];
  const flowers = ['dandelion', 'daisy', 'oxeyeDaisy', 'yarrow'].map(s => plant(s, 'far', 0));

  const CELL = 45, cells = new Map(), spots = [];
  for (let n = 0, tries = 0; n < count + 700 && tries < count * 6; tries++) {
    // more of them close in, where the players look
    const close = random() < .55, x = close ? -60 + random() * 120 : -135 + random() * 270, z = close ? -40 + random() * 120 : -75 + random() * 200;
    if (blocked(x, z)) continue;
    n++;
    const key = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    (cells.get(key) ?? cells.set(key, []).get(key)).push([x, z]);
  }

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const place = (mesh, geometryList, spotsList, sx, sy) => spotsList.forEach(([x, z], i) => {
    m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, random() * Math.PI * 2), new THREE.Vector3(sx(), sy(), sx()));
    mesh.setMatrixAt(i, m); tint(mesh, i, c, .85, 1.5);
  });
  const add = (geometry, list, sx, sy) => {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geometry, material, list.length);
    place(mesh, geometry, list, sx, sy);
    mesh.computeBoundingSphere(); mesh.onBeforeRender = () => time.value = performance.now() / 1000;
    scene.add(mesh);
  };

  for (const [key, list] of cells) {
    const [cx, cz] = key.split(',').map(Number), mx = (cx + .5) * CELL, mz = (cz + .5) * CELL;
    const lod = Math.hypot(mx, mz - 17) < 55 ? 0 : 1;                     // the near ones get the 28-triangle tufts
    const kinds = [[], [], [], [], [], [], []];                           // 3 tuft variants, 2 tall, ... and flowers below
    for (const s of list) {
      const r = random();
      kinds[r < .05 ? 3 + (random() < .5 ? 0 : 1) : Math.floor(random() * 3)].push(s);
    }
    const flowerSpots = list.filter(() => random() < .02);
    for (let v = 0; v < 3; v++) add(heads[lod][v], kinds[v], () => 1.3 + random() * 1.6, () => 1 + random() * 1.4);
    for (let v = 0; v < 2; v++) add(tall[v], kinds[3 + v], () => 1 + random() * .8, () => .6 + random() * .8);
    flowers.forEach((g, i) => add(g, flowerSpots.filter((_, j) => j % 4 === i), () => 2 + random() * 1.2, () => 2 + random() * 1.2));
  }
}
