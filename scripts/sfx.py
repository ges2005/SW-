"""Savaş sesleri (ses/s-<ad>-<sıra>.mp3) ve ordu müzikleri (ses/m-<ordu>-sakin.mp3, -savas.mp3).

Kullanım: python3 scripts/sfx.py  (--ek: yalnızca sonradan eklenen sesler; numpy ve ffmpeg yeter; sonra scripts/voices.py ya da --liste listeyi günceller)
Hepsi burada hesapla üretilir, hazır kayıt kullanılmaz. Yeniçeri müziği kamu malı "Ceddin Deden" marşıdır (beste: Kaptanzade Ali Rıza Bey, 1881-1934), öteki ezgiler bu oyun için yazıldı.
Müzik döngüleri periyodiktir: dosya PAD + SÜRE + PAD uzunluğundadır, başı ve sonu döngünün devamıdır; oyun SÜRE kadarını dikişsiz döndürür.
"""
import json, pathlib, subprocess, sys, tempfile, wave
import numpy as np

SR, PAD = 32000, 0.25
OUT = pathlib.Path(__file__).resolve().parent.parent / 'ses'
rng = np.random.default_rng(1453)
T = lambda s: np.arange(int(s * SR)) / SR
noise = lambda s: rng.normal(size=int(s * SR))


def band(x, lo, hi, soft=0.25):  # FFT ile yumuşak kenarlı bant geçiren
    f = np.fft.rfftfreq(len(x), 1 / SR); g = 1 / (1 + (lo / np.maximum(f, 1)) ** (2 / soft)) / (1 + (f / hi) ** (2 / soft))
    return np.fft.irfft(np.fft.rfft(x) * g, len(x))


def norm(x, p=0.85): return x / (np.abs(x).max() + 1e-9) * p
def put(y, x, t):
    i = int(t * SR); n = min(len(x), len(y) - i)
    if n > 0: y[i:i + n] += x[:n]
def fades(x, a=0.002, r=0.02):
    n = len(x); k = np.arange(n) / SR; return x * np.minimum(1, k / a) * np.minimum(1, (n / SR - k) / r)
def room(x, s=0.5, mix=0.2, tail=True):  # küçük yankı
    h = noise(s) * np.exp(-T(s) * 6.5 / s); h = band(h, 200, 5000); h /= np.sqrt((h * h).sum()); n = len(x) + len(h)
    w = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n); y = np.concatenate([x, np.zeros(len(h))]) + w * mix
    return y if tail else y[:len(x)]


# ---- vuruş ve olay sesleri ----
def clang(f, dur=0.55, bright=1.0):  # çelik çeliğe: uyumsuz üst sesler, sert başlangıç
    t = T(dur); y = np.zeros(len(t))
    for r, a, d in [(1, .5, 9), (1.47, .7, 11), (2.09, .9, 13), (2.56, .6, 15), (3.39, .8, 18), (4.08, .5, 24), (5.12, .5, 30), (6.7, .35, 40)]:
        y += a * (bright if r > 2 else 1) * np.exp(-t * d) * np.sin(2 * np.pi * f * r * (1 + rng.uniform(-.006, .006)) * t + rng.uniform(0, 6))
    hit = band(noise(dur), 2500, 11000) * np.exp(-t * 70) * 1.6; scrape = band(noise(dur), 3500, 9000) * np.exp(-((t - .05) / .035) ** 2) * .35
    return norm(room(y * .5 + hit + scrape, .35, .16), .8)
def thud(f=110, dur=0.4, crack=.5):  # tok darbe
    t = T(dur); y = np.sin(2 * np.pi * (f * t + f * .9 * (1 - np.exp(-t * 28)) / 28)) * np.exp(-t * 13); return norm(y + band(noise(dur), 200, 1800) * np.exp(-t * 38) * crack * 1.2, .85)
def whoosh(dur, lo, hi, peak=.4):
    n = noise(dur); t = T(dur) / dur; env = np.where(t < peak, (t / peak) ** 2, ((1 - t) / (1 - peak)) ** 1.6); k = 6; y = np.zeros(len(n))
    for i in range(k): c = lo * (hi / lo) ** ((i + .5) / k); y += band(n, c * .75, c * 1.3) * np.exp(-((t - (i + .5) / k) * k / 1.6) ** 2)
    return y * env
def twang(f): t = T(.32); return sum(np.sin(2 * np.pi * f * k * t * (1 + .01 * np.exp(-t * 20))) * np.exp(-t * (16 + 7 * k)) / k for k in range(1, 6))
def arrow(k):
    y = np.zeros(int(.5 * SR)); put(y, twang(150 + 25 * k) * .5, 0); put(y, norm(whoosh(.26, 900, 4200 + 500 * k, .3), .7), .03); return norm(y, .7)
