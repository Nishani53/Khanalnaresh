// Home page hero: a live "wood basket" map.
// Forest stands (dots) ship logs (moving dashes) along haul routes to a mill.
// The mill follows the visitor's pointer; the ring is the economic haul limit,
// so stands outside it fall out of the market. A small nod to facility-location
// and market-coverage research.
(() => {
  const canvas = document.getElementById("flow");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reachEl = document.getElementById("reach");
  const supplyEl = document.getElementById("supply");

  const C = {
    stand: "169, 201, 164",   // lichen
    route: "169, 201, 164",
    log: "224, 164, 88",      // timber
    mill: "224, 164, 88",
  };

  let W = 0, H = 0, dpr = 1, stands = [], logs = [];
  const mill = { x: 0, y: 0, tx: 0, ty: 0 };
  let pointerActive = false, lastMove = 0, t0 = performance.now();

  // Small deterministic random generator so the "landscape" is the same each visit.
  let seed = 20240623;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

  function layout() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed = 20240623;
    stands = [];
    // Forest blocks: clusters of stands, like ownership patches on a county map.
    const clusters = Math.round(7 + W / 260);
    const density = Math.min(1.4, (W * H) / (1400 * 800));
    for (let c = 0; c < clusters; c++) {
      const cx = W * (0.08 + rand() * 0.9), cy = H * (0.1 + rand() * 0.85);
      const spread = 40 + rand() * 120, n = Math.round((10 + rand() * 18) * density);
      for (let i = 0; i < n; i++) {
        const a = rand() * Math.PI * 2, d = Math.sqrt(rand()) * spread;
        stands.push({
          x: cx + Math.cos(a) * d * 1.3, y: cy + Math.sin(a) * d,
          vol: 0.6 + rand() * 2.4,                    // relative standing volume
          bend: (rand() - 0.5) * 0.5,                 // how much the haul road curves
          clock: rand() * 4,                          // when the next truck leaves
          inReach: false, fade: 0,
        });
      }
    }
    if (!mill.x) { mill.x = mill.tx = W * 0.68; mill.y = mill.ty = H * 0.52; }
  }

  const reach = () => Math.max(170, Math.min(W, H) * 0.42);

  function control(s) {
    // control point for a gently curved haul road from stand to mill
    const mx = (s.x + mill.x) / 2, my = (s.y + mill.y) / 2;
    const dx = mill.x - s.x, dy = mill.y - s.y;
    return { x: mx - dy * s.bend, y: my + dx * s.bend };
  }
  function pointOn(s, c, t) {
    const u = 1 - t;
    return { x: u * u * s.x + 2 * u * t * c.x + t * t * mill.x, y: u * u * s.y + 2 * u * t * c.y + t * t * mill.y };
  }

  function step(dt, now) {
    // Idle: the mill drifts slowly, scouting for a better site.
    if (!pointerActive || now - lastMove > 4000) {
      const k = (now - t0) / 9000;
      mill.tx = W * (0.64 + 0.16 * Math.cos(k)); mill.ty = H * (0.5 + 0.2 * Math.sin(k * 1.3));
    }
    mill.x += (mill.tx - mill.x) * Math.min(1, dt * 2.4);
    mill.y += (mill.ty - mill.y) * Math.min(1, dt * 2.4);
    const R = reach();
    let count = 0, supply = 0;
    for (const s of stands) {
      const d = Math.hypot(s.x - mill.x, s.y - mill.y);
      s.inReach = d < R;
      s.fade += ((s.inReach ? 1 : 0) - s.fade) * Math.min(1, dt * 3);
      if (s.inReach) {
        count++;
        supply += s.vol * (1 - d / R) * 42;          // closer wood is cheaper to haul
        s.clock -= dt * s.vol * 0.5;
        if (s.clock <= 0 && !reduce) {
          s.clock = 1.4 + rand() * 2.2;
          logs.push({ s, t: 0, speed: 0.16 + 60 / Math.max(80, d) * 0.12 });
        }
      }
    }
    for (const l of logs) l.t += dt * l.speed;
    logs = logs.filter((l) => l.t < 1 && l.s.inReach);
    if (reachEl) reachEl.textContent = count;
    if (supplyEl) supplyEl.textContent = Math.round(supply).toLocaleString();
  }

  function draw(now) {
    ctx.clearRect(0, 0, W, H);
    const R = reach();
    // market area
    const g = ctx.createRadialGradient(mill.x, mill.y, 0, mill.x, mill.y, R);
    g.addColorStop(0, `rgba(${C.mill}, 0.10)`);
    g.addColorStop(1, `rgba(${C.mill}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(mill.x, mill.y, R, 0, Math.PI * 2); ctx.fill();
    ctx.setLineDash([3, 7]);
    ctx.strokeStyle = `rgba(${C.mill}, 0.35)`; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(mill.x, mill.y, R, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);

    // haul roads
    for (const s of stands) {
      if (s.fade < 0.02) continue;
      const c = control(s);
      ctx.strokeStyle = `rgba(${C.route}, ${0.16 * s.fade})`;
      ctx.lineWidth = 0.6 + s.vol * 0.25;
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.quadraticCurveTo(c.x, c.y, mill.x, mill.y); ctx.stroke();
    }
    // stands
    for (const s of stands) {
      const a = 0.28 + 0.62 * s.fade;
      ctx.fillStyle = `rgba(${C.stand}, ${a})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, 1.2 + s.vol * 1.1, 0, Math.PI * 2); ctx.fill();
    }
    // log trucks
    for (const l of logs) {
      const c = control(l.s);
      const p = pointOn(l.s, c, l.t), q = pointOn(l.s, c, Math.max(0, l.t - 0.035));
      ctx.strokeStyle = `rgba(${C.log}, ${0.95 - l.t * 0.4})`;
      ctx.lineWidth = 2.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(p.x, p.y); ctx.stroke();
    }
    // mill
    const pulse = reduce ? 0 : (Math.sin(now / 420) + 1) / 2;
    ctx.strokeStyle = `rgba(${C.mill}, ${0.35 + 0.3 * pulse})`; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(mill.x, mill.y, 14 + pulse * 6, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = `rgb(${C.mill})`;
    ctx.beginPath(); ctx.arc(mill.x, mill.y, 6, 0, Math.PI * 2); ctx.fill();
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    step(dt, now); draw(now);
    if (visible) requestAnimationFrame(frame);
  }

  const hero = canvas.parentElement;
  hero.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    mill.tx = e.clientX - r.left; mill.ty = e.clientY - r.top;
    pointerActive = true; lastMove = performance.now();
  });
  hero.addEventListener("pointerleave", () => { pointerActive = false; });

  // Only animate while the hero is on screen.
  let visible = true;
  new IntersectionObserver(([e]) => {
    const was = visible; visible = e.isIntersecting;
    if (visible && !was && !reduce) { last = performance.now(); requestAnimationFrame(frame); }
  }).observe(canvas);

  addEventListener("resize", () => { mill.x = 0; layout(); if (reduce) { step(0.016, 0); draw(0); } });
  layout();
  if (reduce) {
    // Still image: place the mill, compute the readout, draw once.
    for (let i = 0; i < 60; i++) step(0.05, 0);
    draw(0);
  } else {
    requestAnimationFrame(frame);
  }
})();
