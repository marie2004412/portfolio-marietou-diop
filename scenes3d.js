/* =========================================================
   Portfolio Marietou Diop — scènes 3D (Three.js)
   1. Clavier 3D des compétences  (#kbd3d)
   2. Bulles 3D des outils        (#bubbles3d)
   3. Globe 3D au contact         (#globe3d)
   Chaque scène ne s'anime que lorsqu'elle est visible.
   Sans WebGL, les blocs 3D sont masqués et le site reste complet.
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAL = { v: 0x6C2BD9, vd: 0x4A1D96, vm: 0x8B5CF6, vl: 0xEEE8FD, sun: 0xF6D74A, ink: 0x1D1530, white: 0xFFFFFF };
const FONT = '"Plus Jakarta Sans", system-ui, sans-serif';

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}

/* Moteur commun : rendu, redimensionnement, pause hors écran */
function stage(host, { fov = 35, onFrame, onResize }) {
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100);
  let visible = false, raf = 0, last = performance.now();
  function size() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
    if (onResize) onResize(w, h);
    renderer.render(scene, camera);
  }
  function loop(t) {
    const dt = Math.min((t - last) / 1000, 0.05); last = t;
    onFrame && onFrame(dt, t / 1000);
    renderer.render(scene, camera);
    if (visible && !REDUCED) raf = requestAnimationFrame(loop);
  }
  function start() { if (raf) cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(loop); }
  new ResizeObserver(size).observe(host);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) start(); }, { rootMargin: '80px' }).observe(host);
  // en mouvement réduit : on rend une image à chaque interaction
  return { renderer, scene, camera, canvas, kick: () => { if (REDUCED || !visible) start(); }, size };
}

/* Texture de texte (étiquettes) */
function labelTexture(text, { bg, fg, w = 256, h = 256, size = 46, round = 0, sub }) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (bg) { g.fillStyle = bg; if (round) { g.beginPath(); g.roundRect(0, 0, w, h, round); g.fill(); } else g.fillRect(0, 0, w, h); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
  const lines = String(text).split('\n');
  let fs = size;
  g.font = `800 ${fs}px ${FONT}`;
  while (lines.some(l => g.measureText(l).width > w * 0.84) && fs > 18) { fs -= 2; g.font = `800 ${fs}px ${FONT}`; }
  const lh = fs * 1.1, y0 = h / 2 - (lines.length - 1) * lh / 2 - (sub ? fs * 0.35 : 0);
  lines.forEach((l, i) => g.fillText(l, w / 2, y0 + i * lh));
  if (sub) { g.globalAlpha = .7; g.font = `600 ${Math.round(fs * .46)}px ${FONT}`; g.fillText(sub, w / 2, y0 + (lines.length - 1) * lh + fs * 0.95); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

function lights(scene, strong = 1) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0x3b1f73, 1.6 * strong));
  const d = new THREE.DirectionalLight(0xffffff, 2.2 * strong); d.position.set(4, 8, 6); scene.add(d);
  const r = new THREE.PointLight(PAL.vm, 30 * strong, 30); r.position.set(-5, 3, -4); scene.add(r);
}

/* ---------------------------------------------------------
   1. Clavier 3D des compétences
   --------------------------------------------------------- */