def thunk(k): t = T(.22); return norm(np.sin(2 * np.pi * (170 + 30 * k) * t) * np.exp(-t * 34) + band(noise(.22), 500, 3000) * np.exp(-t * 85) + .3 * np.sin(2 * np.pi * 37 * t * (1 + 3 * np.exp(-t * 9))) * np.exp(-t * 14), .75)
def drum(f=62, dur=.9, slap=.35):  # davul
    t = T(dur); return np.sin(2 * np.pi * (f * t + f * .8 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 5.5) + slap * band(noise(dur), 150, 1600) * np.exp(-t * 45) + .25 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t * 9)
def bell(f, dur=2.2, a=1): t = T(dur); return a * sum(q * np.exp(-t * d) * np.sin(2 * np.pi * f * r * t) for r, q, d in [(.5, .4, 1.4), (1, 1, 2), (1.19, .5, 2.6), (1.5, .4, 3), (2, .55, 3.6), (2.67, .3, 5), (4.1, .18, 8)])
def horn(f, dur, a=1, bright=9):  # boru, zurna benzeri sıcak ses
    t = T(dur); v = 1 + .004 * np.sin(2 * np.pi * 5.2 * t) * np.minimum(1, t * 3); ph = 2 * np.pi * np.cumsum(f * v) / SR; e = np.minimum(1, t / .07) * np.minimum(1, (dur - t) / .12); br = bright * (.35 + .65 * np.minimum(1, t / .12))
    return a * e * sum(np.exp(-k / br) * np.sin(k * ph) for k in range(1, 16) if f * k < SR * .45)
def chime(fs, gap, dur=.8): y = np.zeros(int((gap * len(fs) + dur) * SR)); [put(y, bell(f, dur, .5), i * gap) for i, f in enumerate(fs)]; return y


