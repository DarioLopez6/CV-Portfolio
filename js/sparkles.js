// Lo que se puede abrir y aún no has visto lleva un destello encima (como los objetos
// por recoger en un juego). Al abrir su ficha, el destello se apaga y sube el porcentaje descubierto.
import * as THREE from 'three';

const VS = /* glsl */ `
attribute float phase;
uniform float uTime;
uniform float uScale;
varying float vA;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float tw = 0.5 + 0.5 * sin(uTime * 2.3 + phase);
  tw *= tw;
  vA = 0.35 + 0.65 * tw;
  gl_PointSize = uScale * (0.7 + 0.5 * tw) / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const FS = /* glsl */ `
uniform vec3 uColor;
varying float vA;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float ax = abs(p.x);
  float ay = abs(p.y);
  // estrella de cuatro puntas con el centro suave
  float star = max(0.0, 1.0 - (ax * 5.0 + ay)) + max(0.0, 1.0 - (ay * 5.0 + ax));
  float core = exp(-dot(p, p) * 12.0) * 0.9;
  float a = clamp(star + core, 0.0, 1.0) * vA;
  if (a < 0.03) discard;
  gl_FragColor = vec4(uColor, a);
}`;

const STORE = 'darioos-vistos';
const load = () => {
  try {
    return JSON.parse(sessionStorage.getItem(STORE) || '[]');
  } catch {
    return [];
  }
};

export function createSparkles(scene) {
  const MAX = 64;
  const pos = new Float32Array(MAX * 3);
  const phase = new Float32Array(MAX);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('phase', new THREE.BufferAttribute(phase, 1));
  geo.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 30 }, uColor: { value: new THREE.Color('#fff0b3').multiplyScalar(0.9) } },
    vertexShader: VS,
    fragmentShader: FS,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 6;
  scene.add(points);

  let spots = [];
  let keys = [];
  const found = new Set();
  const rebuild = () => {
    const list = spots.filter((s) => !found.has(s.key));
    list.forEach((s, i) => {
      pos.set([s.p.x, s.p.y, s.p.z], i * 3);
      phase[i] = s.phase;
    });
    geo.setDrawRange(0, list.length);
    geo.attributes.position.needsUpdate = true;
    geo.attributes.phase.needsUpdate = true;
  };
  return {
    // keys: todo lo que cuenta; list: dónde va cada destello
    set(allKeys, list) {
      keys = allKeys;
      spots = list.slice(0, MAX);
      for (const k of load()) if (keys.includes(k)) found.add(k);
      rebuild();
    },
    discover(key) {
      if (!keys.includes(key) || found.has(key)) return false;
      found.add(key);
      try {
        sessionStorage.setItem(STORE, JSON.stringify([...found]));
      } catch {
        /* sin almacenamiento: se cuenta igual en esta visita */
      }
      rebuild();
      return true;
    },
    has(key) {
      return found.has(key);
    },
    get count() {
      return found.size;
    },
    get total() {
      return keys.length;
    },
    // tamaño en píxeles a 1 m de distancia, para que el destello mida ~5 cm en la escena
    update(t, camera, renderer) {
      mat.uniforms.uTime.value = t;
      const h = renderer.domElement.height;
      mat.uniforms.uScale.value = (0.055 * h) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    },
  };
}
