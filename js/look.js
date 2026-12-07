// El look de "tráiler": estilizado, no realista.
//  · Sombreado: la luz directa cae en dos escalones suaves (como pintada) y los bordes de lo
//    redondeado cogen algo de luz ambiente fría, así las siluetas se separan del fondo.
//  · Luces: menos luz ambiente y más charcos de luz (flexo, pantalla, neón, guirnalda, luna).
//  · Reflejos: el entorno es el propio cuarto (la mesa refleja el monitor; el suelo, la ventana).
//  · Etalonaje: negros azul noche, sombras frías, luces cálidas y medios menos saturados; lo que
//    brilla (pantallas, neón) conserva su color.
//  · Profundidad de campo: enfoca lo que miras y desenfoca el fondo (a media resolución).
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const qs = new URLSearchParams(location.search);
export const LOOK = {
  on: qs.get('look') !== '0', // por defecto; ?look=0 vuelve al de antes
  ink: qs.get('ink') === '1',
  agx: qs.get('tm') === 'agx',
};

// ───────── 1) sombreado estilizado (antes de que se compile ningún material) ─────────
if (LOOK.on) {
  const C = THREE.ShaderChunk;
  // sin escalones de dibujo: sombreado suave de verdad, y solo un filo de luz ambiente fría en
  // los bordes para que las siluetas se separen del fondo
  C.lights_fragment_end += `
#if defined( STANDARD ) && defined( RE_IndirectDiffuse )
	{
		float rimF = pow( 1.0 - saturate( dot( geometryNormal, geometryViewDir ) ), 4.0 );
		reflectedLight.indirectDiffuse += irradiance * vec3( 0.8, 0.95, 1.3 ) * rimF * BRDF_Lambert( material.diffuseColor + 0.04 ) * 0.8;
	}
#endif
`;
}

// ───────── 2) luces: menos ambiente, más contraste ─────────
const LIGHT_K = { hemi: 0.4, moon: 2.2, screenGlow: 1.7, caseLight: 1.4, neonLight: 1.25, fairy: 1.6, showSpot: 1.0 };
export function applyLights(scene) {
  if (!LOOK.on) return;
  for (const [name, k] of Object.entries(LIGHT_K)) {
    const l = scene.getObjectByName(name);
    if (!l) continue;
    l.userData.k = k;
    l.intensity *= k;
  }
  // ambiente de noche menos morado: cielo azul grisáceo y rebote cálido del suelo
  const hemi = scene.getObjectByName('hemi');
  if (hemi) {
    hemi.color.set('#7d8bb3');
    hemi.groundColor.set('#2b2522');
  }
  scene.getObjectByName('moon')?.color.set('#b3c3ff');
  const lamp = scene.getObjectByName('lampLight');
  if (lamp) {
    lamp.userData.k = 1.3;
    lamp.intensity *= 1.3;
  }
  // la pared de formación no tenía luz propia: un foco cálido del techo la baña de arriba abajo
  const study = new THREE.SpotLight('#ffd2a1', 4.2, 0, 0.95, 0.9, 2);
  study.name = 'studySpot';
  study.position.set(-0.7, 2.5, 0.2);
  study.target.position.set(-1.8, 0.75, 0.2);
  scene.add(study, study.target);
}

// ───────── 3) reflejos del propio cuarto ─────────
export function roomEnvironment(renderer, scene, pmrem, at) {
  const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const cam = new THREE.CubeCamera(0.05, 30, rt);
  cam.position.copy(at);
  scene.add(cam);
  renderer.shadowMap.needsUpdate = true;
  cam.update(renderer, scene);
  scene.remove(cam);
  const env = pmrem.fromCubemap(rt.texture).texture;
  rt.dispose();
  return env;
}