def sounds():
    s = {'celik': [clang(f, b) if False else clang(f, .5, b) for f, b in [(820, 1), (960, .9), (1130, .8), (700, 1.1), (1290, .7)]]}
    s['tok'] = [thud(f, .32, .9) for f in (150, 175, 130)]
    dv = []
    for f in (58, 50): y = np.zeros(int(1.1 * SR)); put(y, thud(f, .9, .7), 0); put(y, band(noise(.7), 80, 900) * np.exp(-T(.7) * 7) * .55, .03); put(y, clang(330, .5) * .25, 0); dv.append(norm(np.tanh(y * 1.6), .95))
    s['gum'] = dv
    s['yay'] = [arrow(k) for k in range(3)]; s['sap'] = [thunk(k) for k in range(2)]
    s['savur'] = [norm(whoosh(.3, 400, 2600, .45), .5), norm(whoosh(.26, 600, 3400, .4), .5)]
    y = np.zeros(int(.7 * SR)); put(y, thud(85, .4, 1), .12); put(y, clang(1500, .3, .5) * .22, .15); put(y, thud(110, .2, 1) * .4, .3); s['dus'] = [norm(y, .8)]
    y = np.zeros(int(2.6 * SR))  # ele geçirme: taş yükselir, boru kutlar
    put(y, band(noise(.7), 70, 700) * np.linspace(0, 1, int(.7 * SR)) ** 1.5 * .5, 0); put(y, drum(60) * 1.1, .62)
    for f, t, d in [(392, .62, .2), (523, .82, .2), (659, 1.02, .75)]: put(y, horn(f, d, .3) + horn(f / 2, d, .2), t)
    s['aldik'] = [norm(room(y, .6, .2), .85)]
    y = np.zeros(int(1.7 * SR)); [put(y, horn(f, d, .4, 6) + horn(f * 1.19, d, .2, 5), t) for f, t, d in [(220, 0, .3), (175, .32, .9)]]; put(y, drum(52), .32); s['kaybettik'] = [norm(room(y, .6, .2), .8)]
    s['seviye'] = [norm(room(chime([784, 988, 1175, 1568], .075), .5, .25), .6)]
    y = np.zeros(int(.4 * SR)); put(y, thud(240, .15, .6) * .6, 0); put(y, bell(1046, .35, .22), .03); s['asker'] = [norm(y, .45)]
    t = T(.07); s['tik'] = [norm(np.sin(2 * np.pi * 900 * t) * np.exp(-t * 90) + .5 * band(noise(.07), 1500, 6000) * np.exp(-t * 160), .4)]
    y = np.zeros(int(1.7 * SR)); [put(y, bell(f, .9, .6), .24 * i) for i, f in enumerate([880, 660, 880, 660, 880])]; s['alarm'] = [norm(y, .8)]
    # yetenekler
    y = room(chime([523, 659, 784, 1046, 1318], .1, 1.2), .9, .35); put(y, band(noise(1.6), 2000, 7000) * np.sin(np.pi * T(1.6) / 1.6) ** 2 * .06, 0); s['sifa'] = [norm(y, .75)]
    y = np.zeros(int(5.6 * SR))  # ok yağmuru: ilk yaylım, sonra seyrek düşen oklar
    for i in range(12): put(y, norm(whoosh(.45, 1600, 700, .75), .5) * rng.uniform(.4, 1), rng.uniform(0, .5)); put(y, thunk(i % 2) * rng.uniform(.3, .8), rng.uniform(.35, .95))
    for q in np.arange(.9, 5, .16): put(y, norm(whoosh(.3, 1900, 800, .8), .3) * rng.uniform(.3, .9), q); put(y, thunk(int(q * 7) % 2) * rng.uniform(.15, .45), q + .27)
    s['yagmur'] = [norm(y, .8)]
    y = np.zeros(int(3.6 * SR)); beat = 60 / 109  # mehter: düm tek tek / düm düm tek
    for b in range(6): put(y, drum(58, .9, .5) * (1 if b % 3 != 2 else .55), b * beat); put(y, drum(120, .3, .8) * .35, b * beat + beat / 2)
    for n, f in enumerate([587, 622, 740, 784, 740, 587]): put(y, horn(f, beat * .95, .22, 12), n * beat)
    s['mehter'] = [norm(room(y, .7, .2), .9)]
    y = np.zeros(int(3 * SR)); put(y, bell(262, 2.8, .7), 0); [put(y, np.sin(np.pi * T(2.6) / 2.6) ** .7 * sum(np.sin(2 * np.pi * f * h * T(2.6) * (1 + .002 * j)) / h ** 1.6 for h in range(1, 6) for j in (-1, 0, 1)) * .07, .05) for f in (262, 392, 523, 659)]; s['kalkan'] = [norm(room(y, 1, .4), .8)]
    n = 3.2; t = T(n); w = noise(n); lfo = .5 + .5 * np.sin(2 * np.pi * (.8 * t + .25 * np.sin(2 * np.pi * .5 * t))); y = (band(w, 250, 900) * lfo + band(w, 700, 2600) * (1 - lfo) * 1.2 + band(w, 60, 200) * .6) * np.sin(np.pi * np.clip(t / n, 0, 1)) ** .6; s['kum'] = [norm(y, .7)]
    y = np.zeros(int(2.8 * SR)); put(y, horn(98, 2, .5, 8) + horn(147, 2, .35, 8) + horn(98.7, 2, .4, 7), .05); put(y, drum(48, 1.1, .4) * 1.1, 0); put(y, drum(48, 1.1, .4), .5); put(y, band(noise(1.6), 300, 2500) * np.sin(np.pi * T(1.6) / 1.6) * .16, .3); s['ofke'] = [norm(np.tanh(room(y, .8, .3) * .9), .9)]
    # bitiş
    y = np.zeros(int(4.4 * SR)); [(put(y, horn(f, d, .3) + horn(f * 1.5, d, .16) + horn(f / 2, d, .25), t)) for f, t, d in [(392, 0, .22), (392, .25, .12), (392, .4, .12), (523, .55, .4), (494, 1, .2), (523, 1.22, .2), (659, 1.45, 1.7)]]; [put(y, drum(62) * .8, t) for t in (0, .55, 1, 1.45, 1.8, 2.1)]; [put(y, bell(f, 2, .2), 1.5 + i * .09) for i, f in enumerate([1046, 1318, 1568, 2093])]; s['zafer'] = [norm(room(y, .9, .25), .9)]
    y = np.zeros(int(4 * SR)); [put(y, horn(f, d, .35, 5) + horn(f * 1.2, d, .18, 5), t) for f, t, d in [(294, 0, .6), (262, .65, .6), (233, 1.3, .6), (196, 1.95, 1.6)]]; put(y, drum(46, 1.2), 0); put(y, drum(46, 1.2), 1.95); s['yenilgi'] = [norm(room(y, .9, .3), .8)]
    return s


# ---- müzik ----
NOTE = {n: i for i, n in enumerate(['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'])}
NOTE['Bk'] = 10.55  # segâh perdesi: si'nin iki koma pesi
hz = lambda n: 440 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def pluck(f, dur, a=1, bright=.5):  # telli çalgı (ud, lavta, arp): Karplus-Strong
    n = int(dur * SR); p = int(SR / f); b = band(np.concatenate([rng.uniform(-1, 1, p)] * 3), 60, 1500 + 6000 * bright)[p:2 * p]; y = np.zeros(n); y[:p] = b[:n] if n < p else b; frac = SR / f - p; g = .996 if f < 300 else .992
    for i in range(p, n, p): m = min(p, n - i); prev = y[i - p:i - p + m]; pr1 = np.concatenate([[y[i - p - 1] if i > p else 0], prev[:-1]]); y[i:i + m] = g * (.5 * prev + .5 * pr1)
    del frac
    return a * fades(y, .001, .05)
