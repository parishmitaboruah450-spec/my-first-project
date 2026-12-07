// THE SONG — renders every sound from the score into out/music.wav (narration included).
//   node song.js     (STEMS=1 also writes out/stem-*.wav; LUFS=-14 masters to a loudness target)
const path = require('path');
const { SR, Bus, reverb } = require('./engine/audio/dsp');
const I = require('./engine/audio/instruments');
const MIX = require('./engine/audio/mix');
const Genre = require('./engine/audio/genres');
const sc = require('./score');
const { DURATION, m, ev, clock, myths, bolts } = sc;

const N = Math.ceil(DURATION * SR);
const bus = () => new Bus(N);
const drums = bus(), bass = bus(), pad = bus(), keys = bus(), fx = bus(), verb = bus(), voice = bus();

// ---------- the bed: a boom-bap groove on an Am7-Dm7-Fmaj7-E7 loop ----------
const { kicks } = Genre.play('boombap', { clock, from: 0, to: sc.BARS, chordAt: sc.chordAt, buses: { drums, bass, pad, keys }, kicks: [] });
drums.addMono(I.crash(7), ev.open, 0.35, -0.2);
drums.addMono(I.kick({ punch: 1.3, tail: 0.4 }), ev.open, 0.6);

// ---------- each myth: a rising marimba pop on its number, the record scratch, the STAMP, the truth ----------
const ladder = ['A4', 'C5', 'D5', 'E5', 'G5'];
for (const x of myths) {
  fx.addMono(I.pop(1600 + x.i * 180, 40 + x.i), x.start, 0.35);
  const mb = I.marimba(m(ladder[x.i]));
  keys.addMono(mb, x.start, 0.5); verb.addMono(mb, x.start, 0.2);
  fx.addMono(I.scratch(0.3), x.scratch, 0.55);            // the music stops...
  fx.addMono(I.thwack(), x.stamp, 0.95);                   // ...the stamp slams down
  fx.addMono(I.thud(62, 0.14, 50 + x.i), x.stamp, 0.9);
  fx.addMono(I.subBoom(0.7, 80, 36), x.stamp, 0.55);
  verb.addMono(I.thwack(), x.stamp, 0.25);
  const chime = I.bell(880 * Math.pow(2, (x.i * 2) / 12), 0.5, 1.6);
  fx.addMono(chime, x.reveal, 0.08); verb.addMono(chime, x.reveal, 0.06);  // a soft "truth" chime under the voice
}
// the beat drops out from the scratch until the next beat after the stamp
for (const x of myths) for (const b of [drums, bass, pad, keys]) MIX.gate(b, x.scratch + 0.04, x.resume);

// ---------- lightning: one thunderclap per bolt (on the beat) ----------
bolts.forEach((t, i) => {
  fx.addMono(I.noiseSweep(0.22, 7000, 900, { q: 0.8, pink: false, seed: 60 + i }), t, 0.14);
  fx.addMono(I.subBoom(1.1, 70, 30), t, 0.16);
});

// ---------- the call to action: the button press and the bell ----------
fx.addMono(I.woodTick(1.4), ev.tap, 0.9);       // a sharp click exactly on the press
fx.addMono(I.pop(2400, 77), ev.tap, 0.5);
fx.addMono(I.thud(120, 0.06, 78), ev.tap, 0.5);
[0, 0.16].forEach((d, i) => { const b = I.bell(1568 + i * 330, 0.9, 2.4); fx.addMono(b, ev.bell + d, 0.22); verb.addMono(b, ev.bell + d, 0.15); });

// ---------- the narration (Kokoro, made by tools/kokoro_vo.py), placed by the score ----------
for (const line of sc.vo) {
  const b = MIX.loadAudio(path.join(__dirname, 'vo', line.id + '.wav'), { at: line.at, gain: 1, length: DURATION });
  b.mixInto(voice, 1);
}

// ---------- mix ----------
MIX.duck([drums, bass, pad, keys], voice, { depth: 0.72, release: 0.3 });   // the music dips under every word
const stems = { drums, bass, pad, keys, fx, verb: reverb(verb, { room: 0.7, damp: 0.4 }), voice };
const GAIN = { drums: 0.5, bass: 0.75, pad: 1.6, keys: 0.9, fx: 0.38, verb: 0.8, voice: 2.1 };
const out = path.join(__dirname, 'out');
const mix = MIX.mixdown(stems, GAIN, { stemDir: process.env.STEMS ? out : null });
MIX.highpass(mix, 28);
MIX.fadeOut(mix, DURATION - 1.0, DURATION);
const M = MIX.master(mix, parseFloat(process.env.DRIVE || '0.8'), undefined, { lufs: process.env.LUFS ? parseFloat(process.env.LUFS) : -14 });
MIX.writeWav(path.join(out, 'music.wav'), mix);
console.log(`wrote out/music.wav (${DURATION.toFixed(2)}s${M.lufs !== undefined ? `, ${M.lufs.toFixed(1)} LUFS at drive ${M.drive.toFixed(2)}` : ''})`);
