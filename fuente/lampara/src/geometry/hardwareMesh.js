// El hardware eléctrico de cada kit, en dos capas:
// 1) layoutHardware(): datos puros (dónde va cada cosa, zonas de exclusión, posición de la luz),
//    en coordenadas de la pantalla: y = 0 en su borde de abajo, y = H en el de arriba.
// 2) buildHardwareGroup(): las mallas que se ven (portalámparas, lámpara, disco, vela, cable).
import * as THREE from 'three';
import { KITS, BULBS, MATERIALS, FIT } from '../config/hardwareSpecs.js';
import { smoothstep } from './shapeMath.js';

/** Perfil (r, y) de una lámpara parada, con y = 0 en la punta de la rosca. */
export function bulbProfile(bulb) {
  const R = bulb.d / 2;
  const L = bulb.len;
  const capR = bulb.socket === 'E14' ? 7 : 13.5;
  const pts = [];
  if (bulb.shape === 'puck') {
    return [[0, 0], [R, 0], [R, L], [0, L]];
  }
  if (bulb.shape === 'vela') {
    pts.push([0, 0], [R, 0], [R, 15], [R - 2, 16], [4, 17]);
    for (let i = 0; i <= 10; i++) { const s = i / 10; pts.push([4 * Math.sin(Math.PI * (0.15 + 0.85 * s)) * (1 - s * 0.6), 17 + s * (L - 17)]); }
    pts.push([0, L]);
    return pts;
  }
  const step = 1.5;
  const tall = bulb.shape === 'st' ? 1.3 : 1;
  const Rv = R * tall;
  const yc = bulb.shape === 'c' ? L - R * 1.6 : L - Rv;
  pts.push([0, 0], [capR * 0.55, 0], [capR * 0.7, 2]);
  for (let y = 3; y < bulb.cap; y += step) pts.push([capR - (Math.floor(y / 3) % 2 ? 0.6 : 0), y]);
  pts.push([capR, bulb.cap]);
  for (let y = bulb.cap + step; y < L; y += step) {
    let r;
    if (bulb.shape === 'c') {
      if (y < yc) r = R * Math.min(1, 0.78 + (y - bulb.cap) / 30);
      else r = R * Math.sqrt(Math.max(0, 1 - ((y - yc) / (R * 1.6)) ** 2));
    } else if (y >= yc) {
      r = R * Math.sqrt(Math.max(0, 1 - ((y - yc) / Rv) ** 2));
    } else {
      const s = (y - bulb.cap) / (yc - bulb.cap);
      const k = bulb.shape === 'g' ? Math.pow(Math.sin((s * Math.PI) / 2), 0.55) : bulb.shape === 'st' ? smoothstep(0, 1, s) ** 1.6 : smoothstep(0, 1, s) ** 0.8;
      r = capR + 1 + (R - capR - 1) * k;
    }
    pts.push([Math.max(0, r), y]);
  }
  pts.push([0, L]);
  return pts;
}

/**
 * Dónde va el hardware respecto de la pantalla, y qué distancia mínima hay que respetar.
 * zones: perfiles (r, y) que la pared interior no puede tocar, con su margen.
 */
