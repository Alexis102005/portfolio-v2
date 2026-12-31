/* ============================================================
   terrain.js — Prologue « Son Daven »
   Terrain dessiné en lignes verticales beige sur brun sombre.
   Le champ de bruit forme des amas qui se déplacent au scroll
   et réagissent légèrement au curseur.
   ============================================================ */
(function () {
  "use strict";

  const canvas = document.getElementById("terrain");
  const prologue = document.getElementById("prologue");
  if (!canvas || !prologue) return;
  const ctx = canvas.getContext("2d", { alpha: false });

  const BG = "#211E1A";
  const FG = [206, 178, 132];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let W = 0, H = 0, dpr = 1, cell = 7, cols = 0, rows = 0, aspect = 1;
  let progress = 0;          // 0 → 1 : avancement dans le prologue
  let pointer = { x: 0.5, y: 0.5, active: false };
  let visible = true;
  let rafId = 0;
  let lastDraw = 0;
  const start = performance.now();

  /* ---------- Bruit de valeur (rapide, déterministe) ---------- */
  function hash(x, y) {
    const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }
  function smooth(t) { return t * t * (3 - 2 * t); }
  function noise(x, y) {
    const xi = Math.floor(x), yi = Math.floor(y);
    const xf = x - xi, yf = y - yi;
    const a = hash(xi, yi), b = hash(xi + 1, yi);
    const c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
    const u = smooth(xf), v = smooth(yf);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function fbm(x, y, oct) {
    let val = 0, amp = 0.5, f = 1;
    for (let i = 0; i < oct; i++) {
      val += amp * noise(x * f, y * f);
      f *= 2.03; amp *= 0.5;
    }
    return val;
  }
  function smoothstep(a, b, x) {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  }

  /* ---------- Dimensionnement ---------- */
  function resize() {
    W = window.innerWidth;
    H = prologue.querySelector(".prologue-viewport").clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cell = W < 760 ? 5.5 : 7;
    cols = Math.ceil(W / cell) + 1;
    rows = Math.ceil(H / cell) + 1;
    aspect = W / Math.max(H, 1);
    draw(performance.now(), true);
  }

  /* ---------- Un calque de terrain ---------- */
  function drawLayer(t, layer) {
    const drift = t * layer.speed;
    const shiftY = progress * layer.par * 1.6;
    const shiftX = progress * layer.par * 0.35;
    const colW = cell * 0.34;

    ctx.fillStyle = `rgba(${FG[0]},${FG[1]},${FG[2]},${layer.alpha})`;

    for (let j = 0; j < rows; j++) {
      const v = (j * cell) / H;
      const dy = (v - 0.5) * 1.15;
      for (let i = 0; i < cols; i++) {
        const u = (i * cell) / W;
        const dx = (u - 0.5) * aspect * 0.8;

        // Zone centrale dégagée pour le texte
        const dist = Math.sqrt(dx * dx + dy * dy);
        let gap = smoothstep(0.16, 0.46, dist);

        // Le curseur écarte doucement la matière
        if (pointer.active) {
          const px = (u - pointer.x) * aspect * 0.8, py = v - pointer.y;
          const pd = Math.sqrt(px * px + py * py);
          gap *= smoothstep(0.04, 0.24, pd);
        }
        if (gap < 0.02) continue;

        const sx = u * layer.scale * aspect + layer.ox + shiftX;
        const sy = v * layer.scale + layer.oy + shiftY + drift * 0.05;

        const f = fbm(sx, sy, 3);
        const thr = layer.threshold;
        if (f <= thr) continue;

        const over = f - thr;
        const grain = (hash(i * 3.17 + layer.seed, j * 1.91) - 0.5) * 0.05;
        const strength = Math.max(0, (over + grain) * gap);
        if (strength <= 0.004) continue;

        // Longueur de la ligne verticale, façon hachures qui pendent
        const len = Math.min(cell * layer.maxLen, 2 + strength * layer.gain * cell * 9);
        const x = i * cell - colW / 2;
        const y = j * cell;
        ctx.globalAlpha = Math.min(1, 0.35 + strength * layer.gainAlpha);
        ctx.fillRect(x, y - len, colW, len * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ---------- Rendu d'une image ---------- */
  function draw(now, force) {
    const t = (now - start) / 1000;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, W, H);

    // Calque lointain (plus petit, plus discret)
    drawLayer(t, {
      scale: 2.1, ox: 3.4, oy: 7.1, threshold: 0.6, par: 0.35, speed: 0.35,
      alpha: 0.42, seed: 11.3, maxLen: 2.2, gain: 70, gainAlpha: 2.2
    });
    // Calque proche (plus grand, plus lumineux)
    drawLayer(t + 40, {
      scale: 3.1, ox: -5.7, oy: 2.3, threshold: 0.555, par: 1, speed: 0.7,
      alpha: 0.82, seed: 47.9, maxLen: 2.9, gain: 105, gainAlpha: 3.1
    });

    // Léger voile chaud en bas pour raccorder au rouge du hero
    const grad = ctx.createLinearGradient(0, H * 0.72, 0, H);
    grad.addColorStop(0, "rgba(214,36,28,0)");
    grad.addColorStop(1, "rgba(214,36,28,0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, H * 0.72, W, H * 0.28);
  }

  /* ---------- Boucle ---------- */
  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (!visible || now - lastDraw < 32) return; // ~30 i/s, économe
    lastDraw = now;
    draw(now, false);
  }

  function onScroll() {
    const total = prologue.offsetHeight - window.innerHeight;
    progress = total > 0 ? Math.min(1, Math.max(0, window.scrollY / total)) : 0;
    if (reduceMotion) draw(performance.now(), true);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("scroll", onScroll, { passive: true });
  canvas.addEventListener("pointermove", (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) / r.width;
    pointer.y = (e.clientY - r.top) / r.height;
    pointer.active = true;
  });
  canvas.addEventListener("pointerleave", () => { pointer.active = false; });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
    }, { threshold: 0.01 }).observe(prologue);
  }

  resize();
  onScroll();
  if (reduceMotion) {
    draw(performance.now(), true);
  } else {
    rafId = requestAnimationFrame(loop);
  }
})();
