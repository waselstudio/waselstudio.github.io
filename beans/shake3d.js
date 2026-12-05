/* Beans shake bar: a real-time 3D shake you build step by step.
   Pour the base, blend a mix-in, pipe the cream, drop the toppings, then lid and straw.
   Exposes window.Shake3D; the page falls back to photos when WebGL is missing. */
(function () {
  const canvas = document.getElementById('bcanvas');
  const stage = document.getElementById('bstage');
  if (!canvas || !stage || !window.THREE) return;
  let gl = null;
  try { gl = canvas.getContext('webgl', { alpha: true, antialias: true }) || canvas.getContext('experimental-webgl'); } catch (e) { gl = null; }
  if (!gl) return;

  const T = THREE;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const css = getComputedStyle(document.documentElement);
  const tok = (n) => css.getPropertyValue(n).trim();
  const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgb = (n) => { probe.clearRect(0, 0, 1, 1); probe.fillStyle = tok(n); probe.fillRect(0, 0, 1, 1); const d = probe.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2]]; };
  const col = (n) => new T.Color().fromArray(rgb(n).map((v) => v / 255)).convertSRGBToLinear();
  const css2 = (n) => { const c = rgb(n); return `rgb(${c[0]},${c[1]},${c[2]})`; };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  const renderer = new T.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.85;
  const small = matchMedia('(max-width: 760px)').matches;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  const cam = new T.PerspectiveCamera(28, 0.8, 0.1, 60);

  /* soft studio light, baked into an environment map for the glossy plastic and chocolate */
  {
    const room = new T.Scene();
    const box = new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: col('--stone-2'), side: T.BackSide }));
    room.add(box);
    const panel = (w, h, x, y, z, s) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(s, s, s) })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); };
    panel(3, 9, -7, 3, 5, 8); panel(2, 7, 7, 2, 2, 4); panel(10, 3, 0, 6, 0, 1.2);
    const pm = new T.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(room, 0.02).texture;
    pm.dispose();
  }
  scene.add(new T.HemisphereLight(0xfffaf2, col('--stone-2'), 0.7));
  const key = new T.DirectionalLight(0xfff1e0, 2.2); key.position.set(-4, 7, 4); key.castShadow = true;
  key.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048); Object.assign(key.shadow.camera, { left: -3, right: 3, top: 4.5, bottom: -1 }); key.shadow.radius = 5; key.shadow.bias = -0.0006; scene.add(key);

  /* ---------- geometry of a Beans clear shake cup ---------- */
  const H = 2.0, R0 = 0.62, R1 = 0.86;
  const rAt = (y) => R0 + (R1 - R0) * (y / H);
  const root = new T.Group(); scene.add(root);
  const shake = new T.Group(); root.add(shake);

  // stone coaster with a soft contact shadow
  const coaster = new T.Mesh(new T.CylinderGeometry(1.3, 1.36, 0.14, 96), new T.MeshStandardMaterial({ color: col('--stone'), roughness: 0.9, envMapIntensity: 0.5 }));
  coaster.position.y = -0.07; coaster.receiveShadow = true; root.add(coaster);
  const shadowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(0.55, 'rgba(0,0,0,0.18)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return new T.CanvasTexture(c); })();
  const shadow = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), new T.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.002; shadow.material.opacity = 0.5; root.add(shadow);

  const plastic = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.05, transparent: true, opacity: 0.07, side: T.DoubleSide, depthWrite: false, envMapIntensity: 3 });
  const cupProfile = [new T.Vector2(0, 0.005), new T.Vector2(R0 - 0.02, 0.005), new T.Vector2(R0, 0.03)];
  for (let i = 1; i <= 20; i++) { const y = (i / 20) * H; cupProfile.push(new T.Vector2(rAt(y), y)); }
  const cup = new T.Mesh(new T.LatheGeometry(cupProfile, 96), plastic); cup.renderOrder = 3; shake.add(cup);
  const lip = new T.Mesh(new T.TorusGeometry(R1 + 0.01, 0.028, 12, 96), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.55 }));
  lip.rotation.x = Math.PI / 2; lip.position.y = H; shake.add(lip);
  [0.14, 0.2].forEach((y) => { const ring = new T.Mesh(new T.TorusGeometry(rAt(y) + 0.004, 0.006, 8, 96), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, transparent: true, opacity: 0.35 })); ring.rotation.x = Math.PI / 2; ring.position.y = y; shake.add(ring); });

  // the green BEANS print, wrapped on the front of the cup
  const label = document.createElement('canvas'); label.width = 2048; label.height = 1024;
  const labelTex = new T.CanvasTexture(label); labelTex.encoding = T.sRGBEncoding; labelTex.anisotropy = 8;
  const printProfile = []; for (let i = 0; i <= 20; i++) { const y = (i / 20) * H; printProfile.push(new T.Vector2(rAt(y) + 0.004, y)); }
  const print = new T.Mesh(new T.LatheGeometry(printProfile, 96), new T.MeshStandardMaterial({ map: labelTex, transparent: true, alphaTest: 0.25, roughness: 0.55, side: T.FrontSide }));
  print.renderOrder = 4; shake.add(print);
  const logo = new Image();
  logo.onload = () => {
    const g = label.getContext('2d');
    const t = document.createElement('canvas'); t.width = logo.width; t.height = logo.height;
    const tg = t.getContext('2d'); tg.drawImage(logo, 0, 0); tg.globalCompositeOperation = 'source-in'; tg.fillStyle = css2('--brand'); tg.fillRect(0, 0, t.width, t.height);
    const y0 = 0.42, y1 = 1.22, top = (1 - y1 / H) * 1024, h = ((y1 - y0) / H) * 1024, w = (y1 - y0) * (logo.width / logo.height) * (2048 / (Math.PI * 2 * rAt((y0 + y1) / 2)));
    [0, 2048].forEach((cx) => g.drawImage(t, cx - w / 2, top, w, h));
    labelTex.needsUpdate = true;
  };
  logo.src = 'img/logo.png';

  /* ---------- the shake itself ---------- */
  const LS = 1024; const liqCanvas = document.createElement('canvas'); liqCanvas.width = LS; liqCanvas.height = LS;
  const liqTex = new T.CanvasTexture(liqCanvas); liqTex.encoding = T.sRGBEncoding; liqTex.wrapS = T.RepeatWrapping;
  liqTex.anisotropy = 8;
  const liqMat = new T.MeshPhysicalMaterial({ map: liqTex, roughness: 0.5, clearcoat: 0.25, envMapIntensity: 0.6 });
  const liquid = new T.Mesh(new T.CylinderGeometry(R0, R0, 0.01, 96, 1, true), liqMat); liquid.castShadow = true; liquid.receiveShadow = true; shake.add(liquid);
  const surfMat = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
  const surface = new T.Mesh(new T.CircleGeometry(1, 96), surfMat); surface.rotation.x = -Math.PI / 2; shake.add(surface);
  const bottom = new T.Mesh(new T.CircleGeometry(R0 - 0.01, 64), liqMat); bottom.rotation.x = -Math.PI / 2; bottom.position.y = 0.012; shake.add(bottom);
  const stream = new T.Mesh(new T.CylinderGeometry(0.05, 0.065, 1, 24), new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })); scene.add(stream);

  const LIQ = { vanilla: '--liq-vanilla', chocolate: '--liq-chocolate', strawberry: '--liq-strawberry' };
  const CREAM = { vanilla: '--cream-vanilla', chocolate: '--cream-chocolate', strawberry: '--cream-strawberry' };
  const SPECK = { oreo: ['--oreo', '--oreo-2'], lotus: ['--caramel-2', '--caramel'], kitkat: ['--cocoa', '--wafer'], pistachio: ['--pista', '--pista-2'], banana: ['--banana', '--hazel-2'] };
  const AMT = { oreo: 1, lotus: 0.55, kitkat: 0.85, pistachio: 0.8, banana: 0.6 };
  let specks = []; const S = { base: null, mix: 'none', level: 0, target: 0, mixAmt: 0, mixTarget: 0, swirl: 0, pourT: -1, cream: 0, creamTarget: 0, lid: 0, lidTarget: 0, spin: 0 };

  const marble = document.createElement('canvas'); marble.width = marble.height = LS;
  const paintMarble = (b) => {
    const g = marble.getContext('2d'); g.clearRect(0, 0, LS, LS);
    const tones = { vanilla: ['--cream-top', '--wafer'], chocolate: ['--cream-chocolate', '--oreo-2'], strawberry: ['--cream-strawberry', '--shake-strawberry-ink'] }[b].map(css2);
    g.filter = 'blur(6px)';
    for (let i = 0; i < 90; i++) { g.globalAlpha = rnd(0.03, 0.07); g.strokeStyle = tones[i % 2]; g.lineWidth = rnd(14, 40); g.beginPath(); const x = rnd(0, LS); g.moveTo(x, 0); for (let y = 0; y <= LS; y += 32) g.lineTo(x + Math.sin(y / 90 + i) * 14, y); g.stroke(); }
    g.globalAlpha = 1; g.filter = 'none';
  };
  const paintLiquid = () => {
    const g = liqCanvas.getContext('2d'); const base = S.base || 'vanilla';
    g.fillStyle = css2(LIQ[base]); g.fillRect(0, 0, LS, LS);
    g.drawImage(marble, 0, 0);
    if (S.mixAmt > 0.01 && specks.length) { g.globalAlpha = Math.min(1, S.mixAmt); g.drawImage(speckCanvas, 0, 0); }
    g.globalAlpha = 1; liqTex.needsUpdate = true;
  };
  const speckCanvas = document.createElement('canvas'); speckCanvas.width = speckCanvas.height = LS;
  const makeSpecks = (id) => {
    specks = []; const sg = speckCanvas.getContext('2d'); sg.clearRect(0, 0, LS, LS); if (!SPECK[id]) return;
    const cols = SPECK[id].map(css2), n = id === 'oreo' ? 1400 : id === 'lotus' ? 700 : 1000;
    for (let i = 0; i < n; i++) { const r = (Math.pow(Math.random(), 3) * (id === 'oreo' ? 8 : 6) + 0.8) * 1.2; sg.globalAlpha = rnd(0.35, 0.85); sg.fillStyle = cols[i % cols.length]; sg.beginPath(); sg.ellipse(Math.random() * LS, rnd(60, LS), r, r * rnd(0.4, 1), rnd(0, 3), 0, Math.PI * 2); sg.fill(); }
    sg.globalAlpha = 1; specks = [1];
  };
  let lastLevel = -1;
  const setLiquid = (level) => {
    if (Math.abs(level - lastLevel) < 0.0005) return; lastLevel = level;
    const r = rAt(level) - 0.012;
    liquid.geometry.dispose(); liquid.geometry = new T.CylinderGeometry(r, R0 - 0.012, Math.max(0.001, level), 96, 1, true);
    liquid.position.y = level / 2 + 0.01; liquid.visible = level > 0.02; bottom.visible = level > 0.02;
    surface.position.y = level + 0.01; surface.scale.setScalar(r); surface.visible = level > 0.02;
  };

  /* whipped cream piped as a star-tipped spiral */
  const CREAM_TOP = 0.72, CREAM_R = 0.76, SEG = 360, PROF = 20;
  const creamPath = (t) => { const turns = 3.4, a = t * turns * Math.PI * 2, r = CREAM_R * Math.pow(1 - t, 0.85) + 0.04; return new T.Vector3(Math.cos(a) * r, H + 0.02 + CREAM_TOP * Math.pow(t, 0.9), Math.sin(a) * r); };
  const creamGeo = (() => {
    const pos = [], idx = [], up = new T.Vector3(0, 1, 0);
    for (let i = 0; i <= SEG; i++) {
      const t = i / SEG, p = creamPath(t), q = creamPath(Math.min(1, t + 0.002)), tan = q.sub(p).normalize();
      const b = new T.Vector3().crossVectors(tan, up).normalize(), n = new T.Vector3().crossVectors(b, tan).normalize();
      const R = (0.22 * (1 - 0.6 * t) + 0.035) * (i === SEG ? 0.15 : 1) * (t < 0.03 ? 0.6 + t * 13 : 1);
      for (let j = 0; j < PROF; j++) {
        const ang = (j / PROF) * Math.PI * 2, rr = R * (1 - 0.22 * Math.pow(Math.abs(Math.sin(ang * 5)), 0.6));
        pos.push(p.x + (n.x * Math.cos(ang) + b.x * Math.sin(ang)) * rr, p.y + (n.y * Math.cos(ang) + b.y * Math.sin(ang)) * rr * 0.85, p.z + (n.z * Math.cos(ang) + b.z * Math.sin(ang)) * rr);
      }
    }
    for (let i = 0; i < SEG; i++) for (let j = 0; j < PROF; j++) { const a = i * PROF + j, b2 = i * PROF + ((j + 1) % PROF), c = a + PROF, d = b2 + PROF; idx.push(a, c, b2, b2, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  })();
  const creamMat = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.55, clearcoat: 0.12, envMapIntensity: 0.7 });
  const cream = new T.Mesh(creamGeo, creamMat); cream.visible = false; cream.castShadow = true; cream.receiveShadow = true; shake.add(cream);
  const creamBed = new T.Mesh(new T.CircleGeometry(R1 - 0.02, 64), creamMat); creamBed.rotation.x = -Math.PI / 2; creamBed.position.y = H - 0.01; creamBed.visible = false; shake.add(creamBed);
  const creamTop = (r) => H + 0.06 + CREAM_TOP * Math.pow(Math.max(0, 1 - r / (CREAM_R + 0.05)), 1.05) + 0.12 * (1 - r / 0.9);

  /* dome lid and straw for the finish */
  const lid = new T.Group(); shake.add(lid);
  const domeMat = plastic.clone(); const dome = new T.Mesh(new T.SphereGeometry(R1 + 0.02, 72, 36, 0, Math.PI * 2, 0, Math.PI / 2), domeMat); dome.scale.y = 0.98; dome.position.y = H; dome.renderOrder = 5; lid.add(dome);
  const lidRing = new T.Mesh(new T.TorusGeometry(R1 + 0.02, 0.035, 12, 96), new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.5 })); lidRing.rotation.x = Math.PI / 2; lidRing.position.y = H + 0.01; lid.add(lidRing);
  const straw = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 3.1, 24), new T.MeshPhysicalMaterial({ color: col('--oreo'), roughness: 0.25, clearcoat: 0.8 }));
  straw.rotation.z = -0.12; straw.position.set(0.12, 2.1, 0.08); straw.castShadow = true; lid.add(straw);

  /* toppings */
  const noiseTex = (c1, c2, stripes) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = c1; g.fillRect(0, 0, 128, 128); for (let i = 0; i < (stripes ? 26 : 160); i++) { g.fillStyle = c2; g.globalAlpha = rnd(0.15, 0.5); if (stripes) g.fillRect(rnd(0, 128), 0, rnd(1, 4), 128); else { g.beginPath(); g.arc(rnd(0, 128), rnd(0, 128), rnd(1, 4), 0, 7); g.fill(); } } const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
  const MAT = {
    hazel: new T.MeshPhysicalMaterial({ map: noiseTex(css2('--hazel'), css2('--cocoa'), true), roughness: 0.55, clearcoat: 0.2 }),
    dark: new T.MeshPhysicalMaterial({ color: col('--oreo'), roughness: 0.3, clearcoat: 0.6 }),
    white: new T.MeshPhysicalMaterial({ color: col('--cream-top'), roughness: 0.35, clearcoat: 0.4 }),
    pista: new T.MeshStandardMaterial({ map: noiseTex(css2('--pista'), css2('--pista-2'), false), roughness: 0.75 }),
    carhaz: new T.MeshPhysicalMaterial({ color: col('--caramel'), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }),
    caramel: new T.MeshPhysicalMaterial({ color: col('--caramel'), roughness: 0.12, clearcoat: 1 }),
    choco: new T.MeshPhysicalMaterial({ color: col('--cocoa'), roughness: 0.15, clearcoat: 1 })
  };
  const GEO = {
    nut: (() => { const g = new T.SphereGeometry(0.085, 24, 18); g.scale(1, 1.12, 1); return g; })(),
    disc: new T.CylinderGeometry(0.1, 0.1, 0.035, 32),
    crumb: new T.DodecahedronGeometry(0.045, 0)
  };
  const SPEC = { hazel: ['nut', 5, 'hazel'], dark: ['disc', 5, 'dark'], white: ['disc', 5, 'white'], pista: ['crumb', 18, 'pista'], carhaz: ['nut', 5, 'carhaz'] };
  const pieces = {}; const drizzles = {};
  const dropTopping = (id) => {
    const [g, n, m] = SPEC[id]; const list = [];
    for (let i = 0; i < n; i++) {
      const mesh = new T.Mesh(GEO[g], MAT[m]); mesh.castShadow = true; mesh.scale.setScalar(rnd(0.8, 1.15));
      const a = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * (g === 'crumb' ? 0.5 : 0.38);
      const x = Math.cos(a) * r, z = Math.sin(a) * r, land = creamTop(r) + (g === 'disc' ? 0.02 : 0.05);
      mesh.position.set(x, land + 2.4 + rnd(0, 0.8), z);
      mesh.userData = { land, vy: 0, delay: reduce ? 0 : i * 0.06 + rnd(0, 0.15), spin: new T.Vector3(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)), rest: new T.Euler(g === 'disc' ? rnd(-0.5, 0.5) : rnd(0, 3), rnd(0, 6), g === 'disc' ? rnd(-0.5, 0.5) : rnd(0, 3)), t: 0, done: false };
      if (reduce) { mesh.position.y = land; mesh.rotation.copy(mesh.userData.rest); mesh.userData.done = true; }
      shake.add(mesh); list.push(mesh);
    }
    pieces[id] = list;
  };
  const drizzle = (id) => {
    const pts = [];
    for (let i = 0; i <= 160; i++) { const t = i / 160, a = t * Math.PI * 7, r = 0.62 * (1 - t) + 0.06 + 0.06 * Math.sin(t * 60); pts.push(new T.Vector3(Math.cos(a) * r, creamTop(Math.max(0, r)) + 0.035, Math.sin(a) * r)); }
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 420, 0.02, 8, false);
    const mesh = new T.Mesh(g, MAT[id]); mesh.castShadow = true; mesh.userData = { grow: reduce ? 1 : 0 }; g.setDrawRange(0, reduce ? Infinity : 0); shake.add(mesh); drizzles[id] = mesh;
  };
  const clearTop = (id) => { (pieces[id] || []).forEach((m) => shake.remove(m)); delete pieces[id]; if (drizzles[id]) { shake.remove(drizzles[id]); drizzles[id].geometry.dispose(); delete drizzles[id]; } };

  /* ---------- camera, size, input ---------- */
  const size = () => {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    const narrow = Math.min(1, cam.aspect / 0.72);
    cam.position.set(0, 3.3, 8.2 / narrow); cam.lookAt(0, 1.72, 0); cam.updateProjectionMatrix();
    S.dirty = true;
  };
  new ResizeObserver(size).observe(stage); size();
  let rotY = -0.35, vel = 0, dragging = false, lastX = 0, idle = 0;
  canvas.style.touchAction = 'pan-y';
  canvas.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; vel = 0; canvas.setPointerCapture(e.pointerId); stage.classList.add('grabbing'); });
  canvas.addEventListener('pointermove', (e) => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; vel = dx * 0.012; rotY += vel; idle = 0; });
  const up = () => { dragging = false; stage.classList.remove('grabbing'); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);

  /* ---------- the loop ---------- */
  let visible = true, last = performance.now(), t = 0;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(stage);
  const v = new T.Vector3();
  const tick = (now) => {
    requestAnimationFrame(tick);
    if (!visible) { last = now; return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    // pour: the stream falls, then the level rises
    const k = reduce ? 1 : 1 - Math.pow(0.0025, dt);
    if (S.pourT >= 0) {
      S.pourT += dt; const on = smooth(0, 0.25, S.pourT) * (1 - smooth(1.7, 2.0, S.pourT));
      const top = 4.6, bot = Math.max(0.02, S.level) + 0.01;
      stream.visible = on > 0.01; stream.scale.set(1 + Math.sin(t * 30) * 0.06, Math.max(0.001, (top - bot) * on), 1 + Math.cos(t * 26) * 0.06);
      stream.position.set(0.05, top - ((top - bot) * on) / 2, 0.02);
      if (S.pourT > 0.25) S.level += (S.target - S.level) * (reduce ? 1 : 1 - Math.pow(0.12, dt));
      if (S.pourT > 2.0) { S.pourT = -1; stream.visible = false; }
    }
    setLiquid(S.level);
    // blend the mix-in: specks swirl round and settle
    if (Math.abs(S.mixAmt - S.mixTarget) > 0.005 || S.swirl > 0.001) {
      S.mixAmt += (S.mixTarget - S.mixAmt) * k; S.swirl *= reduce ? 0 : Math.pow(0.25, dt);
      liqTex.offset.x += S.swirl * dt; paintLiquid();
    }
    // cream piping
    if (S.cream !== S.creamTarget) {
      S.cream = reduce ? S.creamTarget : S.creamTarget > S.cream ? Math.min(S.creamTarget, S.cream + dt / 1.6) : Math.max(S.creamTarget, S.cream - dt / 0.5);
      const segs = Math.floor(S.cream * SEG);
      creamGeo.setDrawRange(0, segs * PROF * 6); cream.visible = segs > 0; creamBed.visible = S.cream > 0.02;
    }
    // falling toppings with one soft bounce
    Object.values(pieces).forEach((list) => list.forEach((m) => {
      const u = m.userData; if (u.done) return; u.t += dt; if (u.t < u.delay) return;
      u.vy -= 14 * dt; m.position.y += u.vy * dt; m.rotation.x += u.spin.x * dt; m.rotation.y += u.spin.y * dt; m.rotation.z += u.spin.z * dt;
      if (m.position.y <= u.land) { m.position.y = u.land; if (Math.abs(u.vy) > 1.2) { u.vy = -u.vy * 0.22; u.spin.multiplyScalar(0.3); } else { u.done = true; m.rotation.copy(u.rest); } }
    }));
    Object.values(drizzles).forEach((m) => { if (m.userData.grow < 1) { m.userData.grow = Math.min(1, m.userData.grow + dt / 1.4); m.geometry.setDrawRange(0, Math.floor(m.userData.grow * m.geometry.index.count / 3) * 3); } });
    // lid and straw drop on at the end
    S.lid += (S.lidTarget - S.lid) * (reduce ? 1 : 1 - Math.pow(0.004, dt));
    lid.visible = S.lid > 0.01; lid.position.y = (1 - S.lid) * 1.6; domeMat.opacity = 0.07 * S.lid; lidRing.material.opacity = 0.5 * S.lid; straw.position.y = 2.1 + (1 - S.lid) * 1.2;
    // rotation: drag with inertia, a slow showcase spin at the end, otherwise a gentle sway
    if (!dragging) { rotY += vel; vel *= Math.pow(0.04, dt); idle += dt; }
    const sway = reduce ? 0 : idle > 1.5 ? Math.sin(t * 0.5) * 0.18 * smooth(1.5, 3, idle) : 0;
    if (S.lidTarget > 0.5 && !dragging && !reduce) rotY += dt * 0.35;
    root.rotation.y = rotY + sway;
    renderer.render(scene, cam);
  };
  requestAnimationFrame(tick);

  /* ---------- public API ---------- */
  const tint = () => { const b = S.base || 'vanilla'; surfMat.color.copy(col(LIQ[b])).lerp(new T.Color(1, 1, 1), 0.1); stream.material.color.copy(col(LIQ[b])); creamMat.color.copy(col(CREAM[b])); paintMarble(b); };
  window.Shake3D = {
    base(id) {
      Object.keys(pieces).forEach(clearTop); Object.keys(drizzles).forEach(clearTop);
      S.base = id; S.mix = 'none'; S.mixAmt = 0; S.mixTarget = 0; specks = []; S.creamTarget = 0; S.cream = 0; creamGeo.setDrawRange(0, 0); cream.visible = false; creamBed.visible = false; S.lidTarget = 0;
      tint(); paintLiquid(); S.level = 0; S.target = H - 0.1; S.pourT = 0; idle = 0;
      if (reduce) { S.level = S.target; S.pourT = -1; }
    },
    mix(id) { S.mix = id; makeSpecks(id); S.mixAmt = 0; S.mixTarget = AMT[id] || 0; S.swirl = id === 'none' ? 0 : 9; paintLiquid(); },
    cream(on) { S.creamTarget = on ? 1 : 0; },
    tops(list) {
      Object.keys(pieces).concat(Object.keys(drizzles)).forEach((id) => { if (!list.includes(id)) clearTop(id); });
      list.forEach((id) => { if (pieces[id] || drizzles[id]) return; if (SPEC[id]) dropTopping(id); else if (MAT[id]) drizzle(id); });
    },
    finish(on) { S.lidTarget = on ? 1 : 0; },
    reset() { Object.keys(pieces).forEach(clearTop); Object.keys(drizzles).forEach(clearTop); S.base = null; S.level = 0; S.target = 0; S.pourT = -1; stream.visible = false; S.mixAmt = 0; S.mixTarget = 0; S.creamTarget = 0; S.cream = 0; creamGeo.setDrawRange(0, 0); cream.visible = false; creamBed.visible = false; S.lidTarget = 0; },
    // where each layer sits on screen, so the labels can point at it
    levels() {
      const h = stage.clientHeight, out = {};
      const at = (y) => { v.set(0, y, 0).project(cam); return ((1 - v.y) / 2) * h; };
      out.top = at(H + 0.55); out.cream = at(H + 0.25); out.mix = at(H * 0.55); out.base = at(H * 0.22);
      return out;
    }
  };
  stage.classList.add('is-3d');
  paintMarble('vanilla'); paintLiquid(); setLiquid(0);
  document.dispatchEvent(new CustomEvent('shake3d:ready'));
})();
