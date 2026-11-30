"""Synthesizes the soundtrack (music + SFX) from timeline.json -> music.wav"""
import json, wave, numpy as np

SR = 44100
tl = json.load(open('timeline.json'))
TOTAL = tl['total']
N = int((TOTAL + 1.5) * SR)
mus = np.zeros(N); sfx = np.zeros(N)
rng = np.random.default_rng(7)

def env(n, a=0.005, d=0.15):
    t = np.arange(n) / SR
    return np.minimum(1, t / a) * np.exp(-t / d)

def add(buf, t, sig, g=1.0):
    i = int(t * SR)
    if i >= N: return
    sig = sig[:N - i]
    buf[i:i + len(sig)] += sig * g

def tone(f, dur, wave_='sine', a=0.005, d=0.15):
    n = int(dur * SR); t = np.arange(n) / SR
    ph = 2 * np.pi * f * t
    if wave_ == 'square': s = np.sign(np.sin(ph)) * 0.5
    elif wave_ == 'tri': s = 2 / np.pi * np.arcsin(np.sin(ph))
    elif wave_ == 'pluck': s = np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)
    else: s = np.sin(ph)
    return s * env(n, a, d)

def noise(dur, d=0.05):
    n = int(dur * SR); return rng.uniform(-1, 1, n) * env(n, 0.001, d)

def lp(x, k=8):
    return np.convolve(x, np.ones(k) / k, mode='same')

midi = lambda m: 440 * 2 ** ((m - 69) / 12)

# ---------- music ----------
BPM = 132; beat = 60 / BPM; bar = 4 * beat
major = [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]]      # C F G C
minor = [[45, 48, 52], [50, 53, 57], [52, 56, 59], [45, 48, 52]]      # Am Dm E Am
penta = [60, 62, 64, 67, 69, 72, 74, 76]

def scene_at(t):
    for s in tl['scenes']:
        if s['start'] <= t < s['start'] + s['dur']: return s
    return tl['scenes'][-1]

nbars = int(TOTAL / bar) + 1
for b in range(nbars):
    t0 = b * bar
    sc = scene_at(t0 + 0.01)
    mood = 'comb' if sc['n'] == 7 else 'sleep' if sc['n'] == 8 else 'out' if sc['n'] == 0 and t0 > 50 else 'fun'
    if mood == 'out' and t0 + bar > TOTAL: break
    prog = minor if mood == 'comb' else major
    ch = prog[b % 4]
    if mood == 'sleep':
        for m in ch:  # soft pad + music box
            add(mus, t0, tone(midi(m + 12), bar, 'tri', 0.3, 1.2), 0.05)
        for k in range(4):
            add(mus, t0 + k * beat, tone(midi(ch[k % 3] + 24), 0.8, 'sine', 0.002, 0.35), 0.09)
        continue
    for k in range(4):  # drums
        tb = t0 + k * beat
        if k in (0, 2):
            n = int(0.25 * SR); tt = np.arange(n) / SR
            add(mus, tb, np.sin(2 * np.pi * (50 + 90 * np.exp(-tt * 30)) * tt) * env(n, 0.001, 0.12), 0.5)
        else:
            add(mus, tb, lp(noise(0.2, 0.07), 3), 0.18)
        for h in (0, 0.5):
            add(mus, tb + h * beat, noise(0.05, 0.012), 0.05)
        root = ch[0] - 12 + (7 if k % 2 else 0)  # bouncy bass
        add(mus, tb, lp(tone(midi(root), 0.3, 'square', 0.003, 0.09), 6), 0.22)
        for m in ch:  # offbeat plucks
            add(mus, tb + beat / 2, tone(midi(m + 12), 0.25, 'pluck', 0.002, 0.07), 0.05)
    if mood == 'comb':  # tremolo strings of doom
        for k in range(16):
            add(mus, t0 + k * beat / 4, tone(midi(ch[0] + 24), 0.12, 'tri', 0.002, 0.05), 0.05)
    else:  # seeded melody
        for k in range(8):
            if rng.random() < 0.55:
                m = penta[rng.integers(len(penta))]
                add(mus, t0 + k * beat / 2, tone(midi(m), 0.3, 'pluck', 0.002, 0.12), 0.09)

# ---------- SFX tied to the animation clocks ----------
def bonk(t):
    n = int(0.35 * SR); tt = np.arange(n) / SR
    add(sfx, t, np.sin(2 * np.pi * (300 * np.exp(-tt * 6) + 80) * tt) * env(n, 0.001, 0.12), 0.7)
    add(sfx, t + 0.05, tone(midi(84), 0.3, 'tri', 0.002, 0.15), 0.25)

def pop(t):
    n = int(0.08 * SR); tt = np.arange(n) / SR
    add(sfx, t, np.sin(2 * np.pi * (400 + 2000 * tt / 0.08) * tt) * env(n, 0.001, 0.03), 0.45)

def slide(t, up=True, dur=0.6):
    n = int(dur * SR); tt = np.arange(n) / SR
    f = (500 + 1400 * tt / dur) if up else (1400 - 900 * tt / dur)
    add(sfx, t, np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 + 0.3 * np.sin(2 * np.pi * 6 * tt)) * env(n, 0.03, dur), 0.3)

def swoosh(t, dur=0.4, g=0.25):
    n = int(dur * SR); tt = np.arange(n) / SR
    s = lp(rng.uniform(-1, 1, n), 4) * np.sin(np.pi * tt / dur) ** 2
    add(sfx, t, s, g)

for s in tl['scenes']:
    st, du, n = s['start'], s['dur'], s['n']
    end = st + du
    if st > 0: swoosh(st - 0.2)
    if n == 2:
        k = 0
        while st + 7 * k + 1.4 < end: bonk(st + 7 * k + 1.4); k += 1
    if n == 3:
        k = 0.0
        while st + k < end: swoosh(st + k, 1.2, 0.12); k += 1.6
    if n == 4:
        k = 0.0
        while st + k < end:
            add(sfx, st + k, lp(noise(0.12, 0.05), 2), 0.12); k += 0.35
    if n == 5:
        for i in range(5):
            for j in range(2):
                if i == 2 and j == 0: continue
                d = (i * 2 + j) * 0.45
                c = 0
                while st + d + 6 * c < end: pop(st + d + 6 * c + 0.05); c += 1
    if n == 6:
        k = 0
        while st + 1.5 * k < end:
            add(sfx, st + 1.5 * k, tone(midi(72 + 2 * (k % 5)), 0.2, 'sine', 0.002, 0.08), 0.3); k += 1
    if n == 7:
        k = 0
        while st + 4 * k + 1.84 < end: slide(st + 4 * k + 1.84); k += 1
    if n == 8:
        slide(st + 0.5, up=False, dur=1.4)
# intro sting & ending "ta-da"
for i, m in enumerate([60, 64, 67, 72]): add(sfx, 0.1 + i * 0.12, tone(midi(m), 0.5, 'square', 0.002, 0.2), 0.12)
for m in (48, 60, 64, 67, 72): add(sfx, TOTAL - 1.3, tone(midi(m), 1.6, 'pluck', 0.002, 0.6), 0.12)

mix = mus * 0.9 + sfx
t = np.arange(N) / SR
mix *= np.clip((TOTAL + 0.3 - t) / 1.2, 0, 1)  # fade out
mix = np.tanh(mix * 1.2)
mix *= 0.89 / np.max(np.abs(mix))
pcm = (mix * 32767).astype(np.int16)
with wave.open('music.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
print('wrote music.wav', round(N / SR, 1), 's')
