// things that break: cover chips away under fire and falls apart, neighbouring buildings can be flattened by a crashing plane
import * as THREE from 'three';

const between = (a, b) => a + Math.random() * (b - a);
const r = n => (Math.random() - .5) * n;
const chunk = new THREE.BoxGeometry(1, 1, 1);
const GRAVITY = 9.8, COLLAPSE = 3.2;
const DUST = { color: 0xcdb99a, from: 1.5, to: 6, life: 3, opacity: .45 };

// covers: [{ meshes, extras, boxes, hp }] (the same cover on both roofs breaks together)
// hooks: puff (from planes), floor(x, z) height of the deck under a point, enabled() (off online: nothing is synced)
export function makeDestruction(scene, { solid, boxes, puff, floor, enabled, sound }) {
  const covers = [], debris = [], falling = [], rubble = [];
  let neighbours = [];

  const register = (meshes, extras, hp, kind) => {
    const cover = { meshes, extras, hp, max: hp, kind, gone: false, boxes: meshes.map(m => m.userData.box).filter(Boolean) };
    meshes.forEach(m => m.userData.cover = cover);
    covers.push(cover);
  };

  function scatter(at, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const s = between(.08, .3), mesh = new THREE.Mesh(chunk, new THREE.MeshLambertMaterial({ color }));
      mesh.scale.set(s, s * between(.5, 1), s * between(.5, 1)); mesh.position.copy(at).add(new THREE.Vector3(r(.4), r(.4), r(.4)));
      mesh.castShadow = true; scene.add(mesh);
      debris.push({ mesh, v: new THREE.Vector3(r(speed), between(1, speed * .8), r(speed)), spin: new THREE.Vector3(r(9), r(9), r(9)), age: 0, rest: false });
    }
    while (debris.length > 90) { const d = debris.shift(); scene.remove(d.mesh); d.mesh.material.dispose(); }
  }

  function destroy(cover) {
    cover.gone = true;
    sound('plate', { volume: .9, rate: .7 }); sound(cover.kind === 'metal' ? 'metal' : 'soft', { volume: 1, rate: .6 });
    for (const m of cover.meshes) {
      m.visible = false;
      const i = solid.indexOf(m); if (i >= 0) solid.splice(i, 1);
      const c = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()), size = new THREE.Box3().setFromObject(m).getSize(new THREE.Vector3());
      scatter(c, m.userData.color, Math.round(8 + size.x * size.y * size.z * 2), 5);
      puff(c, { ...DUST, from: .6, to: 2.8, life: 1.8, vel: new THREE.Vector3(0, .6, 0) });
    }
    cover.extras.forEach(e => e.visible = false);
    for (const b of cover.boxes) { const i = boxes.indexOf(b); if (i >= 0) boxes.splice(i, 1); }
  }

  // a bullet hit: chips fly, and after enough of them the cover goes
  function chip(mesh, point) {
    const cover = mesh.userData.cover;
    if (!cover || cover.gone || !enabled()) return;
    scatter(point, mesh.userData.color, 5, 3.5);
    mesh.material.color.multiplyScalar(.9);                      // it looks more battered with every hit
    sound(cover.kind, { volume: .8 });
    if (--cover.hp <= 0) destroy(cover);
  }

  function collapse(n, at) {
    n.fallen = true; n.t = 0; n.scale0 = n.mesh.scale.y;
    sound('punch', { volume: 1.5, rate: .35, wet: .6 }); sound('soft', { volume: 1.3, rate: .4, wet: .6 }); setTimeout(() => sound('plate', { volume: .9, rate: .3, wet: .6 }), 700); const away = n.box.getCenter(new THREE.Vector3()).sub(at); away.y = 0; away.normalize();   // it topples away from the blast
    n.tilt = new THREE.Vector2(away.z * .32 + r(.08), -away.x * .32 + r(.08));
    scatter(n.box.getCenter(new THREE.Vector3()).setY(n.box.max.y), 0xb89a74, 30, 7); n.home = n.mesh.position.clone();
    falling.push(n);
  }
  const size = new THREE.Vector3(), mid = new THREE.Vector3();
  // an explosion at `at`: cover nearby breaks, a building it is touching falls down
  function blast(at, radius) {
    if (!enabled()) return;
    for (const cover of covers) {
      if (cover.gone) continue;
      if (cover.meshes.some(m => new THREE.Box3().setFromObject(m).distanceToPoint(at) < radius * .8)) destroy(cover);
    }
    for (const n of neighbours) if (!n.fallen && n.box.distanceToPoint(at) < 4.5) collapse(n, at);
  }

  // does the segment from -> to enter a standing building? { point, normal } like a raycast hit
  function hitBuilding(from, to) {
    let best = null;
    const dir = to.clone().sub(from), len = dir.length(); dir.divideScalar(len);
    for (const n of neighbours) {
      if (n.fallen) continue;
      const p = new THREE.Ray(from, dir).intersectBox(n.box, new THREE.Vector3());
      if (!p || p.distanceTo(from) > len || (best && p.distanceTo(from) > best.d)) continue;
      const out = p.clone().sub(n.box.getCenter(mid));
      const half = n.box.getSize(size).multiplyScalar(.5);
      const k = [Math.abs(out.x) / half.x, Math.abs(out.y) / half.y, Math.abs(out.z) / half.z], axis = k.indexOf(Math.max(...k));
      best = { d: p.distanceTo(from), point: p, normal: new THREE.Vector3().setComponent(axis, Math.sign(out.getComponent(axis))) };
    }
    return best;
  }
  // roof height of a building standing (or half fallen) under x, z, if the point is above it
  function topAt(x, z) {
    let top = -Infinity;
    for (const n of neighbours) {
      if (x < n.box.min.x || x > n.box.max.x || z < n.box.min.z || z > n.box.max.z) continue;
      const height = n.box.max.y - n.box.min.y;
      top = Math.max(top, n.box.min.y + height * (n.fallen ? n.mesh.scale.y / n.scale0 : 1));
    }
    return top;
  }

  function update(dt) {
    for (const d of debris) {
      if (d.rest) continue;
      d.v.y -= GRAVITY * dt; d.mesh.position.addScaledVector(d.v, dt);
      d.mesh.rotation.x += d.spin.x * dt; d.mesh.rotation.y += d.spin.y * dt; d.mesh.rotation.z += d.spin.z * dt;
      const ground = floor(d.mesh.position.x, d.mesh.position.z) + d.mesh.scale.y / 2;
      if (d.mesh.position.y < ground) {
        d.mesh.position.y = ground;
        if (Math.abs(d.v.y) < 1.5) d.rest = true; else { d.v.y *= -.35; d.v.x *= .6; d.v.z *= .6; d.spin.multiplyScalar(.5); }
      }
    }
    for (let i = falling.length - 1; i >= 0; i--) {
      const n = falling[i], m = n.mesh, t = (n.t += dt) / COLLAPSE, e = Math.min(1, t) ** 2;
      m.scale.y = n.scale0 * (1 - .93 * e);
      m.rotation.x = n.tilt.x * e; m.rotation.z = n.tilt.y * e;
      const shake = (1 - e) * .2 * (t < 1 ? 1 : 0);
      m.position.set(n.home.x + r(shake), n.home.y, n.home.z + r(shake));
      if (t < 1 && Math.random() < dt * 40) {
        const box = n.box, edge = new THREE.Vector3(between(box.min.x, box.max.x), box.min.y + between(.5, 3), between(box.min.z, box.max.z));
        puff(edge, { ...DUST, vel: new THREE.Vector3(r(5), between(.5, 2), r(5)) });
      }
      if (t >= 1) {
        falling.splice(i, 1);
        const box = n.box, w = box.max.x - box.min.x, d = box.max.z - box.min.z;      // the pile it leaves
        for (let k = 0; k < 28; k++) {
          const s = between(.5, 1.8), c = new THREE.Mesh(chunk, new THREE.MeshLambertMaterial({ color: [0xb89a74, 0x9c7a5a, 0xcbb48f, 0x7d6650][k & 3] }));
          c.scale.set(s, s * between(.4, .9), s * between(.6, 1.2)); c.rotation.set(r(.8), r(3), r(.8));
          c.position.set(box.min.x + w * Math.random(), box.min.y + s * .3 + Math.random() * 1.2, box.min.z + d * Math.random());
          c.castShadow = true; scene.add(c); rubble.push(c);
        }
      }
    }
  }

  function reset() {
    for (const c of covers) {
      if (!c.gone) { c.hp = c.max; c.meshes.forEach(m => m.material.color.setHex(m.userData.color)); continue; }
      c.gone = false; c.hp = c.max; c.extras.forEach(e => e.visible = true);
      c.meshes.forEach(m => { m.visible = true; m.material.color.setHex(m.userData.color); solid.push(m); });
      boxes.push(...c.boxes);
    }
    for (const n of neighbours) if (n.fallen) {
      n.fallen = false; n.mesh.scale.y = n.scale0; n.mesh.rotation.set(0, n.mesh.rotation.y, 0); n.mesh.position.copy(n.home);
    }
    falling.length = 0;
    for (const x of [...debris.splice(0), ...rubble.splice(0).map(mesh => ({ mesh }))]) { scene.remove(x.mesh); x.mesh.material.dispose(); }
  }
  return { register, chip, blast, hitBuilding, topAt, update, reset, setNeighbours: list => neighbours = list };
}
