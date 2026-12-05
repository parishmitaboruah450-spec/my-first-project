// THE SONG — synthesises the soundtrack from score.js into out/music.wav
//   node song.js            (STEMS=1 also writes out/stem-*.wav)
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const Voice = require('./engine/audio/voice');
const sc = require('./score');
const { T, BEAT, DURATION, m, ev, clock } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), mel = bus(), pad = bus(), fx = bus();
const verb = bus();

// --- drums: upbeat throughout ---
const K = I.kick();
const SN = I.snare();
const HC = [I.hat(false, 11), I.hat(false, 12)];
const HO = I.hat(true, 14);
const CL = I.clap();
const kicks = [];

clock.eachStep(0, 17, 16, (t, b, s) => {
  if (s % 8 === 0) { drums.addMono(K, t, 0.9);  kicks.push(t); }
  if (s % 8 === 4) { drums.addMono(K, t, 0.65); kicks.push(t); }
  if (s % 8 === 4) { drums.addMono(SN, t, 0.5); drums.addMono(CL, t, 0.38); }
  drums.addMono(s % 2 === 0 ? HC[0] : HC[1], t, s % 4 === 0 ? 0.22 : 0.14, s % 2 === 0 ? -0.25 : 0.25);
  if (s % 4 === 2) drums.addMono(HO, t, 0.1, 0.4);
});

// --- bass ---
clock.eachStep(0, 17, 8, (t, b, s) => {
  const c = sc.chordAt(t);
  if (!c) return;
  const R = c.bass + 12;
  if (s === 0) bass.addMono(I.bass(R, BEAT * 1.5, { sub: 0.5 }), t, 0.6);
  if (s === 4) bass.addMono(I.bass(R + 7, BEAT * 0.8, { sub: 0.3 }), t, 0.4);
});

// --- melody: bright marimba ---
for (const n of sc.melody) {
  const mb = I.marimba(n.midi, { thock: 0.25 });
  mel.addMono(mb, n.t, 0.55);
  verb.addMono(mb, n.t, 0.14);
}

// --- pads: soft harmonic bed ---
for (const c of sc.chords) {
  const opts = { cutoff: 1100, attack: 0.35, release: 1.4 };
  for (const n of c.notes) {
    const { L, R } = I.padNote(n, c.t1 - c.t0, opts);
    pad.addStereo(L, R, c.t0, 0.08);
  }
}

// --- SFX: material pops ---
for (const mp of sc.materialPops) {
  fx.addMono(I.boing(), mp.t, 0.42);
}

// --- SFX: scissors snips ---
for (const sn of sc.snips) {
  fx.addMono(I.paperFwip(0.12, Math.round(sn.t * 10)), sn.t, 0.38, sn.pan);
}

// --- SFX: paint strokes ---
for (const ps of sc.paintStrokes) {
  fx.addMono(I.noiseSweep(0.18, 1800, 400, { q: 0.5, pink: true }), ps.t, 0.22, ps.pan);
}

// --- SFX: step transition whooshes ---
[ev.step1, ev.step2, ev.step3, ev.step4, ev.squish].forEach((stepT) => {
  fx.addMono(I.noiseSweep(0.25, 300, 2800, { q: 0.9, pink: true }), stepT - 0.12, 0.28);
});

// --- SFX: squish bounce ---
for (const sq of sc.squishPulses) {
  fx.addMono(I.boing(),          sq.t,        0.28);
  fx.addMono(I.thud(55, 0.09),   sq.t + 0.04, 0.35);
}

// --- SFX: finale boom ---
fx.addMono(I.subBoom(1.5), ev.done, 0.45);

// --- voiceover ---
const out = path.join(__dirname, 'out');
const vo = Voice.speak(sc.vo, { out, length: DURATION, rate: 170 });

// --- mix ---
MIX.sidechain([pad, bass], kicks);
const stems = {
  drums, bass, pad, mel, fx,
  voice: vo.bus,
  verb: reverb(verb, { room: 0.68, damp: 0.45 }),
};
const GAIN = { drums: 0.42, bass: 0.62, pad: 2.4, mel: 1.0, fx: 0.72, voice: 1.0, verb: 0.85 };
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.duck([mix], vo.bus, { depth: 0.45 });
MIX.highpass(mix, 22);
MIX.fadeOut(mix, DURATION - 1.5, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, {
  lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : null,
});
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''}  voice: ${vo.engine})`);
