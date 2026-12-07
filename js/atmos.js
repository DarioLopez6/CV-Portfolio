// Ambiente de noche: el haz de luna que entra por la ventana, el cono de luz del flexo y el polvo
// que flota dentro de los dos. Son volúmenes de verdad pero baratos: a media resolución, cada píxel
// recorre el trozo de rayo que cae dentro de la luz (pocas muestras, con un ruido fijo para que no
// salgan bandas) y se para en lo primero que sea sólido, usando la profundidad de la escena. Así el
// haz pasa por delante del monitor, se corta en la mesa y no tiene bordes duros.
// Las motas son puntos que solo se ven cuando caen dentro de la luz (y se apagan al pasar por la
// sombra del parteluz, o cuando apagas el flexo).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { motion, rng } from './lib.js';
import { WIN, MOON_POS, MOON_AT } from './room.js';

// El cristal que dejan libre el marco y las cortinas (que tapan desde |x| = 0,49)
const GLASS = { x: 0.475, y0: WIN.y0 + 0.05, y1: WIN.y1 - 0.05, transom: WIN.y0 + (WIN.y1 - WIN.y0) * 0.62 };
const MOON_COL = new THREE.Color('#9fb6ff');
const LAMP_COL = new THREE.Color('#ffc48a');

// Lo que comparten el pase del volumen y las motas: dónde hay luz de luna y dónde de flexo
const COMMON = /* glsl */ `
uniform vec3 uMoonDir;
uniform float uWinZ;
uniform vec4 uGlass;     // medio ancho, y0, y1, altura del travesaño
uniform float uTime;
uniform vec3 uLampPos;
uniform vec3 uLampDir;
uniform vec2 uLampCos;   // coseno del borde y del núcleo del foco

float band(float x, float a, float b, float s) {
  return smoothstep(a - s, a + s, x) * (1.0 - smoothstep(b - s, b + s, x));
}
// la sombra de una barra del marco (no es negra del todo: la luz se cuela por los lados)
float notch(float x, float c, float w, float s) {
  return 1.0 - 0.9 * (1.0 - smoothstep(w - s, w + s, abs(x - c)));
}
// de un punto del cuarto a (u, v, s): por dónde cruzó la ventana ese rayo de luna y cuánto ha andado
vec3 moonLocal(vec3 p) {
  float s = (p.z - uWinZ) / uMoonDir.z;
  return vec3(p.x - s * uMoonDir.x, p.y - s * uMoonDir.y, s);
}
// 1 = luz de luna recién entrada por el cristal; con la sombra del parteluz y la del travesaño
float moonLight(vec3 l) {
  float soft = 0.01 + l.z * 0.03;
  float m = band(l.x, -uGlass.x, uGlass.x, soft) * band(l.y, uGlass.y, uGlass.z, soft);
  m *= notch(l.x, 0.0, 0.02, soft) * notch(l.y, uGlass.w, 0.0175, soft);
  return m * step(0.0, l.z);
}
// el flexo: un cono suave algo más ancho que el núcleo del foco, que se apaga con la distancia
float lampLight(vec3 p) {
  vec3 v = p - uLampPos;
  float d2 = dot(v, v);
  float c = dot(v, uLampDir) * inversesqrt(max(d2, 1e-6));
  return smoothstep(uLampCos.x, uLampCos.y, c) * 0.05 / (0.05 + d2);
}
`;

