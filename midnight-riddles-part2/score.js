// THE SCORE: "The Midnight Riddles", a noir crime mystery in three riddles (vertical, for Reels).
// The single source of truth for music, voice AND picture.
(function () {
  const node = typeof require !== 'undefined';
  const U = node ? require('./engine/util') : globalThis.U;
  const MU = node ? require('./engine/music') : globalThis.MUSIC;
  const { m, makeClock, placeBar, makeChords } = MU;
  // which episode: 1 = up to the last riddle (cliffhanger), 2 = recap + the reveal, 0 = the whole story
  const PART = node ? require('./part') : globalThis.PART || 0;

  const FPS = 30;
  const FORMAT = U.pickFormat('9:16');
  const [W, H] = U.formatSize(FORMAT);
  const SAFE = U.safeArea(W, H);
  const WIDE = W / H > 1.2;
  // part 2 starts at bar 22: shifting the clock's offset moves every event at once
  const clock = makeClock({ bpm: 96, offset: PART === 2 ? 0.5 - 22 * 2.5 : 0.5 }); // 1 beat = 0.625s, 1 bar = 2.5s
  const { T, BEAT } = clock;
  const DURATION = PART === 1 ? T(33) : T(39) + 1.0; // part 1: 82s, part 2: 44.5s, whole: 99s

  // ---------- voices (Kokoro voices through the piper engine; "@" sets the speed) ----------
  const NARR = 'am_onyx@0.95', PRYCE = 'bm_george@1.05', ROSA = 'bf_emma@1.0', THIEF = 'af_nicole@1.0';

  // ---------- the three riddles: each line appears on the card as the thief whispers it ----------
  const RIDDLES = [
    { n: 1, a: 10, reveal: T(16), answer: 'A KEYBOARD!', lines: [
      ['I have keys, but open no locks.', T(10, 1)], ['I have space, but no room.', T(11, 2)],
      ['You can enter, but never go inside.', T(12, 2)], ['What am I?', T(13, 3)]] },
    { n: 2, a: 18, reveal: T(22), answer: 'FOOTSTEPS!', lines: [
      ['The more of me you take,', T(18, 1)], ['the more of me you leave behind.', T(19, 0)], ['What am I?', T(20, 0)]] },
    { n: 3, a: 24, reveal: T(29), answer: 'A CLOCK!', lines: [
      ['I have hands, but cannot clap.', T(24, 1)], ['I have a face, but cannot see.', T(25, 1.5)],
      ['I run all night, but never walk.', T(26, 1.5)], ['What am I?', T(27, 1.5)]] },
  ].map((r) => {
    const card = T(r.a);
    const count = [5, 4, 3, 2, 1].map((k, i) => ({ k, t: r.reveal - (5 - i) * BEAT }));
    const ticks = [];
    for (let t = card + BEAT; t < r.reveal - 1e-6; t += BEAT) ticks.push(t);
    return { ...r, card, count, ticks };
  });

  const ev = {
    thunder: T(0),
    title: [{ w: 'THE', t: T(2, 0) }, { w: 'MIDNIGHT', t: T(2, 1) }, { w: 'RIDDLES', t: T(2, 2) }],
    crime: T(3), note: T(6, 2),
    suspects: T(7), sus1: T(9, 1), sus2: T(9, 3),
    bong10: T(31, 0), bong11: T(31, 1), breath: T(31, 2),
    unmask: T(32), bark: T(35, 2),
    closed: T(36), end: T(39),
    cliff: T(29), follow: T(31, 2), // part 1's cliffhanger
    recap: T(22), // part 2's opening
  };
  ev.towerCut = RIDDLES[2].reveal; // the clock tower
  ev.midnight = T(31);
  const footprints = Array.from({ length: 7 }, (_, i) => ({ i, t: T(22, 0.5 + i * 0.5) }));

  const allVo = [
    { at: T(0, 1), text: 'Midnight. Rain. And somebody just robbed the City Museum.', who: 'narrator', voice: NARR },
    { at: T(3, 1), text: 'The Moonstone! Forty million dollars... gone!', who: 'curator', voice: PRYCE },
    { at: T(4, 3), text: 'The glass was smashed, but the alarm never rang. And the thief left me a note.', who: 'narrator', voice: NARR },
    { at: T(7, 1), text: "I didn't see a thing, Detective. I swear!", who: 'guard', voice: ROSA },
    { at: T(8, 1), text: 'Only two people had keys tonight. The curator. And the guard.', who: 'narrator', voice: NARR },
    ...RIDDLES.flatMap((r) => r.lines.map(([text, at]) => ({ at, text, who: 'thief', voice: THIEF }))),
    { at: T(14, 2), text: 'Can you solve it?', who: 'narrator', voice: NARR },
    { at: T(16, 1), text: "A keyboard. Rosa's keyboard. Somebody wanted me to blame her.", who: 'narrator', voice: NARR },
    { at: T(22, 0.5), text: 'Footsteps. Muddy ones. Size twelve. Rosa wears a size six.', who: 'narrator', voice: NARR },
    { at: T(29, 0.5), text: 'A clock. The old clock tower. And it was almost midnight.', who: 'narrator', voice: NARR },
    { at: T(32, 1), text: 'Evening, Mister Pryce.', who: 'detective', voice: NARR },
    { at: T(33, 0), text: 'How did you know?!', who: 'curator', voice: 'bm_george@1.1' },
    { at: T(33, 2), text: 'Mud on your shoes. Size twelve. And nobody loves riddles more than a curator.', who: 'detective', voice: NARR },
    { at: T(36, 1), text: 'The Moonstone went home. The riddles... I kept.', who: 'narrator', voice: NARR },
    { at: T(38, 0), text: PART === 2 ? 'Did you guess the thief?' : 'How many did you solve?', who: 'narrator', voice: NARR },
  ];
  const vo = PART === 1 ? [
    ...allVo.filter((l) => l.at < ev.cliff),
    { at: T(29, 0.5), text: 'Comment your answer. And tell me... who stole the Moonstone?', who: 'narrator', voice: NARR },
    { at: T(31, 2), text: 'Follow for part two.', who: 'narrator', voice: NARR },
  ] : PART === 2 ? [
    { at: T(22, 0.25), text: 'Previously... a stolen diamond. Two suspects. One last riddle.', who: 'narrator', voice: NARR },
    ...allVo.filter((l) => l.at >= T(24)),
  ] : allVo;

  const S = {
    intro: [0, T(3)], crime: [T(3), T(7)], suspects: [T(7), T(10)],
    riddle1: [T(10), T(18)], riddle2: [T(18), T(24)], riddle3: [T(24), T(31)],
    midnight: [T(31), T(32)], unmask: [T(32), T(36)], outro: [T(36), DURATION],
  };

  // ---------- harmony: D minor noir ----------
  const { chords, chordAt } = makeChords(clock, {
    Dm: { notes: ['D3', 'F3', 'A3', 'C4'], bass: 'D2' },
    Bb: { notes: ['D3', 'F3', 'Bb3', 'A3'], bass: 'Bb1' },
    Gm: { notes: ['D3', 'G3', 'Bb3', 'F4'], bass: 'G1' },
    A7: { notes: ['C#3', 'E3', 'G3', 'A3'], bass: 'A1' },
    Dm9: { notes: ['F3', 'A3', 'C4', 'E4'], bass: 'D2' },
  }, (() => {
    const rows = [], cyc = ['Dm', 'Bb', 'Gm', 'A7'];
    for (let b = 0; b < 36; b++) rows.push([b, 0, 4, b === 31 ? 'A7' : cyc[b % 4]]);
    for (let b = 36; b < 40; b++) rows.push([b, 0, 4, 'Dm9']);
    return rows;
  })());

  const HOOK = {
    a: [['D5', 0, 1], ['F5', 1, 1], ['A5', 2, 3], ['G#5', 5, 1], ['A5', 6, 2]],
    b: [['Bb5', 0, 2], ['A5', 2, 1], ['G5', 3, 1], ['F5', 4, 2], ['E5', 6, 2]],
    c: [['D5', 0, 1], ['F5', 1, 1], ['A5', 2, 2], ['D6', 4, 4]],
  };
  // the hook on e-piano under the title, and on brass after the unmask
  const keysMel = [...placeBar(clock, HOOK.a, 1), ...placeBar(clock, HOOK.b, 2)];
  const brassMel = [...placeBar(clock, HOOK.a, 34, -12), ...placeBar(clock, HOOK.c, 35, -12)];

  const markers = {
    thunder: { t: ev.thunder, sync: 'av' },
    crime: ev.crime, suspects: ev.suspects,
    card1: { t: RIDDLES[0].card, sync: 'av' }, reveal1: { t: RIDDLES[0].reveal, sync: 'av' },
    card2: { t: RIDDLES[1].card, sync: 'av' }, reveal2: { t: RIDDLES[1].reveal, sync: 'av' },
    card3: { t: RIDDLES[2].card, sync: 'av' }, reveal3: { t: RIDDLES[2].reveal, sync: 'av' },
    bong10: ev.bong10, breath: ev.breath,
    unmask: { t: ev.unmask, sync: 'av' },
    closed: { t: ev.closed, sync: 'av' },
    end: ev.end,
  };

  const inPart = (t) => t >= 0 && t < DURATION;
  for (const k of Object.keys(S)) { const [a0, a1] = S[k]; if (a1 <= 0 || a0 >= DURATION) delete S[k]; else S[k] = [Math.max(0, a0), Math.min(DURATION, a1)]; }
  for (const k of Object.keys(markers)) { const mk = markers[k]; const t = typeof mk === 'number' ? mk : mk.t; if (!inPart(t)) delete markers[k]; }
  if (PART === 1) {
    for (const k of ['reveal3', 'bong10', 'breath', 'unmask']) delete markers[k];
    markers.cliff = { t: ev.cliff, sync: 'av' }; markers.follow = ev.follow;
    delete S.midnight; delete S.unmask; S.riddle3 = [T(24), ev.cliff]; S.cliff = [ev.cliff, DURATION];
  }
  if (PART === 2) { S.recap = [0, T(24)]; delete S.riddle2; }
  const SCORE = { PART, inPart, FPS, FORMAT, W, H, SAFE, WIDE, DURATION, clock, T, BEAT, S, m, chords, chordAt, HOOK, ev, RIDDLES, footprints, keysMel, brassMel, vo, markers };
  if (node) module.exports = SCORE; else globalThis.SCORE = SCORE;
})();