def reed(f, dur, a=1, vib=.006, br=11, grace=0):  # zurna: genizden, titremeli; grace: alttan kayarak girer
    t = T(dur); v = (1 - grace * np.exp(-t * 28)) * (1 + vib * np.sin(2 * np.pi * 5.8 * t) * np.clip(t * 4 - .6, 0, 1)); ph = 2 * np.pi * np.cumsum(f * v) / SR; e = np.minimum(1, t / .025) * np.minimum(1, np.maximum(0, dur - t) / .06)
    return a * e * sum((.3 if k == 1 else 1) * np.exp(-abs(k * f - 1400) / (br * 140)) * np.sin(k * ph) for k in range(1, 14) if k * f < SR * .45) * .5
def ney(f, dur, a=1):
    t = T(dur); v = (1 - .03 * np.exp(-t * 14)) * (1 + .007 * np.sin(2 * np.pi * 4.8 * t) * np.clip(t * 3 - .5, 0, 1)); ph = 2 * np.pi * np.cumsum(f * v) / SR; e = np.minimum(1, t / .07) * np.minimum(1, np.maximum(0, dur - t) / .1)
    return a * e * (np.sin(ph) + .35 * np.sin(2 * ph) + .18 * np.sin(3 * ph) + band(noise(dur), f * .9, f * 3)[:len(t)] * .22)
def bow(f, dur, a=1):  # yaylı (kuzey liri)
    t = T(dur); ph = 2 * np.pi * np.cumsum(f * (1 + .004 * np.sin(2 * np.pi * 5 * t) * np.minimum(1, t * 2))) / SR; e = np.minimum(1, t / .09) * np.minimum(1, np.maximum(0, dur - t) / .1)
    return a * e * sum(np.sin(k * ph) / k ** .9 * (1.6 if k in (3, 4, 5) else 1) for k in range(1, 12) if k * f < SR * .45) * (1 + .1 * band(noise(dur), 5, 40)[:len(t)]) * .45
def choir(f, dur, a=1): t = T(dur); e = np.minimum(1, t / .35) * np.minimum(1, np.maximum(0, dur - t) / .35); return a * e * sum(np.sin(2 * np.pi * f * d * h * t + h) / h * np.exp(-((h * f - 620) / 520) ** 2 * .5) for d in (.996, 1, 1.004) for h in range(1, 9)) * .4
tek = lambda a=1: a * (band(noise(.16), 900, 5200) * np.exp(-T(.16) * 48) + .5 * np.sin(2 * np.pi * 430 * T(.16)) * np.exp(-T(.16) * 40))
def zurnalar(f, dur, a=1):  # zurna takımı: üç zurna, hafif akortsuz ve bir an arayla girer
    y = np.zeros(int((dur + .03) * SR)); [put(y, reed(f * d, dur, a * g, .008, b, .045), o) for d, g, b, o in [(1, 1, 15, 0), (1.0045, .7, 18, .011), (.9955, .7, 12, .02)]]; return y
def koro(f, dur, a=1):  # erkek koro, zurnanın bir sekizli altından
    f = f / 2; t = T(dur); e = np.minimum(1, t / .05) * np.minimum(1, np.maximum(0, dur - t) / .09)
    return a * e * sum(np.sin(2 * np.pi * np.cumsum(f * d * h * (1 + .005 * np.sin(2 * np.pi * (4.6 + j * .4) * t + j))) / SR + h * j) / h ** .55 * (np.exp(-((h * f - 640) / 210) ** 2) + .5 * np.exp(-((h * f - 1080) / 190) ** 2) + .16 * np.exp(-((h * f - 2500) / 420) ** 2) + .1 * (h == 1)) for j, d in enumerate((.994, 1, 1.007)) for h in range(1, 20)) * .5
def kos(a=1):  # kös: iki yanı deri dev davul, derinden gürler
    t = T(1.3); return a * (.7 * np.sin(2 * np.pi * (56 * t + 34 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 4) + .55 * np.sin(2 * np.pi * (118 * t + 40 * (1 - np.exp(-t * 30)) / 30)) * np.exp(-t * 8) + band(noise(1.3), 140, 1100) * np.exp(-t * 30) * 1.1)  # 118 Hz'lik üst ses telefon hoparlöründe de duyulur
def nakkare(a=1, f=250): t = T(.14); return a * (np.sin(2 * np.pi * (f * t + 26 * (1 - np.exp(-t * 60)) / 60)) * np.exp(-t * 34) + band(noise(.14), 700, 3800) * np.exp(-t * 60) * .6)
def halile(a=1):  # büyük pirinç zil çifti: çarpışır ve uzun çınlar
    t = T(1.3); y = band(noise(1.3), 3200, 12500) * (np.exp(-t * 3.6) * .5 + np.exp(-t * 30)); return a * (y + sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 4) * .05 for f in (2310, 3170, 3890, 5230, 6470))) * .5
