// THE FILM: "The Midnight Riddles" (9:16). Every frame is a pure function of t, read from score.js.
(function () {
  const U = globalThis.U, G = globalThis.G, Ch = globalThis.Ch, S = globalThis.SCORE, Studio = globalThis.Studio, UI = globalThis.UI, Subs = globalThis.Subs;
  const { T, BEAT, ev, clock, RIDDLES } = S;
  const { clamp, lerp, ease, pulse } = U;
  const W = G.W, H = G.H;
  const BAR = BEAT * 4;
  const GROUND = 1490;
  const SC = 1.1; // character scale
  let VO = null, SUBS = [];

  // ---------- cast ----------
  const DETECTIVE = {
    skin: '#C98E66', hair: '#2B1E16', hairStyle: 'short', facialHair: 'stubble',
    outfit: 'suit', robe: '#A9814F', trim: '#6A2424', shoes: '#2A2320',
    headwear: 'fedora', headwearColor: '#3A332E',
  };
  const CURATOR = {
    skin: '#E9C3A0', hair: '#C9C4BC', hairStyle: 'short', facialHair: 'mustache', glasses: 'round',
    outfit: 'suit', robe: '#2F4A5E', trim: '#B23A3A', build: 'heavy', shoes: '#7A5230',
  };
  const GUARD = {
    skin: '#8D5A3B', hair: '#1E1612', hairStyle: 'bun', outfit: 'shirt', shirt: '#2C3E66', collar: '#2C3E66',
    bottoms: 'pants', pants: '#1F2A44', sleeves: 'long', headwear: 'cap', headwearColor: '#1F2A44', shoes: '#1A1A1A',
  };
  globalThis.CAST = { detective: DETECTIVE, curator: CURATOR, guard: GUARD };

  // a fedora for the detective (everything else falls through to the engine's headwear)
  const baseHeadwear = Ch.headwear;
  Ch.headwear = (ctx, st, seed = 1) => {
    if (st.headwear !== 'fedora') return baseHeadwear(ctx, st, seed);
    const c = st.headwearColor || '#3A332E';
    G.shape(ctx, [[-58, -46], [-56, -92], [-34, -116], [-8, -104], [8, -104], [34, -116], [56, -92], [58, -46]], { fill: c, lw: 4, seed: seed + 220, hatch: { color: 'rgba(0,0,0,0.25)', gap: 7 } });
    G.line(ctx, [[-57, -60], [0, -64], [57, -60]], { lw: 12, color: '#1E1A18', seed: seed + 221 });
    G.ellipse(ctx, 0, -46, 108, 17, { fill: G.tint(c, -0.15), lw: 4, seed: seed + 222 });
  };

  const talk = (who, t, fallback) => { if (!VO) return fallback; const m = Subs.mouth(VO, t, who); return m.talking ? m : fallback; };
  const detective = (ctx, t, o) => Ch.person(ctx, { pose: 'stand', s: SC, brows: 'determined', ...o, mouth: talk('detective', t, o.mouth || 'smirk'), style: DETECTIVE });
  const curator = (ctx, t, o) => Ch.person(ctx, { pose: 'stand', s: SC, ...o, mouth: talk('curator', t, o.mouth || 'flat'), style: CURATOR });
  const guard = (ctx, t, o) => Ch.person(ctx, { pose: 'stand', s: SC, ...o, mouth: talk('guard', t, o.mouth || 'flat'), style: GUARD });
  const dog = (ctx, o) => Ch.dog(ctx, { s: 0.9, color: '#C98A4B', pose: 'sit', ...o });

  // ---------- shared props ----------
  function stamp(ctx, text, cx, cy, t, t0, { size = 96, rot = -0.06, color = '#C8302C', bg = 'rgba(246,240,226,0.95)' } = {}) {
    if (t < t0) return;
    const u = clamp((t - t0) / 0.13);
    const sc = lerp(2.2, 1, ease.outQuad(u)) + 0.04 * U.springKick(t, t0 + 0.13, 4, 8);
    const tw = G.measure(ctx, text, size, 'Bungee', 400);
    const w = tw + size * 0.9, h = size * 1.55;
    ctx.save();
    ctx.globalAlpha *= clamp(u * 3);
    ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc);
    G.rrect(ctx, -w / 2, -h / 2, w, h, 18, { fill: bg, stroke: color, lw: 9, seed: Math.round(t0 * 10) });
    G.rrect(ctx, -w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 12, { stroke: color, lw: 3, seed: Math.round(t0 * 10) + 1 });
    G.text(ctx, text, 0, size * 0.36, { size, fam: 'Bungee', weight: 400, color, align: 'center' });
    ctx.restore();
  }

  function diamond(ctx, x, y, r, t, seed = 1) {
    const gl = ctx.createRadialGradient(x, y, 0, x, y, r * 3);
    gl.addColorStop(0, `rgba(190,235,255,${0.55 + 0.15 * Math.sin(t * 6)})`); gl.addColorStop(1, 'rgba(190,235,255,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); ctx.restore();
    G.poly(ctx, [[x - r, y - r * 0.3], [x - r * 0.55, y - r * 0.8], [x + r * 0.55, y - r * 0.8], [x + r, y - r * 0.3], [x, y + r]], { fill: '#BFE6FF', lw: 4, seed, step: 12 });
    G.line(ctx, [[x - r, y - r * 0.3], [x + r, y - r * 0.3]], { lw: 2.5, color: '#5C8FB0', seed: seed + 1 });
    G.line(ctx, [[x - r * 0.35, y - r * 0.3], [x, y + r], [x + r * 0.35, y - r * 0.3]], { lw: 2.5, color: '#5C8FB0', seed: seed + 2 });
    G.star(ctx, x + r * 0.5, y - r * 0.6, r * 0.22, { fill: '#FFFFFF', seed: seed + 3, rot: t * 2 });
  }

  function note(ctx, x, y, label, t, t0, rot = 0.08) {
    if (t < t0) return;
    const p = ease.outBack(clamp((t - t0) / 0.25), 3);
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(p, p);
    const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, 130);
    gl.addColorStop(0, 'rgba(255,230,150,0.5)'); gl.addColorStop(1, 'rgba(255,230,150,0)');
    ctx.fillStyle = gl; ctx.fillRect(-130, -130, 260, 260);
    G.tornPaper(ctx, -58, -44, 116, 88, { seed: 5, fill: '#F6EBD0' });
    G.text(ctx, label, 0, 20, { size: 54, fam: 'Bungee', weight: 400, color: '#C8302C', align: 'center' });
    ctx.restore();
  }

  function rain(ctx, t, alpha = 0.35) {
    ctx.save(); ctx.strokeStyle = `rgba(190,205,240,${alpha})`; ctx.lineWidth = 2; ctx.beginPath();
    for (let i = 0; i < 160; i++) {
      const x0 = U.hash(i, 1) * (W + 300) - 50, sp = 1500 + U.hash(i, 2) * 600;
      const y = ((U.hash(i, 3) * H + t * sp) % (H + 80)) - 40, x = x0 - (y * 0.15);
      ctx.moveTo(x, y); ctx.lineTo(x - 9, y + 50);
    }
    ctx.stroke(); ctx.restore();
  }
  function nightSky(ctx, top = '#0E1230', bot = '#2A2A55') {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top); g.addColorStop(1, bot);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function spotlight(ctx, cx, cy, r, color = 'rgba(255,236,190,0.5)') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color); g.addColorStop(1, 'rgba(255,236,190,0)');
    ctx.fillStyle = g; ctx.fillRect(cx - r, cy - r, r * 2, r * 2); ctx.restore();
  }
  function darkness(ctx, cx, cy, r0, r1, a = 0.75) {
    const g = ctx.createRadialGradient(cx, cy, r0, cx, cy, r1);
    g.addColorStop(0, 'rgba(6,6,16,0)'); g.addColorStop(1, `rgba(6,6,16,${a})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  function mud(ctx, x, y, seed = 1) {
    for (let i = 0; i < 6; i++) G.ellipse(ctx, x + (U.hash(seed, i) - 0.5) * 190, y + U.hash(seed, i, 2) * 20, 11 + U.hash(seed, i, 3) * 16, 5 + U.hash(seed, i, 4) * 5, { fill: '#6B4A2B', lw: 2, seed: seed + i });
  }
  function floor(ctx, color = '#5A3A28', seed = 41) {
    G.poly(ctx, [[-40, GROUND], [W + 40, GROUND], [W + 40, H + 40], [-40, H + 40]], { fill: color, lw: 5, seed, hatch: { color: 'rgba(0,0,0,0.22)', gap: 10, angle: 0.1 } });
  }
  function hallBackdrop(ctx, wall = '#3B1E2A', frames = true) {
    const g = ctx.createLinearGradient(0, 0, 0, GROUND);
    g.addColorStop(0, G.tint(wall, -0.5)); g.addColorStop(1, wall);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, GROUND);
    if (frames) for (const [x, w, c] of [[70, 200, '#3D7A74'], [810, 200, '#7A4E8A']]) {
      G.rrect(ctx, x, 560, w, 150, 6, { fill: '#B8913E', lw: 4, seed: x });
      G.rrect(ctx, x + 16, 576, w - 32, 118, 4, { fill: c, lw: 3, seed: x + 1, hatch: { color: 'rgba(0,0,0,0.25)', gap: 8 } });
    }
    floor(ctx);
  }
  function deskBg(ctx, seed = 3) {
    ctx.fillStyle = '#2B1A12'; ctx.fillRect(0, 0, W, H);
    G.hatch(ctx, [0, 0, W, H], { color: 'rgba(0,0,0,0.25)', gap: 14, angle: 0.08, seed });
    spotlight(ctx, 540, 700, 1000, 'rgba(255,214,150,0.3)');
  }
  function tag(ctx, text, t, t0, t1) { G.caption(ctx, { t: t0, end: t1, text, x: 70, y: 260, rot: -0.03, size: 50 }, t); }

  // ---------- scene 1: the city, rain, lightning, the title ----------
  function intro(ctx, t) {
    nightSky(ctx);
    G.ellipse(ctx, 830, 330, 64, 64, { fill: '#F3E7C4', lw: 4, seed: 2 });
    for (let i = 0; i < 9; i++) {
      const x = i * 128 - 30, w = 110 + U.hash(i, 5) * 30, h = 380 + U.hash(i, 6) * 380;
      G.rrect(ctx, x, GROUND - h, w, h + 200, 3, { fill: '#171A33', lw: 3, seed: 60 + i });
      for (let k = 0; k < 14; k++) if (U.hash(i, k, 7) > 0.7) { ctx.fillStyle = 'rgba(255,214,120,0.75)'; ctx.fillRect(x + 14 + (k % 3) * 32, GROUND - h + 30 + Math.floor(k / 3) * 62, 15, 24); }
    }
    const mx = W / 2, top = 1160;
    G.poly(ctx, [[mx - 380, top], [mx, top - 150], [mx + 380, top]], { fill: '#CFC6B4', lw: 5, seed: 70, hatch: { color: 'rgba(0,0,0,0.18)', gap: 8 } });
    G.rrect(ctx, mx - 360, top, 720, 54, 2, { fill: '#BDB3A0', lw: 4, seed: 71 });
    G.text(ctx, 'CITY MUSEUM', mx, top + 41, { size: 36, fam: 'Bungee', weight: 400, color: '#3A332E', align: 'center' });
    for (let k = 0; k < 5; k++) G.rrect(ctx, mx - 320 + k * 150, top + 54, 46, GROUND - top - 54, 4, { fill: '#D9D1C0', lw: 4, seed: 72 + k, hatch: { color: 'rgba(0,0,0,0.14)', gap: 7, angle: 1.4 } });
    G.rrect(ctx, mx - 60, GROUND - 170, 120, 170, 6, { fill: '#2A1A14', lw: 4, seed: 80 });
    const ph = Math.floor(Math.max(0, t - ev.thunder) / (BEAT / 2)) % 2;
    G.ellipse(ctx, mx + 140, GROUND - 12, 18, 12, { fill: ph ? '#E23B3B' : '#3B6BE2', lw: 3, seed: 81 });
    spotlight(ctx, mx + 140, GROUND - 12, 240, ph ? 'rgba(226,59,59,0.38)' : 'rgba(59,107,226,0.38)');
    floor(ctx, '#1E2030', 82);
    rain(ctx, t);
    const a = t - ev.thunder;
    if (a >= 0 && a < 0.35) G.line(ctx, [[760, 0], [700, 160], [760, 180], [660, 380], [720, 400], [620, 620]], { color: '#FFFBE8', lw: 9, seed: 90, step: 10 });
    const [w1, w2, w3] = ev.title, dark = 'rgba(20,18,40,0.92)';
    stamp(ctx, w1.w, W / 2, 360, t, w1.t, { size: 54, rot: -0.03, color: '#F2B84B', bg: dark });
    stamp(ctx, w2.w, W / 2, 510, t, w2.t, { size: 104, rot: -0.05, color: '#F2B84B', bg: dark });
    stamp(ctx, w3.w, W / 2, 690, t, w3.t, { size: 104, rot: 0.04, color: '#E8534A', bg: dark });
    if (S.PART === 1) stamp(ctx, 'PART 1', W / 2, 830, t, T(2, 3), { size: 50, rot: -0.03, color: '#F6EBD6', bg: dark });
  }

  // ---------- scene 2: the crime ----------
  function crime(ctx, t) {
    hallBackdrop(ctx);
    const px = 540, top = 1220;
    spotlight(ctx, px, 1150, 520);
    G.rrect(ctx, px - 95, top, 190, GROUND - top, 6, { fill: '#D9D1C0', lw: 5, seed: 100, hatch: { color: 'rgba(0,0,0,0.14)', gap: 7 } });
    G.rrect(ctx, px - 115, top - 26, 230, 30, 4, { fill: '#C6BBA6', lw: 4, seed: 101 });
    G.ellipse(ctx, px, top - 34, 62, 14, { fill: '#7A1F2E', lw: 4, seed: 102 });
    ctx.save(); ctx.globalAlpha = 0.55;
    G.poly(ctx, [[px - 105, top - 26], [px - 105, top - 170], [px - 50, top - 200], [px - 80, top - 110], [px - 35, top - 26]], { fill: '#CFE7F2', lw: 3, seed: 103 });
    G.poly(ctx, [[px + 105, top - 26], [px + 105, top - 190], [px + 60, top - 120], [px + 80, top - 80], [px + 35, top - 26]], { fill: '#CFE7F2', lw: 3, seed: 104 });
    ctx.restore();
    for (let i = 0; i < 6; i++) G.poly(ctx, [[px - 200 + i * 80, GROUND + 24 + (i % 3) * 14], [px - 180 + i * 80, GROUND + 10], [px - 166 + i * 80, GROUND + 34]], { fill: '#CFE7F2', lw: 2, seed: 110 + i, step: 10 });
    note(ctx, px, top - 90, '#1', t, ev.note);

    mud(ctx, 840, GROUND + 8, 3);
    const panic = Math.sin(t * 18) * 4;
    curator(ctx, t, { x: 840 + panic, y: GROUND, eyes: 'wide', brows: 'worried', mouth: 'open', gesture: 'shrug', sweat: 1 });

    const stopAt = T(4), x1 = 240;
    let d;
    if (t < stopAt) { const w = Ch.walk(t, { x0: x1 - 330 * (stopAt - ev.crime), speed: 330, t0: ev.crime, stride: 300, s: SC }); d = { x: w.x, walk: w.walk, pose: 'walk' }; }
    else d = { x: x1 };
    const found = t >= ev.note;
    dog(ctx, { x: Math.max(-200, d.x - 150), y: GROUND + 40, t, happy: found ? 0.2 : 0.7, look: 0.6 });
    detective(ctx, t, { ...d, y: GROUND, eyes: found ? 'wide' : 'normal', look: found ? 0.9 : 0.4, gesture: found ? 'point' : null, mouth: found ? 'o' : 'smirk' });
    tag(ctx, 'City Museum, 12:04 AM', t, ev.crime + 0.15, T(5, 2));
  }

  // ---------- scene 3: the suspects (a police lineup) ----------
  function suspects(ctx, t, mode = 'lineup') {
    ctx.fillStyle = '#4A5568'; ctx.fillRect(0, 0, W, GROUND);
    for (let k = 0; k <= 8; k++) {
      const y = GROUND - k * 80;
      G.line(ctx, [[0, y], [W, y]], { lw: k % 2 ? 2 : 4, color: 'rgba(240,240,250,0.45)', seed: 300 + k });
      if (k % 2 === 0 && k) G.decor(() => G.text(ctx, `${4 + k / 2}'`, 20, y - 10, { size: 34, fam: 'Bungee', weight: 400, color: 'rgba(240,240,250,0.6)' }));
    }
    floor(ctx, '#2E3440', 301);
    spotlight(ctx, 300, 1100, 460, 'rgba(255,240,210,0.28)');
    spotlight(ctx, 780, 1100, 460, 'rgba(255,240,210,0.28)');
    if (mode === 'cliff') G.text(ctx, '?', 540, 1240, { size: 220, fam: 'Bungee', weight: 400, color: '#E8534A', align: 'center', alpha: 0.85 + 0.15 * Math.sin(t * 5) });
    mud(ctx, 300, GROUND + 8, 4);
    curator(ctx, t, { x: 300, y: GROUND, eyes: 'normal', brows: 'worried', mouth: 'flat', gesture: 'akimbo', look: 0.5 });
    const rosaTalk = mode === 'lineup' && VO && Subs.mouth(VO, t, 'guard').talking;
    guard(ctx, t, { x: 780, y: GROUND, eyes: rosaTalk ? 'wide' : 'normal', brows: 'worried', gesture: rosaTalk ? 'shrug' : null, look: -0.3 });
    const plate = (x, name, role, t0) => {
      if (t < t0) return;
      const p = ease.outBack(clamp((t - t0) / 0.2), 2.5);
      ctx.save(); ctx.translate(x, 850); ctx.scale(p, p); ctx.rotate(x < 540 ? -0.03 : 0.03);
      G.rrect(ctx, -170, -60, 340, 120, 10, { fill: '#F4EAD2', lw: 5, seed: x });
      G.text(ctx, name, 0, -8, { size: 44, fam: 'Bungee', weight: 400, color: '#2A2320', align: 'center' });
      G.text(ctx, role, 0, 40, { size: 36, fam: 'Patrick Hand', weight: 400, color: '#7A1F2E', align: 'center' });
      ctx.restore();
    };
    if (mode === 'lineup') {
      plate(300, 'MR. PRYCE', 'the curator', ev.sus1);
      plate(780, 'ROSA', 'the night guard', ev.sus2);
      stamp(ctx, 'SUSPECTS', W / 2, 360, t, ev.suspects, { size: 84, rot: -0.04 });
    } else if (mode === 'cliff') {
      plate(300, 'PRYCE?', 'the curator', ev.cliff);
      plate(780, 'ROSA?', 'the night guard', ev.cliff);
      stamp(ctx, 'WHO DID IT?', W / 2, 440, t, ev.cliff, { size: 84, rot: -0.04 });
      G.caption(ctx, { t: ev.cliff + 0.3, end: 999, text: 'Answer riddle #3 in the comments!', x: 70, y: 232, rot: -0.02, size: 46 }, t);
      stamp(ctx, 'FOLLOW FOR PART 2', W / 2, 1410, t, ev.follow, { size: 56, rot: 0.05, color: '#F2B84B', bg: 'rgba(20,18,40,0.94)' });
    } else {
      plate(300, 'MR. PRYCE', 'the curator', ev.recap);
      plate(780, 'ROSA', 'the night guard', ev.recap);
      stamp(ctx, 'PART 2', W / 2, 400, t, ev.recap, { size: 96, rot: -0.04, color: '#F2B84B', bg: 'rgba(20,18,40,0.94)' });
      G.caption(ctx, { t: ev.recap + 0.2, end: RIDDLES[2].card - 0.3, text: 'Previously...', x: 70, y: 232, rot: -0.03, size: 50 }, t);
    }
  }

  // ---------- the riddle card: lines appear as the thief whispers them ----------
  function card(ctx, t, r) {
    deskBg(ctx, 3 + r.n);
    const a = t - r.card;
    const slam = lerp(1.2, 1, ease.outQuad(clamp(a / 0.12)));
    const shake = 10 * Math.exp(-a * 9);
    const cw = 960, ch = 860;
    ctx.save();
    ctx.translate(540 + U.noise1(t * 40, 1) * shake, 660 + U.noise1(t * 40, 2) * shake);
    ctx.rotate(-0.02 + 0.012 * r.n); ctx.scale(slam, slam);
    G.tornPaper(ctx, -cw / 2, -ch / 2, cw, ch, { seed: 20 + r.n, fill: '#F4EAD2' });
    G.tape(ctx, -cw / 2 + 40, -ch / 2 + 6, 110, 34, -0.5, r.n);
    G.tape(ctx, cw / 2 - 40, -ch / 2 + 6, 110, 34, 0.5, r.n + 3);
    G.text(ctx, `RIDDLE #${r.n}`, -cw / 2 + 60, -ch / 2 + 110, { size: 62, fam: 'Bungee', weight: 400, color: '#C8302C' });
    const lh = 140, y0 = -ch / 2 + 260 + (4 - r.lines.length) * lh / 2;
    r.lines.forEach(([ln, at], i) => {
      const u = clamp((t - at) / 0.35);
      if (u <= 0) return;
      const last = i === r.lines.length - 1;
      G.text(ctx, ln, -cw / 2 + 60, y0 + i * lh + 18 * (1 - ease.outCubic(u)), { size: last ? 88 : 74, color: last ? '#7A1F2E' : '#2A2320', alpha: u });
    });
    G.text(ctx, '- the Midnight Thief', cw / 2 - 50, ch / 2 - 45, { size: 42, fam: 'Patrick Hand', weight: 400, color: '#6A5E52', align: 'right' });
    ctx.restore();

    // the stopwatch
    const cx = 300, cy = 1300, R = 118;
    const beatK = Math.floor((t - r.card) / BEAT);
    const thump = beatK >= 1 ? pulse(t, r.card + beatK * BEAT, 9) : 0;
    G.ellipse(ctx, cx, cy, R + 30, R + 30, { fill: '#F4EAD2', lw: 6, seed: 30 });
    G.rrect(ctx, cx - 24, cy - R - 68, 48, 40, 8, { fill: '#B8913E', lw: 4, seed: 31 });
    UI.ring(ctx, cx, cy, R, 1 - clamp((t - r.card) / (r.reveal - r.card)), { color: '#C8302C', track: 'rgba(0,0,0,0.12)', lw: 22 });
    const cur = [...r.count].reverse().find((c) => c.t <= t + 1e-6);
    if (cur) {
      const p = ease.outBack(clamp((t - cur.t) / 0.18), 3) * (1 + 0.08 * thump);
      ctx.save(); ctx.translate(cx, cy + 4); ctx.scale(p, p);
      G.text(ctx, String(cur.k), 0, 44, { size: 120, fam: 'Bungee', weight: 400, color: cur.k <= 2 ? '#C8302C' : '#2A2320', align: 'center' });
      ctx.restore();
    } else {
      const ang = -Math.PI / 2 + beatK * (Math.PI / 6);
      G.line(ctx, [[cx, cy], [cx + Math.cos(ang) * (R - 34), cy + Math.sin(ang) * (R - 34)]], { lw: 7, color: '#2A2320', seed: 32 });
      G.ellipse(ctx, cx, cy, 10, 10, { fill: '#2A2320', lw: 2, seed: 33 });
    }
    const ask = clamp((t - r.count[0].t + BEAT) / 0.3);
    G.text(ctx, 'Can you', 760, 1240, { size: 64, color: '#F6EBD6', align: 'center', alpha: 0.35 + 0.65 * ask });
    G.text(ctx, 'solve it?', 760, 1310, { size: 64, color: '#F6EBD6', align: 'center', alpha: 0.35 + 0.65 * ask });
    detective(ctx, t, { x: 780, y: 1760, s: 0.8, gesture: 'think', eyes: 'normal', look: -0.5, lookY: -0.6, mouth: 'flat', shadow: false });
  }

  // ---------- reveal 1: the guard's computer ----------
  function office(ctx, t, r) {
    hallBackdrop(ctx, '#1F3340', false);
    spotlight(ctx, 440, 1080, 560, 'rgba(120,255,170,0.22)');
    G.rrect(ctx, 60, 1350, 960, 50, 6, { fill: '#6E4A30', lw: 5, seed: 120 });
    G.rrect(ctx, 100, 1400, 36, GROUND - 1400, 4, { fill: '#5A3A28', lw: 4, seed: 121 });
    G.rrect(ctx, 944, 1400, 36, GROUND - 1400, 4, { fill: '#5A3A28', lw: 4, seed: 122 });
    G.rrect(ctx, 420, 1250, 40, 70, 4, { fill: '#3A3A44', lw: 4, seed: 123 });
    G.rrect(ctx, 130, 930, 620, 330, 16, { fill: '#2A2A33', lw: 5, seed: 124 });
    G.rrect(ctx, 154, 954, 572, 282, 8, { fill: '#0E2A1C', lw: 3, seed: 125 });
    const lines = ['> HELLO, DETECTIVE.', '> NEXT CLUE...', '> LOOK DOWN.'];
    const typed = Math.floor(clamp((t - r.reveal - 0.3) / (BAR * 1.4)) * 48);
    let left = typed;
    lines.forEach((ln, i) => {
      const s = ln.slice(0, Math.max(0, left)); left -= ln.length;
      if (s) G.text(ctx, s, 180, 1020 + i * 70, { size: 42, fam: 'ui-monospace, Menlo, monospace', weight: 700, color: '#7CFFB0', boil: 0 });
    });
    G.rrect(ctx, 220, 1310, 440, 44, 8, { fill: '#D8D4CC', lw: 4, seed: 126 });
    for (let k = 0; k < 2; k++) for (let j = 0; j < 12; j++) { ctx.fillStyle = '#9A958C'; ctx.fillRect(236 + j * 35, 1318 + k * 16, 28, 11); }
    G.text(ctx, 'ROSA - NIGHT DESK', 440, 1385, { size: 30, fam: 'Bungee', weight: 400, color: '#F2D9A0', align: 'center' });
    note(ctx, 560, 1300, '#2', t, T(17, 3), -0.12);
    detective(ctx, t, { x: 880, y: GROUND, sx: -1, gesture: 'point', eyes: 'normal', look: -0.6, mouth: 'smirk' });
    stamp(ctx, r.answer, W / 2, 380, t, r.reveal, { size: 84 });
  }

  // ---------- reveal 2: the footprints ----------
  function corridor(ctx, t, r) {
    hallBackdrop(ctx, '#1C1E34', false);
    G.rrect(ctx, 620, 800, 360, 480, 10, { fill: '#5A4630', lw: 6, seed: 130 });
    ctx.save(); ctx.beginPath(); ctx.rect(642, 822, 316, 436); ctx.clip();
    nightSky(ctx, '#151A44', '#3A3466');
    G.ellipse(ctx, 900, 880, 30, 30, { fill: '#F3E7C4', lw: 3, seed: 131 });
    G.rrect(ctx, 740, 960, 110, 400, 4, { fill: '#26223A', lw: 4, seed: 132 });
    G.poly(ctx, [[730, 962], [795, 880], [860, 962]], { fill: '#26223A', lw: 4, seed: 133 });
    G.ellipse(ctx, 795, 1020, 36, 36, { fill: '#F6EBC8', lw: 3, seed: 134 });
    ctx.restore();
    G.line(ctx, [[800, 822], [800, 1258]], { lw: 6, color: '#5A4630', seed: 135 });
    G.line(ctx, [[642, 1040], [958, 1040]], { lw: 6, color: '#5A4630', seed: 136 });
    G.rrect(ctx, 600, 1270, 400, 26, 4, { fill: '#6E5638', lw: 4, seed: 137 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bg = ctx.createLinearGradient(260, 0, 1080, 0);
    bg.addColorStop(0, 'rgba(255,240,190,0.42)'); bg.addColorStop(1, 'rgba(255,240,190,0.06)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(330, 1250); ctx.lineTo(1100, 1480); ctx.lineTo(1100, 1700); ctx.lineTo(330, 1280); ctx.fill();
    ctx.restore();
    for (const f of S.footprints) {
      if (t < f.t) continue;
      const p = ease.outBack(clamp((t - f.t) / 0.15), 3);
      const x = 380 + f.i * 100, y = f.i % 2 ? 1590 : 1545;
      ctx.save(); ctx.translate(x, y); ctx.scale(p, p); ctx.rotate(0.12);
      G.ellipse(ctx, 0, 0, 36, 15, { fill: '#7A5230', lw: 3, seed: 140 + f.i });
      G.ellipse(ctx, -50, 0, 16, 13, { fill: '#7A5230', lw: 3, seed: 150 + f.i });
      ctx.restore();
    }
    note(ctx, 800, 1240, '#3', t, T(23, 3), 0.1);
    dog(ctx, { x: 120, y: GROUND + 60, t, happy: 0.4, look: 1 });
    detective(ctx, t, { x: 220, y: GROUND, gesture: 'point', eyes: 'normal', look: 1, mouth: 'smirk' });
    darkness(ctx, 540, 1250, 300, 1200, 0.55);
    stamp(ctx, r.answer, W / 2, 380, t, r.reveal, { size: 84 });
  }

  // ---------- reveal 3: the clock tower ----------
  function clockFace(ctx, cx, cy, R, minutes, { numerals = true, seed = 160 } = {}) {
    const gl = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, R * 1.6);
    gl.addColorStop(0, 'rgba(255,236,170,0.45)'); gl.addColorStop(1, 'rgba(255,236,170,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = gl; ctx.fillRect(cx - R * 1.6, cy - R * 1.6, R * 3.2, R * 3.2); ctx.restore();
    G.ellipse(ctx, cx, cy, R * 1.08, R * 1.08, { fill: '#B8913E', lw: 6, seed });
    G.ellipse(ctx, cx, cy, R, R, { fill: '#F6EBC8', lw: 5, seed: seed + 1 });
    const ROMAN = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    for (let k = 0; k < 12; k++) {
      const a = -Math.PI / 2 + (k / 12) * Math.PI * 2;
      if (numerals) G.decor(() => G.text(ctx, ROMAN[k], cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8 + R * 0.05, { size: R * 0.14, fam: 'Patrick Hand', weight: 400, color: '#2A2320', align: 'center' }));
      else G.line(ctx, [[cx + Math.cos(a) * R * 0.78, cy + Math.sin(a) * R * 0.78], [cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92]], { lw: 4, seed: seed + 10 + k });
    }
    const hourA = -Math.PI / 2 + ((11 + minutes / 60) / 12) * Math.PI * 2, minA = -Math.PI / 2 + (minutes / 60) * Math.PI * 2;
    G.line(ctx, [[cx, cy], [cx + Math.cos(hourA) * R * 0.5, cy + Math.sin(hourA) * R * 0.5]], { lw: R * 0.06, color: '#2A2320', seed: seed + 30 });
    G.line(ctx, [[cx, cy], [cx + Math.cos(minA) * R * 0.75, cy + Math.sin(minA) * R * 0.75]], { lw: R * 0.035, color: '#2A2320', seed: seed + 31 });
    G.ellipse(ctx, cx, cy, R * 0.05, R * 0.05, { fill: '#2A2320', lw: 2, seed: seed + 32 });
  }
  const silhouette = (ctx, t, o) => { ctx.save(); ctx.filter = 'brightness(0)'; Ch.person(ctx, { pose: 'stand', shadow: false, ...o, style: CURATOR }); ctx.restore(); };

  function tower(ctx, t, r) {
    nightSky(ctx, '#0C0F2A', '#2E2A5C');
    G.ellipse(ctx, 200, 760, 56, 56, { fill: '#F3E7C4', lw: 4, seed: 170 });
    G.rrect(ctx, 330, 820, 420, 1200, 6, { fill: '#2A2540', lw: 5, seed: 171, hatch: { color: 'rgba(0,0,0,0.25)', gap: 9 } });
    G.poly(ctx, [[300, 830], [540, 640], [780, 830]], { fill: '#1F1B33', lw: 5, seed: 172 });
    clockFace(ctx, 540, 1010, 160, 58, { numerals: false });
    G.rrect(ctx, 310, 1210, 460, 24, 4, { fill: '#3A3456', lw: 4, seed: 173 });
    silhouette(ctx, t, { x: 640, y: 1212, s: 0.36, gesture: 'akimbo' });
    G.poly(ctx, [[-40, 1640], [W + 40, 1640], [W + 40, H + 40], [-40, H + 40]], { fill: '#141628', lw: 4, seed: 174 });
    rain(ctx, t, 0.2);
    stamp(ctx, r.answer, W / 2, 1400, t, r.reveal, { size: 88, rot: -0.07 });
  }

  function midnight(ctx, t) {
    const tf = Math.min(t, ev.breath); // the world freezes on the held breath
    nightSky(ctx, '#0C0F2A', '#24204A');
    clockFace(ctx, 540, 1000, 420, 59 + clamp((tf - ev.bong10) / (ev.breath - ev.bong10)) * 0.8);
    silhouette(ctx, tf, { x: 840, y: 1780, s: 1.2, gesture: 'akimbo' });
    for (const [k, tb] of [[10, ev.bong10], [11, ev.bong11]]) {
      if (tf < tb) continue;
      const age = tf - tb, p = ease.outBack(clamp(age / 0.18), 3);
      ctx.save(); ctx.translate(k === 10 ? 330 : 750, 420); ctx.scale(p, p);
      G.text(ctx, String(k), 0, 0, { size: 140, fam: 'Bungee', weight: 400, color: k === 11 ? '#F2B84B' : '#CFC6B4', align: 'center' });
      ctx.restore();
      if (age < 0.6) { ctx.save(); ctx.strokeStyle = `rgba(255,236,170,${0.6 * (1 - age / 0.6)})`; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(540, 1000, 440 + age * 500, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    }
    if (t >= ev.breath) { ctx.fillStyle = 'rgba(6,6,16,0.5)'; ctx.fillRect(0, 0, W, H); }
  }

  // ---------- the unmask ----------
  function unmask(ctx, t) {
    hallBackdrop(ctx);
    const k8 = Math.floor((t - ev.unmask) / (BEAT / 2));
    spotlight(ctx, 760, 1100, 640, 'rgba(255,240,200,0.55)');
    G.rays(ctx, 760, 1100, { n: 26, r0: 560, r1: 1600, color: 'rgba(242,184,75,0.35)', lw: 6, spin: (t - ev.unmask) * 0.2, seed: 7 });
    mud(ctx, 760, GROUND + 8, 9);
    const caught = t >= T(33, 0) && t < T(33, 2);
    curator(ctx, t, { x: 760 + Math.sin(t * 22) * 3, y: GROUND, eyes: 'wide', brows: 'worried', mouth: caught ? 'open' : 'o', sweat: 1, blush: 0.4, gesture: 'pointUp' });
    diamond(ctx, 760 + 118 * SC, GROUND - (150 + 172 + 175) * SC - 36, 36, t, 11);
    dog(ctx, { x: 470, y: GROUND + 50, t, happy: 1, look: 1, bark: t >= ev.bark && t < ev.bark + 0.6 ? 1 : 0 });
    detective(ctx, t, { x: 220, y: GROUND, gesture: 'point', eyes: 'normal', look: 1, mouth: 'smirk', brows: 'determined' });
    ctx.save(); ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = k8 % 2 ? 'rgba(255,175,175,0.92)' : 'rgba(175,195,255,0.92)'; ctx.fillRect(0, 0, W, H);
    ctx.restore();
    stamp(ctx, 'THE CURATOR!', W / 2, 380, t, ev.unmask, { size: 80 });
  }

  // ---------- case closed ----------
  function outro(ctx, t) {
    deskBg(ctx, 9);
    ctx.save(); ctx.translate(540, 620); ctx.rotate(-0.04);
    G.rrect(ctx, -440, -300, 280, 60, 10, { fill: '#D9B56A', lw: 5, seed: 180 });
    G.rrect(ctx, -440, -260, 880, 520, 12, { fill: '#E3C37A', lw: 5, seed: 181, hatch: { color: 'rgba(120,80,20,0.15)', gap: 9 } });
    G.text(ctx, 'CASE FILE #0012', -390, -180, { size: 50, fam: 'Bungee', weight: 400, color: '#5A3A18' });
    G.text(ctx, 'The Moonstone Heist', -390, -100, { size: 60, color: '#3A2A18' });
    diamond(ctx, 300, 170, 54, t, 21);
    ctx.restore();
    stamp(ctx, 'CASE CLOSED', 520, 700, t, ev.closed, { size: 96, rot: -0.12 });
    dog(ctx, { x: 560, y: GROUND + 40, t, happy: 1, look: 0.4 });
    detective(ctx, t, { x: 840, y: GROUND, gesture: 'thumbsUp', eyes: 'happy', mouth: 'smile', look: -0.3 });
    const a = clamp((t - T(38, 2)) / 0.5);
    if (a > 0) G.text(ctx, S.PART === 2 ? 'Did you guess right?' : 'Comment your answers!', 330, 1200, { size: 54, color: '#F6EBD6', align: 'center', alpha: a });
  }

  // ---------- the cut list ----------
  function scene(t) {
    if (S.PART === 1 && t >= ev.cliff) return (ctx, tt) => suspects(ctx, tt, 'cliff');
    if (S.PART === 2 && t < RIDDLES[2].card) return (ctx, tt) => suspects(ctx, tt, 'recap');
    if (t < ev.crime) return intro;
    if (t < ev.suspects) return crime;
    if (t < RIDDLES[0].card) return suspects;
    for (const r of RIDDLES) {
      if (t >= r.card && t < r.reveal) return (ctx, tt) => card(ctx, tt, r);
      const end = r.n === 3 ? ev.midnight : RIDDLES[r.n].card;
      if (t >= r.reveal && t < end) return (ctx, tt) => [office, corridor, tower][r.n - 1](ctx, tt, r);
    }
    if (t < ev.unmask) return midnight;
    if (t < ev.closed) return unmask;
    return outro;
  }
  // where the subtitles sit in each scene (the baseline of their last line)
  function subY(t) {
    if (S.PART === 1 && t >= ev.cliff) return 690;
    if (S.PART === 2 && t < RIDDLES[2].card) return 720;
    if (t < ev.crime) return 920;
    if (t < ev.suspects) return 880;
    if (t < RIDDLES[0].card) return 720;
    if (t >= RIDDLES[2].reveal && t < ev.midnight) return 560;
    if (t >= ev.closed) return 330;
    return 780;
  }
  const inCard = (t) => RIDDLES.some((r) => t >= r.card && t < r.reveal);

  const FLASHES = [ev.thunder, ...RIDDLES.map((r) => r.reveal), ev.unmask];
  Studio.film({
    async init() {
      VO = await Studio.loadJSON('out/voice.json');
      SUBS = VO ? Subs.fromVoice(VO, { maxWords: 5 }).filter((s) => !(VO.lines.find((l) => s.t >= l.t - 0.01 && s.t <= l.end) || {}).who?.startsWith('thief')) : [];
    },
    draw(ctx, t) {
      if (t < 0.25) return;
      scene(t)(ctx, t);
      if (!inCard(t)) Subs.draw(ctx, t, SUBS, { style: 'pop', size: 60, y: subY(t), maxW: 860 });
      for (const f of FLASHES) {
        const k = t >= f ? Math.exp(-(t - f) * (f === ev.thunder ? 7 : 12)) * (f === ev.thunder ? 0.9 : 0.7) : 0;
        if (k > 0.01) { ctx.fillStyle = `rgba(255,250,235,${k})`; ctx.fillRect(0, 0, W, H); }
      }
    },
    post: { paper: 0.45, vignette: 0.45, grain: 0.07 },
  });
})();
