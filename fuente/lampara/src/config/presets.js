// Siluetas: radio relativo en 7 alturas (de abajo hacia arriba). El generador escala la
// curva para que su punto más ancho sea el diámetro máximo elegido.
export const SILHOUETTES = Object.freeze({
  gota:     { id: 'gota',     name: 'Gota',          smooth: true,  pts: [0.55, 0.86, 1, 0.94, 0.76, 0.52, 0.34] },
  cilindro: { id: 'cilindro', name: 'Cilindro',      smooth: false, pts: [1, 1, 1, 1, 1, 1, 1] },
  cono:     { id: 'cono',     name: 'Cono',          smooth: false, pts: [1, 0.92, 0.84, 0.76, 0.68, 0.6, 0.52] },
  globo:    { id: 'globo',    name: 'Globo',         smooth: true,  pts: [0.5, 0.86, 0.99, 1, 0.97, 0.84, 0.56] },
  campana:  { id: 'campana',  name: 'Campana',       smooth: true,  pts: [1, 0.9, 0.74, 0.62, 0.55, 0.51, 0.49] },
  diabolo:  { id: 'diabolo',  name: 'Reloj de arena', smooth: true, pts: [1, 0.84, 0.68, 0.62, 0.68, 0.84, 1] },
  anfora:   { id: 'anfora',   name: 'Ánfora',        smooth: true,  pts: [0.62, 0.9, 1, 0.86, 0.66, 0.6, 0.7] },
  libre:    { id: 'libre',    name: 'A mano',        smooth: true,  pts: null },
});

export const SECTIONS = Object.freeze({
  circulo: { id: 'circulo', name: 'Círculo' },
  poligono: { id: 'poligono', name: 'Polígono' },
});

export const RELIEFS = Object.freeze({
  liso:      { id: 'liso',      name: 'Liso',          count: false, turns: false },
  acanalado: { id: 'acanalado', name: 'Acanalado',     count: 'Canales', turns: false },
  espiral:   { id: 'espiral',   name: 'Espiral',       count: 'Canales', turns: 'Vueltas' },
  ondas:     { id: 'ondas',     name: 'Ondas',         count: 'Ondas', turns: 'Vaivén' },
  anillos:   { id: 'anillos',   name: 'Anillos',       count: 'Anillos', turns: false },
  rombos:    { id: 'rombos',    name: 'Rombos',        count: 'Rombos', turns: 'Inclinación' },
  panal:     { id: 'panal',     name: 'Panal',         count: 'Celdas', turns: false },
});

export const BASE_STYLES = Object.freeze({
  templo:   { id: 'templo',   name: 'Templo' },
  disco:    { id: 'disco',    name: 'Disco' },
  cono:     { id: 'cono',     name: 'Cono' },
  cupula:   { id: 'cupula',   name: 'Cúpula' },
  cilindro: { id: 'cilindro', name: 'Columna' },
});

// Diseños para arrancar. Cada uno pasa por el mismo control de impresión que lo que arma el cliente.
export const PRESETS = Object.freeze([
  {
    id: 'luna', name: 'Luna en espiral',
    p: { kit: 'e27', bulb: 'g45', mount: 'base', silhouette: 'gota', section: 'circulo', twist: 0, relief: 'espiral', reliefCount: 28, reliefDepth: 2.6, reliefTurns: 0.6,
         height: 200, diameter: 170, wall: 'vaso', baseStyle: 'templo', baseHeight: 34, baseDiameter: 150, material: 'pla-mate', shadeColor: '#F2F0EA', baseColor: '#26252B', lightTemp: 2700 },
  },
  {
    id: 'templo', name: 'Templo del Mago',
    p: { kit: 'e27', bulb: 'a60', mount: 'base', silhouette: 'cono', section: 'poligono', sides: 6, twist: 60, relief: 'liso',
         height: 190, diameter: 175, wall: '1.6', baseStyle: 'templo', baseHeight: 42, baseDiameter: 190, material: 'pla-silk', shadeColor: '#D4A43A', baseColor: '#26252B', lightTemp: 2700 },
  },
  {
    id: 'panal', name: 'Colmena',
    p: { kit: 'e27', bulb: 'g45', mount: 'colgante', silhouette: 'campana', section: 'circulo', twist: 0, relief: 'panal', reliefCount: 22, reliefDepth: 2.2,
         height: 170, diameter: 220, wall: '1.6', material: 'pla-trans', shadeColor: '#E39B3B', baseColor: '#26252B', lightTemp: 2700 },
  },
  {
    id: 'ola', name: 'Ola de mesa de luz',
    p: { kit: 'puck', bulb: 'puck', mount: 'base', silhouette: 'cilindro', section: 'circulo', twist: 0, relief: 'ondas', reliefCount: 18, reliefDepth: 2.4, reliefTurns: 0.5,
         height: 150, diameter: 120, wall: 'vaso', baseStyle: 'disco', baseHeight: 24, baseDiameter: 132, material: 'petg-trans', shadeColor: '#4F84D6', baseColor: '#F2F0EA', lightTemp: 4000 },
  },
  {
    id: 'diamante', name: 'Diamante',
    p: { kit: 'e14', bulb: 'c37', mount: 'base', silhouette: 'globo', section: 'circulo', twist: 0, relief: 'rombos', reliefCount: 14, reliefDepth: 2.2, reliefTurns: 0,
         height: 170, diameter: 150, wall: '1.6', baseStyle: 'cupula', baseHeight: 32, baseDiameter: 130, material: 'pla-mate', shadeColor: '#E9DFC6', baseColor: '#B5573A', lightTemp: 2700 },
  },
  {
    id: 'farol', name: 'Farolito',
    p: { kit: 'vela', bulb: 'vela', mount: 'base', silhouette: 'anfora', section: 'poligono', sides: 8, twist: 45, relief: 'anillos', reliefCount: 9, reliefDepth: 1.6,
         height: 130, diameter: 100, wall: '1.6', baseStyle: 'disco', baseHeight: 14, baseDiameter: 104, material: 'pla-trans', shadeColor: '#D0453B', baseColor: '#26252B', lightTemp: 2700 },
  },
]);