// ───────── 4) profundidad de campo ─────────
// (el pase de salida es GLSL 1: sin el include de packing, que usa modf)
const DEPTH_GLSL = /* glsl */ `
uniform sampler2D tDepth;
uniform float uNear;
uniform float uFar;
uniform float uFocus;
uniform float uAperture;
uniform float uFront;
float viewZ( vec2 uv ) { return ( uNear * uFar ) / ( uFar - ( uFar - uNear ) * texture2D( tDepth, uv ).x ); }
// círculo de confusión (0..1): detrás de lo enfocado siempre; delante, solo si uFront = 1
float cocAt( float z ) {
  float inv = 1.0 / uFocus - 1.0 / max( z, 0.001 );
  return clamp( uAperture * ( inv > 0.0 ? inv : -inv * uFront ), 0.0, 1.0 );
}
`;
const DOF_FRAG = /* glsl */ `
uniform sampler2D tColor;
uniform vec2 uTexel;
uniform float uMaxR;
varying vec2 vUv;
${DEPTH_GLSL}
void main() {
  float R = cocAt( viewZ( vUv ) ) * uMaxR;
  vec3 acc = texture2D( tColor, vUv ).rgb;
  float ws = 1.0;
  if ( R > 0.6 ) {
    for ( int i = 1; i <= 22; i ++ ) {
      float fi = float( i );
      float r = sqrt( fi / 22.0 );
      float a = fi * 2.39996323;
      vec2 uv = vUv + vec2( cos( a ), sin( a ) ) * r * R * uTexel;
      // una muestra solo cuenta si su propio desenfoque llega hasta aquí: lo enfocado no se emborrona sobre el fondo
      float w = clamp( cocAt( viewZ( uv ) ) * uMaxR - r * R + 1.0, 0.0, 1.0 );
      acc += texture2D( tColor, uv ).rgb * w;
      ws += w;
    }
  }
  gl_FragColor = vec4( acc / ws, 1.0 );
}
`;
const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }
`;
class DofPass extends Pass {
  constructor(u) {
    super();
    this.needsSwap = false;
    this.u = u;
    this.blur = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, vertexShader: QUAD_VERT, fragmentShader: DOF_FRAG, depthTest: false, depthWrite: false }));
  }
  setSize(w, h) {
    this.blur.setSize(Math.max(1, Math.ceil(w / 2)), Math.max(1, Math.ceil(h / 2)));
    this.u.uTexel.value.set(1 / Math.max(1, w), 1 / Math.max(1, h));
    this.u.uMaxR.value = 13 * (h / 900);
  }
  render(renderer, writeBuffer, readBuffer) {
    // la profundidad de ESTE fotograma (la del anterior puede ser de un búfer recién redimensionado
    // que aún no se ha preparado: leerla ahí la dejaba con el tamaño viejo)
    this.u.tDepth.value = this.depth?.() ?? null;
    if (this.u.uAperture.value <= 0.001 || !this.u.tDepth.value) return;
    this.u.tColor.value = readBuffer.texture;
    renderer.setRenderTarget(this.blur);
    this.quad.render(renderer);
  }
}

// Enfoque: lo que miras está nítido. Explorando, solo se desenfoca lo que queda detrás (la ciudad);
// de cerca, también lo de delante. El cambio de enfoque se anima (como un foco de cine).
export function createDof(atmos) {
  if (!LOOK.on) return null;
  const u = {
    tColor: { value: null },
    tDepth: { value: null },
    uTexel: { value: new THREE.Vector2(1, 1) },
    uMaxR: { value: 13 },
    uNear: { value: 0.02 },
    uFar: { value: 40 },
    uFocus: { value: 1.2 },
    uAperture: { value: 0 },
    uFront: { value: 0 },
  };
  const pass = new DofPass(u);
  pass.depth = () => atmos.depthTexture;
  const goal = { focus: 1.2, aperture: 0, front: 0 };
  return {
    pass,
    u,
    set(focus, aperture, front) {
      goal.focus = focus;
      goal.aperture = aperture;
      goal.front = front;
    },
    update(dt, camera) {
      u.uNear.value = camera.near;
      u.uFar.value = camera.far;
      const k = 1 - Math.exp(-dt * 5);
      u.uFocus.value += (goal.focus - u.uFocus.value) * k;
      u.uAperture.value += (goal.aperture - u.uAperture.value) * k;
      u.uFront.value += (goal.front - u.uFront.value) * k;
    },
    // cuánto se desenfoca algo que está a z metros (para emborronar también el HTML del monitor)
    coc(z) {
      const inv = 1 / u.uFocus.value - 1 / Math.max(z, 0.001);
      return Math.min(1, u.uAperture.value * (inv > 0 ? inv : -inv * u.uFront.value)) * u.uMaxR.value;
    },
  };
}

// ───────── 5) el pase de salida ─────────
// Siempre: la luz del haz (atmos), viñeta y grano. Con el look: desenfoque, contorno y etalonaje.
const NO_TEX = new THREE.DataTexture(new Uint8Array(4), 1, 1);
NO_TEX.needsUpdate = true;
export function patchOutput(output, { atmos, dof }) {
  const frag = output.material.fragmentShader;
  const a = 'gl_FragColor = texture2D( tDiffuse, vUv );';
  if (!frag.includes(a) || !frag.includes('varying vec2 vUv;')) return false;
  const useDepth = LOOK.on && !!dof;
  Object.assign(output.uniforms, {
    uTime: { value: 0 },
    uAspect: { value: 1 },
    tHaze: { value: atmos.hazeTexture },
    tDof: { value: NO_TEX },
    uTexel: { value: new THREE.Vector2(1, 1) },
    uMBlur: { value: new THREE.Vector2() },
  });
  if (useDepth) for (const k of ['tDepth', 'uNear', 'uFar', 'uFocus', 'uAperture', 'uFront']) output.uniforms[k] = dof.u[k];
  const defs = [LOOK.on && '#define LOOK', useDepth && '#define USE_DOF', useDepth && LOOK.ink && '#define USE_INK'].filter(Boolean).join('\n');
  output.material.fragmentShader = frag
    .replace('varying vec2 vUv;', `${defs}
