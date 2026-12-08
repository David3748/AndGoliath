# cymbal crash + low boom, synthesized (no samples), 44.1k stereo wav
import math, random, struct, wave, sys
SR = 44100; DUR = 5.0; N = int(SR * DUR)
random.seed(7)
class BQ:
    def __init__(s, kind, f, q=0.707):
        w = 2 * math.pi * f / SR; a = math.sin(w) / (2 * q); c = math.cos(w)
        if kind == 'hp': b = [(1 + c) / 2, -(1 + c), (1 + c) / 2]
        elif kind == 'lp': b = [(1 - c) / 2, 1 - c, (1 - c) / 2]
        else: b = [a, 0, -a]  # bandpass
        a0 = 1 + a; s.b = [x / a0 for x in b]; s.a = [-2 * c / a0, (1 - a) / a0]; s.z = [0, 0, 0, 0]
    def __call__(s, x):
        x1, x2, y1, y2 = s.z
        y = s.b[0] * x + s.b[1] * x1 + s.b[2] * x2 - s.a[0] * y1 - s.a[1] * y2
        s.z = [x, x1, y, y1]; return y
def cym(seed):
    random.seed(seed)
    hp1, hp2 = BQ('hp', 3200, 0.8), BQ('hp', 3200, 0.8)
    bp = BQ('bp', 7500, 0.9); hpm = BQ('hp', 2500, 0.7); hpm2 = BQ('hp', 2500, 0.7)
    freqs = [f * 1.7 for f in (205.3, 304.4, 369.6, 522.7, 540.0, 800.0)] + [1310.0, 1577.0, 2117.0, 2896.0, 3431.0, 4733.0]
    ph = [random.random() for _ in freqs]
    out = []
    for i in range(N):
        t = i / SR
        att = min(1.0, t / 0.0015)
        env = att * (0.55 * math.exp(-t / 0.09) + 0.45 * math.exp(-t / 1.6))   # bright splash + long wash
        envw = att * math.exp(-t / 2.4)
        n = random.uniform(-1, 1)
        noise = hp2(hp1(n))
        wash = bp(n)
        # metallic partials with slow shimmer
        m = 0.0
        for k, f in enumerate(freqs):
            ph[k] = (ph[k] + f * (1 + 0.002 * math.sin(t * (3 + k))) / SR) % 1.0
            m += 1.0 if ph[k] < 0.5 else -1.0
        metal = hpm2(hpm(m / len(freqs)))
        out.append(noise * env * 0.9 + wash * envw * 0.9 + metal * env * 0.55)
    return out
L = cym(11); R = cym(23)
# boom: pitch-dropping sine body + soft knock, a touch of saturation
lp = BQ('lp', 900, 0.7); boom = []; phs = 0.0
for i in range(N):
    t = i / SR
    f = 34 + 62 * math.exp(-t * 11)
    phs += 2 * math.pi * f / SR
    body = math.sin(phs) * math.exp(-t * 2.2) * min(1, t / 0.003)
    knock = lp(random.uniform(-1, 1)) * math.exp(-t / 0.018) * 2.2
    boom.append(math.tanh((body * 1.3 + knock) * 1.4) * 0.9)
def wav(path, chans):
    w = wave.open(path, 'wb'); w.setnchannels(len(chans)); w.setsampwidth(2); w.setframerate(SR)
    pk = max(max(abs(v) for v in c) for c in chans)
    fr = bytearray()
    for i in range(N):
        for c in chans: fr += struct.pack('<h', int(max(-1, min(1, c[i] / pk * 0.95)) * 32767))
    w.writeframes(bytes(fr)); w.close()
wav(sys.argv[1] + '/cymbal.wav', [L, R])
wav(sys.argv[1] + '/boom.wav', [boom])
