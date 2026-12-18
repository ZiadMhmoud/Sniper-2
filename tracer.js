// شكل طلقة الخصم وهي جاية: وميض، رصاصة منوّرة بذيل، وشرار عند الخبطة
import * as THREE from 'three';

const SPEED = 145;                      // readable, but less floaty than the original slow tracer
const canvas = document.createElement('canvas');
canvas.width = canvas.height = 64;
const g = canvas.getContext('2d'), fade = g.createRadialGradient(32, 32, 0, 32, 32, 32);
for (const [stop, color] of [[0, '#fff'], [.25, '#ffe9a0'], [.55, '#ff8a1ecc'], [1, '#ff5a0000']]) fade.addColorStop(stop, color);
g.fillStyle = fade; g.fillRect(0, 0, 64, 64);
const map = new THREE.CanvasTexture(canvas);
const glowing = { blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false };
const glowMats = {
  enemy: new THREE.SpriteMaterial({ map, color: 0xff714c, ...glowing }),
  player: new THREE.SpriteMaterial({ map, color: 0xffefb0, ...glowing }),
};
const trailGeo = new THREE.CylinderGeometry(.018, 0, 1, 6, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5);
const trailMats = {
  enemy: new THREE.MeshBasicMaterial({ color: 0xff6345, opacity: .72, ...glowing }),
  player: new THREE.MeshBasicMaterial({ color: 0xffd77d, opacity: .68, ...glowing }),
};
const bulletMats = { enemy: new THREE.MeshBasicMaterial({ color: 0xffa07a }), player: new THREE.MeshBasicMaterial({ color: 0xffe6a3 }) };
const bulletGeo = new THREE.CylinderGeometry(.018, .018, .12, 6).rotateX(Math.PI / 2);

const glow = (size, side) => { const s = new THREE.Sprite(glowMats[side]); s.scale.setScalar(size); return s; };

export function makeTracers(scene) {
  const flying = [], fading = [];
  const flash = (at, size, life, side) => {
    const s = glow(size, side); s.position.copy(at); scene.add(s);
    fading.push({ object: s, life, v: null });
  };
  function fire(from, to, arrive, side = 'enemy') {
    const dir = to.clone().sub(from), length = dir.length();
    dir.normalize();
    const object = new THREE.Group(), trail = new THREE.Mesh(trailGeo, trailMats[side]);
    object.add(new THREE.Mesh(bulletGeo, bulletMats[side]), trail, glow(.42, side));
    object.position.copy(from);
    object.lookAt(to);
    scene.add(object);
    flying.push({ object, trail, from: from.clone(), dir, length, gone: 0, arrive, side });
    flash(from.clone().addScaledVector(dir, .85), 1.1, .07, side);      // muzzle
  }
  function update(dt) {
    for (let i = flying.length - 1; i >= 0; i--) {
      const b = flying[i];
      b.gone = Math.min(b.length, b.gone + SPEED * dt);
      b.object.position.copy(b.from).addScaledVector(b.dir, b.gone);
      b.trail.scale.z = Math.max(.01, Math.min(5, b.gone));
      if (b.gone < b.length) continue;
      scene.remove(b.object);
      flying.splice(i, 1);
      flash(b.object.position, .68, .1, b.side);
      for (let n = 0; n < 5; n++) {                               // a few short sparks; keep particle cost low
        const s = glow(.055, b.side); s.position.copy(b.object.position); scene.add(s);
        const v = new THREE.Vector3(Math.random() - .5, Math.random(), Math.random() - .5).multiplyScalar(3).addScaledVector(b.dir, -1.2);
        fading.push({ object: s, life: .22, v });
      }
      b.arrive();
    }
    for (let i = fading.length - 1; i >= 0; i--) {
      const f = fading[i];
      if (f.v) { f.v.y -= 12 * dt; f.object.position.addScaledVector(f.v, dt); }
      if ((f.life -= dt) <= 0) { scene.remove(f.object); fading.splice(i, 1); }
    }
  }
  return { fire, update };
}