varying vec2 vUv;
uniform float uTime;
uniform float uAspect;
uniform sampler2D tHaze;
uniform sampler2D tDof;
uniform vec2 uTexel;
uniform vec2 uMBlur;
${useDepth ? DEPTH_GLSL : ''}`)
    .replace(a, `${a}
      #ifdef LOOK
      {
        // aberración cromática, solo hacia los bordes (como una lente de cine)
        vec2 ca = ( vUv - 0.5 ) * 0.0035 * dot( vUv - 0.5, vUv - 0.5 );
        gl_FragColor.r = texture2D( tDiffuse, vUv + ca ).r;
        gl_FragColor.b = texture2D( tDiffuse, vUv - ca ).b;
      }
      #endif
      #ifdef LOOK
      // desenfoque de movimiento en los barridos de cámara
      if ( dot( uMBlur, uMBlur ) > 0.0 ) {
        vec3 acc = gl_FragColor.rgb;
        for ( int i = 0; i < 7; i ++ ) acc += texture2D( tDiffuse, vUv + uMBlur * ( float( i ) / 6.0 - 0.5 ) ).rgb;
        gl_FragColor.rgb = acc / 8.0;
      }
      #endif
      #ifdef USE_DOF
        float zc = viewZ( vUv );
        gl_FragColor.rgb = mix( gl_FragColor.rgb, texture2D( tDof, vUv ).rgb, smoothstep( 0.03, 0.25, cocAt( zc ) ) );
      #endif
      // la luz del haz de luna y del flexo (calculada a media resolución en atmos.js)
      gl_FragColor.rgb += texture2D( tHaze, vUv ).rgb;
      #ifdef USE_INK
      {
        float zl = viewZ( vUv - vec2( uTexel.x, 0.0 ) );
        float zr = viewZ( vUv + vec2( uTexel.x, 0.0 ) );
        float zu = viewZ( vUv + vec2( 0.0, uTexel.y ) );
        float zd = viewZ( vUv - vec2( 0.0, uTexel.y ) );
        float lap = abs( zl + zr + zu + zd - 4.0 * zc ) / zc;
        gl_FragColor.rgb *= 1.0 - 0.55 * smoothstep( 0.015, 0.06, lap ) * smoothstep( 6.0, 2.5, zc );
      }
      #endif
      vec2 vq = vUv - 0.5;
      vq.x *= uAspect;
      #ifdef LOOK
        gl_FragColor.rgb *= mix( 1.0, 0.62, smoothstep( 0.3, 1.0, length( vq ) ) );
      #else
        gl_FragColor.rgb *= mix( 1.0, 0.72, smoothstep( 0.32, 1.05, length( vq ) ) );
      #endif`)
    // al final, ya en sRGB: el etalonaje y el grano (igual de fino en las sombras que en las luces)
    .replace(/}\s*$/, `  #ifdef LOOK
      {
        vec3 g = clamp( gl_FragColor.rgb, 0.0, 1.0 );
        g = mix( g, g * g * ( 3.0 - 2.0 * g ), 0.3 );
        float lu = dot( g, vec3( 0.2126, 0.7152, 0.0722 ) );
        g = mix( vec3( lu ), g, mix( 0.86, 1.1, smoothstep( 0.3, 0.8, lu ) ) );
        g *= mix( vec3( 0.97, 1.0, 1.03 ), vec3( 1.07, 1.0, 0.9 ), smoothstep( 0.2, 0.75, lu ) );
        gl_FragColor.rgb = g * 0.97 + vec3( 0.006, 0.008, 0.012 );
      }
      #endif
      float grain = fract( sin( dot( gl_FragCoord.xy + fract( uTime * 7.31 ) * 113.0, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
      gl_FragColor.rgb += ( grain - 0.5 ) * ${LOOK.on ? '0.03' : '0.018'};
    }`);
  return true;
}
