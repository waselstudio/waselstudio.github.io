/* 3D flow: chat bubbles gather into a phone, which builds a website, then receives the order. */
(() => {
  const root = document.getElementById('flow');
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
  camera.position.set(0, 0, 14);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key = new THREE.DirectionalLight(0xfff1dd, 0.9); key.position.set(-4, 5, 8); scene.add(key);
  const rim = new THREE.PointLight(0x25d366, 1.6, 26); rim.position.set(5, -2, 2); scene.add(rim);
  const rim2 = new THREE.PointLight(0x3f8cff, 1.2, 26); rim2.position.set(-6, 3, -2); scene.add(rim2);

  const clamp = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { v = clamp(v); return v * v * (3 - 2 * v); };
  const span = (p, a, b) => ease((p - a) / (b - a));
  const FONT = '"Bricolage Grotesque", "Readex Pro", system-ui, sans-serif';

  const roundRect = (g, x, y, w, h, r) => {
    g.beginPath(); g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };
  const texture = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };

  /* ---- phone ---- */
  const shape = (w, h, r) => {
    const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    return s;
  };
  const phone = new THREE.Group(); scene.add(phone);
  const body = new THREE.ExtrudeGeometry(shape(3.1, 6.3, 0.48), { depth: 0.22, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 6, curveSegments: 24 });
  body.translate(0, 0, -0.11);
  phone.add(new THREE.Mesh(body, new THREE.MeshStandardMaterial({ color: 0x3a4670, metalness: 0.65, roughness: 0.28 })));

  const sc = document.createElement('canvas'); sc.width = 580; sc.height = 1200;
  const g = sc.getContext('2d');
  const screenTex = texture(sc);
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(2.9, 6.0), new THREE.MeshBasicMaterial({ map: screenTex, transparent: true }));
  screen.position.z = 0.2; phone.add(screen);

  const text = (s, x, y, size, color, weight = 500, align = 'left') => {
    g.font = `${weight} ${size}px ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y);
  };
  const box = (x, y, w, h, r, color) => { g.fillStyle = color; roundRect(g, x, y, w, h, r); g.fill(); };

  // site: 0..1 how much of the website has appeared; chat: 0..1 the WhatsApp order
  const drawScreen = (site, chat) => {
    g.clearRect(0, 0, 580, 1200);
    g.save(); roundRect(g, 0, 0, 580, 1200, 72); g.clip();
    g.fillStyle = '#0E1428'; g.fillRect(0, 0, 580, 1200);
    if (site <= 0) {
      text('9:41', 290, 300, 120, '#FBF5EC', 300, 'center');
      text('27 unread messages', 290, 370, 32, '#8E98B8', 500, 'center');
    }
    const part = (i) => clamp(site * 6 - i);
    const rise = (i, fn) => { const a = part(i); if (!a) return; g.save(); g.globalAlpha = a; g.translate(0, (1 - a) * 40); fn(); g.restore(); };
    if (site > 0 && chat < 1) {
      g.fillStyle = '#FBF5EC'; g.fillRect(0, 0, 580, 1200 * clamp(site * 4));
      rise(0, () => { box(0, 0, 580, 290, 0, '#137277'); text('Your business', 40, 165, 62, '#fff', 750); text('● Open now', 40, 225, 30, '#B9F5D0', 600); });
      rise(1, () => { ['Menu', 'Drinks', 'Sweets'].forEach((t, i) => { box(40 + i * 170, 325, 150, 66, 33, i ? '#F4E6D6' : '#1C2742'); text(t, 115 + i * 170, 369, 28, i ? '#1C2742' : '#FBF5EC', 600, 'center'); }); });
      [['Chicken wrap', '$6', '#F2B880'], ['Fresh lemonade', '$3', '#F4DC7A'], ['Knefeh', '$5', '#E99A6C']].forEach(([n, pr, c], i) => rise(2 + i, () => {
        const y = 430 + i * 180;
        box(40, y, 500, 155, 30, '#fff'); box(62, y + 22, 110, 110, 22, c);
        text(n, 196, y + 70, 34, '#1C2742', 700); text(pr, 196, y + 116, 30, '#5D6375');
        box(450, y + 46, 62, 62, 31, '#1C2742'); text('+', 481, y + 90, 44, '#fff', 500, 'center');
      }));
      rise(5, () => { box(40, 1040, 500, 104, 52, '#25D366'); text('Send order on WhatsApp', 290, 1104, 34, '#10201B', 750, 'center'); });
    }
    if (chat > 0) {
      g.globalAlpha = clamp(chat * 3);
      g.fillStyle = '#ECE5DD'; g.fillRect(0, 0, 580, 1200);
      box(0, 0, 580, 190, 0, '#075E54'); box(36, 82, 78, 78, 39, '#25D366');
      text('New customer', 136, 120, 36, '#fff', 700); text('online', 136, 158, 26, '#CDEBE4');
      const a = clamp(chat * 2 - 0.4);
      g.globalAlpha = a; g.translate(0, (1 - a) * 80);
      box(60, 270, 480, 470, 30, '#DCF8C6');
      text('New order', 96, 345, 40, '#10201B', 750);
      ['2 × Chicken wrap', '1 × Fresh lemonade', '1 × Knefeh'].forEach((l, i) => text(l, 96, 420 + i * 56, 32, '#1C2742'));
      text('Total: $20', 96, 610, 36, '#10201B', 750);
      text('Delivery: Hadat', 96, 664, 30, '#5D6375');
      text('✓✓', 505, 712, 34, chat > 0.85 ? '#2196F3' : '#8A969C', 700, 'right');
    }
    g.restore();
    screenTex.needsUpdate = true;
  };

  /* ---- message bubbles ---- */
  const MSGS = ['price?', 'still available?', 'are you open?', 'بكم؟', 'delivery to Hadat?', 'send the menu pls', 'fi ma7al?', '🎤 0:47', 'hello??', 'how much?', 'في توصيل؟', 'any time today?', 'location?', 'u there?'];
  const bubbleTex = (msg, dark) => {
    const c = document.createElement('canvas'); c.width = 512; c.height = 160;
    const b = c.getContext('2d');
    b.font = `600 46px ${FONT}`;
    const w = Math.min(500, b.measureText(msg).width + 80), x = (512 - w) / 2;
    b.fillStyle = dark ? '#DCF8C6' : '#FBF5EC'; roundRect(b, x, 26, w, 108, 46); b.fill();
    b.fillStyle = '#1C2742'; b.textAlign = 'center'; b.textBaseline = 'middle'; b.fillText(msg, 256, 82);
    return texture(c);
  };
  const bubbles = [];
  const geo = new THREE.PlaneGeometry(2.6, 0.8125);
  const makeBubbles = () => MSGS.forEach((m, i) => {
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: bubbleTex(m, i % 3 === 1), transparent: true, depthWrite: false }));
    const a = i / MSGS.length * Math.PI * 2 + 0.5;
    mesh.userData = { a, r: 3 + (i % 4) * 0.62, z: ((i * 7) % 9) * 0.55 - 2.6, d: i / MSGS.length };
    scene.add(mesh); bubbles.push(mesh);
  });

  /* ---- dust and rings ---- */
  const dust = new Float32Array(600 * 3);
  for (let i = 0; i < dust.length; i += 3) { dust[i] = (Math.random() - 0.5) * 34; dust[i + 1] = (Math.random() - 0.5) * 20; dust[i + 2] = -Math.random() * 14; }
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  const stars = new THREE.Points(dg, new THREE.PointsMaterial({ color: 0x9fd8ff, size: 0.05, transparent: true, opacity: 0.6 }));
  scene.add(stars);
  const rings = [3.7, 4.5].map((r, i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, 0.012, 8, 160), new THREE.MeshBasicMaterial({ color: i ? 0x3f8cff : 0x25d366, transparent: true, opacity: 0.35 }));
    scene.add(m); return m;
  });

  let wide = true, home = new THREE.Vector3(), base = 1;
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    const vh = 2 * Math.tan(camera.fov * Math.PI / 360) * camera.position.z, vw = vh * camera.aspect;
    wide = w > 860;
    if (wide) { base = Math.min(1, vw / 15); home.set(vw * 0.22, -0.2, 0); }
    else { base = Math.min(vh * 0.46 / 6.3, vw * 0.62 / 3.1); home.set(0, -vh * 0.215, 0); }
  };

  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  const target = () => { const r = root.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight)); };
  const chrome = () => {
    nav.classList.toggle('on-dark', root.getBoundingClientRect().bottom > 72);
    const p = target(), i = p < 0.14 ? 0 : p < 0.42 ? 1 : p < 0.72 ? 2 : 3;
    steps.forEach((s, n) => s.classList.toggle('on', n === i));
    bar.style.transform = `scaleX(${p})`;
  };
  addEventListener('scroll', chrome, { passive: true });

  let p = target(), last = '', visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);

  const frame = (ms) => {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = ms / 1000;
    p += (target() - p) * 0.09;

    const gather = span(p, 0.2, 0.48), site = span(p, 0.46, 0.68), chat = span(p, 0.74, 0.92);
    const key_ = `${site.toFixed(3)}|${chat.toFixed(3)}`;
    if (key_ !== last) { drawScreen(site, chat); last = key_; }

    phone.scale.setScalar(base);
    phone.position.set(home.x, home.y + Math.sin(t * 0.9) * 0.07, 0);
    const turn = span(p, 0.3, 0.6);
    phone.rotation.set(0.06 + mouse.y * 0.12, (wide ? -0.5 : -0.32) * (1 - turn) + mouse.x * 0.22 + Math.sin(t * 0.5) * 0.04 + Math.sin(chat * Math.PI) * 0.45, 0.05 * (1 - turn));

    bubbles.forEach((b) => {
      const u = b.userData, k = ease((gather - u.d * 0.45) / 0.55);
      const a = u.a + t * 0.06 + k * 2.4, r = u.r * (1 - k);
      b.position.set(
        home.x + Math.cos(a) * r * base * (wide ? 0.74 : 0.7),
        home.y + Math.sin(a) * r * base * (wide ? 0.95 : 0.8) + Math.sin(t + u.a * 3) * 0.12,
        u.z * (1 - k) + 0.4 * k
      );
      b.scale.setScalar(base * (wide ? 0.85 : 1.05) * (1 - k * 0.85));
      b.material.opacity = 1 - span(k, 0.75, 1);
      b.visible = k < 0.999;
    });

    rings.forEach((r, i) => {
      r.position.set(home.x, home.y, -5);
      r.scale.setScalar(base * (1 + Math.sin(t * 0.8 + i) * 0.02));
      r.rotation.set(1.15 + i * 0.25 + mouse.y * 0.2, t * (i ? -0.12 : 0.16), 0);
      r.material.opacity = 0.12 + site * 0.3;
    });
    stars.rotation.z = t * 0.008; stars.position.set(-mouse.x * 0.6, mouse.y * 0.4 + p * 1.5, 0);
    renderer.render(scene, camera);
  };

  nav.classList.add('on-dark');
  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]) : Promise.resolve();
  fonts.then(() => { makeBubbles(); resize(); chrome(); addEventListener('resize', resize); requestAnimationFrame(frame); });
})();
