// ready-made apartment blocks (Mint, CC0), shared by the near neighbours and the far city. Front of a model is +Z
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader(), cache = {};
function load(name) {
  cache[name] ??= loader.loadAsync('assets/city/' + name + '.glb').then(({ scene }) => {
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.material = new THREE.MeshLambertMaterial({ map: o.material.map });   // cheaper than the glTF PBR material
      o.receiveShadow = true;
    });
    return { scene, size: new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3()), min: new THREE.Box3().setFromObject(scene).min };
  });
  return cache[name];
}

// a block in the lot at (x, z): w wide, h tall, turned to face (0, mid); a clone shares geometry and material
export function block(parent, name, x, y, z, w, h, mid, near) {
  return load(name).then(({ scene, size, min }) => {
    const m = scene.clone(), k = near ? h / size.y : Math.min(h / size.y, w / Math.max(size.x, size.z));   // far ones must fit their lot
    const dx = -x, dz = mid - z, side = Math.sign(x);
    m.scale.setScalar(k);
    m.rotation.y = Math.abs(dx) > Math.abs(dz) ? Math.sign(dx) * Math.PI / 2 : dz > 0 ? 0 : Math.PI;
    // the near ones keep the wall nearest the roofs where it was
    m.position.set(near ? side * (Math.abs(x) - w / 2 + size.z * k / 2) : x, y - min.y * k, z);
    parent.add(m);
    return m;
  });
}
