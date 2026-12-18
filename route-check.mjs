// cars must stay on asphalt along the whole route: node route-check.mjs
import * as THREE from 'three';
import { readFileSync } from 'fs';
const src = readFileSync('city.js', 'utf8');
const route = new Function('THREE', src.slice(src.indexOf('const SIDE'), src.indexOf('export function city')) + 'return route;')(THREE);
for (const flip of [1, -1]) {
  const path = route(17, -10, flip);
  for (let i = 0; i <= 2000; i++) {
    const p = path.getPointAt(i / 2000), onMain = Math.abs(p.z - 17) <= 4 && Math.abs(p.x) <= 100, onSide = Math.abs(Math.abs(p.x) - 100) <= 4;
    if (!onMain && !onSide) throw new Error(`off the road at ${p.x}, ${p.z}`);
  }
  for (const end of [path.getPointAt(0), path.getPointAt(1)])
    if (Math.abs(end.z - 17) < 30) throw new Error('car appears or vanishes in plain sight');
}
console.log('route ok');