def cevgen(a=1):  # çevgen: sapı çıngıraklı alem
    t = T(.3); y = np.zeros(int(.36 * SR)); [put(y, np.sin(2 * np.pi * rng.uniform(5200, 8800) * t) * np.exp(-t * 26) * rng.uniform(.4, 1), rng.uniform(0, .05)) for _ in range(9)]; return a * y * .16
zil = lambda a=1: a * band(noise(.5), 5200, 13000) * np.exp(-T(.5) * 9) * .5


class Loop:
    def __init__(s, bpm, bars, beats=4): s.b = 60 / bpm; s.len = bars * beats * s.b; s.n = int(round(s.len * SR)); s.y = np.zeros(s.n)
    def put(s, x, beat):  # döngü sonunu aşan ses başa sarılır: dikiş duyulmaz
        i = int(beat * s.b * SR); idx = (i + np.arange(len(x))) % s.n; np.add.at(s.y, idx, x)
    def tune(s, inst, notes, at=0, gate=.95, **k):
        for n, d in notes:
            if n != '-': s.put(inst(hz(n), d * s.b * gate, **k), at)
            at += d
        return at
    def out(s, level, wet=.22):
        h = noise(.8) * np.exp(-T(.8) * 7); h = band(h, 200, 4200); h /= np.sqrt((h * h).sum()); w = np.fft.irfft(np.fft.rfft(s.y) * np.fft.rfft(h, s.n), s.n); y = s.y + w * wet
        y = np.tanh(y / (np.sqrt((y * y).mean()) * 4.2)); return y / np.sqrt((y * y).mean()) * level


