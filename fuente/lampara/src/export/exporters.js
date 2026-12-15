// Lo que sale del creador: STL listos para Bambu Studio, la receta en JSON, la foto
// y el mensaje de WhatsApp con el link que vuelve a abrir el diseño exacto.
import * as THREE from 'three';
import { STLExporter } from 'three/examples/jsm/exporters/STLExporter.js';
import { KITS, BULBS, MATERIALS, WALLS, COLORS, PRINTER, FIT } from '../config/hardwareSpecs.js';
import { SILHOUETTES, RELIEFS, BASE_STYLES } from '../config/presets.js';
import { SCHEMA_VERSION } from '../core/params.js';
import { fmtTime } from '../analysis/printAnalysis.js';

export const SITE = 'https://creacionesdelmago.com';
export const WA_NUMBER = '59892104419';

const n0 = (x) => Math.round(x).toLocaleString('es-UY');
const n1 = (x) => (Math.round(x * 10) / 10).toLocaleString('es-UY');

export function colorName(material, hex) {
  const all = Object.values(COLORS).flat();
  const hit = (COLORS[material] || []).find(([, h]) => h.toUpperCase() === hex.toUpperCase()) || all.find(([, h]) => h.toUpperCase() === hex.toUpperCase());
  return hit ? hit[0] : hex;
}

/** STL binario (Z arriba) a partir de una malla indexada, usando el STLExporter de Three.js. */
export function stlBlob(pos, index) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const mesh = new THREE.Mesh(g);
  mesh.updateMatrixWorld(true);
  const data = new STLExporter().parse(mesh, { binary: true });
  g.dispose();
  return new Blob([data], { type: 'model/stl' });
}

export function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

export function slug(p) {
  const base = (p.name || 'lampara').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return base || 'lampara';
}

export function shareLink(code) {
  return `${SITE}/lampara/#d=${code}`;
}

/** Descripción corta y humana del diseño, para el mensaje y la receta. */
export function describe(p) {
  const kit = KITS[p.kit], bulb = BULBS[p.bulb], mat = MATERIALS[p.material], wall = WALLS[p.wall];
  const sil = SILHOUETTES[p.silhouette].name;
  const sec = p.section === 'poligono' ? `, ${p.sides} caras${p.twist ? ` con giro de ${p.twist}°` : ''}` : '';
  const rel = p.relief === 'liso' ? 'lisa' : `${RELIEFS[p.relief].name.toLowerCase()} (${p.reliefCount}, ${n1(p.reliefDepth)} mm)`;
  return {
    forma: `${sil}${sec}, ${rel}`,
    pantalla: `${n0(p.height)} mm de alto × ${n0(p.diameter)} mm de diámetro, pared de ${wall.label}${wall.vase ? ' en modo vaso' : ''}`,
    montaje: p.mount === 'base' ? `de mesa, base ${BASE_STYLES[p.baseStyle].name.toLowerCase()} de ${n0(p.baseHeight)} mm` : 'colgante, con corona para el portalámparas',
    luz: kit.type === 'socket' ? `${kit.name} (${kit.tag}) con lámpara ${bulb.name} de ${bulb.watts} W` : `${bulb.name}`,
    material: `${mat.name} ${colorName(p.material, p.shadeColor).toLowerCase()}${p.mount === 'base' ? `, base ${colorName('pla-mate', p.baseColor).toLowerCase()}` : `, corona ${colorName('pla-mate', p.baseColor).toLowerCase()}`}`,
  };
}

export function orderMessage(p, analysis, link) {
  const d = describe(p);
  const lines = [
    'Hola, armé esta lámpara en el creador de la web:',
    p.name ? `- Nombre: ${p.name}` : null,
    `- Forma: ${d.forma}`,
    `- Pantalla: ${d.pantalla}`,
    `- Montaje: ${d.montaje}`,
    `- Luz: ${d.luz}`,
    `- Material: ${d.material}`,
    `- Peso aprox.: ${n0(analysis.total.grams)} g`,
    analysis.worst === 'error' ? '- El chequeo marcó algo para revisar.' : null,
    '',
    `El diseño: ${link}`,
    '',
    '¿Me pasás precio y fecha?',
  ];
  return lines.filter((l) => l !== null).join('\n');
}

export function whatsappUrl(text) {
  return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Receta para el taller: el diseño, cómo imprimir cada placa y qué comprar. */
export function recipe(p, sd, analysis, link) {
  const kit = KITS[p.kit], wall = WALLS[p.wall], mat = MATERIALS[p.material];
  const d = describe(p);
  return {
    tipo: 'receta-lampara-creaciones-del-mago',
    version: SCHEMA_VERSION,
    creada: new Date().toISOString(),
    link,
    resumen: d,
    parametros: p,
    impresora: { modelo: PRINTER.name, boquilla_mm: PRINTER.nozzle, capa_mm: PRINTER.layer },
    placas: [
      {
        pieza: 'pantalla', archivo: `${slug(p)}-pantalla.stl`, material: mat.name, color: colorName(p.material, p.shadeColor),
        orientacion: analysis.shade.upsideDown ? 'boca abajo (el borde ancho en la cama)' : 'parada, como se usa',
        ajustes: wall.vase
          ? ['Modo vaso (espiral) activado', 'Capas inferiores: 0', 'Ancho de línea exterior: 0,8 mm', 'Sin soportes']
          : [`Paredes: ${Math.round(wall.t / 0.4)} líneas de 0,4 mm`, 'Relleno: 0 % (la pantalla es todo pared)', 'Capas superiores e inferiores: 0', 'Sin soportes'],
        peso_g: Math.round(analysis.shade.grams), tiempo: fmtTime(analysis.shade.seconds),
        voladizo_max_grados: Math.round(analysis.overhang.max),
      },
      {
        pieza: p.mount === 'base' ? 'base' : 'corona', archivo: `${slug(p)}-${p.mount === 'base' ? 'base' : 'corona'}.stl`, material: 'PLA', color: colorName('pla-mate', p.baseColor),
        orientacion: p.mount === 'base' ? 'apoyada en el piso de la base' : 'plana, con el labio para arriba',
        ajustes: ['3 paredes', 'Relleno 15 %', 'Sin soportes (el hueco del cable tiene techo a 45°)', `Holgura del encastre: ${n1(PRINTER.fit)} mm por lado`],
        peso_g: Math.round(analysis.part.grams), tiempo: fmtTime(analysis.part.seconds),
      },
    ],
    hardware: { kit: kit.name, tension: kit.tag, comprar: kit.shopping },
    encastre: { labio_mm: FIT.lipH, holgura_mm: PRINTER.fit },
    chequeos: analysis.checks.map((c) => ({ nivel: c.level, titulo: c.title, detalle: c.detail })),
    aviso: kit.type === 'socket' ? 'La parte eléctrica es de 220 V: si no sabés armarla, que la conecte un electricista. Usá solo lámparas LED.' : 'Bajo voltaje: sin riesgo eléctrico.',
  };
}
