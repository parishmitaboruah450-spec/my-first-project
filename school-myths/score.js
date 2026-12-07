// THE SCORE — "5 things school got WRONG". The single source of truth for music AND picture.
// The narration (vo/voice-data.js, made by tools/kokoro_vo.py) sets the clock: every take is placed here, and the
// stamps, cuts, captions and hits are timed from those takes. song.js and film.js both read these same events.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const VD = node ? require('./vo/voice-data') : globalThis.VO_DATA;
  const { m, makeClock, makeChords } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  const STYLE = 'chalk';
  const clock = makeClock({ bpm: 96, offset: 0.05 }); // boom-bap: 1 beat = 0.625s
  const { T, BEAT } = clock;

  // next beat at or after t
  const snap = (t) => clock.OFFSET + Math.ceil((t - clock.OFFSET) / BEAT - 1e-6) * BEAT;
  const take = (id) => VD.segments.find((s) => s.id === id);
  const vo = [];
  const say = (id, at, caption = true) => {
    const s = take(id);
    const line = { id, at, d: s.d, end: at + s.d, caption, words: s.words.map((w) => ({ w: w.w, t: at + w.t, end: at + w.end })) };
    vo.push(line);
    return line;
  };

  // ---------- the hook ----------
  const ev = { open: clock.OFFSET };
  const h1 = say('h1', 0.3);
  const h2 = say('h2', h1.end + 0.22);

  // ---------- the five myths: claim (q) -> record scratch -> STAMP -> debunk (a) -> the truth appears ----------
  const DEFS = [
    { id: 'm1', label: 'WRONG!', topic: 'COLUMBUS', facts: ['Eratosthenes measured Earth', 'around 240 BC'] },
    { id: 'm2', label: 'NOPE!', topic: 'NAPOLEON', facts: ['about 5’7” (170 cm)', '“Little Boney” = British cartoons'] },
    { id: 'm3', label: 'NO!', topic: 'GREAT WALL', facts: ['a few metres wide', 'seen from 400 km up'] },
    { id: 'm4', label: 'STILL WRONG!', topic: 'YOUR BRAIN', facts: ['scans light up', 'almost every region'] },
    { id: 'm5', label: 'BUSTED!', topic: 'LIGHTNING', facts: ['Empire State Building', 'struck 20+ times a year'], revealAt: /^Empire/ },
  ];
  let t = snap(h2.end + 0.12);
  const myths = DEFS.map((def, i) => {
    const start = t;
    const q = say(def.id + 'q', start + 0.15, false); // the claim is chalked on the board as it is said
    const scratch = q.end + 0.02; // the beat stops with a record scratch...
    const stamp = q.end + 0.3; // ...and the stamp lands in the breath before the debunk
    const a = say(def.id + 'a', stamp + 0.26);
    const firstPhraseEnd = a.words.find((w) => /[!,]$/.test(w.w)) || a.words[0];
    const named = def.revealAt && a.words.find((w) => def.revealAt.test(w.w));
    const reveal = named ? named.t : firstPhraseEnd.end + 0.05; // the truth appears as the explanation starts
    const end = snap(a.end + 0.2);
    t = end;
    return { ...def, i, n: i + 1, start, q, scratch, stamp, a, reveal, end, resume: snap(stamp + 0.2) };
  });

  // lightning (myth 5): one bolt on every beat once the truth is shown, each one a thunder hit
  const m5 = myths[4];
  const bolts = [];
  for (let b = snap(m5.reveal); b < m5.end - 0.2; b += BEAT) bolts.push(b);

  // ---------- the call to action ----------
  const ctaStart = t;
  const cta = say('cta', ctaStart + 0.15);
  ev.tap = cta.end + 0.12; // the subscribe button is pressed after the line, not on top of a word
  ev.bell = ev.tap + 0.55;
  const DURATION = Math.ceil((ev.bell + 1.5) * FPS) / FPS;
  const BARS = Math.ceil((DURATION - clock.OFFSET) / clock.BAR) + 1;

  const S = { hook: [0, myths[0].start] };
  myths.forEach((x) => { S[x.id] = [x.start, x.end]; });
  S.cta = [ctaStart, DURATION];

  // ---------- harmony: a 4-bar boom-bap loop in A minor ----------
  const loop = ['Am7', 'Dm7', 'Fmaj7', 'E7'];
  const rows = [];
  for (let b = 0; b < BARS; b++) rows.push([b, 0, 4, loop[b % 4]]);
  const { chords, chordAt } = makeChords(clock, {
    Am7: { notes: ['G3', 'C4', 'E4', 'A4'], bass: 'A1' },
    Dm7: { notes: ['F3', 'A3', 'C4', 'D4'], bass: 'D2' },
    Fmaj7: { notes: ['E3', 'A3', 'C4', 'F4'], bass: 'F1' },
    E7: { notes: ['D3', 'G#3', 'B3', 'E4'], bass: 'E2' },
  }, rows);

  // ---------- captions: the narration word by word (the claims are written on the board instead) ----------
  const subtitles = [];
  for (const line of vo.filter((l) => l.caption)) {
    let chunk = [];
    const flush = () => { if (!chunk.length) return; subtitles.push({ t: chunk[0].t, end: chunk[chunk.length - 1].end + 0.12, text: chunk.map((w) => w.w).join(' '), words: chunk.map((w) => ({ w: w.w, t: w.t })) }); chunk = []; };
    line.words.forEach((w) => { chunk.push(w); if (chunk.length >= 5 || /[.!?,]$/.test(w.w)) flush(); });
    flush();
  }
  for (let i = 0; i < subtitles.length - 1; i++) subtitles[i].end = Math.min(subtitles[i].end, subtitles[i + 1].t - 0.02);

  // ---------- named moments (sync 'av' = verify measures that the sound and the picture hit together) ----------
  const markers = { open: { t: ev.open, sync: 'av' }, tap: { t: ev.tap, sync: 'av' } };
  myths.forEach((x) => { markers['stamp' + x.n] = { t: x.stamp, sync: 'av' }; markers['truth' + x.n] = x.reveal; });

  const poster = { title: '5 Things School Got WRONG', sub: 'myths you were taught', frames: [myths[0].stamp + 0.4] };

  const SCORE = { FPS, FORMAT, W, H, SAFE, WIDE, STYLE, DURATION, BARS, clock, T, BEAT, S, m, chords, chordAt, ev, vo, h1, h2, myths, bolts, cta, subtitles, markers, poster, snap };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