export function layoutHardware(p, H) {
  const kit = KITS[p.kit];
  const bulb = BULBS[p.bulb];
  const mat = MATERIALS[p.material];
  const zones = [];
  const parts = [];
  let light;
  const extraHeat = Math.max(0, bulb.watts - 9) * 2 + (mat.base === 'PLA' && bulb.watts > mat.maxW ? 4 : 0);
  const thermal = kit.thermalMargin + extraHeat;
  const prof = bulbProfile(bulb);
  const mech = 1.5;

  const place = (profile, y0, flip) => profile.map(([r, y]) => [r, flip ? y0 - y : y0 + y]);
  const glass = (profile) => profile.filter(([, y]) => y >= bulb.cap - 0.01);

  if (p.mount === 'base') {
    if (kit.type === 'socket') {
      const bh = kit.body.h;
      parts.push({ kind: 'holder', y0: 0, flip: false });
      const tip = bh - kit.capInsert;
      parts.push({ kind: 'bulb', y0: tip, flip: false });
      zones.push({ kind: 'mech', label: 'portalámparas', margin: mech, pts: [[kit.body.d / 2, 0], [kit.body.d / 2, bh]] });
      zones.push({ kind: 'heat', label: 'lámpara', margin: thermal, pts: place(glass(prof), tip, false) });
      light = { y: tip + bulb.cap + (bulb.len - bulb.cap) * 0.6 };
    } else if (kit.type === 'puck') {
      parts.push({ kind: 'puck', y0: -kit.body.h, flip: false });
      zones.push({ kind: 'heat', label: 'disco LED', margin: thermal, pts: [[kit.body.d / 2, -kit.body.h], [kit.body.d / 2, 0]] });
      light = { y: 14 };
    } else {
      const sink = 6;
      parts.push({ kind: 'vela', y0: -sink, flip: false });
      zones.push({ kind: 'heat', label: 'vela', margin: thermal, pts: place(prof, -sink, false) });
      light = { y: -sink + bulb.len * 0.72 };
    }
  } else {
    if (kit.type === 'socket') {
      const nutTop = H;
      const nutBot = H - kit.ring.h;
      const mouth = nutBot - 8;
      parts.push({ kind: 'holder', y0: mouth, flip: false, pendant: true });
      const tip = mouth + kit.capInsert;
      parts.push({ kind: 'bulb', y0: tip, flip: true });
      zones.push({ kind: 'mech', label: 'anillo del portalámparas', margin: mech, pts: [[kit.ring.d / 2, nutBot], [kit.ring.d / 2, nutTop]] });
      zones.push({ kind: 'mech', label: 'portalámparas', margin: mech, pts: [[kit.body.d / 2, mouth], [kit.body.d / 2, nutBot]] });
      zones.push({ kind: 'heat', label: 'lámpara', margin: thermal, pts: place(glass(prof), tip, true) });
      light = { y: tip - bulb.cap - (bulb.len - bulb.cap) * 0.55 };
    } else {
      const cupR = (kit.body.d + kit.pocketTol) / 2 + 2.4;
      parts.push({ kind: 'puck', y0: H - kit.body.h - 0.2, flip: true });
      zones.push({ kind: 'mech', label: 'copa del disco', margin: mech, pts: [[cupR, H - kit.body.h - 1.2], [cupR, H]] });
      zones.push({ kind: 'heat', label: 'disco LED', margin: thermal, pts: [[kit.body.d / 2, H - kit.body.h - 0.2], [kit.body.d / 2, H]] });
      light = { y: H - kit.body.h - 16 };
    }
  }
  return { kit, bulb, zones, parts, light, thermal };
}

// ---------------------------------------------------------------- mallas visibles
// Perfil del portalámparas con la boca en y = 0: rosca para el anillo, falda y entrada del cable.
const holderProfile = (kit) => {
  const r = kit.body.d / 2, h = kit.body.h;
  const pts = [[0, 0], [r - 3, 0], [r - 1.5, 1.5], [r - 1.5, 4]];
  for (let y = 5; y < h * 0.45; y += 2.5) pts.push([r - 0.4, y], [r - 1.2, y + 1.25]);
  pts.push([r, h * 0.48], [r + 1.5, h * 0.5], [r + 1.5, h * 0.92], [r - 2, h], [9, h], [6, h + 6], [0, h + 6]);
  return pts;
};

function lathe(points, segments = 64) {
  return new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), segments);
}

/**
 * Arma el grupo de hardware. `worldY(yLocal)` pasa de coordenadas de la pantalla al mundo.
 * Devuelve { group, bulbMat, flame } para que la escena prenda la luz.
 */
