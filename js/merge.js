// Fusión de lo que no se mueve.
// El cuarto son unas mil piezas, y three prepara una llamada de dibujo por pieza en cada fotograma (y otra
// por cada pieza que da sombra cada vez que se rehace el mapa de sombras): en un portátil, solo preparar
// esas llamadas se comía buena parte del procesador. Aquí se juntan en una sola malla las piezas de un
// mismo mueble que comparten material y no se mueven.
//  · Las originales se quedan donde estaban (el ratón, los halos y los encuadres las siguen usando), solo
//    que en una capa que la cámara no pinta.
//  · Antes de fusionar se observa el cuarto un momento: lo que se mueve solo (ventiladores, gatos,
//    figuras...) no se toca.
//  · Si luego una pieza se mueve, se esconde o le cambian el material o la geometría (abrir algo, una
//    animación al pinchar...), vuelve a pintarse ella sola en ese mismo fotograma, y en la malla fusionada
//    sus triángulos se pliegan en un punto (sin rehacer nada). Así nada deja de funcionar aunque no se
//    haya previsto aquí.
// La imagen es la misma: los mismos triángulos, con el mismo material, en el mismo sitio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const HIDDEN_LAYER = 31;
const HIDDEN_MASK = (1 << HIDDEN_LAYER) >>> 0; // (three guarda las capas sin signo)
const OBSERVE_MS = 1500; // lo que se mueva antes de esto, ni se fusiona
const BUDGET_MS = 4; // trabajo de fusión por fotograma (se reparte en varios)

const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
const baseCompile = THREE.Material.prototype.onBeforeCompile;

// ¿se puede juntar con otras sin que cambie nada?
function mergeable(o) {
  if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return false;
  if (o.userData.noMerge || own(o, 'onBeforeRender') || own(o, 'onAfterRender')) return false;
  if (o.customDepthMaterial || o.customDistanceMaterial || o.layers.mask !== 1) return false;
  const m = o.material;
  if (!m || Array.isArray(m) || m.isShaderMaterial || m.visible === false) return false;
  // lo transparente se ordena pieza a pieza al pintarse; y un shader retocado puede usar las coordenadas
  // propias de la pieza (la ballena nada así): mejor no tocarlos
  if (m.transparent || m.blending !== THREE.NormalBlending || m.onBeforeCompile !== baseCompile) return false;
  const g = o.geometry;
  if (!g?.isBufferGeometry || !g.attributes.position || Object.keys(g.morphAttributes).length) return false;
  if (g.drawRange.start !== 0 || g.drawRange.count !== Infinity) return false;
  for (const a of Object.values(g.attributes)) if (a.isInterleavedBufferAttribute) return false;
  if (g.index?.isInterleavedBufferAttribute) return false;
  return true;
}

// misma forma de datos = se pueden concatenar
function signature(g) {
  const at = Object.keys(g.attributes)
    .sort()
    .map((k) => {
      const a = g.attributes[k];
      return `${k}${a.itemSize}${a.normalized ? 'n' : ''}${a.array.constructor.name}`;
    });
  return `${at.join(',')}|${g.index ? 'i' : 'n'}`;
}

// una pieza en espejo (escala negativa) pintada con su transformación ya aplicada da la vuelta a sus
// triángulos: se recolocan para que sigan mirando hacia fuera
function flipWinding(g) {
  if (g.index) {
    const a = g.index.array;
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1];
      a[i + 1] = a[i + 2];
      a[i + 2] = t;
    }
    return;
  }
  for (const attr of Object.values(g.attributes)) {
    const a = attr.array;
    const n = attr.itemSize;
    for (let v = 0; v + 2 < attr.count; v += 3) {
      for (let k = 0; k < n; k++) {
        const i1 = (v + 1) * n + k;
        const i2 = (v + 2) * n + k;
        const t = a[i1];
        a[i1] = a[i2];
        a[i2] = t;
      }
    }
  }
}

