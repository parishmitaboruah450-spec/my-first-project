// THE SCORE — single source of truth for music AND picture.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;

  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);   // 1080 × 1920
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;              // false for 9:16

  // 110 BPM — bright, crafty pacing; 1 beat ≈ 0.545 s, 1 bar ≈ 2.18 s
  const clock = makeClock({ bpm: 110, offset: 0.5 });
  const { T, BEAT } = clock;

  // 17 bars of content + 1 s tail  ≈  38 s total
  const DURATION = T(17) + 1.5;

  const S = {
    title:     [0,        T(2)],
    materials: [T(2),     T(4)],
    cut:       [T(4),     T(7)],
    paint:     [T(7),     T(10)],
    details:   [T(10),    T(12)],
    dry:       [T(12),    T(14)],
    squish:    [T(14),    T(17)],
    finale:    [T(17),    DURATION],
  };

  const ev = {
    materials: T(2),
    step1:     T(4),
    step2:     T(7),
    step3:     T(10),
    step4:     T(12),
    squish:    T(14),
    done:      T(17),
  };

  // Material pop events — one per beat in bar 2
  const materialPops = [
    { t: T(2, 0), type: 'foam' },
    { t: T(2, 1), type: 'scissors' },
    { t: T(2, 2), type: 'paint' },
    { t: T(2, 3), type: 'brush' },
  ];

  // Scissors snip sounds during cut step
  const snips = [];
  for (let i = 0; i < 8; i++) {
    snips.push({ t: T(4) + 0.3 + i * 0.35, pan: i % 2 === 0 ? -0.3 : 0.3 });
  }

  // Paint brush strokes
  const paintStrokes = [];
  for (let i = 0; i < 8; i++) {
    paintStrokes.push({ t: T(7) + 0.3 + i * 0.3, pan: i % 2 === 0 ? -0.35 : 0.35 });
  }

  // Squish bounce pulses (every beat in squish section)
  const squishPulses = [];
  for (let i = 0; i < 12; i++) squishPulses.push({ t: T(14) + i * BEAT });

  // Melody: happy C major two-bar phrases in 8th-note grid
  const MELODY = {
    A: [['C5', 0, 2], ['E5', 2, 1], ['G5', 3, 1], ['A5', 4, 2], ['G5', 6, 2]],
    B: [['E5', 0, 2], ['D5', 2, 2], ['C5', 4, 4]],
    C: [['G5', 0, 2], ['A5', 2, 1], ['G5', 3, 1], ['E5', 4, 2], ['D5', 6, 2]],
    D: [['D5', 0, 2], ['E5', 2, 2], ['G5', 4, 4]],
  };
  const PATS = [MELODY.A, MELODY.B, MELODY.C, MELODY.D];
  const melody = [];
  for (let bar = 0; bar < 17; bar++) melody.push(...placeBar(clock, PATS[bar % 4], bar));

  // Chord harmony: C – F – Am – G loop
  const { chords, chordAt } = makeChords(clock, {
    C:  { notes: ['G3', 'C4', 'E4'], bass: 'C2' },
    F:  { notes: ['A3', 'C4', 'F4'], bass: 'F2' },
    Am: { notes: ['A3', 'C4', 'E4'], bass: 'A1' },
    G:  { notes: ['B3', 'D4', 'G4'], bass: 'G1' },
  }, [
    [0,  0, 4, 'C'],  [1,  0, 4, 'F'],
    [2,  0, 4, 'C'],  [3,  0, 4, 'G'],
    [4,  0, 4, 'C'],  [5,  0, 4, 'F'],
    [6,  0, 4, 'Am'], [7,  0, 4, 'G'],
    [8,  0, 4, 'C'],  [9,  0, 4, 'F'],
    [10, 0, 4, 'Am'], [11, 0, 4, 'G'],
    [12, 0, 4, 'C'],  [13, 0, 4, 'F'],
    [14, 0, 4, 'C'],  [15, 0, 4, 'G'],
    [16, 0, 4, 'C'],
  ]);

  // Named moments for render.js commands (@step1, @squish, etc.)
  const markers = {
    materials: { t: ev.materials, sync: 'av' },
    step1:     { t: ev.step1,     sync: 'av' },
    step2:     { t: ev.step2,     sync: 'av' },
    step3:     { t: ev.step3,     sync: 'av' },
    step4:     { t: ev.step4,     sync: 'av' },
    squish:    { t: ev.squish,    sync: 'av' },
    done:      { t: ev.done,      sync: 'av' },
  };

  // Voiceover lines — read by Voice.speak in song.js
  const vo = [
    { at: 0.5,                  text: 'Hey! Let\'s make a squishy toy!',                        who: 'narrator' },
    { at: ev.materials + 0.2,   text: 'You\'ll need foam, scissors, paint, and a brush.',        who: 'narrator' },
    { at: ev.step1 + 0.3,       text: 'Step one: cut your foam into a bread loaf shape.',        who: 'narrator' },
    { at: ev.step2 + 0.3,       text: 'Step two: paint it with a base color. Pink looks great!', who: 'narrator' },
    { at: ev.step3 + 0.3,       text: 'Step three: add cute eyes and a smile.',                  who: 'narrator' },
    { at: ev.step4 + 0.3,       text: 'Step four: let it dry for two to three hours.',           who: 'narrator' },
    { at: ev.squish + 0.3,      text: 'Step five: squeeze it and watch it slowly spring back!',  who: 'narrator' },
    { at: ev.done + 0.5,        text: 'You made your very own squishy!',                         who: 'narrator' },
  ];

  const SCORE = {
    FPS, FORMAT, W, H, SAFE, WIDE, DURATION,
    clock, T, BEAT, S, m,
    chords, chordAt,
    ev, markers, vo,
    melody, materialPops, snips, paintStrokes, squishPulses, MELODY, PATS,
  };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
