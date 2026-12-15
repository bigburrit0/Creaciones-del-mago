// Datos fijos del taller: la impresora, los kits eléctricos que se consiguen en Uruguay,
// las lámparas LED que entran en cada uno y los materiales. Nada de esto lo edita el cliente.
// Todo en milímetros (1 unidad de Three.js = 1 mm). Las medidas de ferretería varían un poco
// entre marcas: por eso cada encastre lleva holgura y el dueño confirma con la pieza en la mano.

export const PRINTER = Object.freeze({
  name: 'Bambu Lab A1',
  bed: { x: 256, y: 256, z: 256 },
  usable: 250,            // lo que prometo en la web: 25 cm por lado, con margen de la cama
  nozzle: 0.4,
  layer: 0.2,
  minFeature: 4,          // largo de onda mínimo de un relieve que sale limpio con boquilla 0,4
  overhangWarn: 50,       // grados desde la vertical: de acá para arriba aviso
  overhangFail: 62,       // de acá para arriba (en más del 2 % de la pantalla) necesita soportes
  fit: 0.3,               // holgura de encastre por lado
  flow: 12,               // mm³/s promedio realista para estimar tiempo
  layerOverhead: 2.4,     // s por capa (cambio de capa, limpieza)
  warmup: 6 * 60,         // s de calentar y nivelar
});

export const WALLS = Object.freeze({
  vaso: { id: 'vaso', t: 0.8, vase: true, label: '0,8 mm', hint: 'Modo vaso: una sola línea en espiral. La más liviana y la que más luz deja pasar.' },
  '1.6': { id: '1.6', t: 1.6, vase: false, label: '1,6 mm', hint: 'Cuatro líneas de 0,4 mm. Firme y pareja.' },
  '2.4': { id: '2.4', t: 2.4, vase: false, label: '2,4 mm', hint: 'Seis líneas. Más luz bajita y más resistente a los golpes.' },
});

// Lámparas LED de venta común en Uruguay (220 V, 50 Hz). Medidas de catálogo típicas.
// d = diámetro del vidrio, len = largo total con la rosca, cap = largo de la rosca metálica.
export const BULBS = Object.freeze({
  a60:    { id: 'a60',    name: 'A60 LED común',          d: 60, len: 110, cap: 26, socket: 'E27', watts: 9,  lm: 806, shape: 'a' },
  g45:    { id: 'g45',    name: 'G45 LED bolita',         d: 45, len: 78,  cap: 26, socket: 'E27', watts: 5,  lm: 470, shape: 'g' },
  st64:   { id: 'st64',   name: 'ST64 LED filamento',     d: 64, len: 140, cap: 26, socket: 'E27', watts: 6,  lm: 600, shape: 'st' },
  g95:    { id: 'g95',    name: 'G95 LED globo',          d: 95, len: 135, cap: 26, socket: 'E27', watts: 12, lm: 1150, shape: 'g' },
  c37:    { id: 'c37',    name: 'C37 LED vela',           d: 37, len: 100, cap: 22, socket: 'E14', watts: 5,  lm: 470, shape: 'c' },
  g45e14: { id: 'g45e14', name: 'G45 LED bolita',         d: 45, len: 80,  cap: 22, socket: 'E14', watts: 5,  lm: 470, shape: 'g' },
  puck:   { id: 'puck',   name: 'Disco LED USB 5 V',      d: 59, len: 10,  cap: 0,  socket: 'USB', watts: 3,  lm: 250, shape: 'puck' },
  vela:   { id: 'vela',   name: 'Vela LED a pila',        d: 38, len: 36,  cap: 0,  socket: '—',   watts: 0.1, lm: 15, shape: 'vela' },
});

// Kits eléctricos. type 'socket' = portalámparas a 220 V; 'puck' = disco LED a presión; 'vela' = vela suelta.
export const KITS = Object.freeze({
  e27: {
    id: 'e27', type: 'socket', name: 'Portalámparas E27', tag: '220 V',
    body: { d: 40, h: 55 },            // cuerpo roscado M40
    ring: { d: 54, h: 6 },             // tuerca/anillo que aprieta la pantalla
    shadeHole: 40.6,                   // agujero del adaptador colgante (pasa la rosca M40)
    nipple: { hole: 10.5, nutClear: 12 }, // niple roscado M10 × 1 para la base de mesa
    capInsert: 20,                     // cuánto de la rosca de la lámpara queda dentro del portalámparas
    cable: 7,                          // cable 2 × 0,75 mm² redondo o paralelo
    thermalMargin: 15,                 // distancia mínima del vidrio a la pantalla
    mounts: ['base', 'colgante'],
    bulbs: ['a60', 'g45', 'st64', 'g95'], defaultBulb: 'a60',
    minBaseH: 28,
    spokes: 4,
    shopping: [
      'Portalámparas E27 con rosca y anillo para pantalla',
      'Niple roscado de 10 mm con tuerca (lámpara de mesa) o florón y cable para colgar',
      'Cable 2 × 0,75 mm² con interruptor de paso y ficha',
      'Lámpara LED de bajo consumo (nunca incandescente ni halógena)',
    ],
  },
  e14: {
    id: 'e14', type: 'socket', name: 'Portalámparas E14', tag: '220 V',
    body: { d: 29, h: 46 },
    ring: { d: 40, h: 5 },
    shadeHole: 29.6,
    nipple: { hole: 10.5, nutClear: 12 },
    capInsert: 16,
    cable: 7,
    thermalMargin: 15,
    mounts: ['base', 'colgante'],
    bulbs: ['c37', 'g45e14'], defaultBulb: 'c37',
    minBaseH: 26,
    spokes: 3,
    shopping: [
      'Portalámparas E14 con rosca y anillo para pantalla',
      'Niple roscado de 10 mm con tuerca (lámpara de mesa) o florón y cable para colgar',
      'Cable 2 × 0,75 mm² con interruptor de paso y ficha',
      'Lámpara LED E14 de bajo consumo',
    ],
  },
  puck: {
    id: 'puck', type: 'puck', name: 'Disco LED USB', tag: '5 V',
    body: { d: 59, h: 10 },
    pocketTol: 0.4,                    // diámetro extra para que entre a presión sin romper
    cable: 5,                          // canal de cable de 5 mm
    thermalMargin: 6,
    mounts: ['base', 'colgante'],
    bulbs: ['puck'], defaultBulb: 'puck',
    minBaseH: 24,
    spokes: 4,
    shopping: [
      'Disco LED de 59 mm a 5 V con cable USB (los de bajo alacena)',
      'Un cargador USB de celular común',
    ],
  },
  vela: {
    id: 'vela', type: 'vela', name: 'Vela LED', tag: 'a pila',
    body: { d: 38, h: 16 },
    pocketTol: 1.0,
    cable: 0,
    thermalMargin: 6,
    mounts: ['base'],
    bulbs: ['vela'], defaultBulb: 'vela',
    minBaseH: 12,
    spokes: 3,
    shopping: ['Vela LED a pila tipo té (38 mm), de las de cotillón o bazar'],
  },
});