function keyboard(host) {
  const KEYS = [
    ['ISO\n9001', 'Système de management de la qualité', 'v'], ['ISO\n14001', 'Management environnemental', 'v'],
    ['ISO\n15189', 'Qualité des laboratoires médicaux', 'v'], ['Audit', 'Audit interne et conformité réglementaire', 'vd'],
    ['EVRP', 'Évaluation des risques professionnels', 'sun'], ['CAPA', 'Actions correctives et préventives', 'sun'],
    ['FDS', 'Fiches de données de sécurité, gestion documentaire', 'vl'], ['Accré-\nditation', 'Préparation de l’habilitation et des accréditations', 'vd'],
    ['DASRI', 'Gestion des déchets biomédicaux', 'vl'], ['GIRE', 'Gestion intégrée des ressources en eau', 'v'],
    ['SIG', 'Systèmes d’information géographique', 'sun'], ['RSE', 'RSE et durabilité', 'vl'],
    ['KPI', 'Cadres d’indicateurs et tableaux de bord', 'vd'], ['S&E', 'Suivi-évaluation et reporting', 'v'],
    ['AFD', 'Coordination de projets (méthode AFD)', 'sun'], ['CDC', 'Cahiers des charges et cadrage de projets', 'vl']
  ];
  const STYLE = {
    v: { body: PAL.v, top: '#7C3AED', fg: '#FFFFFF' }, vd: { body: PAL.vd, top: '#5B21B6', fg: '#FFFFFF' },
    sun: { body: 0xE9C53A, top: '#F6D74A', fg: '#1D1530' }, vl: { body: 0xD9CCFB, top: '#EEE8FD', fg: '#4A1D96' }
  };
  const tip = host.querySelector('.tip3d');
  const S = stage(host, {
    fov: 30,
    onResize: (w, h) => { const z = (w < 520 ? 22 : 23) * Math.max(1, 1.3 / (w / h)); S.camera.position.set(0, z * 0.8, z * 0.6); S.camera.lookAt(0, 0.1, -0.6); },
    onFrame: (dt, t) => {
      board.rotation.y += ((-0.62 + pointer.x * 0.3) - board.rotation.y) * 0.06;
      board.rotation.x += ((pointer.y * 0.12) - board.rotation.x) * 0.06;
      keys.forEach((k, i) => {
        const idle = Math.sin(t * 1.6 + i * 0.7) * 0.04;
        const target = (k === hovered || k === pressed) ? -0.28 : idle;
        k.position.y += (target - k.position.y) * 0.25;
      });
    }
  });
  lights(S.scene);
  const board = new THREE.Group(); board.rotation.set(0, -0.62, 0); S.scene.add(board);
  const base = new THREE.Mesh(new RoundedBoxGeometry(9.6, 0.6, 9.6, 6, 0.3),
    new THREE.MeshStandardMaterial({ color: 0x1B1033, roughness: .5, metalness: .2 }));
  base.position.y = -0.75; board.add(base);
  const keyGeo = new RoundedBoxGeometry(1.9, 0.7, 1.9, 6, 0.22);
  const keys = [];
  KEYS.forEach(([lab, full, st], i) => {
    const s = STYLE[st];
    const topMat = new THREE.MeshStandardMaterial({ map: labelTexture(lab, { bg: s.top, fg: s.fg, round: 44, size: 58 }), roughness: .45 });
    const side = new THREE.MeshStandardMaterial({ color: s.body, roughness: .5 });
    // RoundedBoxGeometry : groupes de faces dans l'ordre +x,-x,+y,-y,+z,-z
    const m = new THREE.Mesh(keyGeo, [side, side, topMat, side, side, side]);
    const col = i % 4, row = Math.floor(i / 4);
    m.position.set((col - 1.5) * 2.2, 0, (row - 1.5) * 2.2);
    m.userData = { full, lab: lab.replace('\n', '') };
    board.add(m); keys.push(m);
  });
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), pointer = { x: 0, y: 0 };
  let hovered = null, pressed = null;
  function pick(e) {
    const r = S.canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    pointer.x = ndc.x; pointer.y = -ndc.y;
    ray.setFromCamera(ndc, S.camera);
    const hit = ray.intersectObjects(keys)[0];
    return hit ? hit.object : null;
  }
  function show(k) {
    if (!k) { tip.classList.remove('on'); return; }
    tip.innerHTML = '<b>' + k.userData.lab + '</b>' + k.userData.full;
    tip.classList.add('on');
  }
  S.canvas.addEventListener('pointermove', e => { const k = pick(e); if (k !== hovered) { hovered = k; show(k); S.canvas.style.cursor = k ? 'pointer' : 'default'; } S.kick(); });
  S.canvas.addEventListener('pointerleave', () => { hovered = null; pressed = null; pointer.x = pointer.y = 0; show(null); S.kick(); });
  S.canvas.addEventListener('pointerdown', e => { pressed = pick(e); if (pressed) show(pressed); S.kick(); });
  addEventListener('pointerup', () => { pressed = null; });
}

/* ---------------------------------------------------------
   2. Bulles 3D des outils
   --------------------------------------------------------- */
