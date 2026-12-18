// عربيات من mint.gg (CC0): وشها ناحية +Z وطولها 1.9 في الملف، فبنمدها لطولها الحقيقي
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const LENGTH = {                      // metres, nose to tail
  'egyptian-microbus': 4.7, 'white-taxi-sedan': 4.4, '1980s-boxy-sedan': 4.3,
  'silver-sedan-car': 4.6, 'red-hot-hatchback': 4.1, 'city-transit-bus': 9.5,
};
const loader = new GLTFLoader(), loaded = {};

function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), fade = g.createRadialGradient(32, 32, 8, 32, 32, 32);
  fade.addColorStop(0, '#000b'); fade.addColorStop(.7, '#0007'); fade.addColorStop(1, '#0000');
  g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
}
const shadow = softShadow(), plane = new THREE.PlaneGeometry(1, 1), lamp = new THREE.BoxGeometry(.06, .11, .22);
const red = new THREE.MeshBasicMaterial({ color: 0xff2a1a }), amber = new THREE.MeshBasicMaterial({ color: 0xffa21a });

// the car drives toward +x; userData.blink(on) flashes its right-hand indicators
export function car(name) {
  const group = new THREE.Group(), indicators = [];
  group.userData.blink = on => indicators.forEach(i => i.visible = on);
  (loaded[name] ??= loader.loadAsync(`assets/city/${name}.glb`)).then(({ scene }) => {
    const body = scene.clone(), box = new THREE.Box3().setFromObject(body);
    const scale = LENGTH[name] / (box.max.z - box.min.z), centre = box.getCenter(new THREE.Vector3());
    body.scale.setScalar(scale);
    body.position.set(-centre.x * scale, -box.min.y * scale, -centre.z * scale);
    const turned = new THREE.Group(); turned.rotation.y = Math.PI / 2; turned.add(body); group.add(turned);
    turned.updateMatrixWorld(true);
    const size = box.getSize(new THREE.Vector3()).multiplyScalar(scale), length = size.z, width = size.x;
    const under = new THREE.Mesh(plane, shadow);
    under.rotation.x = -Math.PI / 2; under.position.y = .07; under.scale.set(length * 1.12, width * 1.35, 1);
    group.add(under);
    // lamps sit on the bodywork: a ray from outside finds the surface (the group is still at the origin here)
    const probe = turned.clone(); probe.updateMatrixWorld(true);
    const ray = new THREE.Raycaster();
    const on = (end, side, material) => {
      ray.set(new THREE.Vector3(end * length, size.y * .42, side * width * .33), new THREE.Vector3(-end, 0, 0));
      const hit = ray.intersectObject(probe)[0];
      if (!hit) return null;
      const m = new THREE.Mesh(lamp, material); m.position.copy(hit.point); group.add(m);
      return m;
    };
    on(-1, -1, red); on(-1, 1, red);
    for (const end of [-1, 1]) {
      const i = on(end, 1, amber);
      if (i) { i.position.z += .14; i.scale.z = .5; i.visible = false; indicators.push(i); }
    }
  }, e => console.error(e));
  return group;
}
