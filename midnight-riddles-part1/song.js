// THE SONG: a noir jazz-mystery score rendered from score.js into out/music.wav.
//   node song.js     (STEMS=1 writes stems, LUFS=-14 masters to a loudness target)
const path = require('path');
const { SR, Bus, reverb, pingpong } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const { mtof } = require('./engine/music');
const Voice = require('./engine/audio/voice');
const sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock, RIDDLES } = sc;

const N = Math.ceil(DURATION * SR);
const out = path.join(__dirname, 'out');
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), brass = bus(), tick = bus(), fx = bus();
const verb = bus(), dly = bus();

const inBreath = (t) => t >= ev.breath - 1e-6 && t < ev.unmask - 1e-6;
const thinking = (t) => RIDDLES.some((r) => t >= r.card && t < r.reveal);
const big = (t) => sc.PART !== 1 && t >= ev.unmask && t < ev.closed;

// ---------- drums: brushed swing, sparse while you think, full at the unmask ----------
const K = I.kick({ punch: 0.6 }), SN = I.snare({ decay: 0.18 }), RIM = I.rim(1, 3), HC = I.hat(false, 11), RIDE = I.bell(5200, 0.25, 1.4, 2.76);
const CR = I.crash(18), SH = [I.shaker(0, 15), I.shaker(1, 16)];
const kicks = [];
clock.eachStep(3, 36, 8, (t, b, s) => {
  if (inBreath(t)) return;
  if (b === 31) return; // the clock bar: only the bongs
  if (sc.PART === 1 && b > 31) return; // part 1 ends on the cliffhanger
  if (big(t)) {
    if (s === 0 || s === 3 || s === 4) { drums.addMono(K, t, 0.9); kicks.push(t); }
    if (s === 2 || s === 6) { drums.addMono(SN, t, 0.55); verb.addMono(SN, t, 0.2); }
    drums.addMono(HC, t, s % 2 ? 0.1 : 0.2, -0.3);
    return;
  }
  if (thinking(t)) { // just a ride and a soft kick: the stopwatch carries the rhythm
    if (s % 2 === 0) drums.addMono(RIDE, t + (s % 4 === 2 ? 0 : 0), 0.05, 0.4);
    if (s === 0) { drums.addMono(K, t, 0.45); kicks.push(t); }
    return;
  }
  // swung 8ths on brushes + rim click on 2 and 4
  const swing = s % 2 ? BEAT * 0.12 : 0;
  drums.addMono(SH[s % 2], t + swing, s % 2 ? 0.1 : 0.16, 0.35);
  if (s === 2 || s === 6) drums.addMono(RIM, t, 0.35, -0.15);
  if (s === 0 || s === 5) { drums.addMono(K, t, 0.6); kicks.push(t); }
});
for (const r of RIDDLES) { drums.addMono(CR, r.reveal, 0.35, 0.2); }
if (sc.PART !== 1) drums.addMono(CR, ev.unmask, 0.5, -0.2);
drums.addMono(CR, ev.closed, 0.35, 0.2);

// ---------- walking pizzicato bass (quarters), the detective's footsteps ----------
clock.eachStep(3, 36, 4, (t, b, s) => {
  if (inBreath(t) || b === 31 || (sc.PART === 1 && b > 31)) return;
  const c = sc.chordAt(t);
  if (!c) return;
  const R = c.bass + 12;
  const walk = [R, R + 3, R + 7, R + (s === 3 ? 6 : 10)];
  const note = big(t) ? [R, R, R + 12, R][s] : walk[s];
  bass.addMono(I.bass(note, BEAT * 0.55, { bright: 0.25, sub: 0.9 }), t, 0.55);
});
bass.addMono(I.bass(m('A1'), BEAT * 2, { sub: 1 }), ev.bong10, 0.5);
bass.addMono(I.bass(m('D2'), 3.5, { bright: 0.2, sub: 1 }), ev.closed, 0.5);

// ---------- pads: dark strings ----------
for (const c of sc.chords) {
  let t1 = c.t1;
  if (c.t0 < ev.breath && t1 > ev.breath) t1 = ev.breath;
  if (c.t0 >= ev.breath && c.t0 < ev.unmask) continue;
  const opts = big(c.t0) ? { attack: 0.05, release: 0.4, bright: 1.1 } : { attack: 0.6, release: 1.2, bright: 0.6 };
  for (const n of c.notes) { const s = I.strings(n, t1 - c.t0, opts); pad.addStereo(s.L, s.R, c.t0, 0.08); }
}

// ---------- keys: the noir hook on e-piano ----------
for (const n of sc.keysMel) { const e = I.epiano(n.midi, n.dur * 1.2, { index: 1.2, decay: 1.2 }); keys.addMono(e, n.t, 0.32, 0.15); verb.addMono(e, n.t, 0.22); dly.addMono(e, n.t, 0.1); }
// a vibraphone-like answer motif under each reveal (Dm arpeggio up)
for (const r of RIDDLES) ['D5', 'F5', 'A5', 'D6'].forEach((nn, i) => { const x = I.marimba(m(nn), { thock: 0 }); keys.addMono(x, r.reveal + i * BEAT / 2, 0.34, -0.2 + i * 0.13); verb.addMono(x, r.reveal + i * BEAT / 2, 0.25); });
// footprints: each print is a pluck, walking up toward the clock tower
sc.footprints.forEach((f, i) => { const p = I.pizz(m(['D4', 'F4', 'A4', 'C5', 'D5', 'F5', 'A5'][i]), { seed: 5 + i }); keys.addMono(p, f.t, 0.5, i % 2 ? 0.3 : -0.3); verb.addMono(p, f.t, 0.2); });
// the ending: a quiet music box sting
['A5', 'F5', 'D5', 'A4', 'D5'].forEach((nn, i) => { const mb = I.musicBox(m(nn)); keys.addMono(mb, T(37, 2) + i * BEAT / 2, 0.16); verb.addMono(mb, T(37, 2) + i * BEAT / 2, 0.2); });