def N(s): return [(a, float(b)) for a, b in (q.split(':') for q in s.split())]
def music():
    m = {}
    # Yeniçeri: "Ceddin Deden", hüseyni marş. Ezgi: Kaptanzade Ali Rıza Bey (1881-1934), kamu malı; mehter takımı düzeni bu oyun için yazıldı.
    # Sakin: uzaktan zurnalar, kös ve nakkare. Savaş: davul, halile, çevgen, boru ve erkek koro eklenir.
    ARA = N('E5:1 E5:1 E5:1 -:1 E5:1 E5:1 E5:1 -:1 E5:.5 E5:.25 E5:.25 E5:.5 F5:.5 E5:.5 D5:.5 C5:.5 E5:.5 D5:1 D5:1 D5:.25 E5:.25 C5:.25 E5:.25 D5:1 A4:1 F5:.75 E5:.25 D5:1 -:1') + N('D5:.75 C5:.25 E5:.75 D5:.25 C5:.75 Bk4:.25 A4:.75 Bk4:.25 C5:.75 D5:.25 Bk4:.75 G4:.25 A4:2') * 2
    SOZ = N('A4:1 E5:.75 E5:.25 E5:2 D5:.75 E5:.25 F5:.75 G5:.25 E5:2') * 2 + N('F5:.75 E5:.25 D5:1 E5:.75 D5:.25 C5:1 F5:1 E5:.75 D5:.25 D5:2') + N('F5:1 E5:.75 D5:.25 D5:2 E5:.75 D5:.25 C5:.75 Bk4:.25 A4:1 D5:1 D5:1 C5:.75 D5:.25 Bk4:1.5 G4:.5 A4:.75 Bk4:.25 C5:.75 Bk4:.25 A4:1 -:1') * 2
    n = 23; c, w = Loop(98, n), Loop(98, n); k = sum(d for _, d in ARA); assert k + sum(d for _, d in SOZ) == n * 4
    c.tune(zurnalar, ARA, 0, a=.24); c.tune(zurnalar, SOZ, k, a=.24); w.tune(zurnalar, ARA, 0, a=.42); w.tune(zurnalar, SOZ, k, a=.36); w.tune(koro, SOZ, k, a=.8, gate=.98)
    DEM = 'A D A D A A A A A A A A A D D D D A G A D A G'.split()  # borunun tuttuğu ses, ölçü başına
    for b in range(n):
        B4 = b * 4; son = b % 4 == 3 or b == n - 1
        for o, a in [(0, 1), (2, .72)]: c.put(kos(a * .95), B4 + o); w.put(kos(a * 1.15), B4 + o)
        for o, a in [(1, .5), (1.5, .32), (3, .55), (3.5, .25 if not son else .5)]: c.put(nakkare(a * .7), B4 + o)
        for o, a in [(0, 1), (.75, .4), (1, .55), (2, .95), (2.5, .5), (3, .6), (3.5, .45)]: w.put(drum(66, .7, .7) * a * .8, B4 + o)  # davul: düm te-ke düm düm tek tek
        for o in np.arange(0, 4, .25): w.put(nakkare(.5 if o % 1 == 0 else .3 if o % .5 == 0 else .18, 250 if o % 1 < .5 else 330), B4 + o)
        for o, a in [(0, 1), (1, .5), (2, .8), (3, .5)]: w.put(halile(a * .55), B4 + o); w.put(cevgen(a), B4 + o)
        c.put(cevgen(.5), B4); c.put(cevgen(.3), B4 + 2)
        if b % 4 == 0: c.put(halile(.16), B4)
        f = hz(DEM[b] + '3'); w.put(horn(f, w.b * 1.6, .13, 3), B4); w.put(horn(f, w.b * .7, .11, 3), B4 + 2); w.put(horn(f, w.b * .7, .11, 3), B4 + 3); c.put(horn(f / 2, c.b * 3.8, .1, 3), B4)
    m[0] = (c, w)
    # Ana ekran: "Bûselik Mehter", Zurnazen İbrahim Ağa (17. yüzyıl), gerçek bir mehter saz semaisi, kamu malı. Hafif düzen: ney, uzaktan tek zurna,
    # ud, yumuşak nakkare (yürük semai: düm tek tek düm tek), arada çevgen. Tek katmandır, savaş hâli yoktur.
    H1 = N('E5:.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 C5:.5 B4:.5 C5:.5 D5:.5 E5:1 G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 D5:.5 C5:.5 D5:.5 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 C5:.5 B4:.5 C5:.5 D5:.5 E5:1')
    SON = N('A4:.5 G4:.5 A4:.5 C5:.5 D5:.5 B4:.5 C5:.5 A4:.5 B4:.5 G4:.5 A4:1')
    H2 = N('A4:.5 G4:.5 A4:.5 B4:.5 C5:1 B4:.5 C5:.5 D5:.5 B4:.5 C5:.5 B4:.5 A4:.5 G4:.5 A4:.5 B4:.5 C5:1 B4:.5 C5:.5 D5:.5 B4:.5 C5:1 C5:.5 B4:.5 C5:.5 D5:.5 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5')
    H3 = N('G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 F#5:.5 G5:.5 A5:1 A5:.5 Bk5:.5 C6:.5 Bk5:.5 A5:1 G5:.5 F#5:.5 G5:.5 F#5:.5 E5:1 E5:1.5 A5:.5 E5:1 D5:.5 C5:.5 D5:.5 C5:.5 B4:1')
    H4 = N('A4:1 A4:1 E5:1 E5:.5 D5:.5 C5:.5 D5:.5 E5:1 A4:1 A4:1 E5:1 D5:.5 C5:.5 B4:.5 C5:.5 D5:1 B4:.5 C5:.5 D5:.5 E5:.5 C5:.5 D5:.5 E5:1.5 D5:.5 E5:1 A4:1 A4:1 E5:1 E5:.5 D5:.5 C5:.5 D5:.5 E5:1 A4:1 A4:1 E5:1 D5:.5 C5:.5 B4:.5 C5:.5 D5:1 B4:.5 C5:.5 D5:.5 E5:.5 D5:.5 F5:.5 E5:.5 D5:.5 C5:.5 B4:.5 A4:1')
    n = 38; c = Loop(106, n, 3); at = 0
    for k, (E, zn) in enumerate([(H1 + SON, 0), (H2 + SON, .13), (H3 + SON, .15), (H4 + SON, .17)]):
        c.tune(ney, E, at, a=.4)
        if zn: c.tune(reed, E, at, a=zn, br=9, grace=.04, vib=.007)
        c.put(halile(.1), at); at += sum(d for _, d in E)
    assert at == n * 3
    KOK = 'A A G A A A D A A G A G A A D A G D A E A G D A A A A D G A A A A D G A D A'.split()  # udun tuttuğu ses, ölçü başına
    for b in range(n):
        B3 = b * 3; f = hz(KOK[b] + ('2' if KOK[b] in 'AG' else '3')) * (2 if KOK[b] in 'AG' else 1)
        for o, q, a in [(0, 1, .5), (1, 1.5, .22), (1.5, 1, .34), (2, 2, .24)]: c.put(pluck(f * q, 1.2, a, .3), B3 + o)
        for o, a in [(0, .62), (1.5, .45)]: c.put(kos(a * .55), B3 + o)
        for o, a, h in [(.5, .4, 330), (1, .34, 330), (2, .42, 330), (2.5, .16, 250)]: c.put(nakkare(a * .5, h), B3 + o)
        c.put(cevgen(.3), B3)
        if b % 2: c.put(cevgen(.2), B3 + 2)
    m['menu'] = (c, None)
    # Haçlı: re dor, üçlü ölçü, beşli paralel ilahi
    A = N('D4:2 F4:1 E4:2 D4:1 F4:1 G4:1 A4:1 G4:3 A4:2 C5:1 B4:1 A4:1 G4:1 F4:1 E4:1 F4:1 D4:3'); c, w = Loop(108, 16, 3), Loop(108, 16, 3)
    for k in (0, 24): c.tune(choir, A, k, a=.5, gate=1.12); c.tune(choir, [(q, d) for q, d in N('A4:2 C5:1 B4:2 A4:1 C5:1 D5:1 E5:1 D5:3 E5:2 G5:1 F#5:1 E5:1 D5:1 C5:1 B4:1 C5:1 A4:3')], k, a=.26, gate=1.12)
    for b in range(16):
        r = ['D3', 'C3', 'F3', 'G3', 'A3', 'G3', 'F3', 'D3'][b % 8]; f = hz(r); [c.put(pluck(f * q, 1.1, .4, .35), b * 3 + o) for o, q in [(0, 1), (1, 1.5), (2, 2)]]
        if b % 4 == 0: c.put(bell(hz('D4'), 3, .28), b * 3)
        w.put(drum(50, 1, .5) * 1.2, b * 3); w.put(drum(68, .5, .6) * .6, b * 3 + 1.5); w.put(drum(68, .5, .6) * .8, b * 3 + 2); w.put(tek(.3), b * 3 + 1); w.put(tek(.25), b * 3 + 2.5)
        w.put(horn(f / 1, c.b * 1.4, .32, 7), b * 3); w.put(horn(f * 1.5, c.b * .8, .2, 7), b * 3 + 2)
        if b % 4 == 0: w.put(zil(1), b * 3); w.put(bell(hz('D3'), 2.5, .4), b * 3)
    w.tune(horn, A, 0, a=.24, bright=9); w.tune(horn, A, 24, a=.24, bright=9); m[1] = (c, w)
    # Sahrani: la hicaz, maksum usulü, ud ve ney
    A = N('A4:1.5 Bb4:.5 C#5:1 D5:1 E5:1.5 D5:.5 C#5:1 Bb4:1 C#5:.5 D5:.5 E5:1 F5:.5 E5:.5 D5:1 C#5:.5 Bb4:.5 A4:3'); B = N('E5:1 F5:.5 G5:.5 A5:2 G5:.5 F5:.5 E5:1 F5:.5 E5:.5 D5:1 E5:.5 D5:.5 C#5:.5 Bb4:.5 C#5:1 D5:1 C#5:.5 Bb4:.5 A4:3')
    c, w = Loop(98, 8), Loop(98, 8); c.tune(ney, A, 0, a=.34); c.tune(ney, B, 16, a=.34); ud = N('A3:.5 A3:.25 Bb3:.25 C#4:.5 E4:.5 D4:.5 C#4:.5 Bb3:.5 A3:.5')
    for b in range(8):
        c.tune(pluck, ud, b * 4, a=.5, bright=.3, gate=2)
        for o, a in [(0, 1), (2, .8)]: c.put(drum(78, .5, .4) * a * .8, b * 4 + o)
        for o in (.5, 1.5, 3): c.put(tek(.3), b * 4 + o)
        for o, a in [(0, 1.2), (.5, .5), (1.5, .6), (2, 1.2), (2.75, .5), (3, .8)]: w.put(drum(64, .6, .6) * a, b * 4 + o)
        for o in np.arange(0, 4, .25): w.put(tek(.42 if o % 1 == .5 else .2), b * 4 + o)
        w.put(zil(.6), b * 4 + 1); w.put(zil(.6), b * 4 + 3)
        for o, n in [(0, 'A2'), (.75, 'A2'), (1.5, 'Bb2'), (2, 'A2'), (3, 'G2')]: w.put(horn(hz(n), c.b * .6, .3, 6), b * 4 + o)
    w.tune(reed, A, 0, a=.26, br=10, grace=.05); w.tune(reed, B, 16, a=.26, br=10, grace=.05); m[2] = (c, w)
    # Viking: mi eolyen, dem sesi, yaylı ve ağır davul
    A = N('E4:2 G4:1 A4:1 B4:3 A4:1 G4:1 A4:.5 G4:.5 E4:1 D4:1 E4:4'); B = N('B4:2 D5:1 B4:1 A4:2 G4:1 A4:1 B4:1 A4:.5 G4:.5 D4:1 G4:1 E4:4'); c, w = Loop(84, 8), Loop(84, 8); c.tune(bow, A, 0, a=.36); c.tune(bow, B, 16, a=.36)
    for b in range(8):
        c.put(bow(hz('E2'), c.b * 4.2, .3), b * 4); c.put(bow(hz('B2'), c.b * 4.2, .18), b * 4)
        for o, a in [(0, 1), (1.5, .45), (2, .8)]: c.put(drum(54, 1, .3) * a, b * 4 + o)
        for i, n in enumerate(['E3', 'B3', 'E4', 'B3']): c.put(pluck(hz(n), 1, .26, .4), b * 4 + i + .5)
        for o, a in [(0, 1.4), (.5, .7), (1, 1), (1.5, .7), (2, 1.4), (2.5, .7), (3, 1), (3.25, .6), (3.5, .8)]: w.put(drum(48, .9, .6) * a, b * 4 + o)
        w.put(tek(.4), b * 4 + 1); w.put(tek(.4), b * 4 + 3)
        for o in np.arange(0, 4, .5): w.put(bow(hz(['E2', 'E2', 'D2', 'E2', 'G2', 'D2', 'E2', 'E2'][b]), c.b * .4, .4), b * 4 + o)
        if b % 2 == 0: w.put(horn(hz('E3'), c.b * 3, .24, 7) + horn(hz('B3'), c.b * 3, .15, 7), b * 4)
    w.tune(bow, A, 0, a=.3); w.tune(bow, B, 16, a=.3); m[3] = (c, w)
    return m