export function createMerger(scene, { onDone } = {}) {
  const watches = new Map(); // nodo → lo que había (para saber si se ha movido)
  let members = [];
  let watchList = [];
  const groups = new Map();
  let phase = 'idle';
  let t0 = 0;
  let queue = [];
  let tick = 0;
  const stats = { candidates: 0, merged: 0, released: 0, meshes: 0, drawCallsSaved: 0 };

  function watch(o) {
    let w = watches.get(o);
    if (!w) {
      w = {
        node: o,
        parent: o.parent,
        visible: o.visible,
        auto: o.matrixAutoUpdate,
        p: o.position.clone(),
        q: o.quaternion.clone(),
        s: o.scale.clone(),
        m: o.matrixAutoUpdate ? null : o.matrix.clone(),
        members: [],
        dead: false,
      };
      watches.set(o, w);
    }
    return w;
  }
  const moved = (w) => {
    const o = w.node;
    return (
      o.parent !== w.parent ||
      o.visible !== w.visible ||
      o.matrixAutoUpdate !== w.auto ||
      !o.position.equals(w.p) ||
      !o.quaternion.equals(w.q) ||
      !o.scale.equals(w.s) ||
      (w.m !== null && !o.matrix.equals(w.m))
    );
  };

  function snapshotMember(mesh, root) {
    const g = mesh.geometry;
    const attrs = Object.entries(g.attributes).map(([k, a]) => [k, a, a.version]);
    const mb = {
      mesh,
      root,
      mat: mesh.material,
      geo: g,
      index: g.index,
      indexVersion: g.index ? g.index.version : 0,
      nAttrs: attrs.length,
      attrs,
      cast: mesh.castShadow,
      recv: mesh.receiveShadow,
      order: mesh.renderOrder,
      cull: mesh.frustumCulled,
      mask: mesh.layers.mask,
      state: 'pending', // pending → merged → out
      group: null,
      start: 0,
      count: 0,
    };
    // la cadena hasta el mueble: si algo en ella se mueve o se esconde, la pieza ya no está donde se fusionó
    for (let x = mesh; x && x !== root; x = x.parent) watch(x).members.push(mb);
    return mb;
  }
  const changed = (mb) => {
    const o = mb.mesh;
    const g = o.geometry;
    if (o.material !== mb.mat || g !== mb.geo || g.index !== mb.index) return true;
    if (o.castShadow !== mb.cast || o.receiveShadow !== mb.recv || o.renderOrder !== mb.order || o.frustumCulled !== mb.cull) return true;
    if ((mb.index && mb.index.version !== mb.indexVersion) || Object.keys(g.attributes).length !== mb.nAttrs) return true;
    for (const [k, a, v] of mb.attrs) if (g.attributes[k] !== a || a.version !== v) return true;
    // (si está fusionada, su capa es la nuestra; si alguien la cambia, que se pinte sola)
    if (mb.state === 'merged' && o.layers.mask !== HIDDEN_MASK) return true;
    return false;
  };

  // la pieza vuelve a pintarse sola (y en la fusión, sus triángulos se pliegan en un punto)
  function release(mb) {
    if (mb.state === 'out') return;
    if (mb.state === 'merged') {
      const gr = mb.group;
      const pos = gr.mesh.geometry.attributes.position;
      const a = pos.array;
      const s = mb.start * 3;
      const e = (mb.start + mb.count) * 3;
      for (let i = s; i < e; i += 3) {
        a[i] = a[s];
        a[i + 1] = a[s + 1];
        a[i + 2] = a[s + 2];
      }
      pos.addUpdateRange(s, e - s);
      pos.needsUpdate = true;
      if (mb.mesh.layers.mask === HIDDEN_MASK) mb.mesh.layers.mask = mb.mask;
      gr.live--;
      stats.merged--;
      if (gr.live <= 0) {
        gr.mesh.removeFromParent();
        gr.mesh.geometry.dispose();
        stats.meshes--;
      }
      stats.released++;
    }
    mb.state = 'out';
  }

  function build(gr) {
    const live = gr.members.filter((mb) => mb.state === 'pending');
    if (live.length < 2) return;
    const inv = new THREE.Matrix4().copy(gr.root.matrixWorld).invert();
    const rel = new THREE.Matrix4();
    const geos = [];
    let start = 0;
    for (const mb of live) {
      const g = mb.geo.clone();
      g.clearGroups();
      rel.multiplyMatrices(inv, mb.mesh.matrixWorld);
      g.applyMatrix4(rel);
      if (rel.determinant() < 0) flipWinding(g);
      mb.start = start;
      mb.count = g.attributes.position.count;
      start += mb.count;
      geos.push(g);
    }
    let merged = null;
    try {
      merged = mergeGeometries(geos, false);
    } catch {
      merged = null;
    }
    geos.forEach((g) => g.dispose());
    if (!merged) return;
    const first = live[0].mesh;
    const mesh = new THREE.Mesh(merged, gr.mat);
    mesh.name = 'fusión';
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    mesh.frustumCulled = first.frustumCulled;
    mesh.matrixAutoUpdate = false;
    mesh.raycast = () => {}; // el ratón sigue mirando las piezas originales
    mesh.userData.noHalo = true;
    mesh.userData.merged = true;
    gr.root.add(mesh);
    mesh.updateMatrixWorld(true);
    gr.mesh = mesh;
    gr.live = live.length;
    for (const mb of live) {
      mb.state = 'merged';
      mb.group = gr;
      mb.mesh.layers.set(HIDDEN_LAYER);
    }
    stats.merged += live.length;
    stats.meshes++;
    stats.drawCallsSaved += live.length - 1;
  }

  // las geometrías que ya solo usan piezas fusionadas no necesitan estar en la gráfica (si una vuelve a
  // pintarse, three la sube otra vez él solo)
  function freeUnused() {
    const users = new Map();
    scene.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      const merged = o.layers.mask === HIDDEN_MASK;
      users.set(o.geometry, (users.get(o.geometry) ?? true) && merged);
    });
    for (const [g, onlyMerged] of users) if (onlyMerged) g.dispose();
  }

  return {
    stats,
    get phase() {
      return phase;
    },
    // empieza a observar (con el cuarto ya en marcha)
    start() {
      scene.updateMatrixWorld(true);
      const tops = new Map();
      scene.traverseVisible((o) => {
        if (!mergeable(o)) return;
        let root = o;
        while (root.parent && root.parent !== scene) root = root.parent;
        if (root === o || !root.parent) return;
        const mb = snapshotMember(o, root);
        const key = `${root.id}|${o.material.id}|${o.castShadow}|${o.receiveShadow}|${o.renderOrder}|${o.frustumCulled}|${signature(o.geometry)}`;
        let gr = groups.get(key);
        if (!gr) {
          gr = { root, mat: o.material, members: [], mesh: null, live: 0 };
          groups.set(key, gr);
        }
        gr.members.push(mb);
        members.push(mb);
        tops.set(root, true);
      });
      watchList = [...watches.values()];
      stats.candidates = members.length;
      phase = 'observe';
      t0 = performance.now();
    },
    // cada fotograma, después de mover las cosas y antes de pintar
    update() {
      if (phase === 'idle') return;
      // cada fotograma se mira la mitad, alternando: repasarlo todo costaba más de medio milisegundo, casi
      // todo esperando a la memoria. Lo que se mueve se suelta, como mucho, un fotograma tarde
      const odd = tick++ & 1;
      for (let i = odd; i < watchList.length; i += 2) {
        const w = watchList[i];
        if (w.dead || !moved(w)) continue;
        w.dead = true;
        for (const mb of w.members) release(mb);
      }
      for (let i = odd; i < members.length; i += 2) {
        const mb = members[i];
        if (mb.state !== 'out' && changed(mb)) release(mb);
      }
      const now = performance.now();
      if (phase === 'observe' && now - t0 > OBSERVE_MS) {
        phase = 'build';
        queue = [...groups.values()].filter((gr) => gr.members.filter((mb) => mb.state === 'pending').length >= 2);
      }
      if (phase === 'build') {
        const until = now + BUDGET_MS;
        while (queue.length && performance.now() < until) build(queue.shift());
        if (!queue.length) {
          phase = 'watch';
          // a partir de aquí solo se vigila lo fusionado
          for (const mb of members) if (mb.state === 'pending') mb.state = 'out';
          members = members.filter((mb) => mb.state === 'merged');
          watchList = watchList.filter((w) => !w.dead && w.members.some((mb) => mb.state === 'merged'));
          for (const w of watchList) w.members = w.members.filter((mb) => mb.state === 'merged');
          freeUnused();
          onDone?.(stats);
        }
      }
    },
  };
}