// Filamentos. translucency: cuánta luz cruza una pared de 1 mm de un color claro (0 a 1).
// maxW: potencia máxima de LED que recomiendo con ese material a la distancia mínima.
// (anisotropy queda en 0: el brillo anisotrópico de Three.js deja la escena en negro en algunas GPU)
export const MATERIALS = Object.freeze({
  'pla-mate':   { id: 'pla-mate',   name: 'PLA mate',        base: 'PLA',  density: 1.24, maxW: 9,  roughness: 0.86, metalness: 0,    clearcoat: 0,   sheen: 0.2, translucency: 0.45, anisotropy: 0 },
  'pla-silk':   { id: 'pla-silk',   name: 'PLA seda',        base: 'PLA',  density: 1.24, maxW: 9,  roughness: 0.32, metalness: 0.6,  clearcoat: 0.6, sheen: 0.6, translucency: 0.14, anisotropy: 0 },
  'pla-trans':  { id: 'pla-trans',  name: 'PLA translúcido', base: 'PLA',  density: 1.24, maxW: 9,  roughness: 0.38, metalness: 0,    clearcoat: 0.3, sheen: 0,   translucency: 0.9,  anisotropy: 0 },
  'petg-trans': { id: 'petg-trans', name: 'PETG translúcido',base: 'PETG', density: 1.27, maxW: 12, roughness: 0.16, metalness: 0,    clearcoat: 0.9, sheen: 0,   translucency: 0.95, anisotropy: 0 },
});

// Colores de referencia de bobinas comunes. El color final depende de lo que tenga en el taller.
export const COLORS = Object.freeze({
  'pla-mate': [
    ['Blanco', '#F2F0EA'], ['Marfil', '#E9DFC6'], ['Arena', '#CDB891'], ['Gris', '#8A8D91'],
    ['Negro', '#26252B'], ['Terracota', '#B5573A'], ['Rojo', '#C2362F'], ['Naranja', '#E8742A'],
    ['Amarillo', '#F2C230'], ['Menta', '#9FD3B5'], ['Verde', '#3E7D4E'], ['Celeste', '#7FB7E0'],
    ['Azul', '#2E4C9A'], ['Violeta', '#6B4BA1'], ['Rosa', '#E79BB5'],
  ],
  'pla-silk': [
    ['Oro', '#D4A43A'], ['Cobre', '#B8683A'], ['Plata', '#B9BEC4'], ['Bronce', '#8C6A3F'],
    ['Perla', '#EDE6DA'], ['Azul seda', '#3A5BB8'], ['Violeta seda', '#7E4FB0'], ['Verde seda', '#3B8C6E'],
  ],
  'pla-trans': [
    ['Natural', '#EEEBE2'], ['Ámbar', '#E39B3B'], ['Rojo', '#D0453B'], ['Azul', '#4F7FD0'], ['Verde', '#5DBA7D'], ['Violeta', '#9B6BD6'],
  ],
  'petg-trans': [
    ['Cristal', '#F4F3EE'], ['Ámbar', '#E8A13E'], ['Humo', '#7C7A80'], ['Azul', '#4F84D6'], ['Verde', '#62C08A'], ['Rosa', '#E98FB4'],
  ],
});

// Temperatura de color de las lámparas LED que se venden (cálida, neutra, fría).
export const LIGHT_TEMPS = Object.freeze([
  { k: 2700, name: 'Cálida', hint: 'Luz amarilla, de living.' },
  { k: 4000, name: 'Neutra', hint: 'Blanca, para leer.' },
  { k: 6500, name: 'Fría', hint: 'Blanca azulada, de oficina.' },
]);

// Encastres y espesores de las piezas que acompañan a la pantalla.
export const FIT = Object.freeze({
  lipH: 6,          // alto del labio que centra la pantalla
  lipWall: 2.4,     // espesor del labio
  rimFade: 8,       // mm lisos en cada borde de la pantalla para que encastre parejo
  seat: 2.5,        // cuánto sobra el asiento de la base por fuera de la pantalla
  flange: 3,        // espesor de la corona del colgante
  basePlate: 4,     // techo de la base sobre el hueco del cableado
  baseWall: 3,      // pared mínima de la base alrededor del hueco
  minHole: 12,      // radio mínimo del hueco (entra la tuerca del niple)
});
