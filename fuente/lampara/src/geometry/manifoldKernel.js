// Puente con manifold-3d (el motor de sólidos de OpenSCAD, en WebAssembly).
// Garantiza que la base y el adaptador salgan como sólidos cerrados, listos para el slicer.
// Los objetos de WebAssembly no los limpia el recolector de basura: withScope() borra todo lo
// que se creó adentro, pase lo que pase.
import Module from 'manifold-3d';

let wasm = null;
let loading = null;

export function initManifold(locateFile) {
  if (wasm) return Promise.resolve(wasm);
  if (!loading) {
    loading = Module(locateFile ? { locateFile } : undefined).then((m) => {
      m.setup();
      wasm = m;
      return m;
    });
  }
  return loading;
}

export const manifoldReady = () => !!wasm;

/** Corre fn(track, api) y borra todo lo que se haya pasado por track(). */
export function withScope(fn) {
  if (!wasm) throw new Error('El motor de sólidos todavía no cargó.');
  const made = [];
  const track = (o) => { if (o && typeof o.delete === 'function') made.push(o); return o; };
  try {
    return fn(track, wasm);
  } finally {
    for (let i = made.length - 1; i >= 0; i--) {
      try { made[i].delete(); } catch { /* ya borrado */ }
    }
  }
}

/** Copia la malla de un Manifold (Z arriba) a arrays planos que sobreviven al scope. */
export function readMesh(man) {
  const mesh = man.getMesh();
  const np = mesh.numProp;
  const nv = mesh.vertProperties.length / np;
  const pos = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    pos[i * 3] = mesh.vertProperties[i * np];
    pos[i * 3 + 1] = mesh.vertProperties[i * np + 1];
    pos[i * 3 + 2] = mesh.vertProperties[i * np + 2];
  }
  return { pos, index: new Uint32Array(mesh.triVerts) };
}

/** Comprueba que una malla indexada (Z arriba) es un sólido cerrado y devuelve su versión limpia. */
export function verifyMesh(pos, index) {
  return withScope((T, { Manifold, Mesh }) => {
    const mesh = new Mesh({ numProp: 3, vertProperties: pos, triVerts: index });
    mesh.merge();
    const man = T(new Manifold(mesh));
    const status = man.status();
    if (status !== 'NoError' || man.isEmpty()) return { ok: false, status };
    return { ok: true, status, volume: man.volume(), area: man.surfaceArea(), genus: man.genus(), ...readMesh(man) };
  });
}
