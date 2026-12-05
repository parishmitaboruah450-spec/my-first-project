// THE FILM — draws frame t. Pure function of t: no state, no Math.random().
(function () {
  const U = globalThis.U, G = globalThis.G, S = globalThis.SCORE, Studio = globalThis.Studio, Subs = globalThis.Subs;
  const { ev, clock, BEAT } = S;

  let VO = null, SUBS = [];
  const { clamp, lerp, ease } = U;
  const W = G.W, H = G.H;   // 1080 × 1920 for 9:16

  // ── palette ──────────────────────────────────────────────────────────
  const CREAM   = '#FFF5E4';
  const SOFTPINK = '#FF9FB0';
  const BROWN   = '#7A5230';
  const DARKBRN = '#4A2F0A';
  const PINK    = '#FFB7C5';
  const BLUE    = '#7EC8E3';
  const MINT    = '#98E2C6';
  const YELLOW  = '#FFD97D';

  // ── squishy bread-loaf shape ──────────────────────────────────────────
  // cx,cy = visual centre; sw = width; sh = total height
  function drawSquishy(ctx, cx, cy, sw, sh, opts) {
    const {
      color    = CREAM,
      painted  = 0,          // 0–1: how much pink paint is applied
      hasEyes  = false,
      hasSmile = false,
      squishAmt = 0,         // 0–1: squish amount
      alpha    = 1,
      seed     = 1,
    } = opts || {};

    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha *= alpha;

    // squish = wider + flatter, centred on cy
    const sx = 1 + squishAmt * 0.45;
    const sy = 1 - squishAmt * 0.28;
    ctx.translate(cx, cy);
    ctx.scale(sx, sy);
    ctx.translate(-cx, -cy);

    const bodyTop = cy - sh * 0.28;
    const bodyH   = sh * 0.62;

    // top dome (bread crust)
    const domeColor = painted > 0
      ? `rgba(255,152,180,${0.15 + painted * 0.75})`
      : '#E8D8C0';
    G.ellipse(ctx, cx, bodyTop, sw * 0.44, sh * 0.36, {
      fill: domeColor, stroke: BROWN, lw: sw * 0.03, seed: seed + 1, amp: 1.0,
    });

    // main rectangular body
    const bodyColor = painted > 0
      ? `rgba(255,183,197,${painted * 0.88})`
      : color;
    G.rrect(ctx, cx - sw / 2, bodyTop, sw, bodyH, sw * 0.14, {
      fill: bodyColor, stroke: BROWN, lw: sw * 0.03, seed, amp: 1.0,
    });

    // face
    if (hasEyes) {
      const eyeY = bodyTop + bodyH * 0.3;
      const eyeR = sw * 0.075;
      // whites
      G.ellipse(ctx, cx - sw * 0.2, eyeY, eyeR * 1.1, eyeR * 1.2, { fill: '#fff', lw: 0, seed: seed + 10 });
      G.ellipse(ctx, cx + sw * 0.2, eyeY, eyeR * 1.1, eyeR * 1.2, { fill: '#fff', lw: 0, seed: seed + 11 });
      // pupils
      G.ellipse(ctx, cx - sw * 0.2, eyeY, eyeR * 0.7, eyeR * 0.85, { fill: '#333', lw: 0, seed: seed + 12 });
      G.ellipse(ctx, cx + sw * 0.2, eyeY, eyeR * 0.7, eyeR * 0.85, { fill: '#333', lw: 0, seed: seed + 13 });
      // shine
      G.ellipse(ctx, cx - sw * 0.17, eyeY - eyeR * 0.4, eyeR * 0.38, eyeR * 0.38, { fill: '#fff', lw: 0, seed: seed + 14 });
      G.ellipse(ctx, cx + sw * 0.23, eyeY - eyeR * 0.4, eyeR * 0.38, eyeR * 0.38, { fill: '#fff', lw: 0, seed: seed + 15 });
      // blush
      G.ellipse(ctx, cx - sw * 0.33, eyeY + eyeR * 0.7, sw * 0.1,  sw * 0.055, { fill: 'rgba(255,107,157,0.38)', lw: 0, seed: seed + 16 });
      G.ellipse(ctx, cx + sw * 0.33, eyeY + eyeR * 0.7, sw * 0.1,  sw * 0.055, { fill: 'rgba(255,107,157,0.38)', lw: 0, seed: seed + 17 });
    }
    if (hasSmile) {
      const smileY = bodyTop + bodyH * 0.52;
      const pts = [];
      for (let i = 0; i <= 10; i++) {
        const a = Math.PI * 0.15 + (Math.PI * 0.7 / 10) * i;
        pts.push([cx + Math.cos(a) * sw * 0.14, smileY + Math.sin(a) * sw * 0.07]);
      }
      G.line(ctx, pts, { color: DARKBRN, lw: sw * 0.025, seed: seed + 20, amp: 1.1 });
    }

    ctx.restore();
  }

  // ── scissors ─────────────────────────────────────────────────────────
  function drawScissors(ctx, cx, cy, size, angle, openness) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * openness * 0.38);
      // blade
      ctx.beginPath();
      ctx.moveTo(0, side * 2);
      ctx.lineTo(size * 0.65, side * size * 0.04);
      ctx.lineTo(size * 0.95, side * size * 0.1);
      ctx.lineTo(size * 0.65, side * size * 0.1);
      ctx.lineTo(0, side * size * 0.055);
      ctx.closePath();
      ctx.fillStyle = '#D0D0D0';
      ctx.fill();
      ctx.strokeStyle = '#888';
      ctx.lineWidth = 2;
      ctx.stroke();
      // handle ring
      ctx.beginPath();
      ctx.arc(-size * 0.1, side * size * 0.17, size * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#F0F0F0';
      ctx.fill();
      ctx.strokeStyle = '#999';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.045, 0, Math.PI * 2);
    ctx.fillStyle = '#AAA';
    ctx.fill();
    ctx.restore();
  }

  // ── paintbrush ───────────────────────────────────────────────────────
  function drawBrush(ctx, cx, cy, size, angle) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    // handle
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.07;
    ctx.strokeStyle = '#8B4513';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 0.65, 0);
    ctx.stroke();
    // ferrule
    ctx.fillStyle = '#B8B8B8';
    ctx.fillRect(0, -size * 0.055, size * 0.12, size * 0.11);
    // bristles
    ctx.beginPath();
    ctx.moveTo(size * 0.12, -size * 0.055);
    ctx.lineTo(size * 0.48, -size * 0.035);
    ctx.lineTo(size * 0.52, 0);
    ctx.lineTo(size * 0.48, size * 0.035);
    ctx.lineTo(size * 0.12, size * 0.055);
    ctx.closePath();
    ctx.fillStyle = '#C8762A';
    ctx.fill();
    ctx.strokeStyle = '#8B4513';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // paint on tip
    ctx.beginPath();
    ctx.arc(size * 0.52, 0, size * 0.038, 0, Math.PI * 2);
    ctx.fillStyle = SOFTPINK;
    ctx.fill();
    ctx.restore();
  }

  // ── material icon ────────────────────────────────────────────────────
  function drawMaterial(ctx, cx, cy, type, appear, iSize) {
    const sc2 = ease.outBack(clamp(appear), 2.2);
    if (sc2 <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(sc2, sc2);
    ctx.translate(-cx, -cy);

    if (type === 'foam') {
      G.rrect(ctx, cx - iSize, cy - iSize * 0.6, iSize * 2, iSize * 1.2, iSize * 0.14, {
        fill: CREAM, stroke: '#C8B08A', lw: 4, seed: 30,
      });
      ctx.fillStyle = '#D8C8AA';
      const rng = U.mulberry32(77);
      for (let i = 0; i < 12; i++) {
        const dx = cx - iSize * 0.75 + rng() * iSize * 1.5;
        const dy = cy - iSize * 0.4  + rng() * iSize * 0.8;
        ctx.beginPath();
        ctx.arc(dx, dy, 5 + rng() * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (type === 'scissors') {
      drawScissors(ctx, cx - iSize * 0.3, cy + iSize * 0.1, iSize * 1.0, -0.1, 0.5);
    } else if (type === 'paint') {
      const tw = iSize * 0.38, th = iSize * 1.3;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.25);
      G.rrect(ctx, -tw / 2, -th / 2, tw, th, tw * 0.25, { fill: '#FF6B6B', stroke: '#CC3333', lw: 3, seed: 40 });
      G.rrect(ctx, -tw * 0.35, -th / 2 - th * 0.14, tw * 0.7, th * 0.14, 4, { fill: '#E0E0E0', stroke: '#AAA', lw: 2, seed: 41 });
      G.text(ctx, 'PAINT', 0, th * 0.1, { size: tw * 0.55, color: '#FFF', align: 'center', weight: 700 });
      ctx.restore();
    } else if (type === 'brush') {
      drawBrush(ctx, cx + iSize * 0.35, cy + iSize * 0.05, iSize * 1.3, Math.PI + 0.15);
    }

    ctx.restore();
  }

  // ── step badge ───────────────────────────────────────────────────────
  function stepBadge(ctx, t, stepStart, num, text) {
    const p = ease.outBack(clamp((t - stepStart) / 0.4), 2);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = p;
    const bw = W * 0.78, bh = H * 0.07;
    const bx = W / 2 - bw / 2, by = S.SAFE.y + 10;
    G.rrect(ctx, bx, by, bw, bh, bh * 0.42, { fill: SOFTPINK, stroke: '#CC4477', lw: 3, seed: 50 + num });
    G.text(ctx, `Step ${num}: ${text}`, W / 2, by + bh * 0.62, {
      size: H * 0.036, color: '#fff', align: 'center', weight: 700,
    });
    ctx.restore();
  }

  // ── background ───────────────────────────────────────────────────────
  const BG = [
    ['#FFE4EC', '#F5D0FF'],  // title
    ['#E0F4FF', '#D0FFE8'],  // materials
    ['#FFFFF0', '#FFE8D0'],  // cut
    ['#E0FFE8', '#D0EFFF'],  // paint
    ['#FFE0FF', '#E8D0FF'],  // details
    ['#E0F0FF', '#FFEEE0'],  // dry
    ['#FFF0D0', '#FFD0E8'],  // squish
  ];
  function drawBg(ctx, t) {
    let idx = 0;
    if (t >= ev.materials) idx = 1;
    if (t >= ev.step1)     idx = 2;
    if (t >= ev.step2)     idx = 3;
    if (t >= ev.step3)     idx = 4;
    if (t >= ev.step4)     idx = 5;
    if (t >= ev.squish)    idx = 6;
    const [c1, c2] = BG[idx];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // soft dot texture
    ctx.save();
    ctx.globalAlpha = 0.055;
    const rng = U.mulberry32(99 + idx);
    for (let i = 0; i < 20; i++) {
      ctx.beginPath();
      ctx.arc(rng() * W, rng() * H, 40 + rng() * 100, 0, Math.PI * 2);
      ctx.fillStyle = '#888';
      ctx.fill();
    }
    ctx.restore();
  }

  // ── scenes ───────────────────────────────────────────────────────────
  function titleScene(ctx, t) {
    const p = ease.outBack(clamp(t / 0.5), 2);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = p;
    G.text(ctx, 'How to Make', W / 2, H * 0.28, { size: H * 0.065, color: SOFTPINK, align: 'center', weight: 700 });
    G.text(ctx, 'a Squishy!',  W / 2, H * 0.36, { size: H * 0.065, color: '#7B9DFF', align: 'center', weight: 700 });
    G.text(ctx, 'DIY foam toy tutorial', W / 2, H * 0.44, { size: H * 0.028, color: '#888', align: 'center' });
    ctx.restore();

    // animated squishy preview
    const bounce   = Math.sin(t * Math.PI * 2.1) * H * 0.013;
    const squishAmt = Math.abs(Math.sin(t * Math.PI * 2.1)) * 0.35;
    drawSquishy(ctx, W / 2, H * 0.65 + bounce, W * 0.5, H * 0.28, {
      color: CREAM, painted: 1.0, hasEyes: true, hasSmile: true, squishAmt: squishAmt * p, alpha: p,
    });

    // sparkles
    const rng = U.mulberry32(44);
    for (let i = 0; i < 6; i++) {
      const sx = W * 0.1 + rng() * W * 0.8;
      const sy = H * 0.5 + rng() * H * 0.3;
      const sp = ease.outBack(clamp(p - i * 0.1), 2);
      if (sp > 0.01) G.star(ctx, sx, sy, W * 0.025 * sp, { fill: [YELLOW, PINK, MINT, BLUE][i % 4], seed: 300 + i, rot: i * 0.5 });
    }
  }

  function materialsScene(ctx, t) {
    const hp = ease.outBack(clamp((t - ev.materials) / 0.4), 2);
    if (hp > 0.01) {
      ctx.save();
      ctx.globalAlpha = hp;
      G.text(ctx, "You'll need:", W / 2, S.SAFE.y + H * 0.055, { size: H * 0.044, color: '#6B4C3B', align: 'center', weight: 700 });
      ctx.restore();
    }
    const iSize = W * 0.13;
    const POS = [[W * 0.3, H * 0.32], [W * 0.7, H * 0.32], [W * 0.3, H * 0.6], [W * 0.7, H * 0.6]];
    const LABELS = ['foam sponge', 'scissors', 'acrylic paint', 'paintbrush'];
    const TYPES  = ['foam', 'scissors', 'paint', 'brush'];
    for (let i = 0; i < 4; i++) {
      const [px, py] = POS[i];
      const appear = (t - (ev.materials + i * BEAT)) / 0.3;
      drawMaterial(ctx, px, py, TYPES[i], appear, iSize);
      if (appear > 0.3) {
        ctx.save();
        ctx.globalAlpha = ease.outCubic(clamp((appear - 0.3) / 0.4));
        G.text(ctx, LABELS[i], px, py + H * 0.095, { size: H * 0.025, color: '#555', align: 'center' });
        ctx.restore();
      }
    }
  }

  function cutScene(ctx, t) {
    stepBadge(ctx, t, ev.step1, 1, 'Cut your foam!');
    const dt   = t - ev.step1;
    const prog = clamp(dt / (ev.step2 - ev.step1));

    // foam block fading out
    if (prog < 0.5) {
      const fa = prog < 0.35 ? 1 : lerp(1, 0, (prog - 0.35) / 0.15);
      G.rrect(ctx, W * 0.15, H * 0.42, W * 0.7, H * 0.22, 16, { fill: CREAM, stroke: '#C8B08A', lw: 5, seed: 60, alpha: fa });
      ctx.save();
      ctx.globalAlpha = fa;
      G.text(ctx, 'memory foam', W / 2, H * 0.68, { size: H * 0.025, color: '#AAA', align: 'center' });
      ctx.restore();
    }

    // animated scissors
    if (dt > 0.25) {
      const sProg = clamp((dt - 0.25) / ((ev.step2 - ev.step1) * 0.55));
      const sx = lerp(W * 0.1, W * 0.9, ease.inOutQuad(sProg));
      drawScissors(ctx, sx, H * 0.52, W * 0.16, 0, 0.4 + 0.6 * Math.abs(Math.sin(dt * 7)));
    }

    // squishy shape emerging
    if (prog > 0.4) {
      const sp = ease.outBack(clamp((prog - 0.4) / 0.3), 1.5);
      drawSquishy(ctx, W / 2, H * 0.55, W * 0.52, H * 0.3, { color: CREAM, alpha: sp });
      if (sp > 0.5) {
        ctx.save();
        ctx.globalAlpha = sp;
        G.text(ctx, 'your shape!', W / 2, H * 0.75, { size: H * 0.028, color: '#AAA', align: 'center' });
        ctx.restore();
      }
    }
  }

  function paintScene(ctx, t) {
    stepBadge(ctx, t, ev.step2, 2, 'Paint it!');
    const dt      = t - ev.step2;
    const stepDur = ev.step3 - ev.step2;
    const prog    = clamp(dt / stepDur);

    drawSquishy(ctx, W / 2, H * 0.55, W * 0.52, H * 0.3, { color: CREAM, painted: ease.inOutQuad(prog) });

    // sweeping brush
    if (dt > 0.2 && prog < 0.9) {
      const bd = dt - 0.2;
      const sweepPhase = (bd / (stepDur * 0.85)) * 7;
      const frac = sweepPhase % 1;
      const row  = Math.floor(sweepPhase) % 2;
      const bx   = row === 0 ? lerp(W * 0.15, W * 0.85, ease.inOutQuad(frac)) : lerp(W * 0.85, W * 0.15, ease.inOutQuad(frac));
      drawBrush(ctx, bx, H * 0.48 + row * H * 0.08, W * 0.19, row === 0 ? -0.15 : 0.15);
    }

    ctx.save();
    ctx.globalAlpha = ease.outCubic(clamp(dt / 0.4));
    G.text(ctx, 'use acrylic paint!', W / 2, H * 0.76, { size: H * 0.026, color: '#777', align: 'center' });
    ctx.restore();
  }

  function detailsScene(ctx, t) {
    stepBadge(ctx, t, ev.step3, 3, 'Add cute details!');
    const dt   = t - ev.step3;
    const prog = clamp(dt / (ev.step4 - ev.step3));

    drawSquishy(ctx, W / 2, H * 0.55, W * 0.52, H * 0.3, {
      color: CREAM, painted: 1.0,
      hasEyes:  prog > 0.25,
      hasSmile: prog > 0.55,
    });

    if (prog > 0.25) {
      const sparkN = Math.min(8, Math.floor((prog - 0.25) * 16));
      const rng = U.mulberry32(88);
      for (let i = 0; i < sparkN; i++) {
        const sx = W * 0.18 + rng() * W * 0.64;
        const sy = H * 0.4  + rng() * H * 0.24;
        const sp = ease.outBack(clamp((prog - 0.25 - i * 0.06) / 0.18), 2.5);
        if (sp > 0.01) G.star(ctx, sx, sy, W * 0.022 * sp, { fill: [PINK, YELLOW, BLUE, MINT][i % 4], seed: 400 + i });
      }
    }
    ctx.save();
    ctx.globalAlpha = ease.outCubic(clamp(dt / 0.4));
    G.text(ctx, 'draw on eyes & a smile!', W / 2, H * 0.76, { size: H * 0.026, color: '#777', align: 'center' });
    ctx.restore();
  }

  function dryScene(ctx, t) {
    stepBadge(ctx, t, ev.step4, 4, 'Let it dry!');
    const dt = t - ev.step4;

    drawSquishy(ctx, W / 2, H * 0.55, W * 0.52, H * 0.3, { color: CREAM, painted: 1.0, hasEyes: true, hasSmile: true });

    // ZZZ floating upwards
    ['Z', 'z', 'z'].forEach((z, i) => {
      const offset = i * 0.6;
      if (dt < offset) return;
      const phase = ((dt - offset) % 2.0) / 2.0;
      if (phase > 0.92) return;
      const zy    = lerp(H * 0.42, H * 0.22, ease.inOutQuad(phase));
      const zx    = W * 0.62 + Math.sin(phase * Math.PI * 2.5) * W * 0.055 + i * W * 0.045;
      const za    = phase < 0.72 ? 1 : lerp(1, 0, (phase - 0.72) / 0.2);
      const zscl  = 0.5 + phase * 0.6;
      ctx.save();
      ctx.globalAlpha = za;
      ctx.translate(zx, zy);
      ctx.scale(zscl, zscl);
      G.text(ctx, z, 0, 0, { size: H * 0.055, color: '#7B9DFF', align: 'center', weight: 700 });
      ctx.restore();
    });

    ctx.save();
    ctx.globalAlpha = ease.outCubic(clamp(dt / 0.5));
    G.text(ctx, 'wait 2–3 hours', W / 2, H * 0.76, { size: H * 0.026, color: '#777', align: 'center' });
    ctx.restore();
  }

  function squishScene(ctx, t) {
    stepBadge(ctx, t, ev.squish, 5, 'Squeeze it!');
    // squish on the beat: punch at beat phase 0, recover by phase 0.5
    const phase    = clock.phase(t);
    const squishAmt = Math.exp(-phase * 5) * 0.65;
    const bounceY  = squishAmt * H * 0.025;

    drawSquishy(ctx, W / 2, H * 0.55 + bounceY, W * 0.52, H * 0.3, {
      color: CREAM, painted: 1.0, hasEyes: true, hasSmile: true, squishAmt,
    });

    // "boing!" pops on each beat
    const beatSince = (t - ev.squish) % BEAT;
    if (beatSince < BEAT * 0.38) {
      const bp = ease.outQuad(1 - beatSince / (BEAT * 0.38));
      ctx.save();
      ctx.globalAlpha = bp;
      G.text(ctx, 'boing!', W * 0.5 + Math.sin(t * 5.5) * W * 0.18, H * 0.38, {
        size: H * 0.048, color: SOFTPINK, align: 'center', weight: 700,
      });
      ctx.restore();
    }

    // squeeze arrows
    const arrowA = 0.4 + 0.3 * Math.sin(t * Math.PI * 3);
    ctx.save();
    ctx.globalAlpha = arrowA;
    G.text(ctx, '>', W * 0.17, H * 0.555, { size: H * 0.065, color: PINK, align: 'center', weight: 700 });
    G.text(ctx, '<', W * 0.83, H * 0.555, { size: H * 0.065, color: PINK, align: 'center', weight: 700 });
    ctx.restore();
  }

  function finaleScene(ctx, t) {
    G.confetti(ctx, t, ev.done, { n: 130, seed: 55, spawn: 2.2 });
    const p = ease.outBack(clamp((t - ev.done) / 0.65), 2);
    if (p <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = p;
    G.text(ctx, 'You made a',   W / 2, H * 0.18, { size: H * 0.055, color: SOFTPINK, align: 'center', weight: 700 });
    G.text(ctx, 'squishy!',     W / 2, H * 0.26, { size: H * 0.065, color: '#7B9DFF', align: 'center', weight: 700 });
    const bounce   = Math.sin(t * Math.PI * 3)   * H * 0.015;
    const squishAmt = Math.abs(Math.sin(t * Math.PI * 2.5)) * 0.25;
    drawSquishy(ctx, W / 2, H * 0.56 + bounce, W * 0.55, H * 0.32, {
      color: CREAM, painted: 1.0, hasEyes: true, hasSmile: true, squishAmt,
    });
    G.text(ctx, 'Share it with a friend!', W / 2, H * 0.78, { size: H * 0.03, color: '#888', align: 'center' });
    ctx.restore();
  }

  // ── main ─────────────────────────────────────────────────────────────
  Studio.film({
    async init() {
      VO = await Studio.loadJSON('out/voice.json');
      SUBS = Subs.fromVoice(VO, { maxWords: 7 });
    },
    draw(ctx, t) {
      if (t < 0.1) return;
      drawBg(ctx, t);

      if      (t < ev.materials) titleScene(ctx, t);
      else if (t < ev.step1)     materialsScene(ctx, t);
      else if (t < ev.step2)     cutScene(ctx, t);
      else if (t < ev.step3)     paintScene(ctx, t);
      else if (t < ev.step4)     detailsScene(ctx, t);
      else if (t < ev.squish)    dryScene(ctx, t);
      else if (t < ev.done)      squishScene(ctx, t);
      else                       finaleScene(ctx, t);

      Subs.draw(ctx, t, SUBS, { style: 'pop', size: 54 });
    },
    post: { paper: 0.3, vignette: 0.2, grain: 0.04 },
  });
})();
