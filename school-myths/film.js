// THE FILM — "5 things school got WRONG", drawn in chalk. Every frame is a pure function of t, timed from score.js.
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, UI = globalThis.UI, Subs = globalThis.Subs;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H, SAFE = S.SAFE;
  const CX = SAFE.x + SAFE.w / 2; // the centre of the area the platforms leave visible
  const ILL = { cx: CX, cy: 820 }; // where each myth's drawing sits
  const C = { chalk: '#F3F0E6', yellow: '#F6D96B', pink: '#F39BB3', blue: '#8FCBEF', green: '#A6E3A1', orange: '#F5A25D', red: '#E8463C', dim: 'rgba(243,240,230,0.35)', board: '#2D4A3B' };
  const on = (t, t0, d = 0.22) => clamp((t - t0) / d);
  const pop = (t, t0, d = 0.2, s = 2.4) => (t < t0 ? 0 : ease.outBack(clamp((t - t0) / d), s));
  const teacherStyle = { hairStyle: 'bun', hair: '#6B4A33', glasses: 'square', glassesColor: '#2A2320', outfit: 'shirt', shirt: '#C9874E', bottoms: 'skirt', shorts: '#4C4F7A', skin: '#E2B48C', build: 'regular' };
  globalThis.CAST = { teacher: teacherStyle };

  // ------------------------------------------------------------ helpers
  function board(ctx) { G.bg(ctx, C.board); }
  function txt(ctx, s, x, y, o) { G.text(ctx, s, x, y, Object.assign({ color: C.chalk, fam: 'Permanent Marker', weight: 400, align: 'center' }, o)); }
  function scaled(ctx, x, y, k, rot, fn) { ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot); ctx.scale(k, k); fn(); ctx.restore(); }

  // a claim written on the board word by word, as it is said; returns the lines' boxes for the strike-through
  function writeWords(ctx, words, t, { y, size = 72, fam = 'Permanent Marker', color = C.chalk, maxW = SAFE.w - 30, lh = 1.18 }) {
    const sp = G.measure(ctx, ' ', size, fam, 400);
    const lines = [[]];
    let w = 0;
    for (const wd of words) {
      const ww = G.measure(ctx, wd.w, size, fam, 400);
      if (w > 0 && w + sp + ww > maxW) { lines.push([]); w = 0; }
      lines[lines.length - 1].push({ ...wd, ww }); w += (w > 0 ? sp : 0) + ww;
    }
    const boxes = [];
    lines.forEach((ln, li) => {
      const lw = ln.reduce((a, x) => a + x.ww, 0) + sp * (ln.length - 1);
      let x = CX - lw / 2;
      const yy = y + li * size * lh;
      for (const wd of ln) {
        const p = on(t, wd.t - 0.05, 0.16);
        if (p > 0) {
          ctx.save(); ctx.beginPath(); ctx.rect(x - 8, yy - size * 1.1, (wd.ww + 16) * p, size * 1.5); ctx.clip();
          G.text(ctx, wd.w, x, yy, { size, fam, weight: 400, color });
          ctx.restore();
        }
        x += wd.ww + sp;
      }
      boxes.push({ x0: CX - lw / 2, x1: CX + lw / 2, y: yy - size * 0.32 });
    });
    return boxes;
  }

  // the red rubber stamp
  function stamp(ctx, t, t0, label, x, y, size = 118) {
    if (t < t0) return;
    const k = lerp(2.8, 1, ease.outBack(clamp((t - t0) / 0.14), 1.6));
    const a = clamp((t - t0) / 0.06);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x, y); ctx.rotate(-0.13); ctx.scale(k, k);
    const w = G.measure(ctx, label, size, 'Bungee', 400) + 70, h = size * 1.32;
    G.rrect(ctx, -w / 2, -h / 2, w, h, 22, { fill: 'rgba(232,70,60,0.18)', stroke: C.red, lw: 11, seed: 71 });
    G.rrect(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 14, { stroke: C.red, lw: 4, seed: 72 });
    G.text(ctx, label, 0, size * 0.36, { size, fam: 'Bungee', weight: 400, color: C.red, align: 'center' });
    ctx.restore();
  }

  function header(ctx, t, x) {
    const p = pop(t, x.start + 0.02, 0.22);
    scaled(ctx, SAFE.x + 20, 300, p, 0, () => {
      G.text(ctx, 'MYTH #' + x.n, 0, 0, { size: 58, fam: 'Bungee', weight: 400, color: C.yellow });
    });
    G.text(ctx, x.topic, SAFE.x + 22, 350, { size: 38, fam: 'Patrick Hand', weight: 400, color: C.blue, alpha: on(t, x.start + 0.1, 0.3) });
    // five progress dots: the done ones filled
    for (let i = 0; i < 5; i++) {
      const dx = SAFE.x + SAFE.w - 30 - (4 - i) * 46, dy = 282;
      const filled = i < x.n - 1 || (i === x.n - 1 && t >= x.start);
      const k = i === x.n - 1 ? 1 + 0.5 * pulse(t, x.start, 7) : 1;
      G.ellipse(ctx, dx, dy, 15 * k, 15 * k, { fill: filled ? C.yellow : null, stroke: C.chalk, lw: 3, seed: 90 + i });
    }
  }

  function facts(ctx, t, x) {
    x.facts.forEach((f, i) => {
      const t0 = x.reveal + 0.3 + i * 0.45, p = on(t, t0, 0.3);
      if (p <= 0) return;
      const y = 1140 + i * 62;
      ctx.save(); ctx.beginPath(); ctx.rect(0, y - 70, W * p, 100); ctx.clip();
      G.text(ctx, f, CX, y, { size: 50, fam: 'Patrick Hand', weight: 400, color: C.yellow, align: 'center' });
      ctx.restore();
    });
  }

  // an eraser wipe: draw `a` everywhere, then `b` on the part already wiped, then the eraser itself
  function wipe(ctx, p, a, b, { x0 = 0, x1 = W, y0 = 0, y1 = H } = {}) {
    a();
    const ex = lerp(x0 - 120, x1 + 120, ease.inOutQuad(p));
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, Math.max(0, ex - x0), y1 - y0); ctx.clip(); b(); ctx.restore();
    if (p > 0 && p < 1) {
      ctx.save(); ctx.fillStyle = 'rgba(240,236,226,0.10)'; ctx.fillRect(ex - 150, y0, 150, y1 - y0); ctx.restore();
      const ey = (y0 + y1) / 2;
      G.rrect(ctx, ex - 40, ey - 150, 80, 300, 16, { fill: '#C9A46A', stroke: '#3A2A1C', lw: 5, seed: 33 });
      G.rrect(ctx, ex - 40, ey - 150, 80, 90, 14, { fill: '#7A5A3C', stroke: '#3A2A1C', lw: 5, seed: 34 });
    }
  }

  // ------------------------------------------------------------ the drawings
  function globe(ctx, cx, cy, r, t, ship = true) {
    G.ellipse(ctx, cx, cy, r, r, { fill: C.blue, stroke: C.chalk, lw: 6, seed: 1, hatch: { color: 'rgba(255,255,255,0.25)', gap: 10, angle: 0.6 } });
    const land = [[-0.35, -0.3, 0.32, 0.22], [0.25, -0.05, 0.28, 0.36], [-0.15, 0.4, 0.22, 0.14], [0.45, -0.5, 0.15, 0.1]];
    land.forEach((l, i) => G.ellipse(ctx, cx + l[0] * r, cy + l[1] * r, l[2] * r, l[3] * r, { fill: C.green, stroke: C.chalk, lw: 3, seed: 10 + i }));
    [0.35, 0.7].forEach((k, i) => G.ellipse(ctx, cx, cy, r * k, r, { stroke: 'rgba(243,240,230,0.5)', lw: 2.5, seed: 20 + i }));
    G.line(ctx, [[cx - r, cy], [cx + r, cy]], { color: 'rgba(243,240,230,0.5)', lw: 2.5, seed: 25 });
    if (ship) {
      const a = -Math.PI / 2 + t * 0.9, sx = cx + Math.cos(a) * (r + 46), sy = cy + Math.sin(a) * (r + 46);
      scaled(ctx, sx, sy, 0.9, a + Math.PI / 2, () => {
        G.poly(ctx, [[-50, 0], [50, 0], [34, 28], [-34, 28]], { fill: '#A0703F', stroke: C.chalk, lw: 4, seed: 41 });
        G.line(ctx, [[0, 0], [0, -86]], { color: C.chalk, lw: 4, seed: 42 });
        G.poly(ctx, [[4, -80], [40, -50], [4, -22]], { fill: C.chalk, stroke: C.chalk, lw: 3, seed: 43 });
        G.poly(ctx, [[-4, -70], [-38, -44], [-4, -20]], { fill: C.chalk, stroke: C.chalk, lw: 3, seed: 44 });
      });
    }
  }
  function temple(ctx, cx, cy, k) {
    scaled(ctx, cx, cy, k, 0, () => {
      G.poly(ctx, [[-190, -150], [190, -150], [0, -250]], { fill: C.chalk, stroke: C.chalk, lw: 5, seed: 51, hatch: { color: 'rgba(0,0,0,0.25)', gap: 9 } });
      G.rrect(ctx, -200, -150, 400, 26, 4, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 52 });
      for (let i = 0; i < 4; i++) {
        const x = -150 + i * 100;
        G.rrect(ctx, x - 22, -124, 44, 200, 6, { fill: 'rgba(243,240,230,0.85)', stroke: C.chalk, lw: 4, seed: 53 + i });
        G.line(ctx, [[x - 6, -118], [x - 6, 70]], { color: 'rgba(45,74,59,0.6)', lw: 2.5, seed: 60 + i });
        G.line(ctx, [[x + 8, -118], [x + 8, 70]], { color: 'rgba(45,74,59,0.6)', lw: 2.5, seed: 64 + i });
      }
      G.rrect(ctx, -220, 76, 440, 24, 4, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 58 });
      G.rrect(ctx, -240, 100, 480, 24, 4, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 59 });
    });
  }
  function sun(ctx, x, y, r, t) {
    G.rays(ctx, x, y, { n: 14, r0: r * 1.25, r1: r * 1.9, color: C.yellow, lw: 5, alpha: 0.9, spin: t * 0.3 });
    G.ellipse(ctx, x, y, r, r, { fill: C.yellow, stroke: C.yellow, lw: 4, seed: 70 });
  }
  function napoleon(ctx, x, y, s, t) {
    scaled(ctx, x, y, s, 0, () => {
      G.rrect(ctx, -34, -170, 28, 170, 8, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 81 }); // legs
      G.rrect(ctx, 6, -170, 28, 170, 8, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 82 });
      G.rrect(ctx, -40, -14, 36, 18, 6, { fill: '#2A2320', stroke: C.chalk, lw: 3, seed: 83 }); // boots
      G.rrect(ctx, 4, -14, 36, 18, 6, { fill: '#2A2320', stroke: C.chalk, lw: 3, seed: 84 });
      G.poly(ctx, [[-62, -330], [62, -330], [70, -150], [40, -130], [0, -160], [-40, -130], [-70, -150]], { fill: '#3E5BA9', stroke: C.chalk, lw: 5, seed: 85 }); // coat
      G.poly(ctx, [[-18, -330], [18, -330], [12, -200], [-12, -200]], { fill: C.chalk, stroke: C.chalk, lw: 3, seed: 86 }); // waistcoat
      G.limb(ctx, [[46, -318], [58, -250], [10, -260]], { color: '#3E5BA9', lw: 26 }); // hand in the waistcoat
      G.limb(ctx, [[-50, -318], [-66, -240], [-58, -180]], { color: '#3E5BA9', lw: 26 });
      G.ellipse(ctx, 0, -380, 44, 50, { fill: '#E2B48C', stroke: C.chalk, lw: 4, seed: 87 }); // head
      G.ellipse(ctx, 14, -388, 5, 6, { fill: '#2A2320', seed: 88 });
      G.poly(ctx, [[-96, -420], [96, -420], [60, -470], [0, -492], [-60, -470]], { fill: '#1F1A18', stroke: C.chalk, lw: 5, seed: 89 }); // bicorne
      G.ellipse(ctx, 0, -452, 14, 14, { fill: C.red, stroke: C.chalk, lw: 3, seed: 90 });
    });
  }
  function ruler(ctx, x, yTop, yBot, labels) {
    G.rrect(ctx, x - 26, yTop, 52, yBot - yTop, 6, { fill: '#C9A46A', stroke: C.chalk, lw: 4, seed: 95 });
    labels.forEach((l) => {
      G.line(ctx, [[x - 26, l.y], [x + 10, l.y]], { color: '#2A2320', lw: 4, seed: 96 });
      G.text(ctx, l.text, x + 44, l.y + 14, { size: 40, fam: 'Patrick Hand', weight: 400, color: l.color || C.chalk });
    });
  }
  function paper(ctx, x, y, w, h, rot, t, t0) {
    scaled(ctx, x, y, 1, rot, () => {
      G.rrect(ctx, -w / 2, -h / 2, w, h, 6, { fill: '#EDE4CF', stroke: C.chalk, lw: 4, seed: 101 });
      G.text(ctx, 'LITTLE BONEY!', 0, -h / 2 + 50, { size: 38, fam: 'Bungee', weight: 400, color: '#2A2320', align: 'center' });
      for (let i = 0; i < 4; i++) G.line(ctx, [[-w / 2 + 24, -h / 2 + 92 + i * 22], [i === 3 ? 20 : w / 2 - 24, -h / 2 + 92 + i * 22]], { color: 'rgba(42,35,32,0.5)', lw: 3, seed: 102 + i });
      // the cartoon: a tiny man in a huge hat
      G.poly(ctx, [[-30, 60], [30, 60], [0, 30]], { fill: '#2A2320', seed: 108 });
      G.rrect(ctx, -10, 60, 20, 40, 4, { fill: '#3E5BA9', seed: 109 });
    });
    stamp(ctx, t, t0, 'PROPAGANDA', x + 10, y + 70, 40);
  }
  function earthLimb(ctx, cx, top, t) {
    const R = 1300;
    ctx.save(); ctx.beginPath(); ctx.rect(SAFE.x - 40, 520, SAFE.w + 80, 580); ctx.clip();
    G.ellipse(ctx, cx, top + R, R + 26, R + 26, { fill: 'rgba(143,203,239,0.25)', seed: 111 });
    G.ellipse(ctx, cx, top + R, R, R, { fill: C.blue, stroke: C.chalk, lw: 6, seed: 112, hatch: { color: 'rgba(255,255,255,0.2)', gap: 12, angle: 0.4 } });
    G.ellipse(ctx, cx - 160, top + 90, 220, 50, { fill: C.green, stroke: C.chalk, lw: 3, seed: 113 });
    G.ellipse(ctx, cx + 260, top + 150, 160, 44, { fill: C.green, stroke: C.chalk, lw: 3, seed: 114 });
    ctx.restore();
  }
  function station(ctx, x, y, k) {
    scaled(ctx, x, y, k, -0.08, () => {
      G.rrect(ctx, -30, -22, 60, 44, 8, { fill: C.chalk, stroke: C.chalk, lw: 4, seed: 121 });
      for (const sx of [-1, 1]) {
        G.line(ctx, [[sx * 30, 0], [sx * 70, 0]], { color: C.chalk, lw: 4, seed: 122 });
        G.rrect(ctx, sx > 0 ? 70 : -170, -40, 100, 80, 4, { fill: C.blue, stroke: C.chalk, lw: 4, seed: 123 + sx, hatch: { color: 'rgba(255,255,255,0.35)', gap: 14, angle: 1.57 } });
      }
    });
  }
  function brain(ctx, cx, cy, k, t, lit, t0) {
    scaled(ctx, cx, cy, k, 0, () => {
      const outline = G.wobble(G.ellPts(0, 0, 280, 200), 131, 18);
      G.shape(ctx, outline, { fill: C.pink, stroke: C.chalk, lw: 6, seed: 131 });
      G.line(ctx, [[0, -196], [10, -60], [-6, 60], [4, 190]], { color: 'rgba(42,35,32,0.45)', lw: 5, seed: 132 });
      const gyri = [[-200, -80], [-120, -130], [-60, 20], [-180, 70], [-90, 140], [120, -130], [190, -40], [70, 40], [170, 100], [60, 150]];
      gyri.forEach((g, i) => G.line(ctx, [[g[0] - 40, g[1]], [g[0] - 15, g[1] - 18], [g[0] + 10, g[1] + 6], [g[0] + 40, g[1] - 10]], { color: 'rgba(42,35,32,0.45)', lw: 4, seed: 140 + i }));
      if (!lit) {
        // only a small patch "in use"
        const p = 0.6 + 0.4 * Math.sin(t * 6);
        G.ellipse(ctx, 140, -70, 60, 46, { fill: `rgba(246,217,107,${0.55 + 0.35 * p})`, stroke: C.yellow, lw: 4, seed: 150 });
        G.text(ctx, '10%', 140, -50, { size: 46, fam: 'Bungee', weight: 400, color: '#2A2320', align: 'center' });
      } else {
        const spots = [[-180, -60, 90], [-60, -120, 80], [80, -110, 90], [190, -10, 80], [-160, 80, 80], [-20, 40, 100], [120, 110, 80], [10, 150, 60]];
        spots.forEach((sp, i) => {
          const a = clamp((t - t0 - i * 0.07) / 0.25);
          if (a <= 0) return;
          const g = ctx.createRadialGradient(sp[0], sp[1], 0, sp[0], sp[1], sp[2]);
          const pulseA = 0.55 + 0.3 * Math.sin(t * 5 + i);
          g.addColorStop(0, `rgba(255,214,80,${pulseA * a})`); g.addColorStop(0.6, `rgba(245,140,60,${0.5 * pulseA * a})`); g.addColorStop(1, 'rgba(232,70,60,0)');
          ctx.fillStyle = g; ctx.fillRect(sp[0] - sp[2], sp[1] - sp[2], sp[2] * 2, sp[2] * 2);
        });
      }
    });
  }
  function cloud(ctx, x, y, k) {
    scaled(ctx, x, y, k, 0, () => {
      [[-120, 10, 80], [-40, -30, 100], [70, -10, 90], [150, 20, 70], [20, 30, 90]].forEach((c, i) => G.ellipse(ctx, c[0], c[1], c[2], c[2] * 0.8, { fill: '#7D8790', stroke: C.chalk, lw: 4, seed: 160 + i }));
    });
  }
  function bolt(ctx, pts, a, w = 9) {
    ctx.save(); ctx.globalAlpha = a;
    ctx.shadowColor = 'rgba(255,240,150,0.9)'; ctx.shadowBlur = 30;
    G.line(ctx, pts, { color: C.yellow, lw: w, seed: 170 });
    ctx.restore();
  }
  function tower(ctx, x, base, k) {
    scaled(ctx, x, base, k, 0, () => {
      const tiers = [[-150, 0, 300, 260], [-110, -260, 220, 220], [-80, -480, 160, 140], [-56, -620, 112, 80], [-36, -700, 72, 60]];
      tiers.forEach((tr, i) => {
        G.rrect(ctx, tr[0], tr[1] - tr[3], tr[2], tr[3], 4, { fill: '#9AA3AD', stroke: C.chalk, lw: 4, seed: 180 + i, hatch: { color: 'rgba(42,35,32,0.25)', gap: 12, angle: 1.57 } });
      });
      G.poly(ctx, [[-20, -760], [20, -760], [8, -880], [-8, -880]], { fill: '#9AA3AD', stroke: C.chalk, lw: 4, seed: 186 });
      G.line(ctx, [[0, -880], [0, -960]], { color: C.chalk, lw: 5, seed: 187 });
      for (let r = 0; r < 9; r++) for (let c = 0; c < 5; c++) G.rrect(ctx, -126 + c * 54, -40 - r * 26 * (r < 8 ? 1 : 1), 30, 14, 2, { fill: 'rgba(246,217,107,0.55)', seed: 190 + r * 5 + c });
    });
  }

  const WALL = [[ILL.cx - 40, ILL.cy + 150], [ILL.cx + 20, ILL.cy + 128], [ILL.cx + 80, ILL.cy + 140], [ILL.cx + 140, ILL.cy + 120], [ILL.cx + 200, ILL.cy + 136], [ILL.cx + 260, ILL.cy + 118]];
  // ------------------------------------------------------------ the myths: before / after
  const MYTH = {
    m1: {
      before(ctx, t) { globe(ctx, ILL.cx, ILL.cy, 230, t, true); G.text(ctx, '1492', ILL.cx, ILL.cy + 300, { size: 56, fam: 'Bungee', weight: 400, color: C.orange, align: 'center' }); },
      after(ctx, t, x) {
        temple(ctx, ILL.cx - 90, ILL.cy + 150, 0.82);
        sun(ctx, ILL.cx + 270, ILL.cy - 210, 60, t);
        G.line(ctx, [[ILL.cx + 220, ILL.cy - 160], [ILL.cx - 40, ILL.cy + 10]], { color: 'rgba(246,217,107,0.7)', lw: 4, seed: 201 });
        globe(ctx, ILL.cx + 280, ILL.cy + 150, 90, t, false);
        G.text(ctx, '~240 BC', ILL.cx - 90, ILL.cy - 160, { size: 60, fam: 'Bungee', weight: 400, color: C.yellow, align: 'center', alpha: on(t, x.reveal, 0.3) });
      },
    },
    m2: {
      before(ctx, t) {
        G.line(ctx, [[SAFE.x + 60, ILL.cy + 240], [SAFE.x + SAFE.w - 60, ILL.cy + 240]], { color: C.dim, lw: 4, seed: 210 });
        napoleon(ctx, ILL.cx - 60, ILL.cy + 240, 0.55, t);
        G.text(ctx, 'tiny?', ILL.cx + 120, ILL.cy + 120, { size: 70, fam: 'Caveat', weight: 700, color: C.pink, align: 'center' });
        G.line(ctx, [[ILL.cx + 70, ILL.cy + 140], [ILL.cx - 20, ILL.cy + 200]], { color: C.pink, lw: 5, seed: 211 });
      },
      after(ctx, t, x) {
        const feet = ILL.cy + 240, s = 0.86, head = feet - 492 * s;
        G.line(ctx, [[SAFE.x + 30, feet], [SAFE.x + SAFE.w - 30, feet]], { color: C.dim, lw: 4, seed: 212 });
        ruler(ctx, ILL.cx - 260, feet - 560, feet, [{ y: head, text: '5’7”', color: C.yellow }, { y: feet - 300, text: '' }]);
        G.line(ctx, [[ILL.cx - 230, head], [ILL.cx - 40, head]], { color: C.yellow, lw: 4, seed: 213 });
        napoleon(ctx, ILL.cx - 100, feet, s, t);
        paper(ctx, ILL.cx + 255, ILL.cy + 85, 270, 300, 0.08, t, x.reveal + 1.6);
      },
    },
    m3: {
      before(ctx, t) {
        earthLimb(ctx, ILL.cx, ILL.cy + 90, t);
        // the wall drawn thick and obvious, as the myth imagines it
        G.line(ctx, WALL, { color: C.orange, lw: 18, seed: 220 });
        station(ctx, ILL.cx - 200, ILL.cy - 120, 0.85);
        G.text(ctx, 'I can see it!', ILL.cx + 170, ILL.cy - 20, { size: 60, fam: 'Caveat', weight: 700, color: C.chalk, align: 'center' });
        G.line(ctx, [[ILL.cx + 120, ILL.cy + 10], [ILL.cx + 60, ILL.cy + 110]], { color: C.chalk, lw: 4, seed: 222 });
      },
      after(ctx, t) {
        earthLimb(ctx, ILL.cx, ILL.cy + 90, t);
        station(ctx, ILL.cx - 200, ILL.cy - 120, 0.85);
        // the real wall: a hairline you cannot see from up there
        G.line(ctx, WALL, { color: 'rgba(245,162,93,0.5)', lw: 1.5, seed: 221 });
        for (let y = ILL.cy - 70, i = 0; y < ILL.cy + 80; y += 34, i++) G.line(ctx, [[ILL.cx - 200, y], [ILL.cx - 200, y + 17]], { color: C.chalk, lw: 4, seed: 230 + i });
        G.text(ctx, '400 km', ILL.cx - 175, ILL.cy + 20, { size: 54, fam: 'Bungee', weight: 400, color: C.yellow });
        G.ellipse(ctx, ILL.cx + 120, ILL.cy + 128, 70, 70, { stroke: C.chalk, lw: 6, seed: 240 });
        G.line(ctx, [[ILL.cx + 170, ILL.cy + 178], [ILL.cx + 220, ILL.cy + 228]], { color: C.chalk, lw: 12, seed: 241 });
        G.text(ctx, '?', ILL.cx + 120, ILL.cy + 146, { size: 60, fam: 'Bungee', weight: 400, color: C.pink, align: 'center' });
      },
    },
    m4: {
      before(ctx, t) { brain(ctx, ILL.cx, ILL.cy + 70, 1.0, t, false); },
      after(ctx, t, x) { brain(ctx, ILL.cx, ILL.cy + 70, 1.0, t, true, x.reveal); },
    },
    m5: {
      before(ctx, t) {
        cloud(ctx, ILL.cx, ILL.cy - 60, 0.95);
        const f = (Math.floor(t * 2) % 2) ? 1 : 0.55;
        bolt(ctx, [[ILL.cx - 10, ILL.cy + 10], [ILL.cx - 60, ILL.cy + 120], [ILL.cx + 20, ILL.cy + 130], [ILL.cx - 40, ILL.cy + 260]], f);
        G.text(ctx, 'only once?', ILL.cx, ILL.cy + 320, { size: 66, fam: 'Caveat', weight: 700, color: C.chalk, align: 'center' });
      },
      after(ctx, t, x) {
        const tx = ILL.cx - 150, base = ILL.cy + 280, k = 0.5, tip = [tx, base - 960 * k];
        cloud(ctx, tx + 20, ILL.cy - 110, 0.62);
        tower(ctx, tx, base, k);
        // a bolt on every beat, and a tally mark for each one
        let n = 0;
        for (const b of S.bolts) {
          if (t < b) continue;
          n++;
          const a = Math.exp(-(t - b) * 7);
          if (a > 0.04) bolt(ctx, [[tx - 10, ILL.cy - 80], [tx + 30, ILL.cy - 40], [tx - 14, ILL.cy - 10], tip], a, 12);
        }
        const gx0 = ILL.cx + 140, gy = ILL.cy + 120;
        for (let i = 0; i < n; i++) {
          if (i % 5 === 4) G.line(ctx, [[gx0 - 12, gy + 40], [gx0 + 100, gy - 20]], { color: C.yellow, lw: 6, seed: 260 + i });
          else G.line(ctx, [[gx0 + (i % 5) * 24, gy - 46], [gx0 + (i % 5) * 24, gy + 44]], { color: C.yellow, lw: 6, seed: 260 + i });
        }
        if (n) G.text(ctx, 'strikes!', gx0 + 40, gy + 110, { size: 48, fam: 'Patrick Hand', weight: 400, color: C.yellow, align: 'center' });
      },
    },
  };

  // ------------------------------------------------------------ the teacher
  function teacher(ctx, t, o) {
    Ch.person(ctx, Object.assign({ x: CX, y: 1490, pose: 'stand', s: 1.05, style: teacherStyle, eyes: 'normal', brows: 'neutral', mouth: 'flat' }, o));
  }

  // ------------------------------------------------------------ scenes
  function hook(ctx, t) {
    board(ctx);
    const h2 = S.h2, swap = h2.at - 0.12;
    if (t < swap + 0.2) {
      const a = 1 - on(t, swap, 0.2);
      ctx.save(); ctx.globalAlpha = a;
      scaled(ctx, CX, 420, pop(t, S.ev.open, 0.22, 2.2), -0.03, () => txt(ctx, 'YOUR TEACHER', 0, 0, { size: 92, fam: 'Bungee' }));
      scaled(ctx, CX, 640, pop(t, S.ev.open + 0.12, 0.24, 2.6), 0.04, () => txt(ctx, 'LIED TO YOU!', 0, 0, { size: 126, color: C.red }));
      ctx.restore();
    }
    if (t >= swap) {
      const five = h2.words.find((w) => /^five/i.test(w.w)), wrong = h2.words.find((w) => /^wrong/i.test(w.w));
      scaled(ctx, CX, 560, pop(t, five.t - 0.05, 0.22, 2.6), -0.05, () => txt(ctx, '5', 0, 0, { size: 300, fam: 'Bungee', color: C.yellow }));
      txt(ctx, 'THINGS SCHOOL GOT', CX, 680, { size: 64, fam: 'Bungee', alpha: on(t, five.t + 0.2, 0.2) });
      if (t >= wrong.t - 0.05) {
        scaled(ctx, CX, 830, pop(t, wrong.t - 0.05, 0.2, 2.4), 0.03, () => txt(ctx, 'WRONG', 0, 0, { size: 150, color: C.red }));
        const p = on(t, wrong.t + 0.15, 0.35);
        const pts = [];
        for (let i = 0; i <= 40 * p; i++) { const a = -2.6 + (i / 40) * Math.PI * 2.2; pts.push([CX + Math.cos(a) * 280, 790 + Math.sin(a) * 110]); }
        if (pts.length > 1) G.line(ctx, pts, { color: C.red, lw: 7, seed: 300 });
      }
    }
    const lied = S.ev.open + 0.12;
    teacher(ctx, t, { x: CX, y: 1240, s: 0.9, eyes: t > lied ? 'wide' : 'normal', brows: 'worried', mouth: t > lied ? 'o' : 'flat', sweat: t > lied ? 1 : 0, gesture: 'shrug' });
  }

  function myth(ctx, t, x) {
    board(ctx);
    header(ctx, t, x);
    const boxes = writeWords(ctx, x.q.words, t, { y: 470, size: 74 });
    // the drawing: the myth, then the truth wiped in over it
    const d = MYTH[x.id];
    if (t < x.reveal) d.before(ctx, t, x);
    else {
      const p = on(t, x.reveal, 0.35);
      if (p < 1) wipe(ctx, p, () => d.before(ctx, t, x), () => { ctx.fillStyle = 'rgba(0,0,0,0)'; d.after(ctx, t, x); }, { x0: SAFE.x - 40, x1: SAFE.x + SAFE.w + 40, y0: 520, y1: 1090 });
      else d.after(ctx, t, x);
    }
    // the stamp: a red line through the claim, and the stamp on top of it
    if (t >= x.stamp - 0.02) {
      const p = on(t, x.stamp - 0.02, 0.12);
      boxes.forEach((b) => G.line(ctx, [[b.x0 - 10, b.y], [lerp(b.x0 - 10, b.x1 + 10, p), b.y + 6]], { color: C.red, lw: 9, seed: 310 }));
      const yb = boxes.length ? boxes[boxes.length - 1].y : 470;
      stamp(ctx, t, x.stamp, x.label, CX + 170, yb + 92, x.label.length > 8 ? 76 : 96);
    }
    facts(ctx, t, x);
  }

  function cta(ctx, t) {
    board(ctx);
    const c = S.cta, words = c.words;
    const most = words.find((w) => /^most/i.test(w.w)) || words[3];
    txt(ctx, 'WHICH ONE', CX, 400, { size: 96, fam: 'Bungee', alpha: on(t, c.at - 0.05, 0.2) });
    txt(ctx, 'SURPRISED YOU', CX, 510, { size: 84, fam: 'Bungee', color: C.yellow, alpha: on(t, words[2].t - 0.05, 0.2) });
    scaled(ctx, CX, 640, pop(t, most.t - 0.05, 0.2, 2.6), 0.04, () => txt(ctx, 'MOST?', 0, 0, { size: 120, color: C.red }));
    // the five myths as tiny icons, one per beat
    const icons = [
      (k) => globe(ctx, 0, 0, 60 * k, t, false),
      (k) => napoleon(ctx, 0, 70 * k, 0.28 * k, t),
      (k) => { G.line(ctx, [[-60 * k, 10], [-30 * k, -10], [0, 6], [30 * k, -14], [60 * k, 4]], { color: C.orange, lw: 10, seed: 350 }); },
      (k) => brain(ctx, 0, 0, 0.22 * k, t, true, -10),
      (k) => bolt(ctx, [[10 * k, -60 * k], [-20 * k, 0], [12 * k, 4 * k], [-14 * k, 64 * k]], 1, 8),
    ];
    icons.forEach((fn, i) => {
      const k = pop(t, c.at + 0.1 + i * S.BEAT * 0.5, 0.2, 2.2);
      if (k <= 0) return;
      const x = SAFE.x + 90 + i * ((SAFE.w - 180) / 4);
      scaled(ctx, x, 790, k, 0, () => { G.ellipse(ctx, 0, 0, 76, 76, { stroke: C.dim, lw: 3, seed: 360 + i }); fn(1); });
      G.text(ctx, String(i + 1), x, 900, { size: 40, fam: 'Bungee', weight: 400, color: C.chalk, align: 'center', alpha: k > 0.5 ? 1 : 0 });
    });
    // subscribe: the button is pressed, then the bell rings
    const sub = words.find((w) => /^Subscribe/i.test(w.w));
    const bk = pop(t, sub.t - 0.1, 0.25, 2);
    if (bk > 0) {
      scaled(ctx, CX - 50, 1060, bk, 0, () => {
        UI.button(ctx, 0, 0, 520, 128, 'SUBSCRIBE', t, { tTap: S.ev.tap, done: 'SUBSCRIBED', bg: '#E8463C', doneBg: '#5B6770', size: 54 });
      });
      // the press: a chalk burst around the button
      if (t >= S.ev.tap && t < S.ev.tap + 0.5) {
        const u = (t - S.ev.tap) / 0.5;
        G.rays(ctx, CX - 50, 1060, { n: 16, r0: 300 + 120 * u, r1: 360 + 200 * u, color: C.yellow, lw: 6, alpha: 1 - u, spin: 0 });
      }
      const ring = t >= S.ev.bell ? Math.sin((t - S.ev.bell) * 30) * 0.5 * Math.exp(-(t - S.ev.bell) * 3) : 0;
      scaled(ctx, CX + 290, 1060, bk, ring, () => {
        G.poly(ctx, [[-40, 30], [40, 30], [30, -10], [20, -40], [0, -52], [-20, -40], [-30, -10]], { fill: C.yellow, stroke: C.chalk, lw: 4, seed: 370 });
        G.ellipse(ctx, 0, 40, 12, 12, { fill: C.yellow, stroke: C.chalk, lw: 3, seed: 371 });
      });
    }
  }

  // ------------------------------------------------------------ the film
  const scenes = [{ t0: 0, draw: hook }].concat(S.myths.map((x) => ({ t0: x.start, draw: (ctx, t) => myth(ctx, t, x) }))).concat([{ t0: S.S.cta[0], draw: cta }]);
  const WIPE = 0.32;
  Studio.film({
    draw(ctx, t) {
      // camera shake on the stamps and the opening slam
      let shake = 18 * Math.exp(-Math.max(0, t - S.ev.open) * 9) * (t >= S.ev.open ? 1 : 0);
      for (const x of S.myths) if (t >= x.stamp) shake = Math.max(shake, 22 * Math.exp(-(t - x.stamp) * 9));
      for (const b of S.bolts) if (t >= b) shake = Math.max(shake, 7 * Math.exp(-(t - b) * 10));
      ctx.save();
      ctx.translate(U.noise1(t * 40, 1) * shake, U.noise1(t * 40, 2) * shake);
      let k = 0;
      for (let i = 0; i < scenes.length; i++) if (t >= scenes[i].t0) k = i;
      const sc = scenes[k];
      if (k > 0 && t < sc.t0 + WIPE) wipe(ctx, on(t, sc.t0, WIPE), () => scenes[k - 1].draw(ctx, t), () => sc.draw(ctx, t), { x0: -40, x1: W + 40 });
      else sc.draw(ctx, t);
      ctx.restore();
      // flashes: the opening slam, each stamp, each bolt
      let flash = t >= S.ev.open ? 0.45 * Math.exp(-(t - S.ev.open) * 12) : 0;
      for (const x of S.myths) if (t >= x.stamp) flash = Math.max(flash, 0.5 * Math.exp(-(t - x.stamp) * 14));
      for (const b of S.bolts) if (t >= b) flash = Math.max(flash, 0.35 * Math.exp(-(t - b) * 12));
      if (t >= S.ev.tap) flash = Math.max(flash, 0.4 * Math.exp(-(t - S.ev.tap) * 14));
      if (flash > 0.01) { ctx.fillStyle = `rgba(255,252,240,${flash})`; ctx.fillRect(0, 0, W, H); }
      Subs.draw(ctx, t, S.subtitles, { style: 'pop', size: 66, highlight: '#F6D96B' });
    },
    post: { paper: 0.25, vignette: 0.3, grain: 0.05 },
    fadeOut: 0.6,
  });
})();