def ek():  # sonradan eklenenler: kendi zarıyla üretilir ki eski sesler ve müzikler değişmesin
    global rng; rng = np.random.default_rng(34)
    t = T(.75); su = band(noise(.75), 500, 5200) * (np.exp(-((t - .06) / .05) ** 2) + .55 * np.exp(-t * 7) * np.minimum(1, t / .05))  # cup: şapırtı, sonra damlalar
    for d, f in [(.0, 260), (.21, 620), (.3, 840), (.42, 720), (.53, 980)]:
        q = T(.12); put(su, np.sin(2 * np.pi * (f * q + f * 2.2 * q ** 2)) * np.exp(-q * 34) * (.9 if d == 0 else .42), d)
    t = T(.7); hisir = band(noise(.7), 1800, 8500) * sum(a * np.exp(-((t - c) / w) ** 2) for c, w, a in [(.06, .05, .9), (.19, .05, .7), (.31, .06, .8), (.46, .08, .45)]) * (.6 + .4 * np.sign(band(noise(.7), 20, 60)))  # yapraklar
    return {'su': [norm(su, .7)], 'hisir': [norm(hisir, .5)]}


def save(name, x, rate='48k'):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(x, -1, 1) * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-ac', '1', '-b:a', rate, '-map_metadata', '-1', str(OUT / f'{name}.mp3')], check=True)


