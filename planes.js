// طيارات بتعدّي في السما. اضربها تقع على الخصم (والخصم يقدر يعملها فيك).
// المجسم: EVTOL من github.com/amvlab/aircraft-models (CC BY 4.0). بنقسمه لجسم وجناحين: الجناحين بيتكسروا لما تخبط
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SPAN = 8;                          // metres, wing tip to wing tip
const NOSE = 1;                          // +1 / -1: which way the model's long axis points
const SPEED = 15, PUSH = 26, GRAVITY = 9.8, BLAST = 6;
const between = (a, b) => a + Math.random() * (b - a);
const ringMat = new THREE.MeshBasicMaterial({ color: 0xff3b2e, transparent: true, opacity: .55, side: THREE.DoubleSide, depthWrite: false });
const ball = new THREE.SphereGeometry(1, 14, 10);
const UP = new THREE.Vector3(0, 1, 0);

// hooks: collide(from, to) -> point|null, support(x, y, z) -> ground height under that spot,
// smoke(at) unused, boom(at, radius), warn(plane). active() says whether planes may fly
export function makePlanes(scene, { active, hooks }) {
  const planes = [], targets = [], wrecks = [], fx = [];
  let template, wait = between(5, 9);

  // ---------- model: body + two wings, as three geometries already in "nose +x, up +y" space ----------
  new GLTFLoader().loadAsync('assets/city/EVTOL_nologo.glb').then(({ scene: m }) => {
    let mesh; m.traverse(o => { if (o.isMesh) mesh = o; });
    const aligned = new THREE.Group(); aligned.add(m);
    aligned.updateMatrixWorld(true);
    let size = new THREE.Box3().setFromObject(aligned).getSize(new THREE.Vector3());
    // turn it so the wings run along z and the nose is +x (the span is the longer horizontal side)
    aligned.rotation.y = size.x > size.z ? NOSE * Math.PI / 2 : NOSE < 0 ? Math.PI : 0;
    aligned.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(aligned), c = box.getCenter(new THREE.Vector3()); size = box.getSize(new THREE.Vector3());
    const k = SPAN / size.z;
    aligned.scale.setScalar(k); aligned.position.copy(c).multiplyScalar(-k);
    aligned.updateMatrixWorld(true);
    // everything below is in that space. Wings: triangles further out than 37% of the half span
    const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld), p = g.attributes.position, ix = g.index, lists = { body: [], left: [], right: [] };
    for (let n = 0; n < ix.count; n += 3) {
      const z = (p.getZ(ix.getX(n)) + p.getZ(ix.getX(n + 1)) + p.getZ(ix.getX(n + 2))) / 3;
      // the file has a mirroring scale: swap two corners so the faces keep pointing outwards
      lists[z < -SPAN * .185 ? 'left' : z > SPAN * .185 ? 'right' : 'body'].push(ix.getX(n), ix.getX(n + 2), ix.getX(n + 1));
    }
    const geoms = {}, centers = {};
    for (const [name, list] of Object.entries(lists)) {
      geoms[name] = g.clone(); geoms[name].setIndex(list);
      centers[name] = new THREE.Vector3();
      if (name !== 'body') { geoms[name].computeBoundingBox(); geoms[name].boundingBox.getCenter(centers[name]); geoms[name].translate(-centers[name].x, -centers[name].y, -centers[name].z); }   // a wing tumbles about its own middle
    }
    template = { geoms, centers, map: mesh.material.map };
  }, () => {});

  // one plane: its own material (so a wreck can be scorched), three meshes
  function build() {
    const material = new THREE.MeshLambertMaterial({ map: template.map }), out = {}, group = new THREE.Group();
    for (const name of ['body', 'left', 'right']) { out[name] = new THREE.Mesh(template.geoms[name], material); out[name].position.copy(template.centers[name]); out[name].castShadow = true; group.add(out[name]); }
    return { group, out, material };
  }

  // ---------- effects: spheres that grow, drift and fade ----------
  function puff(at, { color, add = false, from, to, life, vel, gravity = 0, opacity = .8 }) {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
    const mesh = new THREE.Mesh(ball, material); mesh.position.copy(at); mesh.scale.setScalar(from); scene.add(mesh);
    fx.push({ mesh, from, to, life, age: 0, vel, gravity, opacity });
  }
  const r = n => (Math.random() - .5) * n;
  function explode(at) {
    puff(at, { color: 0xfff2b0, add: true, from: 1.2, to: 5, life: .7, vel: new THREE.Vector3(), opacity: 1 });
    puff(at, { color: 0xff7a1a, add: true, from: 2, to: 7.5, life: .95, vel: new THREE.Vector3(0, 1, 0), opacity: .9 });
    puff(at, { color: 0xc83a0a, add: true, from: 2.5, to: 9, life: 1.2, vel: new THREE.Vector3(0, 1.5, 0), opacity: .7 });
    for (let i = 0; i < 14; i++) puff(at.clone().add(new THREE.Vector3(r(4), r(2), r(4))), { color: 0x2c2a28, from: 1, to: between(2.5, 4.5), life: between(2.5, 4.5), vel: new THREE.Vector3(r(5), between(2, 6), r(5)), opacity: .4 });
    for (let i = 0; i < 40; i++) puff(at, { color: 0xffa040, add: true, from: .12, to: .04, life: between(.8, 1.8), vel: new THREE.Vector3(r(26), between(4, 16), r(26)), gravity: GRAVITY, opacity: 1 });
    const ring = new THREE.Mesh(new THREE.RingGeometry(.8, 1, 40), new THREE.MeshBasicMaterial({ color: 0xffe0a0, transparent: true, opacity: .8, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.copy(at).y += .15; scene.add(ring);
    fx.push({ mesh: ring, from: 1, to: BLAST * 1.4, life: .55, age: 0, vel: new THREE.Vector3(), gravity: 0, opacity: .8 });
  }
  const flame = at => puff(at, { color: 0xff8a2a, add: true, from: .5, to: 1.3, life: .45, vel: new THREE.Vector3(r(.6), between(1.5, 3), r(.6)), opacity: .85 });
  const smoke = at => puff(at, { color: 0x3a3835, from: .4, to: between(1.4, 2.4), life: between(1.8, 2.8), vel: new THREE.Vector3(between(.2, 1.2), between(1.2, 2.4), r(.8)), opacity: .3 });
  function fxUpdate(dt) {
    for (let i = fx.length - 1; i >= 0; i--) {
      const f = fx[i], t = (f.age += dt) / f.life;
      if (t >= 1) { scene.remove(f.mesh); f.mesh.material.dispose(); fx.splice(i, 1); continue; }
      f.vel.y -= f.gravity * dt; f.mesh.position.addScaledVector(f.vel, dt);
      f.mesh.scale.setScalar(THREE.MathUtils.lerp(f.from, f.to, Math.sqrt(t)));
      f.mesh.material.opacity = f.opacity * (1 - t) ** 1.3;
    }
  }

  // ---------- planes ----------
  function spawn() {
    const dir = Math.random() < .5 ? 1 : -1, built = build();
    const pivot = new THREE.Group(); pivot.add(built.group);
    if (dir < 0) pivot.rotation.y = Math.PI;
    const root = new THREE.Group(); root.add(pivot);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(SPAN * 1.2, 2.5, SPAN * 1.2), new THREE.MeshBasicMaterial({ visible: false }));   // generous, invisible
    root.add(hull);
    const plane = { root, pivot, ...built, hull, dir, state: 'fly', v: new THREE.Vector3(dir * SPEED, 0, 0), roll: 0, rollSpeed: 0, smoke: 0, ring: null, left: 0 };
    hull.userData.plane = plane;
    root.position.set(-dir * 140, between(26, 34), between(6, 28));
    scene.add(root); planes.push(plane); plane.sound = hooks.spawn?.(plane); targets.push(hull);
    return plane;
  }
  function drop(plane) {
    planes.splice(planes.indexOf(plane), 1); targets.splice(targets.indexOf(plane.hull), 1);
    if (plane.ring) scene.remove(plane.ring);
  }
  function remove(plane) { plane.sound?.stop(); drop(plane); scene.remove(plane.root); }

  // where a plane at p with velocity v ends up at roof height, ignoring collisions
  function landing(p, v) {
    p = p.clone(); v = v.clone();
    for (let t = 0; t < 6 && p.y > 0; t += .05) { v.y -= GRAVITY * .05; p.addScaledVector(v, .05); }
    return p.setY(0);
  }
  // shot down: it keeps most of its speed and gets knocked along the bullet. Where it lands is physics, not aim
  function shoot(plane, bulletDir) {
    if (plane.state !== 'fly') return;
    plane.state = 'fall'; plane.left = 9;
    plane.sound?.stop(); plane.sound = hooks.fall?.(plane);          // engine sound off, falling whistle on
    plane.v.multiplyScalar(.25).addScaledVector(bulletDir, PUSH);   // the bullet decides where it goes
    plane.rollSpeed = between(.8, 1.6) * (Math.random() < .5 ? -1 : 1);
    // rough landing spot (no collisions): the red ring
    const p = plane.root.position.clone();
    plane.landing = landing(p, plane.v);
    plane.ring = new THREE.Mesh(new THREE.RingGeometry(BLAST - .4, BLAST, 40), ringMat);
    plane.ring.rotation.x = -Math.PI / 2; plane.ring.position.set(p.x, .06, p.z);
    scene.add(plane.ring);
    hooks.warn?.(plane);
  }

  // it hits something: boom, the wings come off, the body stays as a burning wreck
  function crash(plane, at, normal) {
    plane.sound?.stop(); drop(plane);
    const heading = Math.atan2(-plane.v.z, plane.v.x);
    // wings keep their flight pose and tumble away
    const wings = [];
    for (const [name, side] of [['left', -1], ['right', 1]]) {
      const wing = plane.out[name]; scene.attach(wing);
      const across = new THREE.Vector3(-Math.sin(heading + Math.PI / 2), 0, -Math.cos(heading + Math.PI / 2)).multiplyScalar(side);
      wing.userData = { v: across.multiplyScalar(between(3, 6)).add(new THREE.Vector3(0, between(7, 12), 0)).addScaledVector(plane.v, .15), spin: new THREE.Vector3(r(7), r(5), r(7)), rest: false, bounces: 0 };
      wings.push(wing);
    }
    // the body: where it hit, nose down a little and rolled, then it drops onto whatever is under it
    const wreck = new THREE.Group(); wreck.add(plane.out.body);
    wreck.position.copy(at).addScaledVector(normal, .3);
    wreck.rotation.set(between(-.3, .3), heading, between(.12, .4), 'YXZ');
    scene.remove(plane.root); scene.add(wreck);
    plane.material.color.setScalar(.25);                   // scorched
    wreck.userData = { burn: 26, t: 0, wings };
    wrecks.push(wreck);
    if (wrecks.length > 3) { const old = wrecks.shift(); for (const w of old.userData.wings) scene.remove(w); scene.remove(old); }
    explode(at.clone());
    hooks.boom(at.clone(), BLAST);
  }

  function update(dt) {
    if (template && active()) {
      wait -= dt;
      if (wait <= 0 && planes.length < 2) { spawn(); wait = between(14, 24); }
    }
    for (const plane of [...planes]) {
      const p = plane.root.position;
      if (plane.state === 'fly') {
        p.addScaledVector(plane.v, dt);
        if (Math.abs(p.x) > 150 || !active()) remove(plane);
        continue;
      }
      // diving: nose follows the velocity, slow roll, engine burning
      const from = p.clone();
      plane.v.y -= GRAVITY * dt; p.addScaledVector(plane.v, dt);
      const forward = plane.v.clone().normalize();
      plane.roll += plane.rollSpeed * dt;
      const side = new THREE.Vector3().crossVectors(UP, forward).normalize(), up = new THREE.Vector3().crossVectors(forward, side);
      plane.pivot.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(forward, up, side.negate()).multiply(new THREE.Matrix4().makeRotationX(plane.roll)));
      plane.ring.material.opacity = .35 + .25 * Math.sin(performance.now() / 90);
      if ((plane.smoke -= dt) <= 0) { plane.smoke = .05; flame(p.clone().add(new THREE.Vector3(r(1), r(.6), r(1)))); smoke(p.clone()); }
      const hit = hooks.collide(from, p.clone());
      if (hit) crash(plane, hit.point, hit.normal);
      else if ((plane.left -= dt) <= 0 || p.y <= hooks.support(p.x, p.y, p.z)) crash(plane, new THREE.Vector3(p.x, Math.max(hooks.support(p.x, p.y, p.z), p.y), p.z), UP);
    }
    // wrecks: settle, burn, wings tumble
    for (const w of wrecks) {
      const d = w.userData; d.t += dt;
      const rest = hooks.support(w.position.x, w.position.y + 1.5, w.position.z) + .55;      // follows the ground: a building falling away takes it down
      if (w.position.y > rest) w.position.y = Math.max(rest, w.position.y - 6 * dt);
      if (d.t < d.burn) {
        if (Math.random() < dt * 14) flame(w.position.clone().add(new THREE.Vector3(r(2), .6 + Math.random(), r(2))));
        if (Math.random() < dt * 9) smoke(w.position.clone().add(new THREE.Vector3(r(1.5), 1, r(1.5))));
      }
      for (const wing of d.wings ?? []) {
        const u = wing.userData; if (u.rest) continue;
        u.v.y -= GRAVITY * dt; wing.position.addScaledVector(u.v, dt);
        wing.rotation.x += u.spin.x * dt; wing.rotation.y += u.spin.y * dt; wing.rotation.z += u.spin.z * dt;
        const floor = hooks.support(wing.position.x, wing.position.y + 1, wing.position.z) + .15;
        if (wing.position.y < floor && u.v.y < 0) {
          wing.position.y = floor;
          if (++u.bounces > 2) { u.rest = true; wing.rotation.x = wing.rotation.z = 0; }
          else { u.v.y *= -.3; u.v.x *= .5; u.v.z *= .5; u.spin.multiplyScalar(.5); }
        }
        if (Math.random() < dt * 3) smoke(wing.position.clone());
      }
    }
    fxUpdate(dt);
  }
  const clear = () => {
    [...planes].forEach(remove);
    for (const w of wrecks.splice(0)) { for (const wing of w.userData.wings ?? []) scene.remove(wing); scene.remove(w); }
    for (const f of fx.splice(0)) { scene.remove(f.mesh); f.mesh.material.dispose(); }
  };
  // where it would come down if shot along bulletDir right now (the bot uses it to choose its moment)
  const predict = (plane, bulletDir) => landing(plane.root.position, plane.v.clone().multiplyScalar(.25).addScaledVector(bulletDir, PUSH));
  return { targets, update, shoot, predict, planes, clear, wrecks, BLAST, puff };
}
