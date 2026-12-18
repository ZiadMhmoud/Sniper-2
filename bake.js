// دمج المجسمات الثابتة: كل الخامات المتشابهة تبقى أمر رسم واحد
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const shared = new Map();
function share(m) {
  const map = m.map?.source.uuid ?? '';
  const key = [m.type, m.color.getHex(), map, m.side, m.fog, m.flatShading, m.roughness, m.metalness].join();
  if (!shared.has(key)) {
    const copy = m.clone();
    if (m.map) { copy.map = m.map.clone(); copy.map.repeat.set(1, 1); copy.map.needsUpdate = true; }   // the repeat moves into the UVs
    shared.set(key, copy);
  }
  return shared.get(key);
}

const CELL = 90;
export function bake(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const whole = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const materials = [o.material].flat();
    const parts = Array.isArray(o.material) ? o.geometry.groups : [{ start: 0, count: whole.attributes.position.count, materialIndex: 0 }];
    for (const { start, count, materialIndex } of parts) {
      const source = materials[materialIndex], g = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'uv']) {
        const a = whole.attributes[name];
        const data = a ? Float32Array.from({ length: count * a.itemSize }, (_, i) => a.getComponent(start + (i / a.itemSize | 0), i % a.itemSize))
          : new Float32Array(count * 2);
        g.setAttribute(name, new THREE.BufferAttribute(data, name === 'uv' ? 2 : 3));
      }
      if (source.map) {
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * source.map.repeat.x, uv.getY(i) * source.map.repeat.y);
      }
      g.applyMatrix4(o.matrixWorld);
      g.computeBoundingBox();
      const material = share(source), { min } = g.boundingBox;
      const key = material.uuid + ',' + Math.floor(min.x / CELL) + ',' + Math.floor(min.z / CELL);
      (groups.get(key) ?? groups.set(key, { material, list: [] }).get(key)).list.push(g);
    }
  });
  const out = new THREE.Group();
  for (const { material, list } of groups.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), material);
    m.receiveShadow = true;
    out.add(m);
  }
  return out;
}