if __name__ == '__main__':
    if '--ek' in sys.argv:  # yalnızca ek() sesleri: ötekilere dokunmaz
        E = ek(); [save(f's-{k}-{i}', fades(x)) for k, xs in E.items() for i, x in enumerate(xs)]
        f = OUT.parent / 'src' / 'sounds.js'; s = f.read_text(); a, b = s.index('SFX = ') + 6, s.index(';\nexport const LOOP'); f.write_text(s[:a] + json.dumps({**json.loads(s[a:b]), **{k: len(v) for k, v in E.items()}}) + s[b:]); sys.exit()
    S = sounds()
    for k, xs in S.items():
        for i, x in enumerate(xs): save(f's-{k}-{i}', fades(x))
    p = int(PAD * SR); lens = {}
    for a, (c, w) in music().items():
        assert w is None or c.n == w.n; lens[a] = c.n / SR
        for ad, l, lv in [('sakin', c, .13 if a not in (0, 'menu') else .115), ('savas', w, .15 if a else .14)]:
            if l: y = l.out(lv); save(f'm-{a}-{ad}', np.concatenate([y[-p:], y, y[:p], np.zeros(SR // 10)]), '56k')
    E = ek(); [save(f's-{k}-{i}', fades(x)) for k, xs in E.items() for i, x in enumerate(xs)]; S.update(E)
    (OUT.parent / 'src' / 'sounds.js').write_text('// scripts/sfx.py üretir, elle değiştirmeyin. SFX: ses adı -> kayıt sayısı; LOOP: müziklerin döngü süresi (sn; ordu numarası ya da ana ekran), PAD: dosya başındaki pay\n'
        f'export const SFX = {json.dumps({k: len(v) for k, v in S.items()})};\nexport const LOOP = {json.dumps(lens)}, PAD = {PAD};\n')
    (OUT / 'liste.json').write_text(json.dumps(sorted(f'ses/{f.name}' for f in OUT.glob('*.mp3')), indent=0) + '\n')
    print({k: len(v) for k, v in S.items()}, lens)
