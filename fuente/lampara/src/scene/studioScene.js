// El estudio: cámara, luces, piso con grilla en milímetros, la lámpara y sus vistas técnicas.
// La pantalla usa un material PBR con un término de retroiluminación: la luz interna cruza el
// plástico según el espesor, el ángulo y el color, y así el relieve se ve prendido.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MATERIALS, PRINTER, FIT } from '../config/hardwareSpecs.js';
import { buildHardwareGroup, buildZoneGroup } from '../geometry/hardwareMesh.js';

const PENDANT_Y = 95;           // a qué altura del piso queda la boca de abajo de la colgante
const BG_DAY = new THREE.Color('#231D47');
const BG_NIGHT = new THREE.Color('#0B0918');

/** Temperatura de color (K) a RGB lineal, aproximación de Tanner Helland. */
export function kelvinToColor(k) {
  const t = k / 100;
  let r, g, b;
  if (t <= 66) { r = 255; g = 99.47 * Math.log(t) - 161.12; b = t <= 19 ? 0 : 138.52 * Math.log(t - 10) - 305.04; }
  else { r = 329.7 * Math.pow(t - 60, -0.1332); g = 288.12 * Math.pow(t - 60, -0.0755); b = 255; }
  const c = (v) => Math.min(255, Math.max(0, v)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

function gridTexture(renderer) {
  const s = 1024;
  const cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d');
  g.fillStyle = '#2A2350';
  g.fillRect(0, 0, s, s);
  // 1 tile = 100 mm: líneas finas cada 10 mm, una marcada cada 50 y el borde cada 100
  for (let i = 0; i <= 10; i++) {
    const x = Math.round((i / 10) * s);
    g.strokeStyle = i % 10 === 0 ? 'rgba(242,169,59,0.55)' : i === 5 ? 'rgba(214,208,247,0.22)' : 'rgba(214,208,247,0.10)';
    g.lineWidth = i % 10 === 0 ? 4 : i === 5 ? 2.5 : 1.5;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, s); g.stroke();
    g.beginPath(); g.moveTo(0, x); g.lineTo(s, x); g.stroke();
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

export class StudioScene {
  constructor(container, { lowPower = false } = {}) {
    this.container = container;
    this.lowPower = lowPower;
    this.view = { xray: false, overhang: false, dims: true, night: false, bed: false, spin: false };
    this.needsRender = true;
    this.disposables = [];

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPower ? 1.5 : 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);
    renderer.domElement.setAttribute('aria-label', 'Vista 3D de tu lámpara. Arrastrá para girarla y usá la rueda o dos dedos para acercarte.');
    renderer.domElement.setAttribute('role', 'img');
    this.renderer = renderer;

    const labels = new CSS2DRenderer();
    labels.domElement.className = 'labels-layer';
    container.appendChild(labels.domElement);
    this.labels = labels;

    const scene = new THREE.Scene();
    scene.background = BG_DAY.clone();
    scene.fog = new THREE.Fog(BG_DAY.clone(), 1400, 3600);
    this.scene = scene;
    const pmrem = new THREE.PMREMGenerator(renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = this.envTex;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(30, 1, 5, 9000);
    camera.position.set(520, 380, 620);
    this.camera = camera;
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 160;
    controls.maxDistance = 2400;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.target.set(0, 130, 0);
    controls.autoRotateSpeed = 1.2;
    controls.addEventListener('change', () => { this.needsRender = true; });
    controls.addEventListener('start', () => { this.userMoved = true; });
    this.controls = controls;

    // ---------------------------------------------------------------- luces del estudio
    this.hemi = new THREE.HemisphereLight(0xdcd6ff, 0x2a2350, 0.55);
    scene.add(this.hemi);
    const key = new THREE.DirectionalLight(0xfff1dc, 2.0);
    key.position.set(380, 700, 420);
    key.castShadow = true;
    key.shadow.mapSize.set(lowPower ? 1024 : 2048, lowPower ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -420, right: 420, top: 420, bottom: -420, near: 100, far: 2200 });
    key.shadow.bias = -0.0004;
    key.shadow.normalBias = 0.6;
    scene.add(key);
    this.key = key;
    const rim = new THREE.DirectionalLight(0x9fb6ff, 0.9);
    rim.position.set(-500, 300, -480);
    scene.add(rim);
    this.rim = rim;

    // luz de la lámpara (con sombras: solo sale por las bocas) y luz que cruza el plástico (sin sombras)
    this.bulbLight = new THREE.PointLight(0xffd8a8, 0, 0, 2);
    this.bulbLight.castShadow = true;
    this.bulbLight.shadow.mapSize.set(lowPower ? 512 : 1024, lowPower ? 512 : 1024);
    this.bulbLight.shadow.camera.near = 2;
    this.bulbLight.shadow.camera.far = 3000;
    this.bulbLight.shadow.bias = -0.003;
    this.bulbLight.shadow.normalBias = 0.8;
    scene.add(this.bulbLight);
    this.glowLight = new THREE.PointLight(0xffd8a8, 0, 0, 2);
    scene.add(this.glowLight);

    // ---------------------------------------------------------------- piso técnico
    const tex = gridTexture(renderer);
    tex.repeat.set(36, 36);
    tex.offset.set(0.5, 0.5);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    this.floor = floor;
    this.disposables.push(tex, floor.geometry, floor.material);

    // ---------------------------------------------------------------- materiales de la lámpara
    this.lightU = {
      uLightPosV: { value: new THREE.Vector3() },
      uLightCol: { value: new THREE.Color(1, 0.8, 0.6) },
      uPower: { value: 0 },
      uTrans: { value: 0.5 },
      uThick: { value: 1.6 },
    };
    this.shadeMat = new THREE.MeshPhysicalMaterial({ color: 0xf2f0ea, roughness: 0.8, side: THREE.FrontSide });
    this.shadeMat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.lightU);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform vec3 uLightPosV;\nuniform vec3 uLightCol;\nuniform float uPower;\nuniform float uTrans;\nuniform float uThick;')
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          {
            // retroiluminación: el camino de la luz dentro de la pared crece al inclinarse
            vec3 toL = uLightPosV - (-vViewPosition);
            float dl = length(toL);
            float c = abs(dot(normalize(normal), toL / max(dl, 1e-3)));
            float path = uThick / max(c, 0.22);
            float atten = 1.0 / (1.0 + (dl * dl) / 9000.0);
            float glow = uTrans * exp(-path * 1.35) * atten * uPower;
            totalEmissiveRadiance += diffuseColor.rgb * uLightCol * glow;
          }`);
    };
    this.shadeMat.customProgramCacheKey = () => 'shade-backlight';
    this.overhangMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
    this.baseMat = new THREE.MeshPhysicalMaterial({ color: 0x26252b, roughness: 0.75 });
    this.disposables.push(this.shadeMat, this.overhangMat, this.baseMat);

    this.lamp = new THREE.Group();
    this.lamp.name = 'lampara';
    scene.add(this.lamp);
    this.shadeMesh = null;
    this.partMesh = null;
    this.hw = null;
    this.zones = null;
    this.dims = new THREE.Group();
    scene.add(this.dims);
    this.bed = new THREE.Group();
    this.bed.visible = false;
    scene.add(this.bed);

    // ---------------------------------------------------------------- posproceso
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.35, 0.55, 0.82);
    composer.addPass(this.bloom);
    composer.addPass(new OutputPass());
    this.composer = composer;

    this.resize();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(container);
    this.timer = new THREE.Timer();
    this.running = true;
    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth), h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h, false);
    this.labels.setSize(w, h);
    this.composer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  worldY(p) { return p.mount === 'base' ? p.baseHeight : PENDANT_Y; }

  // ---------------------------------------------------------------- pantalla
  setShade(sd, p) {
    const geo = shadeGeometry(sd, p.section === 'poligono');
    if (this.shadeMesh) { this.shadeMesh.geometry.dispose(); } else {
      this.shadeMesh = new THREE.Mesh(geo, this.shadeMat);
      this.shadeMesh.castShadow = true;
      this.shadeMesh.receiveShadow = false;
      this.shadeMesh.name = 'pantalla';
      this.lamp.add(this.shadeMesh);
    }
    this.shadeMesh.geometry = geo;
    this.shadeMesh.position.y = this.worldY(p);
    this.sd = sd;
    this.p = p;
    this.applyView();
    this.needsRender = true;
  }

  /** Base (Z arriba, apoyada en z = 0) o corona colgante (impresa plana) en su lugar de uso. */
  setPart(part, p) {
    if (this.partMesh) { this.partMesh.geometry.dispose(); this.lamp.remove(this.partMesh); this.partMesh = null; }
    if (!part) return;
    const geo = zupGeometry(part.pos, part.index);
    const mesh = new THREE.Mesh(geo, this.baseMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    if (p.mount === 'colgante') {
      // impresa: corona en z 0..3 y labio para arriba. Colgada: corona arriba del borde, labio para abajo.
      mesh.rotation.x = Math.PI;
      mesh.position.y = PENDANT_Y + this.sd.H + FIT.flange;
    }
    mesh.name = p.mount === 'base' ? 'base' : 'corona';
    this.partMesh = mesh;
    this.part = part;
    this.lamp.add(mesh);
    this.applyView();
    this.needsRender = true;
  }

  setHardware(layout, p, analysis) {
    if (this.hw) { this.lamp.remove(this.hw.group); this.hw.dispose(); }
    if (this.zones) { this.lamp.remove(this.zones.group); this.zones.dispose(); }
    const wy = (y) => this.worldY(p) + y;
    this.hw = buildHardwareGroup(layout, p, { worldY: wy, baseRadius: this.part?.footprintR || 60 });
    this.hw.group.traverse((o) => { if (o.isMesh) o.castShadow = o.name !== 'bulb-glass'; });
    this.lamp.add(this.hw.group);
    this.zones = buildZoneGroup(layout, wy, analysis?.zoneStatus);
    this.zones.group.visible = this.view.xray;
    this.lamp.add(this.zones.group);
    this.layout = layout;
    this.lightY = wy(layout.light.y);
    this.bulbLight.position.set(0, this.lightY, 0);
    this.glowLight.position.set(0, this.lightY, 0);
    this.updateLight(p, analysis);
  }

  /** Color, material y luz (no regenera geometría). */
  setLook(p, analysis) {
    const m = MATERIALS[p.material];
    const sm = this.shadeMat;
    sm.color.set(p.shadeColor);
    sm.roughness = m.roughness;
    sm.metalness = m.metalness;
    sm.clearcoat = m.clearcoat;
    sm.clearcoatRoughness = 0.25;
    sm.sheen = m.sheen;
    sm.sheenColor.set(p.shadeColor).lerp(new THREE.Color(1, 1, 1), 0.4);
    sm.sheenRoughness = 0.4;
    this.baseMat.color.set(p.baseColor);
    this.lightU.uThick.value = p.wall === 'vaso' ? 0.8 : parseFloat(p.wall);
    this.lightU.uTrans.value = analysis ? analysis.transmittance : 0.5;
    this.updateLight(p, analysis);
  }

  updateLight(p, analysis) {
    const on = p.lightOn && p.lightPower > 0;
    const col = kelvinToColor(p.lightTemp);
    const k = p.lightPower / 100;
    const night = this.view.night;
    const lm = { a60: 1, g45: 0.6, st64: 0.75, g95: 1.4, c37: 0.6, g45e14: 0.6, puck: 0.35, vela: 0.05 }[p.bulb] ?? 1;
    const tr = analysis ? analysis.transmittance : 0.5;
    this.bulbLight.color.copy(col);
    this.glowLight.color.copy(col).multiply(new THREE.Color(p.shadeColor).lerp(new THREE.Color(1, 1, 1), 0.35));
    const base = on ? k * (night ? 1 : 0.3) * (0.4 + lm) : 0;
    this.base = { bulb: base * 1.6e5, glow: base * 1.6e5 * tr * (night ? 0.9 : 0.4), power: on ? k * (night ? 5.5 : 0.6) * (0.5 + lm * 0.7) : 0 };
    this.bulbLight.intensity = this.base.bulb;
    this.glowLight.intensity = this.base.glow;
    this.lightU.uLightCol.value.copy(col);
    this.lightU.uPower.value = this.base.power;
    if (this.hw) {
      const bm = this.hw.bulbMat;
      bm.emissive.copy(col);
      bm.emissiveIntensity = on ? (p.bulb === 'vela' ? 3 : night ? 2.2 : 1.1) * (0.3 + k) : 0;
    }
    this.flicker = on && p.bulb === 'vela';
    this.needsRender = true;
  }

  // ---------------------------------------------------------------- vistas
  setView(patch) {
    Object.assign(this.view, patch);
    this.applyView();
  }

  applyView() {
    const v = this.view;
    if (this.shadeMesh) {
      this.shadeMesh.material = v.overhang ? this.overhangMat : this.shadeMat;
      const xr = v.xray && !v.overhang;
      this.shadeMat.transparent = xr;
      this.shadeMat.opacity = xr ? 0.25 : 1;
      this.shadeMat.depthWrite = !xr;
      this.shadeMesh.castShadow = !xr;
      this.shadeMat.needsUpdate = true;
    }
    if (this.partMesh) {
      this.baseMat.transparent = v.xray;
      this.baseMat.opacity = v.xray ? 0.35 : 1;
      this.baseMat.depthWrite = !v.xray;
      this.baseMat.needsUpdate = true;
    }
    if (this.zones) this.zones.group.visible = v.xray;
    this.scene.background.copy(v.night ? BG_NIGHT : BG_DAY);
    this.scene.fog.color.copy(v.night ? BG_NIGHT : BG_DAY);
    this.hemi.intensity = v.night ? 0.06 : 0.55;
    this.key.intensity = v.night ? 0.0 : 1.45;
    this.rim.intensity = v.night ? 0.12 : 0.9;
    this.scene.environmentIntensity = v.night ? 0.06 : 0.42;
    this.bloom.strength = v.night ? 0.85 : 0.22;
    this.bloom.threshold = v.night ? 0.5 : 1.05;
    this.renderer.toneMappingExposure = v.night ? 1.05 : 0.9;
    this.controls.autoRotate = v.spin;
    this.lamp.visible = !v.bed;
    this.dims.visible = v.dims && !v.bed;
    this.bed.visible = v.bed;
    if (this.p) this.updateLight(this.p, this.analysis);
    this.needsRender = true;
  }

  // ---------------------------------------------------------------- cotas
  setDims(p, sd, analysis) {
    clearGroup(this.dims);
    this.analysis = analysis;
    const gold = new THREE.LineBasicMaterial({ color: 0xf2a93b, transparent: true, opacity: 0.9, depthTest: false });
    const soft = new THREE.LineBasicMaterial({ color: 0xd6d0f7, transparent: true, opacity: 0.45, depthTest: false });
    const seg = (a, b, m = gold) => {
      const g = new THREE.BufferGeometry().setFromPoints([a, b]);
      const l = new THREE.Line(g, m);
      l.renderOrder = 10;
      this.dims.add(l);
    };
    const label = (text, pos, cls = '') => {
      const el = document.createElement('div');
      el.className = `dim-label ${cls}`;
      el.textContent = text;
      const o = new CSS2DObject(el);
      o.position.copy(pos);
      this.dims.add(o);
    };
    const R = sd.outerMax;
    const y0 = p.mount === 'base' ? 0 : PENDANT_Y;
    const top = p.mount === 'base' ? p.baseHeight + sd.H : PENDANT_Y + sd.H + FIT.flange;
    const x = -(Math.max(R, this.part?.footprintR || 0) + 36);
    // alto total
    seg(new THREE.Vector3(x, y0, 0), new THREE.Vector3(x, top, 0));
    seg(new THREE.Vector3(x - 8, y0, 0), new THREE.Vector3(x + 8, y0, 0));
    seg(new THREE.Vector3(x - 8, top, 0), new THREE.Vector3(x + 8, top, 0));
    seg(new THREE.Vector3(x + 8, top, 0), new THREE.Vector3(-R * 0.4, top, 0), soft);
    label(`${Math.round(top - y0)} mm`, new THREE.Vector3(x - 6, (y0 + top) / 2, 0), 'dim-label--v');
    // diámetro máximo, a la altura donde está
    let yMax = 0, best = 0;
    for (let i = 0; i < sd.rows; i++) {
      let m = 0;
      for (let j = 0; j < sd.segs; j += 4) { const k = (i * sd.segs + j) * 3; m = Math.max(m, Math.hypot(sd.outer[k], sd.outer[k + 2])); }
      if (m > best) { best = m; yMax = sd.ys[i]; }
    }
    const yd = this.worldY(p) + yMax;
    const yl = top + 34;
    seg(new THREE.Vector3(-R, yl, 0), new THREE.Vector3(R, yl, 0));
    seg(new THREE.Vector3(-R, yd, 0), new THREE.Vector3(-R, yl + 8, 0), soft);
    seg(new THREE.Vector3(R, yd, 0), new THREE.Vector3(R, yl + 8, 0), soft);
    label(`Ø ${Math.round(R * 2)} mm`, new THREE.Vector3(0, yl + 14, 0));
    if (p.mount === 'colgante') {
      label('Cuelga del techo', new THREE.Vector3(0, top + 120, 0), 'dim-label--note');
    }
    this.needsRender = true;
  }

  // ---------------------------------------------------------------- cama de la A1
  setBed(p, sd, part, exportShade) {
    clearGroup(this.bed);
    const plates = [];
    const B = PRINTER.bed.x;
    const gap = 70;
    const makePlate = (cx, title) => {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(B, 4, B), new THREE.MeshStandardMaterial({ color: 0x15131f, roughness: 0.6, metalness: 0.2 }));
      plate.position.set(cx, -2, 0);
      plate.receiveShadow = true;
      this.bed.add(plate);
      const usable = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(B, B, B)), new THREE.LineBasicMaterial({ color: 0xd6d0f7, transparent: true, opacity: 0.22 }));
      usable.position.set(cx, B / 2, 0);
      this.bed.add(usable);
      const grid = new THREE.GridHelper(B, 16, 0x5b4f9a, 0x2f2860);
      grid.position.set(cx, 0.2, 0);
      this.bed.add(grid);
      const el = document.createElement('div');
      el.className = 'dim-label dim-label--plate';
      el.textContent = title;
      const o = new CSS2DObject(el);
      o.position.set(cx, -10, B / 2 + 26);
      this.bed.add(o);
      plates.push(cx);
    };
    makePlate(-(B + gap) / 2, 'Placa 1 · pantalla');
    makePlate((B + gap) / 2, p.mount === 'base' ? 'Placa 2 · base' : 'Placa 2 · corona');
    const sh = new THREE.Mesh(zupGeometry(exportShade.pos, exportShade.index), new THREE.MeshStandardMaterial({ color: p.shadeColor, roughness: MATERIALS[p.material].roughness, metalness: MATERIALS[p.material].metalness }));
    sh.position.x = plates[0];
    sh.castShadow = true;
    this.bed.add(sh);
    if (part) {
      const pm = new THREE.Mesh(zupGeometry(part.pos, part.index), new THREE.MeshStandardMaterial({ color: p.baseColor, roughness: 0.75 }));
      pm.position.x = plates[1];
      pm.castShadow = true;
      this.bed.add(pm);
    }
    this.needsRender = true;
  }

  frame(p, sd, { force = false } = {}) {
    const top = this.view.bed ? PRINTER.bed.z : (p.mount === 'base' ? p.baseHeight + sd.H : PENDANT_Y + sd.H);
    const width = this.view.bed ? PRINTER.bed.x * 2 + 70 : Math.max(sd.outerMax * 2, (this.part?.footprintR || 0) * 2);
    // en pantallas angostas los botones ocupan arriba: la pieza baja para que se lea la medida
    const angosta = window.innerWidth < 900;
    const target = new THREE.Vector3(0, top * (angosta ? 0.6 : 0.5), 0);
    const tanV = Math.tan((this.camera.fov * Math.PI) / 360);
    const tanH = tanV * Math.max(0.3, this.camera.aspect || 1);
    // entra a lo alto y a lo ancho (en celular la pantalla es angosta)
    const fit = Math.max((Math.max(top, width * 0.9) * 0.5) / tanV, (width * 0.55) / tanH);
    const dist = fit * (this.view.bed ? 1.25 : angosta ? 2.1 : 1.75);
    if (force || !this.userMoved) {
      const dir = this.camera.position.clone().sub(this.controls.target).normalize();
      if (dir.lengthSq() < 0.5) dir.set(0.6, 0.38, 0.7).normalize();
      this.tween = { from: this.camera.position.clone(), to: target.clone().add(dir.multiplyScalar(dist)), tFrom: this.controls.target.clone(), tTo: target, t: 0 };
    } else {
      // la persona movió la cámara: solo se acomoda el punto de mira en alto
      this.tween = { from: this.camera.position.clone(), to: this.camera.position.clone().add(new THREE.Vector3(0, target.y - this.controls.target.y, 0)), tFrom: this.controls.target.clone(), tTo: target, t: 0 };
    }
    this.needsRender = true;
  }

  setCamera(name) {
    const t = this.controls.target.clone();
    const d = this.camera.position.distanceTo(t);
    const dirs = { frente: [0, 0.12, 1], arriba: [0.001, 1, 0.001], perspectiva: [0.6, 0.42, 0.7], abajo: [0.3, -0.02, 1] };
    const dir = new THREE.Vector3(...(dirs[name] || dirs.perspectiva)).normalize();
    this.tween = { from: this.camera.position.clone(), to: t.clone().add(dir.multiplyScalar(d)), tFrom: t.clone(), tTo: t.clone(), t: 0 };
    this.needsRender = true;
  }

  loop() {
    if (!this.running) return;
    requestAnimationFrame(this.loop);
    this.timer.update();
    const dt = Math.min(0.05, this.timer.getDelta());
    if (this.tween) {
      const tw = this.tween;
      tw.t = Math.min(1, tw.t + dt * 2.2);
      const e = 1 - Math.pow(1 - tw.t, 3);
      this.camera.position.lerpVectors(tw.from, tw.to, e);
      this.controls.target.lerpVectors(tw.tFrom, tw.tTo, e);
      if (tw.t >= 1) this.tween = null;
      this.needsRender = true;
    }
    if (this.flicker) {
      // la vela titila: varía alrededor de la intensidad que fijó updateLight
      const now = performance.now();
      const f = 0.82 + 0.18 * (0.5 + 0.5 * Math.sin(now / 70) * Math.sin(now / 173 + 1.3));
      this.bulbLight.intensity = this.base.bulb * f;
      this.glowLight.intensity = this.base.glow * f;
      this.lightU.uPower.value = this.base.power * f;
      this.needsRender = true;
    }
    if (this.controls.update() || this.controls.autoRotate) this.needsRender = true;
    if (!this.needsRender) return;
    this.needsRender = false;
    // posición de la luz en espacio de cámara, para la retroiluminación
    this.camera.updateMatrixWorld();
    this.lightU.uLightPosV.value.set(0, this.lightY || 100, 0).applyMatrix4(this.camera.matrixWorldInverse);
    this.composer.render();
    this.labels.render(this.scene, this.camera);
  }

  /** Foto de la lámpara: PNG del cuadro actual a doble resolución. */
  snapshot() {
    const r = this.renderer;
    const old = r.getPixelRatio();
    r.setPixelRatio(Math.min(3, old * 1.5));
    this.resize();
    this.camera.updateMatrixWorld();
    this.lightU.uLightPosV.value.set(0, this.lightY || 100, 0).applyMatrix4(this.camera.matrixWorldInverse);
    this.composer.render();
    const url = r.domElement.toDataURL('image/png');
    r.setPixelRatio(old);
    this.resize();
    return url;
  }

  dispose() {
    this.running = false;
    this.ro.disconnect();
    this.controls.dispose();
    if (this.shadeMesh) this.shadeMesh.geometry.dispose();
    if (this.partMesh) this.partMesh.geometry.dispose();
    if (this.hw) this.hw.dispose();
    if (this.zones) this.zones.dispose();
    clearGroup(this.dims); clearGroup(this.bed);
    for (const d of this.disposables) d.dispose();
    this.envTex.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }
}

/** Saca y libera todo lo que haya en un grupo (geometrías, materiales y etiquetas). */
function clearGroup(group) {
  for (const o of [...group.children]) {
    group.remove(o);
    o.traverse?.((c) => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) (Array.isArray(c.material) ? c.material : [c.material]).forEach((m) => m.dispose());
      if (c.isCSS2DObject && c.element?.parentNode) c.element.parentNode.removeChild(c.element);
    });
  }
}

/** Malla Z-arriba (manifold) a geometría Y-arriba de Three.js, con normales con quiebre. */
export function zupGeometry(pos, index) {
  const g = new THREE.BufferGeometry();
  const p = new Float32Array(pos.length);
  for (let k = 0; k < pos.length; k += 3) { p[k] = pos[k]; p[k + 1] = pos[k + 2]; p[k + 2] = -pos[k + 1]; }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  const c = toCreasedNormals(g, (32 * Math.PI) / 180);
  g.dispose();
  return c;
}

const OH_COLORS = [[0, '#3FA37A'], [40, '#3FA37A'], [48, '#F2C230'], [56, '#F2A93B'], [62, '#E5484D'], [90, '#B0182F']].map(([a, c]) => [a, new THREE.Color(c)]);
function overhangColor(a, out) {
  for (let i = 1; i < OH_COLORS.length; i++) {
    if (a <= OH_COLORS[i][0]) {
      const [a0, c0] = OH_COLORS[i - 1], [a1, c1] = OH_COLORS[i];
      return out.copy(c0).lerp(c1, (a - a0) / (a1 - a0 || 1));
    }
  }
  return out.copy(OH_COLORS[OH_COLORS.length - 1][1]);
}

/** Geometría de la pantalla para ver: superficies suaves y bordes con quiebre. */
export function shadeGeometry(sd, crease) {
  const { nGrid, segs, rings } = sd;
  const capVerts = segs * 4;
  const pos = new Float32Array((nGrid * 2 + capVerts) * 3);
  pos.set(sd.outer, 0);
  pos.set(sd.inner, nGrid * 3);
  const col = new Float32Array((nGrid * 2 + capVerts) * 3);
  const tmp = new THREE.Color();
  for (let v = 0; v < nGrid; v++) {
    overhangColor(sd.overhang[v], tmp);
    col[v * 3] = col[(v + nGrid) * 3] = tmp.r;
    col[v * 3 + 1] = col[(v + nGrid) * 3 + 1] = tmp.g;
    col[v * 3 + 2] = col[(v + nGrid) * 3 + 2] = tmp.b;
  }
  // bordes con vértices propios (normales planas)
  const cb = nGrid * 2;
  const capIndex = (v) => {
    const innerV = v >= nGrid;
    const g = innerV ? v - nGrid : v;
    const row = Math.floor(g / segs), j = g % segs;
    const slot = (row === 0 ? 0 : 2) + (innerV ? 1 : 0);
    return cb + slot * segs + j;
  };
  for (let s = 0; s < 4; s++) {
    for (let j = 0; j < segs; j++) {
      const row = s < 2 ? 0 : rings;
      const src = (s % 2 ? nGrid : 0) + row * segs + j;
      const dst = cb + s * segs + j;
      pos[dst * 3] = pos[src * 3]; pos[dst * 3 + 1] = pos[src * 3 + 1]; pos[dst * 3 + 2] = pos[src * 3 + 2];
      col[dst * 3] = col[dst * 3 + 1] = col[dst * 3 + 2] = 0.55;
    }
  }
  const idx = new Uint32Array(sd.tri.length);
  const gridTris = rings * segs * 12;
  for (let k = 0; k < sd.tri.length; k++) idx[k] = k < gridTris ? sd.tri[k] : capIndex(sd.tri[k]);
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  if (crease) {
    const c = toCreasedNormals(g, (40 * Math.PI) / 180);
    g.dispose();
    g = c;
  } else {
    g.computeVertexNormals();
  }
  g.computeBoundingSphere();
  return g;
}