export function buildHardwareGroup(layout, p, opts) {
  const { kit, bulb } = layout;
  const group = new THREE.Group();
  group.name = 'hardware';
  const owned = [];
  const own = (x) => { owned.push(x); return x; };

  const bakelite = own(new THREE.MeshStandardMaterial({ color: 0xece6da, roughness: 0.55 }));
  const metal = own(new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.28, metalness: 1 }));
  const cableMat = own(new THREE.MeshStandardMaterial({ color: 0x1b1a20, roughness: 0.9 }));
  const bulbMat = own(new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.4, emissive: 0x000000, transparent: true, opacity: 0.96 }));
  const filamentMat = own(new THREE.MeshBasicMaterial({ color: 0xffb066 }));
  let flame = null;

  for (const part of layout.parts) {
    if (part.kind === 'holder') {
      const g = own(lathe(holderProfile(kit), 48));
      const m = new THREE.Mesh(g, bakelite);
      m.castShadow = true; m.receiveShadow = true;
      if (part.pendant) {
        // colgante: la boca mira para abajo y el cuerpo sube hacia el cable
        m.position.y = opts.worldY(part.y0);
      } else {
        // de mesa: la boca mira para arriba y la entrada del niple queda dentro de la base
        m.scale.y = -1;
        m.position.y = opts.worldY(part.y0 + kit.body.h);
      }
      group.add(m);
      if (part.pendant) {
        const ring = new THREE.Mesh(own(new THREE.CylinderGeometry(kit.ring.d / 2, kit.ring.d / 2, kit.ring.h, 6 * 8)), bakelite);
        ring.position.y = opts.worldY(part.y0 + 8 + kit.ring.h / 2);
        group.add(ring);
      }
    } else if (part.kind === 'bulb') {
      const prof = bulbProfile(bulb);
      const capPts = prof.filter(([, y]) => y <= bulb.cap + 0.01);
      const glassPts = prof.filter(([, y]) => y >= bulb.cap - 0.01);
      const cap = new THREE.Mesh(own(lathe(capPts, 32)), metal);
      const glass = new THREE.Mesh(own(lathe(glassPts, 64)), bulbMat);
      glass.name = 'bulb-glass';
      const holder = new THREE.Group();
      holder.add(cap, glass);
      if (bulb.shape === 'st') {
        // filamento en espiral, visible a través del vidrio
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const s = i / 120;
          pts.push(new THREE.Vector3(Math.cos(s * Math.PI * 8) * 9, bulb.cap + 25 + s * (bulb.len - bulb.cap - 55), Math.sin(s * Math.PI * 8) * 9));
        }
        const fil = new THREE.Mesh(own(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 200, 0.6, 6)), filamentMat);
        fil.name = 'filament';
        holder.add(fil);
        bulbMat.opacity = 0.35;
      }
      if (part.flip) holder.scale.y = -1;
      holder.position.y = opts.worldY(part.y0);
      group.add(holder);
    } else if (part.kind === 'puck') {
      const body = new THREE.Mesh(own(new THREE.CylinderGeometry(kit.body.d / 2, kit.body.d / 2, kit.body.h - 1, 64)), bakelite);
      const face = new THREE.Mesh(own(new THREE.CylinderGeometry(kit.body.d / 2 - 3, kit.body.d / 2 - 3, 1.2, 64)), bulbMat);
      face.name = 'bulb-glass';
      const g = new THREE.Group();
      body.position.y = (kit.body.h - 1) / 2;
      face.position.y = kit.body.h - 0.5;
      g.add(body, face);
      if (part.flip) g.scale.y = -1;
      g.position.y = opts.worldY(part.y0 + (part.flip ? kit.body.h : 0));
      group.add(g);
    } else if (part.kind === 'vela') {
      const body = new THREE.Mesh(own(new THREE.CylinderGeometry(bulb.d / 2, bulb.d / 2, 15, 48)), bakelite);
      body.position.y = 7.5;
      const fl = bulbProfile(bulb).filter(([, y]) => y >= 17);
      flame = new THREE.Mesh(own(lathe(fl, 24)), bulbMat);
      flame.name = 'bulb-glass';
      const g = new THREE.Group();
      g.add(body, flame);
      g.position.y = opts.worldY(part.y0);
      group.add(g);
    }
  }

  // cable: del techo al portalámparas, o de la ranura de la base al piso
  if (kit.type !== 'vela') {
    let path;
    if (p.mount === 'colgante') {
      const top = opts.worldY(layout.parts[0].y0 + (kit.type === 'socket' ? kit.body.h + 6 : kit.body.h + 4));
      path = new THREE.LineCurve3(new THREE.Vector3(0, top, 0), new THREE.Vector3(0, top + 1400, 0));
    } else {
      const R = opts.baseRadius + 2;
      path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(R - 8, 3.5, 0), new THREE.Vector3(R + 30, 3.5, 6),
        new THREE.Vector3(R + 110, 3.5, 60), new THREE.Vector3(R + 160, 3.5, 190), new THREE.Vector3(R + 150, 3.5, 420),
      ]);
    }
    const cable = new THREE.Mesh(own(new THREE.TubeGeometry(path, 80, kit.cable ? kit.cable / 2 : 2.5, 10)), cableMat);
    cable.castShadow = true;
    cable.name = 'cable';
    group.add(cable);
  }

  const dispose = () => { for (const o of owned) o.dispose(); };
  return { group, bulbMat, flame, dispose };
}

/** Halo de las zonas de exclusión para la vista de rayos X. */
export function buildZoneGroup(layout, worldY, status) {
  const group = new THREE.Group();
  const owned = [];
  for (const z of layout.zones) {
    const ys = z.pts.map(([, y]) => y);
    const y0 = Math.min(...ys), y1 = Math.max(...ys);
    const pts = [[0, y0 - z.margin]];
    const sorted = [...z.pts].sort((a, b) => a[1] - b[1]);
    pts.push([sorted[0][0] + z.margin * 0.7, y0 - z.margin * 0.7]);
    for (const [r, y] of sorted) pts.push([r + z.margin, y]);
    pts.push([sorted[sorted.length - 1][0] + z.margin * 0.7, y1 + z.margin * 0.7], [0, y1 + z.margin]);
    const bad = status && status[z.label] === 'bad';
    const color = z.kind === 'heat' ? (bad ? 0xff3b30 : 0xf2a93b) : (bad ? 0xff3b30 : 0x8fd3ff);
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(0, r), y)), 48);
    const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: z.kind === 'heat' ? 0.16 : 0.12, depthWrite: false, side: THREE.DoubleSide });
    const w = new THREE.LineSegments(new THREE.EdgesGeometry(g, 25), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.55 }));
    owned.push(g, m, w.geometry, w.material);
    const mesh = new THREE.Mesh(g, m);
    mesh.position.y = worldY(0);
    w.position.y = worldY(0);
    mesh.renderOrder = 5;
    group.add(mesh, w);
  }
  return { group, dispose: () => owned.forEach((o) => o.dispose()) };
}

export { FIT };
