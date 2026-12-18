// Low-poly pedestrians with lightweight procedural walking and fall animations.
import * as THREE from 'three';

const PER_SIDE = 6, END = 52, NEAR = 4.6, FAR = 5.15, SPEED = 1.05, PAVEMENT = .035;

// a long thin loop on one pavement: up the inner line, turn, back down the outer one. Nobody overlaps or teleports
function loop(mid, side) {
  const length = 4 * END, turn = Math.PI * (FAR - NEAR) / 2, total = length + 2 * turn, r = (FAR - NEAR) / 2, centre = (FAR + NEAR) / 2;
  return { total, at(s, out) {
    s = THREE.MathUtils.euclideanModulo(s, total);
    let x, d, dx, dd;
    if (s < 2 * END) { x = -END + s; d = NEAR; dx = 1; dd = 0; }
    else if (s < 2 * END + turn) { const a = (s - 2 * END) / r; x = END + Math.sin(a) * r; d = centre - Math.cos(a) * r; dx = Math.cos(a); dd = Math.sin(a); }
    else if (s < length + turn) { x = END - (s - 2 * END - turn); d = FAR; dx = -1; dd = 0; }
    else { const a = (s - length - turn) / r; x = -END - Math.sin(a) * r; d = centre + Math.cos(a) * r; dx = -Math.cos(a); dd = -Math.sin(a); }
    out.x = x; out.z = mid + side * d;
    out.heading = Math.atan2(dx, side * dd);              // models face +Z
  } };
}

export function makePeople(scene, { mid, y }) {
  const proxy = new THREE.CapsuleGeometry(.24, .82, 2, 6), hidden = new THREE.MeshBasicMaterial({ visible: false });
  const bodyGeo = new THREE.CapsuleGeometry(.17, .46, 2, 6), headGeo = new THREE.SphereGeometry(.105, 7, 5);
  const limbGeo = new THREE.CapsuleGeometry(.055, .31, 2, 5), legGeo = new THREE.CapsuleGeometry(.07, .36, 2, 5);
  const outfits = [0x47604d, 0x6a5140, 0x354b5b, 0x725046], skin = new THREE.MeshLambertMaterial({ color: 0xb9825a });
  const materials = outfits.map(color => new THREE.MeshLambertMaterial({ color, flatShading: true }));
  const dark = new THREE.MeshLambertMaterial({ color: 0x292b2a, flatShading: true });
  const list = [];
  function makeWalker(index) {
    const visual = new THREE.Group(), material = materials[index % materials.length], arms = [], legs = [];
    const add = (geometry, mat, pos, parent = visual) => { const m = new THREE.Mesh(geometry, mat); m.position.set(...pos); m.castShadow = true; parent.add(m); return m; };
    add(bodyGeo, material, [0, .9, 0]); add(headGeo, skin, [0, 1.31, .015]);
    add(new THREE.BoxGeometry(.32, .27, .19), dark, [0, .91, .095]);
    add(new THREE.BoxGeometry(.12, .09, .04), dark, [-.08, .83, .21]); add(new THREE.BoxGeometry(.12, .09, .04), dark, [.08, .83, .21]);
    for (const side of [-1, 1]) {
      const arm = new THREE.Group(); arm.position.set(side * .205, 1.08, 0); visual.add(arm); arms.push(arm);
      add(limbGeo, material, [0, -.16, .025], arm);
      const leg = new THREE.Group(); leg.position.set(side * .1, .58, 0); visual.add(leg); legs.push(leg);
      add(legGeo, dark, [0, -.2, 0], leg);
      add(new THREE.BoxGeometry(.16, .09, .22), dark, [0, -.42, .035], leg);
    }
    return { visual, arms, legs, phase: index * .73, fall: 0 };
  }

  for (let i = 0; i < PER_SIDE * 2; i++) {
    const side = i < PER_SIDE ? -1 : 1, path = loop(mid, side);
    const root = new THREE.Group(), hit = new THREE.Mesh(proxy, hidden);
    const walker = makeWalker(i); hit.position.y = .9; root.add(hit, walker.visual); scene.add(root);
    const person = { root, hit, path, walker, at: (i % PER_SIDE + (side > 0 ? .5 : 0)) * path.total / PER_SIDE, dead: false, stains: [] };
    hit.userData.person = person;
    list.push(person);
  }
  const place = {};
  function update(dt) {
    for (const p of list) {
      const w = p.walker;
      if (p.dead) {
        w.fall = Math.min(1, w.fall + dt * 2.4);
        w.visual.rotation.z = Math.sign(p.root.position.x || 1) * w.fall * 1.25;
        w.visual.position.y = -w.fall * .16;
        continue;
      }
      p.at += SPEED * dt;
      p.path.at(p.at, place);
      p.root.position.set(place.x, y + PAVEMENT, place.z);
      p.root.rotation.y = place.heading;
      w.phase += dt * 7;
      const stride = Math.sin(w.phase) * .48;
      w.legs[0].rotation.x = stride; w.legs[1].rotation.x = -stride;
      w.arms[0].rotation.x = -stride * .55; w.arms[1].rotation.x = stride * .55;
    }
  }
  update(0);
  return {
    list,
    targets: () => list.filter(p => !p.dead).map(p => p.hit),
    kill(p) { if (!p.dead) { p.dead = true; p.walker.fall = 0; } },
    revive() {
      for (const p of list) {
        for (const m of p.stains.splice(0)) m.removeFromParent();
        if (!p.dead) continue;
        p.dead = false;
        p.walker.fall = 0; p.walker.visual.rotation.set(0, 0, 0); p.walker.visual.position.y = 0;
      }
    },
    update,
  };
}