function bubbles(host) {
  const TOOLS = ['Excel', 'Power BI', 'Python', 'R', 'SQL', 'ArcGIS', 'Apps\nScript', 'Power\nApps',
    'Share-\nPoint', 'Data-\nverse', 'HTML\nCSS', 'JS', 'React', 'Flask', 'Fire-\nbase', 'IA'];
  const COLORS = [['#FFFFFF', '#4A1D96'], ['#F6D74A', '#1D1530'], ['#6C2BD9', '#FFFFFF'], ['#EEE8FD', '#4A1D96'], ['#8B5CF6', '#FFFFFF']];
  const S = stage(host, {
    fov: 40,
    onResize: (w, h) => { S.camera.position.set(0, 1.3, w < 520 ? 19 : 14); const hw = Math.tan(THREE.MathUtils.degToRad(20)) * S.camera.position.z * (w / h); bounds = hw - 1.1; },
    onFrame: (dt, t) => step(dt, t)
  });
  lights(S.scene, 1.1);
  let bounds = 5.2;
  const balls = TOOLS.map((name, i) => {
    const [bg, fg] = COLORS[i % COLORS.length];
    const r = 0.82 + (i % 3) * 0.16;
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 40, 28),
      new THREE.MeshPhysicalMaterial({ color: new THREE.Color(bg), roughness: .28, clearcoat: 1, clearcoatRoughness: .15 }));
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(name, { fg, w: 256, h: 256, size: 64 }), transparent: true, depthWrite: false }));
    sp.scale.setScalar(r * 1.5); sp.position.z = r + 0.03; sp.renderOrder = 2;
    m.add(sp);
    const a = (i / TOOLS.length) * Math.PI * 2;
    m.position.set(Math.cos(a) * 4, Math.sin(a) * 2.2, 0);
    m.userData = { r, v: new THREE.Vector3() };
    S.scene.add(m); return m;
  });
  const mouse = new THREE.Vector3(99, 99, 0); const tmp = new THREE.Vector3();
  function step(dt, t) {
    balls.forEach((b, i) => {
      const u = b.userData;
      // attraction douce vers le centre (ellipse)
      u.v.x += -b.position.x * 0.45 * dt; u.v.y += -b.position.y * 1.1 * dt; u.v.z += -b.position.z * 4 * dt;
      u.v.y += Math.sin(t * 0.8 + i) * 0.15 * dt;
      // répulsion de la souris
      tmp.copy(b.position).sub(mouse); const dm = tmp.length();
      if (dm < 2.6) u.v.addScaledVector(tmp.normalize(), (2.6 - dm) * 14 * dt);
      // collisions entre bulles
      for (let j = i + 1; j < balls.length; j++) {
        const o = balls[j]; tmp.copy(b.position).sub(o.position);
        const d = tmp.length(), min = u.r + o.userData.r + 0.05;
        if (d < min && d > 0.0001) {
          tmp.multiplyScalar((min - d) / d * 0.5);
          b.position.add(tmp); o.position.sub(tmp);
          u.v.addScaledVector(tmp, 2); o.userData.v.addScaledVector(tmp, -2);
        }
      }
      u.v.multiplyScalar(1 - 2.2 * dt);
      b.position.addScaledVector(u.v, dt);
      b.position.x = Math.max(-bounds, Math.min(bounds, b.position.x));
    });
  }
  // stabilise la disposition avant le premier rendu
  for (let k = 0; k < 240; k++) step(1 / 60, k / 60);
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  S.canvas.addEventListener('pointermove', e => {
    const r = S.canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, S.camera); ray.ray.intersectPlane(plane, mouse); S.kick();
  });
  S.canvas.addEventListener('pointerleave', () => mouse.set(99, 99, 0));
}

/* ---------------------------------------------------------
   3. Globe 3D (Dakar)
   --------------------------------------------------------- */
