// الشارع (منظر بس): عربيات من cars.js، ومحلات من kit-cidade
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { car } from './cars.js';

// models from kit-cidade-lowpoly (CC0): front faces -Z, "toy" scale
const loader = new GLTFLoader(), kit = {};
const painted = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
// one mesh per model instead of one per colour: the colour moves into the vertices
function merge({ scene }) {
  scene.updateMatrixWorld(true);
  const parts = [];
  scene.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name in g.attributes) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    g.applyMatrix4(o.matrixWorld);
    const { r, g: green, b } = o.material.color, count = g.attributes.position.count;
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: count }, () => [r, green, b]).flat(), 3));
    parts.push(g);
  });
  return new THREE.Mesh(mergeGeometries(parts), painted);
}
function place(parent, name, scale, x, y, z, turn = 0) {
  const holder = new THREE.Group();
  holder.position.set(x, y, z);
  holder.rotation.y = turn;
  holder.scale.setScalar(scale);
  parent.add(holder);
  (kit[name] ??= loader.loadAsync(`assets/city/${name}.glb`).then(merge)).then(mesh => holder.add(mesh.clone()), e => console.error(e));
  return holder;
}
const SIDE = 98.2, LANE = 1.8, TURN = 5, DEPTH = 40;
function route(mid, y, flip) {          // flip = -1 is the westbound lane, the same path turned round
  const v = (x, z) => new THREE.Vector3(x * flip, y, mid + z * flip), path = new THREE.CurvePath();
  path.add(new THREE.LineCurve3(v(-SIDE, DEPTH), v(-SIDE, LANE + TURN)));
  path.add(new THREE.QuadraticBezierCurve3(v(-SIDE, LANE + TURN), v(-SIDE, LANE), v(-SIDE + TURN, LANE)));
  path.add(new THREE.LineCurve3(v(-SIDE + TURN, LANE), v(SIDE - TURN, LANE)));
  path.add(new THREE.QuadraticBezierCurve3(v(SIDE - TURN, LANE), v(SIDE, LANE), v(SIDE, LANE + TURN)));
  path.add(new THREE.LineCurve3(v(SIDE, LANE + TURN), v(SIDE, DEPTH)));
  return path;
}

function timetable(path) {
  const length = path.getLength(), steps = Math.ceil(length), ds = length / steps, times = [0];
  const corners = [path.getCurveLengths()[1], path.getCurveLengths()[3]];
  const speed = at => 4 + 4.5 * Math.min(1, Math.max(0, Math.min(...corners.map(c => Math.abs(at - c))) - 4) / 14);
  for (let i = 0; i < steps; i++) times.push(times[i] + ds / speed((i + .5) * ds));
  return { length, ds, times, total: times[steps], corners };
}

export function city(scene, { ROOF_GAP, STREET_Y }) {
  const mid = ROOF_GAP / 2;
  // right-hand traffic: one speed and even gaps per lane, so nothing overlaps
  const driving = [];
  [['egyptian-microbus', 'white-taxi-sedan', 'city-transit-bus', '1980s-boxy-sedan', 'red-hot-hatchback', 'silver-sedan-car'],
   ['white-taxi-sedan', '1980s-boxy-sedan', 'egyptian-microbus', 'silver-sedan-car', 'city-transit-bus', 'red-hot-hatchback']]
    .forEach((lane, side) => {
      const path = route(mid, STREET_Y, side ? -1 : 1), table = timetable(path);
      lane.forEach((name, i) => {
        const object = car(name);
        scene.add(object);
        driving.push({ object, path, table, time: (i + side / 2) * table.total / lane.length });
      });
    });

  // pavements between the two buildings: shops against the walls, then street furniture by the road
  for (const [z, face, shift] of [[9, Math.PI, 0], [mid * 2 - 9, 0, 4]]) {
    ['loja_esquina', 'mercado', 'loja_esquina', 'mercado', 'loja_esquina', 'mercado'].forEach((name, i) =>
      place(scene, name, 2.6, -24 + shift + i * 9, STREET_Y, z, face));
  }
  for (let x = -40; x <= 40; x += 16) {
    place(scene, 'poste_luz', 3.2, x, STREET_Y, mid - 4.2, -Math.PI / 2);
    place(scene, 'poste_energia', 3.4, x + 8, STREET_Y, mid + 4.2);
  }
  place(scene, 'ponto_onibus', 2.6, -15.5, STREET_Y, mid + 6.4);
  place(scene, 'semaforo', 3, 14, STREET_Y, mid - 4.3, Math.PI);
  place(scene, 'quiosque', 2.6, -10.5, STREET_Y, mid - 7);
  for (const [x, z] of [[2.5, mid + 6.2], [-19.5, mid - 6.2], [11.5, mid + 6.2]]) place(scene, 'banco_praca', 2.6, x, STREET_Y, z);
  for (const x of [-4, 12, 26]) place(scene, 'lixeira', 2.4, x, STREET_Y, mid + 5.8);
  let clock = 0;
  const drive = dt => {
    clock += dt;
    for (const c of driving) {
      const { times, ds, total, length, corners } = c.table;
      c.time = (c.time + dt) % total;
      let low = 0, high = times.length - 1;
      while (high - low > 1) { const half = low + high >> 1; if (times[half] > c.time) high = half; else low = half; }
      const at = Math.min(length, (low + (c.time - times[low]) / (times[high] - times[low])) * ds);
      const heading = c.path.getTangentAt(at / length);
      c.object.position.copy(c.path.getPointAt(at / length));
      c.object.rotation.y = Math.atan2(-heading.z, heading.x);
      const turning = corners.some(corner => corner - at < 18 && at - corner < 5);
      c.object.userData.blink(turning && clock % .8 < .4);
    }
  };
  drive(0);
  return dt => {
    drive(dt);
  };
}
