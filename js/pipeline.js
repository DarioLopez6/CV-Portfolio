// La cadena de imagen. La escena se pinta UNA vez por fotograma, con antialiasing (MSAA), en un búfer
// con su profundidad; todo lo demás sale de esa imagen y de esa profundidad, sin volver a pintar el cuarto:
//  1. oclusión ambiental (GTAO) a media resolución: las normales se sacan de la profundidad y el
//     resultado se sube a resolución completa respetando los bordes (no se sale de un objeto a otro)
//  2. una sola pasada que aplica la oclusión y deja la imagen en un búfer normal (sin MSAA)
//  3. el haz de luna y del flexo (atmos.js), el brillo, el desenfoque y la salida, como antes
// Antes (EffectComposer) el AO volvía a pintar la escena entera para sacar normales y todo se copiaba
// varias veces en búferes con MSAA: en un portátil era casi la mitad del tiempo de cada fotograma.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }
`;

// normales de la vista a partir de la profundidad (con el vecino que menos salta, para no mezclar
// un objeto con el de detrás), a la resolución del AO. De paso deja la profundidad de cada uno de sus
// píxeles en otra textura: el AO la lee muchas veces por píxel y, a resolución completa, recorrerla
// era más de la mitad de su coste
const NORMAL_FRAG = /* glsl */ `
#include <packing>
#ifdef DEPTH_OUT
layout( location = 1 ) out highp vec4 gDepth;
#endif
uniform highp sampler2D tDepth;
uniform mat4 uInvProj;
varying vec2 vUv;
vec3 viewPos( vec2 uv, float d ) {
  vec4 v = uInvProj * vec4( vec3( uv, d ) * 2.0 - 1.0, 1.0 );
  return v.xyz / v.w;
}
float fetchDepth( ivec2 p ) { return texelFetch( tDepth, p, 0 ).x; }
void main() {
  vec2 size = vec2( textureSize( tDepth, 0 ) );
  ivec2 p = ivec2( vUv * size );
  float c0 = fetchDepth( p );
  #ifdef DEPTH_OUT
  gDepth = vec4( c0 );
  #endif
  if ( c0 >= 1.0 ) { gl_FragColor = vec4( 0.5, 0.5, 1.0, 1.0 ); return; }
  float l2 = fetchDepth( p - ivec2( 2, 0 ) );
  float l1 = fetchDepth( p - ivec2( 1, 0 ) );
  float r1 = fetchDepth( p + ivec2( 1, 0 ) );
  float r2 = fetchDepth( p + ivec2( 2, 0 ) );
  float b2 = fetchDepth( p - ivec2( 0, 2 ) );
  float b1 = fetchDepth( p - ivec2( 0, 1 ) );
  float t1 = fetchDepth( p + ivec2( 0, 1 ) );
  float t2 = fetchDepth( p + ivec2( 0, 2 ) );
  float dl = abs( ( 2.0 * l1 - l2 ) - c0 );
  float dr = abs( ( 2.0 * r1 - r2 ) - c0 );
  float db = abs( ( 2.0 * b1 - b2 ) - c0 );
  float dt = abs( ( 2.0 * t1 - t2 ) - c0 );
  vec2 px = ( vec2( p ) + 0.5 ) / size;
  vec3 ce = viewPos( px, c0 );
  vec3 dpdx = ( dl < dr ) ? ce - viewPos( px - vec2( 1.0 / size.x, 0.0 ), l1 ) : viewPos( px + vec2( 1.0 / size.x, 0.0 ), r1 ) - ce;
  vec3 dpdy = ( db < dt ) ? ce - viewPos( px - vec2( 0.0, 1.0 / size.y ), b1 ) : viewPos( px + vec2( 0.0, 1.0 / size.y ), t1 ) - ce;
  gl_FragColor = vec4( packNormalToRGB( normalize( cross( dpdx, dpdy ) ) ), 1.0 );
}
`;

// La imagen de la escena × la oclusión. El AO está a media resolución: de sus cuatro texels vecinos
// cuentan más los que están a la misma profundidad que este píxel (así no hay halos en los bordes).
const COMPOSE_FRAG = /* glsl */ `
#include <packing>
uniform sampler2D tColor;
#ifdef USE_AO
uniform sampler2D tAO;
uniform highp sampler2D tDepth;
uniform highp sampler2D tDepthAO;
uniform vec2 uAOSize;
uniform float uNear;
uniform float uFar;
uniform float uIntensity;
float linZ( vec2 uv ) { return -perspectiveDepthToViewZ( texture2D( tDepth, uv ).x, uNear, uFar ); }
float linZAO( vec2 uv ) { return -perspectiveDepthToViewZ( texture2D( tDepthAO, uv ).x, uNear, uFar ); }
#endif
varying vec2 vUv;
void main() {
  vec4 c = texture2D( tColor, vUv );
  #ifdef USE_AO
  {
    vec2 t = 1.0 / uAOSize;
    vec2 p = vUv * uAOSize - 0.5;
    vec2 i0 = floor( p );
    vec2 f = p - i0;
    vec2 uv0 = ( i0 + 0.5 ) * t;
    vec2 uv1 = uv0 + vec2( t.x, 0.0 );
    vec2 uv2 = uv0 + vec2( 0.0, t.y );
    vec2 uv3 = uv0 + t;
    float zc = linZ( vUv );
    vec4 z = vec4( linZAO( uv0 ), linZAO( uv1 ), linZAO( uv2 ), linZAO( uv3 ) );
    vec4 a = vec4( texture2D( tAO, uv0 ).r, texture2D( tAO, uv1 ).r, texture2D( tAO, uv2 ).r, texture2D( tAO, uv3 ).r );
    vec4 dz = abs( z - zc ) / max( zc, 1e-3 );
    vec4 w = vec4( ( 1.0 - f.x ) * ( 1.0 - f.y ), f.x * ( 1.0 - f.y ), ( 1.0 - f.x ) * f.y, f.x * f.y );
    w *= exp( -dz * dz * 2500.0 );
    float ws = w.x + w.y + w.z + w.w;
    float ao;
    if ( ws > 1e-4 ) ao = dot( a, w ) / ws;
    else {
      // un detalle más fino que el AO (un cable, un borde): el vecino de profundidad más parecida
      float m = min( min( dz.x, dz.y ), min( dz.z, dz.w ) );
      ao = dz.x == m ? a.x : dz.y == m ? a.y : dz.z == m ? a.z : a.w;
    }
    c.rgb *= mix( 1.0, ao, uIntensity );
  }
  #endif
  gl_FragColor = c;
}
`;

export function createPipeline(renderer, scene, camera, { ao = true, depth = true, atmos = null, bloom, dof = null, output, aoParams, pdParams, aoIntensity = 1, aoScale: aoScale0 = 0.5, type = THREE.HalfFloatType }) {
  // la escena, con MSAA y su profundidad en una textura (la usan el AO, el haz y el desenfoque)
  // (en coma flotante; si la gráfica no puede pintar así, en 8 bits y sin efectos)
  const sceneRT = new THREE.WebGLRenderTarget(1, 1, {
    type,
    samples: 4,
    depthTexture: depth ? new THREE.DepthTexture(1, 1) : null,
  });
  // la imagen ya resuelta (sin MSAA) sobre la que trabajan el brillo, el desenfoque y la salida
  const postRT = new THREE.WebGLRenderTarget(1, 1, { type, depthBuffer: false });

  // ── oclusión ambiental ──
  // el suavizado del AO se mide en sus píxeles: a media resolución cubre un poco menos (en pantalla, algo más)
  const pdRadius = pdParams?.radius ?? 6;
  const pdRadiusFor = (s) => (s < 1 ? Math.max(3, pdRadius * 0.75) : pdRadius);
  let gtao = null;
  let normalRT = null;
  let normalQuad = null;
  let aoDepth = null;
  if (ao && depth) {
    // (la copia de la profundidad necesita poder pintar en coma flotante de 32 bits; si no, se lee la completa)
    const lo = renderer.extensions.has('EXT_color_buffer_float');
    normalRT = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, count: lo ? 2 : 1 });
    if (lo) {
      aoDepth = normalRT.textures[1];
      aoDepth.name = 'AODepth';
      aoDepth.type = THREE.FloatType;
      aoDepth.format = THREE.RedFormat;
    }
    normalQuad = new FullScreenQuad(new THREE.ShaderMaterial({
      name: 'AONormals',
      defines: lo ? { DEPTH_OUT: '' } : {},
      uniforms: { tDepth: { value: sceneRT.depthTexture }, uInvProj: { value: camera.projectionMatrixInverse } },
      vertexShader: QUAD_VERT, fragmentShader: NORMAL_FRAG, depthTest: false, depthWrite: false,
    }));
    gtao = new GTAOPass(scene, camera, 2, 2);
    gtao.setGBuffer(aoDepth ?? sceneRT.depthTexture, normalRT.texture);
    gtao.output = GTAOPass.OUTPUT.Off;
    if (aoParams) gtao.updateGtaoMaterial(aoParams);
    gtao.updatePdMaterial({ ...pdParams, radius: pdRadiusFor(aoScale0) });
    // (en las pruebas por pasos, el AO y su suavizado se miden por separado)
    const renderPass = gtao.renderPass.bind(gtao);
    gtao.renderPass = (r, mat, rt, cc, ca) => {
      const q = perStep ? beginQuery(mat === gtao.pdMaterial ? 'aoDenoise' : 'ao') : null;
      renderPass(r, mat, rt, cc, ca);
      endQuery(q, frameNo);
    };
  }
  const composeU = {
    tColor: { value: sceneRT.texture },
    tAO: { value: gtao ? gtao.pdRenderTarget.texture : null },
    tDepth: { value: sceneRT.depthTexture },
    tDepthAO: { value: aoDepth ?? sceneRT.depthTexture },
    uAOSize: { value: new THREE.Vector2(1, 1) },
    uNear: { value: camera.near },
    uFar: { value: camera.far },
    uIntensity: { value: aoIntensity },
  };
  const composeMat = new THREE.ShaderMaterial({ name: 'Compose', uniforms: composeU, vertexShader: QUAD_VERT, fragmentShader: COMPOSE_FRAG, depthTest: false, depthWrite: false });
  const composeQuad = new FullScreenQuad(composeMat);
  let aoOn = !!gtao;
  // resolución del AO respecto a la imagen: a la mitad, con la subida que respeta los bordes, se ve igual
  // que a resolución completa (comparado captura a captura) y cuesta un tercio
  let aoScale = aoScale0;
  let lastW = 1;
  let lastH = 1;
  const setComposeAO = (on) => {
    const want = on ? { USE_AO: '' } : {};
    if (('USE_AO' in composeMat.defines) === on) return;
    composeMat.defines = want;
    composeMat.needsUpdate = true;
  };
  setComposeAO(aoOn);

  // ── el haz de luz (solo pinta su luz, a media resolución; la suma el pase de salida) ──
  const haze = atmos && depth ? atmos.makePass(camera, sceneRT.depthTexture) : null;

  output.renderToScreen = true;

  // ── medición de la GPU (si el navegador la ofrece): el total, y por pasos si se pide ──
  const gl = renderer.getContext();
  const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  let stepAcc = null;
  let stepFrames = 0;
  let perStep = false;
  // (solo para las pruebas: pedir los tiempos a la GPU cada fotograma puede hacer que el procesador
  // la espere, así que normalmente está apagado)
  const timing = {
    enabled: false,
    gpuMs: 0,
    steps: null,
    // medir cada paso por separado, desde cero
    get perStep() {
      return perStep;
    },
    set perStep(v) {
      perStep = !!v;
      if (!perStep) return;
      stepAcc = null;
      stepFrames = 0;
      timing.steps = null;
    },
  };
  const pending = [];
  function beginQuery(label) {
    if (!tq || !timing.enabled) return null;
    const q = gl.createQuery();
    gl.beginQuery(tq.TIME_ELAPSED_EXT, q);
    return { q, label };
  }
  function endQuery(entry, frame) {
    if (!entry) return;
    gl.endQuery(tq.TIME_ELAPSED_EXT);
    entry.frame = frame;
    pending.push(entry);
  }
  let frameNo = 0;
  function collect() {
    if (!tq || !pending.length) return;
    if (!gl.getQueryParameter(pending[0].q, gl.QUERY_RESULT_AVAILABLE)) return;
    const disjoint = gl.getParameter(tq.GPU_DISJOINT_EXT);
    const done = new Map();
    while (pending.length) {
      const e = pending[0];
      if (!disjoint && !gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) break;
      pending.shift();
      if (!disjoint) {
        const ms = gl.getQueryParameter(e.q, gl.QUERY_RESULT) / 1e6;
        if (!done.has(e.frame)) done.set(e.frame, {});
        done.get(e.frame)[e.label] = ms;
      }
      gl.deleteQuery(e.q);
    }
    for (const steps of done.values()) {
      const total = Object.values(steps).reduce((s, v) => s + v, 0);
      // media móvil corta: lo justo para que un fotograma raro no decida nada
      timing.gpuMs = timing.gpuMs ? timing.gpuMs * 0.85 + total * 0.15 : total;
      if (perStep && !('total' in steps)) {
        stepAcc ??= {};
        for (const [k, v] of Object.entries(steps)) stepAcc[k] = (stepAcc[k] || 0) + v;
        stepFrames++;
        timing.steps = Object.fromEntries(Object.entries(stepAcc).map(([k, v]) => [k, +(v / stepFrames).toFixed(2)]));
      }
    }
    // (si algo se atasca, que no se acumulen consultas sin fin)
    while (pending.length > 60) gl.deleteQuery(pending.shift().q);
  }

  const pipe = {
    sceneRT,
    postRT,
    timing,
    get gtao() {
      return gtao;
    },
    get haze() {
      return haze;
    },
    get ao() {
      return aoOn;
    },
    setAO(on) {
      aoOn = !!gtao && !!on;
      setComposeAO(aoOn);
    },
    get aoScale() {
      return aoScale;
    },
    setAOScale(s) {
      if (s === aoScale) return;
      aoScale = s;
      gtao?.updatePdMaterial({ radius: pdRadiusFor(s) });
      pipe.setSize(lastW, lastH);
    },
    get msaa() {
      return sceneRT.samples;
    },
    setMSAA(n) {
      if (sceneRT.samples === n) return;
      sceneRT.samples = n;
      sceneRT.dispose(); // se vuelve a crear con las muestras nuevas en el próximo fotograma
    },
    // w, h en píxeles de la pantalla (ya multiplicados por el pixelRatio)
    setSize(w, h) {
      w = Math.max(1, Math.round(w));
      h = Math.max(1, Math.round(h));
      lastW = w;
      lastH = h;
      sceneRT.setSize(w, h);
      // three no vuelve a reservar una textura de profundidad ya subida con otro tamaño si alguien la
      // lee antes de volver a preparar el búfer: se le pone el tamaño nuevo ya
      if (sceneRT.depthTexture) {
        sceneRT.depthTexture.image.width = w;
        sceneRT.depthTexture.image.height = h;
      }
      postRT.setSize(w, h);
      if (gtao) {
        const hw = Math.max(1, Math.ceil(w * aoScale));
        const hh = Math.max(1, Math.ceil(h * aoScale));
        normalRT.setSize(hw, hh);
        gtao.setSize(hw, hh);
        composeU.uAOSize.value.set(hw, hh);
      }
      haze?.setSize(w, h);
      bloom.setSize(w, h);
      dof?.pass.setSize(w, h);
    },
    // los materiales de la cadena, para compilarlos en paralelo durante la carga
    materials() {
      const list = [composeMat, output.material, bloom.materialHighPassFilter, bloom.compositeMaterial, bloom.blendMaterial, ...bloom.separableBlurMaterials];
      if (gtao) list.push(normalQuad.material, gtao.gtaoMaterial, gtao.pdMaterial);
      if (haze) list.push(haze.quad.material);
      if (dof) list.push(dof.pass.quad.material);
      return list;
    },
    render(dt) {
      collect();
      frameNo++;
      const per = timing.perStep;
      let q = beginQuery(per ? 'scene' : 'total');
      renderer.setRenderTarget(sceneRT);
      renderer.render(scene, camera);
      if (aoOn) {
        if (per) {
          endQuery(q, frameNo);
          q = beginQuery('aoNormals');
        }
        composeU.uNear.value = camera.near;
        composeU.uFar.value = camera.far;
        renderer.setRenderTarget(normalRT);
        normalQuad.render(renderer);
        if (per) {
          endQuery(q, frameNo);
          q = null;
        }
        gtao.render(renderer, null, null);
      }
      if (per) {
        endQuery(q, frameNo);
        q = beginQuery('compose');
      }
      renderer.setRenderTarget(postRT);
      composeQuad.render(renderer);
      if (haze?.enabled) {
        if (per) {
          endQuery(q, frameNo);
          q = beginQuery('haze');
        }
        haze.render(renderer);
      }
      if (bloom.enabled) {
        if (per) {
          endQuery(q, frameNo);
          q = beginQuery('bloom');
        }
        bloom.render(renderer, null, postRT, dt, false);
      }
      if (dof?.pass.enabled) {
        if (per) {
          endQuery(q, frameNo);
          q = beginQuery('dof');
        }
        dof.pass.render(renderer, null, postRT);
      }
      if (per) {
        endQuery(q, frameNo);
        q = beginQuery('output');
      }
      output.render(renderer, null, postRT);
      endQuery(q, frameNo);
    },
  };
  return pipe;
}