// ---------- brass: stabs on every reveal, the hook at the unmask ----------
const stab = (t, notes, g = 0.28) => { for (const n of notes) { const b = I.brassNote(m(n), BEAT * 0.9, { stab: true, seed: 30 + n.length }); brass.addStereo(b.L, b.R, t, g); verb.addStereo(b.L, b.R, t, 0.1); } };
for (const r of RIDDLES) stab(r.reveal, ['D4', 'F4', 'A4', 'D5']);
if (sc.PART !== 1) stab(ev.unmask, ['D4', 'F4', 'A4', 'D5'], 0.34);
for (const n of sc.brassMel) { const a = I.brassNote(n.midi, n.dur * 0.92); brass.addStereo(a.L, a.R, n.t, 0.26); verb.addStereo(a.L, a.R, n.t, 0.1); dly.addStereo(a.L, a.R, n.t, 0.04); }
stab(ev.closed, ['D4', 'F4', 'A4', 'E5'], 0.24);

// ---------- the stopwatch: a tick every beat while you think, higher on the countdown ----------
for (const r of RIDDLES) {
  const countT = new Set(r.count.map((c) => c.t.toFixed(3)));
  for (const t of r.ticks) {
    const last = countT.has(t.toFixed(3));
    tick.addMono(I.woodTick(last ? 1.5 : 1), t, last ? 0.5 : 0.32, 0.25);
  }
}

// ---------- fx, each tied to an event in the score ----------
// rain over the intro and crime scene
fx.addMono(I.vinyl(T(7) - 0.2, { crackle: 0.2, hiss: 1.6, seed: 9 }), 0.2, 0.25);
// thunder on the very first downbeat
fx.addMono(I.thud(55, 0.12), ev.thunder, 0.8);
fx.addMono(I.noiseSweep(2.6, 2400, 120, { q: 0.7, pink: true, shape: (x) => Math.exp(-x * 3) }), ev.thunder, 0.7);
fx.addMono(I.subBoom(2.4, 50, 24), ev.thunder, 0.6);
for (const w of ev.title) { fx.addMono(I.thwack(), w.t, 0.35); }
fx.addMono(I.paperFwip(1.1, 4), ev.note - 0.03, 0.3);
for (const st of [ev.sus1, ev.sus2]) fx.addMono(I.thwack(), st, 0.3);
// each riddle card slams onto the desk
for (const r of RIDDLES) { fx.addMono(I.thud(95, 0.1), r.card, 1.0); drums.addMono(K, r.card, 0.7); fx.addMono(I.paperFwip(0.8, r.n), r.card - 0.02, 0.35); fx.addMono(I.timpani(m('D2')), r.reveal, 0.55); }
// the clock tower: bongs 10 and 11, a breath of silence, then 12
const bong = (t, g) => { const b1 = I.bell(mtof(m('D3')), 2.6, 3.2, 1.414), b2 = I.bell(mtof(m('D2')), 3.0, 2.0, 2.0); fx.addMono(b1, t, g); fx.addMono(b2, t, g * 0.8); verb.addMono(b1, t, g * 0.5); };
if (sc.PART === 1) {
  // the cliffhanger: a heartbeat instead of the clock (no spoilers), and one last low hit
  for (const t of [T(31, 0), T(31, 2), T(32, 0)]) fx.addMono(I.heartbeat(), t, 0.7);
  fx.addMono(I.timpani(m('A1'), { decay: 2 }), T(32, 2), 0.6);
} else {
  bong(ev.bong10, 0.4); bong(ev.bong11, 0.45); bong(ev.unmask, 0.55);
  fx.addMono(I.subBoom(2.2), ev.unmask, 0.7);
  fx.addMono(I.thud(80, 0.1), ev.unmask, 0.6);
}
// the dog barks twice
for (const k of [0, 1]) fx.addMono(I.voice(m('A3') + k * 2, 0.12, { syl: 'a', type: 'alto', shout: 1, seed: 40 + k }), ev.bark + k * 0.22, 0.5, 0.3);
fx.addMono(I.thud(90, 0.1), ev.closed, 0.5);

// ---------- mix ----------
MIX.sidechain([pad, bass], kicks.filter((t) => big(t)));

// ---------- the voices ----------
const vo = Voice.speak(sc.vo, { out, length: DURATION });
MIX.duck([drums, bass, pad, keys, brass], vo.bus, { depth: 0.5 });
const stems = {
  drums, bass, pad, keys, brass, tick, fx, voice: vo.bus,
  verb: reverb(verb, { room: 0.86, damp: 0.4 }),
  dly: pingpong(dly, BEAT * 0.75, 0.35, 3000),
};
const GAIN = { voice: 1.6, drums: 0.5, bass: 0.75, pad: 2.2, keys: 1.0, brass: 1.7, tick: 0.9, fx: 0.85, verb: 1, dly: 1 };
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 24);
if (sc.PART !== 1) MIX.gate(mix, ev.breath, ev.unmask); // the clock holds its breath: true silence
MIX.fadeOut(mix, DURATION - 1.6, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
