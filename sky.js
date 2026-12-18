// سما غروب: Sky من Three.js (MIT, github.com/mrdoob/three.js) ومعاها سحاب بيتحرك
import { Sky } from 'three/addons/objects/Sky.js';

export function makeSky(scene) {
  const sky = new Sky();
  sky.scale.setScalar(1000);
  const u = sky.material.uniforms;
  u.turbidity.value = 5;
  u.rayleigh.value = 3;
  u.mieCoefficient.value = .0025;
  u.mieDirectionalG.value = .9;
  u.sunPosition.value.set(-55, 17, 150);      // low evening sun, behind the far roof
  u.time = { value: 0 };
  // own exposure curve for the sky only (the rest of the scene has no tone mapping), then clouds
  sky.material.fragmentShader = 'uniform float time;\n' + `
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.0), f.x), f.y);
    }
    float clouds(vec2 p) { float v = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.1; a *= 0.5; } return v; }
  ` + sky.material.fragmentShader.replace('#include <tonemapping_fragment>', `
    gl_FragColor.rgb = (vec3(1.0) - exp(-gl_FragColor.rgb * 0.7)) * vec3(1.0, 0.9, 0.82);
    if (direction.y > 0.0) {
      vec2 p = direction.xz / (direction.y + 0.12) * 1.4 + vec2(time * 0.006, 0.0);
      float cover = smoothstep(0.34, 0.68, clouds(p)) * smoothstep(0.02, 0.2, direction.y);
      vec3 lit = mix(vec3(0.62, 0.45, 0.46), vec3(1.0, 0.82, 0.62), pow(max(cosTheta, 0.0), 3.0));
      gl_FragColor.rgb = mix(gl_FragColor.rgb, lit, cover * 0.92);
    }
  `);
  scene.add(sky);
  return dt => u.time.value += dt;
}
