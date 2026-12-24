/* 3D showcase: three concept websites (coffee, perfume, clothing), one in focus per scroll step. */
(() => {
  const root = document.getElementById('flow');
  const stage = root.querySelector('.fl-stage');
  const canvas = document.getElementById('fl-canvas');
  const steps = [...root.querySelectorAll('.fl-step')];
  const bar = root.querySelector('.fl-bar i');
  const nav = document.getElementById('nav');
  const fallback = () => { root.classList.add('static'); nav.classList.remove('on-dark'); };
  if (!window.THREE || matchMedia('(prefers-reduced-motion: reduce)').matches) return fallback();
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { return fallback(); }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.z = 14;
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key = new THREE.DirectionalLight(0xfff1dd, 0.9); key.position.set(-4, 5, 8); scene.add(key);
  const rim = new THREE.PointLight(0x25d366, 1.0, 28); rim.position.set(5, -2, 3); scene.add(rim);

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const span = (p, a, b) => ease((p - a) / (b - a));
  const mix = (a, b, k) => a + (b - a) * k;
  const SANS = '"Bricolage Grotesque", system-ui, sans-serif';
  const SERIF = 'Georgia, "Times New Roman", serif';

  /* ---- drawing helpers ---- */
  const H = 1900, VIEW = 1200;
  const kit = (g) => {
    const path = (x, y, w, h, r) => {
      g.beginPath(); g.moveTo(x + r, y);
      g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
      g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
    };
    const box = (x, y, w, h, r, c) => { g.fillStyle = c; path(x, y, w, h, r); g.fill(); };
    const text = (s, x, y, size, c, weight = 500, align = 'left', font = SANS) => {
      g.font = `${weight} ${size}px ${font}`; g.fillStyle = c; g.textAlign = align; g.fillText(s, x, y);
    };
    const dot = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); };
    return { path, box, text, dot };
  };

  const cup = (g, k, x, y, s, liquid) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.strokeStyle = '#FFF7EC'; g.lineWidth = 16; g.beginPath(); g.arc(78, 30, 34, -1.3, 1.5); g.stroke();
    k.box(-80, -20, 160, 130, 46, '#FFF7EC');
    g.fillStyle = liquid; g.beginPath(); g.ellipse(0, -16, 68, 17, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,247,236,.65)'; g.lineWidth = 8; g.lineCap = 'round';
    [-35, 0, 35].forEach((dx) => { g.beginPath(); g.moveTo(dx, -52); g.bezierCurveTo(dx - 22, -80, dx + 22, -95, dx, -126); g.stroke(); });
    g.restore();
  };
  const bottle = (g, k, x, y, s, glass) => {
    g.save(); g.translate(x, y); g.scale(s, s);
    k.box(-34, -150, 68, 54, 8, '#D9B46A'); k.box(-18, -100, 36, 30, 4, '#8F7440');
    k.box(-90, -72, 180, 220, 34, glass); k.box(-68, -50, 20, 150, 10, 'rgba(255,255,255,.22)');
    k.box(-48, 12, 96, 66, 4, '#F6EBD2'); k.text('NOOR', 0, 56, 28, '#3A2A12', 400, 'center', SERIF);
    g.restore();
  };
  const tee = (g, x, y, s, c) => {
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath();
    [[-38, -90], [-100, -55], [-78, 0], [-52, -12], [-52, 100], [52, 100], [52, -12], [78, 0], [100, -55], [38, -90]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a, b));
    g.quadraticCurveTo(0, -52, -38, -90); g.fill(); g.restore();
  };

  /* ---- the three concept sites ---- */
  const coffee = (g, k) => {
    k.box(0, 0, 580, H, 0, '#F8EFE2'); k.box(0, 0, 580, 640, 0, '#4A2C1D');
    k.text('Morning Cup', 40, 100, 42, '#FFF7EC', 750); k.box(400, 62, 140, 52, 26, '#2F7D4F'); k.text('● Open', 470, 97, 26, '#fff', 600, 'center');
    k.text('Slow mornings,', 40, 205, 62, '#FFF7EC', 750); k.text('good coffee.', 40, 275, 62, '#F2B880', 750);
    k.dot(290, 500, 130, '#6B422C'); cup(g, k, 290, 480, 1.05, '#8B5A36');
    ['Hot', 'Iced', 'Sweets'].forEach((t, i) => { k.box(40 + i * 170, 680, 150, 66, 33, i ? '#EADBC6' : '#4A2C1D'); k.text(t, 115 + i * 170, 724, 28, i ? '#4A2C1D' : '#FFF7EC', 600, 'center'); });
    [['Spanish latte', '$4', '#C98F5C'], ['Iced mocha', '$4.5', '#8B5A36'], ['Flat white', '$3.5', '#D9A877'], ['Matcha', '$4', '#8DAA6A'], ['Cinnamon roll', '$3', '#E0A458']].forEach(([n, pr, c], i) => {
      const y = 785 + i * 175;
      k.box(40, y, 500, 150, 32, '#fff'); k.dot(122, y + 75, 56, '#F3E3CF'); k.dot(122, y + 75, 38, c);
      k.text(n, 205, y + 68, 34, '#2E1B11', 700); k.text(pr, 205, y + 112, 30, '#8A6A55');
      k.dot(480, y + 75, 32, '#4A2C1D'); k.text('+', 480, y + 90, 44, '#fff', 500, 'center');
    });
    k.box(40, 1700, 500, 110, 55, '#25D366'); k.text('Order on WhatsApp', 290, 1768, 36, '#10201B', 750, 'center');
  };
  const perfume = (g, k) => {
    k.box(0, 0, 580, H, 0, '#0F0B09');
    k.text('MAISON NOOR', 290, 100, 38, '#E5C682', 400, 'center', SERIF); k.box(210, 122, 160, 2, 1, '#8F7440');
    const glow = g.createRadialGradient(290, 420, 10, 290, 420, 320); glow.addColorStop(0, 'rgba(217,180,106,.38)'); glow.addColorStop(1, 'rgba(217,180,106,0)');
    g.fillStyle = glow; g.fillRect(0, 140, 580, 600); bottle(g, k, 290, 440, 1.45, '#A86F2C');
    k.text('Oud Ambré', 290, 755, 64, '#F6EBD2', 400, 'center', SERIF); k.text('Warm · Woody · Long lasting', 290, 805, 28, '#A89878', 400, 'center');
    ['30 ml', '50 ml', '100 ml'].forEach((t, i) => { k.box(70 + i * 155, 850, 130, 64, 32, i === 1 ? '#E5C682' : '#221A13'); k.text(t, 135 + i * 155, 892, 27, i === 1 ? '#1A120A' : '#E5C682', 600, 'center'); });
    k.box(60, 950, 460, 96, 4, '#E5C682'); k.text('ADD TO BAG · $45', 290, 1010, 30, '#1A120A', 700, 'center');
    k.text('Scent notes', 40, 1130, 40, '#F6EBD2', 400, 'left', SERIF);
    [['Top', 'Saffron, bergamot'], ['Heart', 'Rose, amber'], ['Base', 'Oud, vanilla']].forEach(([a, b], i) => { const y = 1180 + i * 90; k.text(a, 40, y + 30, 28, '#D9B46A', 600); k.text(b, 540, y + 30, 28, '#CDBF9F', 400, 'right'); k.box(40, y + 58, 500, 1, 0, '#3A2D20'); });
    [['Rose Nuit', '$38', '#8E3F52'], ['Cedar Sea', '$40', '#2F5E66']].forEach(([n, pr, c], i) => { const x = 40 + i * 260; k.box(x, 1480, 240, 340, 14, '#1B140F'); bottle(g, k, x + 120, 1630, 0.6, c); k.text(n, x + 120, 1760, 30, '#F6EBD2', 400, 'center', SERIF); k.text(pr, x + 120, 1800, 26, '#D9B46A', 600, 'center'); });
  };
  const clothing = (g, k) => {
    k.box(0, 0, 580, H, 0, '#F4F2EE');
    k.text('THREAD', 40, 100, 46, '#111', 800); k.text('Bag (2)', 540, 98, 28, '#111', 600, 'right');
    k.box(30, 140, 520, 560, 34, '#E4472B');
    k.text('NEW', 60, 270, 130, '#FFF4EC', 800); k.text('DROP', 60, 385, 130, '#FFF4EC', 800);
    tee(g, 365, 520, 1.65, '#FFF4EC'); k.box(60, 610, 190, 62, 31, '#111'); k.text('Shop now', 155, 651, 27, '#fff', 700, 'center');
    ['All', 'Tops', 'Denim', 'Sale'].forEach((t, i) => { k.box(30 + i * 132, 735, 118, 60, 30, i ? '#E6E2DB' : '#111'); k.text(t, 89 + i * 132, 774, 26, i ? '#111' : '#fff', 600, 'center'); });
    [['Boxy tee', '$18', '#2B4C7E', '#D8E2F0'], ['Heavy hoodie', '$35', '#3F5F45', '#DDE8DC'], ['Summer top', '$15', '#C2557A', '#F6DDE6'], ['Basic black', '$20', '#1A1A1A', '#E7E5E0']].forEach(([n, pr, c, bg], i) => {
      const x = 30 + (i % 2) * 270, y = 825 + Math.floor(i / 2) * 450;
      k.box(x, y, 250, 320, 26, bg); tee(g, x + 125, y + 155, 1.05, c);
      k.text(n, x + 4, y + 370, 30, '#111', 700); k.text(pr, x + 4, y + 410, 28, '#666');
      if (i === 3) { k.box(x + 14, y + 14, 130, 44, 22, '#111'); k.text('Sold out', x + 79, y + 44, 22, '#fff', 600, 'center'); }
    });
    k.box(40, 1740, 500, 100, 50, '#25D366'); k.text('Checkout on WhatsApp', 290, 1803, 34, '#10201B', 750, 'center');
  };

  /* ---- 3D pieces ---- */
  const shape = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const bodyGeo = new THREE.ExtrudeGeometry(shape(3.1, 6.3, 0.48), { depth: 0.22, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 6, curveSegments: 24 });
  bodyGeo.translate(0, 0, -0.11);
  const mat = (color, metalness = 0.2, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, metalness, roughness });

  const makePhone = (draw, frame) => {
    const c = document.createElement('canvas'); c.width = 580; c.height = H;
    const g = c.getContext('2d');
    // rounded corners are applied to the visible window through an alpha map
    draw(g, kit(g));
    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    tex.repeat.y = VIEW / H; tex.offset.y = 1 - VIEW / H;
    const m = document.createElement('canvas'); m.width = 290; m.height = 600;
    const mg = m.getContext('2d'); mg.fillStyle = '#000'; mg.fillRect(0, 0, 290, 600); kit(mg).box(0, 0, 290, 600, 36, '#fff');
    const group = new THREE.Group();
    group.add(new THREE.Mesh(bodyGeo, mat(frame, 0.65, 0.3)));
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 6), new THREE.MeshBasicMaterial({ map: tex, alphaMap: new THREE.CanvasTexture(m), transparent: true }));
    screen.position.z = 0.2; group.add(screen);
    scene.add(group);
    return { group, tex };
  };

  /* floating objects that belong to each business */
  const bean = () => {
    const b = new THREE.Group();
    const half = new THREE.Mesh(new THREE.SphereGeometry(0.3, 24, 18), mat(0x4a2a17, 0.05, 0.6)); half.scale.set(1, 1.35, 0.7); b.add(half);
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 8, 24, Math.PI * 0.8), mat(0xd9a877)); seam.rotation.z = 1.9; seam.position.set(0.3, 0, 0.19); b.add(seam);
    return b;
  };
  const flacon = () => {
    const b = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.75, 0.34), new THREE.MeshStandardMaterial({ color: 0xd99a45, metalness: 0.35, roughness: 0.1, transparent: true, opacity: 0.85 })); b.add(glass);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.14, 20), mat(0x8f7440, 0.9, 0.3)); neck.position.y = 0.45; b.add(neck);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.3, 28), mat(0xe5c682, 0.8, 0.25)); cap.position.y = 0.66; b.add(cap);
    return b;
  };
  const hanger = () => {
    const b = new THREE.Group(), m = mat(0xf1e6d8, 0.5, 0.3);
    const tube = (pts) => b.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', 0.05), 60, 0.045, 10), m));
    tube([[0, 0.15], [-0.7, -0.28], [-0.66, -0.36], [0.66, -0.36], [0.7, -0.28], [0, 0.15]]);
    tube([[0, 0.15], [0, 0.3], [0.14, 0.42], [0.03, 0.56], [-0.13, 0.47]]);
    return b;
  };

  const SPOTS = [[-2.3, 2.3, 0.6], [2.2, 1.4, 0.2], [-2.0, -1.5, 1], [2.4, -2.2, 0.4], [1.7, 3.1, -1], [-2.6, 0.3, -1.4]];
  const props = [bean, flacon, hanger].map((make) => SPOTS.map((s, i) => { const o = make(); o.userData = { s, i }; scene.add(o); return o; }));
  const ACCENT = [0xf2a15c, 0xe5c682, 0xff6a4a, 0x25d366].map((c) => new THREE.Color(c));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.014, 8, 160), new THREE.MeshBasicMaterial({ color: 0x25d366, transparent: true, opacity: 0.35 }));
  scene.add(ring);
  const dust = new Float32Array(500 * 3);
  for (let i = 0; i < dust.length; i += 3) { dust[i] = (Math.random() - 0.5) * 34; dust[i + 1] = (Math.random() - 0.5) * 20; dust[i + 2] = -Math.random() * 14; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const stars = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0xffe9c9, size: 0.05, transparent: true, opacity: 0.5 }));
  scene.add(stars);

  let phones = [], wide = true, base = 1, homeX = 0, homeY = 0;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z, vw = vh * camera.aspect;
    wide = w > 860;
    if (wide) { base = Math.min(1, vw / 15); homeX = vw * 0.22; homeY = -0.2; }
    else { base = Math.min(vh * 0.46 / 6.3, vw * 0.6 / 3.1); homeX = 0; homeY = -vh * 0.215; }
  };

  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  const target = () => { const r = root.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const BG = ['#131A2E', '#2A1A12', '#17100C', '#2B1512', '#131A2E'];
  const chrome = () => {
    nav.classList.toggle('on-dark', root.getBoundingClientRect().bottom > 72);
    const p = target(), i = p < 0.15 ? 0 : p < 0.38 ? 1 : p < 0.61 ? 2 : p < 0.84 ? 3 : 4;
    steps.forEach((s, n) => s.classList.toggle('on', n === i));
    stage.style.backgroundColor = BG[i];
    bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', chrome, { passive: true });

  let p = target(), visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);

  const frame = (ms) => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = ms / 1000;
    p += (target() - p) * 0.09;
    const all = clamp(1 - span(p, 0.1, 0.2) + span(p, 0.8, 0.89));   // 1 = the three side by side
    const focus = span(p, 0.33, 0.43) + span(p, 0.56, 0.66);          // 0 coffee, 1 perfume, 2 clothing
    const scroll = [span(p, 0.27, 0.37), span(p, 0.5, 0.6), span(p, 0.73, 0.82)];

    phones.forEach(({ group, tex }, i) => {
      const d = i - focus, a = d * Math.PI * 2 / 3, f = i - 1;
      const front = clamp(1 - Math.abs(d));
      group.position.set(
        homeX + mix(Math.sin(a) * 3.3, f * 2.25, all) * base,
        homeY + Math.sin(t * 0.9 + i * 2) * 0.08 - all * Math.abs(f) * 0.25 * base,
        mix((Math.cos(a) - 1) * 3.2, -Math.abs(f) * 1.4, all)
      );
      group.scale.setScalar(base * mix(0.62 + front * 0.38, 0.72, all));
      group.rotation.set(0.04 + mouse.y * 0.1, mix(-Math.sin(a) * 0.55 - (wide ? 0.12 : 0), -f * 0.38, all) + mouse.x * 0.2 + Math.sin(t * 0.5 + i) * 0.03, 0);
      tex.offset.y = (1 - VIEW / H) * (1 - scroll[i] * (1 - span(p, 0.82, 0.9)));
    });

    props.forEach((set, kind) => {
      const near = clamp(1 - Math.abs(focus - kind) * 1.6);
      set.forEach((o) => {
        const { s, i } = o.userData;
        const show = mix(near, i === kind || i === kind + 3 ? 0.7 : 0, all);
        o.visible = show > 0.02;
        const push = 1 + (1 - show) * 1.2;
        o.position.set(homeX + s[0] * base * push * (wide ? 1.05 : 0.78), homeY + (s[1] * base * push) * (wide ? 1 : 0.9) + Math.sin(t + i * 1.7) * 0.15, s[2]);
        o.scale.setScalar(Math.max(0.001, show * base * (wide ? 1 : 1.3)));
        o.rotation.set(Math.sin(t * 0.6 + i) * 0.35, t * 0.5 + i, Math.sin(t * 0.4 + i * 2) * 0.4);
      });
    });

    const n = p < 0.15 || p > 0.84 ? 3 : Math.round(focus);
    rim.color.lerp(ACCENT[n], 0.06); ring.material.color.lerp(ACCENT[n], 0.06);
    ring.position.set(homeX, homeY, -6); ring.scale.setScalar(base * 1.15); ring.rotation.set(1.2 + mouse.y * 0.2, t * 0.14, 0);
    stars.rotation.z = t * 0.008; stars.position.set(-mouse.x * 0.6, mouse.y * 0.4 + p * 1.5, 0);
    renderer.render(scene, camera);
  };

  nav.classList.add('on-dark');
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  fonts.then(() => {
    phones = [makePhone(coffee, 0x7a513a), makePhone(perfume, 0x8f7440), makePhone(clothing, 0x39415e)];
    resize(); chrome(); addEventListener('resize', resize); requestAnimationFrame(frame);
  });
})();