function globe(host) {
  let drag = null, vel = 0.08;
  const S = stage(host, {
    fov: 32,
    onResize: () => { S.camera.position.set(0, 0.6, 9.2); S.camera.lookAt(0, 0, 0); },
    onFrame: (dt, t) => {
      if (!drag) earth.rotation.y += vel * dt, vel += (0.08 - vel) * 0.02;
      ping.scale.setScalar(1 + (t % 1.6) * 1.6); ping.material.opacity = 0.9 * (1 - (t % 1.6) / 1.6);
      ring.rotation.z += dt * 0.15;
    }
  });
  S.scene.add(new THREE.AmbientLight(0xffffff, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.4); sun.position.set(-4, 2, 6); S.scene.add(sun);
  const earth = new THREE.Group(); earth.rotation.x = 0.28; S.scene.add(earth);
  const R = 2.4;
  const tex = new THREE.TextureLoader().load('earth.jpg', () => S.kick()); tex.colorSpace = THREE.SRGBColorSpace;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(R, 64, 48),
    new THREE.MeshStandardMaterial({ map: tex, roughness: .9, color: 0xE6DEFF }));
  earth.add(sphere);
  // grille de latitudes / longitudes
  const grid = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.SphereGeometry(R * 1.004, 24, 12)),
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .08 }));
  earth.add(grid);
  // halo violet (dégradé radial)
  const gc = document.createElement('canvas'); gc.width = gc.height = 256; const gg = gc.getContext('2d');
  const grad = gg.createRadialGradient(128, 128, 70, 128, 128, 126);
  grad.addColorStop(0, 'rgba(167,139,250,.9)'); grad.addColorStop(.42, 'rgba(139,92,246,.45)'); grad.addColorStop(1, 'rgba(139,92,246,0)');
  gg.fillStyle = grad; gg.fillRect(0, 0, 256, 256);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.setScalar(R * 2.55); halo.renderOrder = -1; S.scene.add(halo);
  // anneau orbital
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.2, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: PAL.sun, transparent: true, opacity: .55 }));
  ring.rotation.x = Math.PI / 2.3; S.scene.add(ring);
  // repère Dakar (14,72° N ; 17,47° O)
  const lat = THREE.MathUtils.degToRad(14.72), lon = THREE.MathUtils.degToRad(-17.47);
  // conversion adaptée à la projection équirectangulaire de SphereGeometry
  const phi = Math.PI / 2 - lat, theta = lon + Math.PI;
  const pos = new THREE.Vector3(-R * Math.sin(phi) * Math.cos(theta), R * Math.cos(phi), R * Math.sin(phi) * Math.sin(theta));
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 12), new THREE.MeshBasicMaterial({ color: PAL.sun }));
  pin.position.copy(pos); earth.add(pin);
  const ping = new THREE.Mesh(new THREE.RingGeometry(0.09, 0.13, 32), new THREE.MeshBasicMaterial({ color: PAL.sun, transparent: true, side: THREE.DoubleSide }));
  ping.position.copy(pos.clone().multiplyScalar(1.002)); ping.lookAt(pos.clone().multiplyScalar(2)); earth.add(ping);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.6, 8), new THREE.MeshBasicMaterial({ color: PAL.sun }));
  beam.position.copy(pos.clone().multiplyScalar(1.12)); beam.lookAt(new THREE.Vector3()); beam.rotateX(Math.PI / 2); earth.add(beam);
  // orienter l'Afrique de l'Ouest face à la caméra
  earth.rotation.y = -(Math.atan2(pos.x, pos.z)) - 0.45;
  // rotation à la souris / au doigt
  S.canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, r: earth.rotation.y }; S.canvas.setPointerCapture(e.pointerId); });
  S.canvas.addEventListener('pointermove', e => { if (!drag) return; const nr = drag.r + (e.clientX - drag.x) * 0.008; vel = (nr - earth.rotation.y) * 30; earth.rotation.y = nr; S.kick(); });
  S.canvas.addEventListener('pointerup', () => { drag = null; });
}

/* --------------------------------------------------------- */
function init() {
  const hosts = { kbd: document.getElementById('kbd3d'), bub: document.getElementById('bubbles3d'), glo: document.getElementById('globe3d') };
  if (!webglOK()) { document.documentElement.classList.add('no3d'); return; }
  document.documentElement.classList.add('has3d');
  const run = (fn, el) => { if (!el) return; try { fn(el); } catch (e) { console.warn('3D', e); el.closest('[data-3d]').hidden = true; } };
  const go = () => { run(keyboard, hosts.kbd); run(bubbles, hosts.bub); run(globe, hosts.glo); };
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(go);
}
init();
