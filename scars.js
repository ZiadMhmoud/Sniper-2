// أثر الطلقة في الحيطة: خرم وشروخ وخدش، بيفضل لحد ما اللاعب يموت
import * as THREE from 'three';

const MAX = 150;
function draw() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const chip = g.createRadialGradient(64, 64, 6, 64, 64, 34);      // fresh plaster knocked off
  chip.addColorStop(0, '#e9dcc4ff'); chip.addColorStop(.7, '#d5c3a4cc'); chip.addColorStop(1, '#d5c3a400');
  g.fillStyle = chip;
  g.beginPath();
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2, r = 22 + Math.random() * 14; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); }
  g.fill();
  g.strokeStyle = '#2a1e16cc';
  for (let i = 0; i < 7; i++) {                                     // cracks
    let a = Math.random() * Math.PI * 2, x = 64, y = 64;
    g.lineWidth = 2; g.beginPath(); g.moveTo(x, y);
    for (let j = 0; j < 4; j++) { a += Math.random() - .5; x += Math.cos(a) * 11; y += Math.sin(a) * 11; g.lineTo(x, y); }
    g.stroke();
  }
  g.lineWidth = 4; g.beginPath(); g.moveTo(64, 64); g.lineTo(122, 52); g.stroke();   // the graze
  g.fillStyle = '#140e0a'; g.beginPath(); g.arc(64, 64, 10, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function makeScars(scene) {
  const marks = [], plane = new THREE.PlaneGeometry(1, 1);
  const looks = [draw(), draw(), draw()].map(map => new THREE.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }));
  return {
    marks,
    add(hit) {                                   // hit = a Raycaster intersection
      const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
      const m = new THREE.Mesh(plane, looks[Math.random() * looks.length | 0]);
      m.position.copy(hit.point).addScaledVector(normal, .008);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal);
      m.rotateZ(Math.random() * Math.PI * 2);
      m.scale.setScalar(.22 + Math.random() * .12);
      scene.add(m); marks.push(m);
      if (marks.length > MAX) marks.shift().removeFromParent();
    },
    clear() { for (const m of marks.splice(0)) m.removeFromParent(); },
  };
}