const VOLUME_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const HAZE_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tDepth;
uniform mat4 uInvProj;
uniform mat4 uCamWorld;
uniform float uNear;
uniform float uFar;
uniform vec3 uMoonCol;
uniform vec3 uLampCol;
varying vec2 vUv;
${COMMON}
void main() {
  vec4 pv = uInvProj * vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec3 dv = normalize(pv.xyz / pv.w);
  vec3 rd = normalize(mat3(uCamWorld) * dv);
  vec3 ro = uCamWorld[3].xyz;

  // 1) qué trozo del rayo cae dentro de cada luz (sin mirar aún la escena)
  // haz de luna: el prisma "cristal × dirección de la luna"
  vec2 moonT = vec2(0.0);
  if (uMoonCol.b > 0.0) {
    vec3 lo = moonLocal(ro);
    vec3 ld = moonLocal(ro + rd) - lo;
    ld = mix(ld, vec3(1e-5), step(abs(ld), vec3(1e-5)));
    vec3 inv = 1.0 / ld;
    vec3 a = (vec3(-uGlass.x - 0.08, uGlass.y - 0.08, 0.0) - lo) * inv;
    vec3 b = (vec3(uGlass.x + 0.08, uGlass.z + 0.08, 2.4) - lo) * inv;
    vec3 tn = min(a, b);
    vec3 tf = max(a, b);
    moonT = vec2(max(max(tn.x, tn.y), max(tn.z, 0.0)), min(min(tf.x, tf.y), tf.z));
  }
  // flexo: una esfera que envuelve su cono
  vec2 lampT = vec2(0.0);
  if (uLampCol.r > 0.0) {
    vec3 oc = ro - (uLampPos + uLampDir * 0.28);
    float bq = dot(oc, rd);
    float h = bq * bq - dot(oc, oc) + 0.16;
    if (h > 0.0) lampT = vec2(max(-bq - sqrt(h), 0.0), -bq + sqrt(h));
  }
  if (moonT.y <= moonT.x && lampT.y <= lampT.x) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // 2) hasta dónde llega el rayo antes de chocar con algo sólido
  float tHit = perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, uNear, uFar) / dv.z;
  moonT.y = min(moonT.y, tHit);
  lampT.y = min(lampT.y, tHit);
  // ruido fijo por píxel para repartir las muestras (sin bandas)
  float j = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
  vec3 acc = vec3(0.0);

  if (moonT.y > moonT.x) {
    float dt = (moonT.y - moonT.x) / 7.0;
    float sum = 0.0;
    for (int i = 0; i < 7; i++) {
      vec3 l = moonLocal(ro + rd * (moonT.x + (float(i) + j) * dt));
      sum += moonLight(l) * smoothstep(0.0, 0.2, l.z) * exp(-1.1 * l.z);
    }
    // un poco de "aire" que se mueve despacio, para que no parezca un bloque de cristal
    vec3 pm = ro + rd * (0.5 * (moonT.x + moonT.y));
    float n = 0.8 + 0.2 * sin(pm.x * 11.0 + uTime * 0.23) * sin(pm.y * 9.0 - uTime * 0.17 + pm.z * 6.0);
    acc += uMoonCol * sum * dt * n;
  }
  if (lampT.y > lampT.x) {
    float dt = (lampT.y - lampT.x) / 6.0;
    float sum = 0.0;
    for (int i = 0; i < 6; i++) sum += lampLight(ro + rd * (lampT.x + (float(i) + j) * dt));
    acc += uLampCol * sum * dt;
  }
  gl_FragColor = vec4(acc, 1.0);
}
`;

// Solo pinta la luz, a media resolución y sin antialiasing: la suma a la imagen el pase de salida
// (main.js), que ya recorre la pantalla entera. Así no hay que reescribir el búfer con MSAA.
class VolumePass extends Pass {
  constructor(hazeMaterial) {
    super();
    this.needsSwap = false;
    this.haze = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.quad = new FullScreenQuad(hazeMaterial);
  }
  setSize(w, h) {
    this.haze.setSize(Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(h / 2)));
  }
  render(renderer) {
    renderer.setRenderTarget(this.haze);
    this.quad.render(renderer);
  }
}
// lo que suma el pase de salida cuando no hay volumen (móvil, o si se apaga)
const NO_HAZE = new THREE.DataTexture(new Uint8Array(4), 1, 1);
NO_HAZE.needsUpdate = true;

const MOTE_VERT = /* glsl */ `
attribute vec3 aBase;
attribute vec4 aSeed;    // fase, velocidad, tamaño (m), tipo (0 luna · 1 flexo)
uniform float uViewH;
uniform float uMoonK;
uniform float uLampK;
uniform vec3 uLampU;
uniform vec3 uLampV;
varying vec3 vCol;
${COMMON}
void main() {
  float t = uTime;
  vec3 p;
  if (aSeed.w < 0.5) {
    // polvo de luna: deriva despacio y va cayendo; al salir por abajo vuelve a entrar por arriba (a oscuras)
    vec3 l = aBase;
    l.x += sin(t * 0.11 + aSeed.x * 6.283) * 0.05 + sin(t * 0.37 + aSeed.x * 17.0) * 0.012;
    l.z += sin(t * 0.09 + aSeed.y * 6.283) * 0.07;
    float lo = uGlass.y - 0.12;
    l.y = lo + mod(l.y - lo - t * (0.004 + 0.01 * aSeed.y), uGlass.z - uGlass.y + 0.24);
    p = vec3(l.x + l.z * uMoonDir.x, l.y + l.z * uMoonDir.y, uWinZ + l.z * uMoonDir.z);
    vCol = vec3(0.74, 0.82, 1.0) * moonLight(l) * smoothstep(0.02, 0.25, l.z) * exp(-0.7 * l.z) * uMoonK;
  } else {
    // polvo bajo el flexo: gira muy despacio alrededor del eje del foco
    float d = aBase.z + sin(t * 0.13 + aSeed.x * 6.283) * 0.03;
    float a = aBase.y + t * 0.06 * (aSeed.y - 0.5);
    float r = aBase.x * 0.5 * d;
    p = uLampPos + uLampDir * d + (uLampU * cos(a) + uLampV * sin(a)) * r;
    p.y += sin(t * 0.2 + aSeed.x * 12.0) * 0.01;
    vCol = vec3(1.0, 0.8, 0.55) * lampLight(p) * uLampK;
  }
  // cada mota destella cuando "pilla" la luz al girar
  vCol *= 0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * (0.5 + aSeed.y * 1.3) + aSeed.x * 40.0), 3.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aSeed.z * projectionMatrix[1][1] * uViewH * 0.5 / -mv.z;
  vCol *= smoothstep(0.12, 0.5, -mv.z) * min(1.0, px / 1.6);
  gl_PointSize = clamp(px, 1.6, 7.0);
}
`;

const MOTE_FRAG = /* glsl */ `
varying vec3 vCol;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  gl_FragColor = vec4(vCol, smoothstep(0.25, 0.02, dot(c, c)));
}
`;

export function createAtmos(scene, { lampSpot, quality = 1 }) {
  const moonDir = MOON_AT.clone().sub(MOON_POS).normalize();
  const shared = {
    uMoonDir: { value: moonDir },
    uWinZ: { value: WIN.z },
    uGlass: { value: new THREE.Vector4(GLASS.x, GLASS.y0, GLASS.y1, GLASS.transom) },
    uTime: { value: 0 },
    uLampPos: { value: new THREE.Vector3() },
    uLampDir: { value: new THREE.Vector3(0, -1, 0) },
    uLampCos: { value: new THREE.Vector2(Math.cos(lampSpot.angle * 0.95), Math.cos(lampSpot.angle * 0.35)) },
  };

  // ── motas de polvo ──
  const r = rng(7);
  const NM = Math.round(150 * quality);
  const NL = Math.round(40 * quality);
  const N = NM + NL;
  const baseA = new Float32Array(N * 3);
  const seedA = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) {
    const moon = i < NM;
    if (moon) {
      baseA.set([(r() * 2 - 1) * (GLASS.x + 0.04), GLASS.y0 - 0.12 + r() * (GLASS.y1 - GLASS.y0 + 0.24), 0.08 + Math.pow(r(), 1.4) * 1.9], i * 3);
    } else {
      baseA.set([Math.sqrt(r()), r() * Math.PI * 2, 0.1 + r() * 0.36], i * 3);
    }
    seedA.set([r(), r(), 0.003 + r() * r() * 0.004, moon ? 0 : 1], i * 4);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  geo.setAttribute('aBase', new THREE.BufferAttribute(baseA, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seedA, 4));
  const moteU = {
    ...shared,
    uViewH: { value: 1000 },
    uMoonK: { value: 2.2 },
    uLampK: { value: 1.4 },
    uLampU: { value: new THREE.Vector3(1, 0, 0) },
    uLampV: { value: new THREE.Vector3(0, 0, 1) },
  };
  const motes = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: moteU, vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  motes.frustumCulled = false;
  motes.raycast = () => {};
  motes.userData.noHalo = true;
  scene.add(motes);

  // ── el pase del volumen (en móvil no: allí se queda en las motas) ──
  let pass = null;
  const volU = {
    ...shared,
    tDepth: { value: null },
    uInvProj: { value: null },
    uCamWorld: { value: null },
    uNear: { value: 0.1 },
    uFar: { value: 40 },
    uMoonCol: { value: new THREE.Color() },
    uLampCol: { value: new THREE.Color() },
  };
  // lee la profundidad del búfer en el que se acaba de pintar la escena (cambia de un fotograma a otro)
  function makePass(scenePass, camera) {
    const render = scenePass.render.bind(scenePass);
    scenePass.render = (renderer, writeBuffer, readBuffer, ...rest) => {
      volU.tDepth.value = readBuffer.depthTexture;
      render(renderer, writeBuffer, readBuffer, ...rest);
    };
    volU.uInvProj.value = camera.projectionMatrixInverse;
    volU.uCamWorld.value = camera.matrixWorld;
    pass = new VolumePass(new THREE.ShaderMaterial({ uniforms: volU, vertexShader: VOLUME_VERT, fragmentShader: HAZE_FRAG, depthTest: false, depthWrite: false }));
    return pass;
  }

  // el flexo no se mueve: su posición y su eje se leen una vez, ya colocado en el mundo
  let lampReady = false;
  const _t = new THREE.Vector3();
  function readLamp() {
    lampSpot.updateWorldMatrix(true, false);
    lampSpot.target.updateWorldMatrix(true, false);
    lampSpot.getWorldPosition(shared.uLampPos.value);
    lampSpot.target.getWorldPosition(_t);
    const dir = shared.uLampDir.value.copy(_t).sub(shared.uLampPos.value).normalize();
    const side = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    moteU.uLampU.value.crossVectors(dir, side).normalize();
    moteU.uLampV.value.crossVectors(dir, moteU.uLampU.value).normalize();
    lampReady = true;
  }

  const size = new THREE.Vector2();
  return {
    motes,
    makePass,
    get pass() {
      return pass;
    },
    get hazeTexture() {
      return pass?.enabled ? pass.haze.texture : NO_HAZE;
    },
    // la profundidad de la escena de este fotograma (la usan también el desenfoque y el contorno)
    get depthTexture() {
      return volU.tDepth.value;
    },
    // lampLevel 0..1 · roomLight: con la luz del cuarto encendida el haz casi no se ve
    update(t, camera, renderer, { lampLevel = 1, roomLight = false } = {}) {
      if (!lampReady) readLamp();
      shared.uTime.value = motion.reduced ? 12 : t;
      renderer.getDrawingBufferSize(size);
      moteU.uViewH.value = size.y;
      const moon = roomLight ? 0.3 : 1;
      moteU.uMoonK.value = 2.2 * moon;
      moteU.uLampK.value = 1.4 * lampLevel;
      if (pass) {
        volU.uNear.value = camera.near;
        volU.uFar.value = camera.far;
        volU.uMoonCol.value.copy(MOON_COL).multiplyScalar(0.12 * moon);
        volU.uLampCol.value.copy(LAMP_COL).multiplyScalar(0.28 * lampLevel);
      }
    },
  };
}

