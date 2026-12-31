"""Credits filmi: kredi/film.mp4 (dans videosu arka arkaya, kendi müziği ve sahnenin komik efektleri tek dosyada).

Kullanım: python3 scripts/kredi.py <kareler klasörü (0001.jpg…, 30 kare/sn)> <müzik.wav (bir tur)>
Efektlerin zamanı src/kredi-sahne.js içindeki `ses` listesinden gelir; sahne değişince film yeniden üretilir. Asıl video ve fotoğraflar depoda durmaz.
"""
import json, pathlib, subprocess, sys, tempfile, wave
import numpy as np

ROOT, sr = pathlib.Path(__file__).resolve().parent.parent, 44100
rng = np.random.default_rng(5)


def T(d): return np.arange(int(d * sr)) / sr
def ton(f, d, a=8): f = np.broadcast_to(f, T(d).shape); return np.sin(2 * np.pi * np.cumsum(f) / sr) * np.exp(-a * T(d))


def gur(d, a, lo=0, hi=20000):  # süzülmüş gürültü
    x = rng.normal(0, 1, int(d * sr)); X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / sr); X[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(X, len(x)); return x / np.abs(x).max() * np.exp(-a * T(d))


def top(*l):
    y = np.zeros(max(int(o * sr) + len(x) for o, x in l))
    for o, x in l: y[int(o * sr):int(o * sr) + len(x)] += x
    return y


def yum(x, a, b): n, m, x = int(a * sr), int(b * sr), x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x


E = {
    'pop': ton(320 + 900 * np.minimum(T(.13) / .09, 1) ** 2, .13, 14),
    'boing': np.sin(2 * np.pi * np.cumsum(190 + 110 * np.sin(2 * np.pi * 13 * T(.42)) * np.exp(-4 * T(.42)) + 140 * T(.42)) / sr) * np.exp(-6 * T(.42)),
    'cin': top((0, .6 * ton(2093, .7, 6)), (0, .35 * ton(4186, .5, 9)), (.11, .6 * ton(2637, .8, 6))),
    'dut': top(*[(o, .2 * np.sign(ton(392, .13, 2)) + .4 * ton(494, .13, 2)) for o in (0, .18)]),
    'firca': top(*[(i * .19, gur(.16, 9, 900, 5000) * np.sin(np.pi * T(.16) / .16)) for i in range(5)]),
    'gum': top((0, ton(95 * np.exp(-T(.6) * 5) + 38, .6, 7)), (0, .6 * gur(.3, 14, 60, 1600))),
    'sap': top((0, gur(.09, 45, 500, 7000)), (0, .6 * ton(240 * np.exp(-T(.15) * 8) + 90, .15, 20))),
    'tik': ton(1175, .16, 22),
    'cirt': yum(gur(.55, 3.2, 1200, 9000) * (.55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(60 + 130 * T(.55)) / sr))), .005, .12),
}

if __name__ == '__main__':
    kare, muzik = sys.argv[1:3]
    M = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "import('./src/kredi-sahne.js').then(m => console.log(JSON.stringify({ ses: m.ses, L: m.L, SON: m.SON })))"], cwd=ROOT))
    y = np.zeros(int((M['SON'] + 1) * sr))
    for a, k, v in M['ses']:
        x = E[k] / np.abs(E[k]).max() * v; i = int(a * sr); n = min(len(x), len(y) - i); y[i:i + n] += x[:n]
    with tempfile.TemporaryDirectory() as d:
        with wave.open(f'{d}/e.wav', 'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.tanh(y * .9) * .34 * 32767).astype('<i2').tobytes())
        L, SON, n = M['L'], M['SON'], int(M['SON'] / M['L']) + 1; st = 'aformat=channel_layouts=stereo,aresample=44100'
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', '30', '-i', f'{kare}/%04d.jpg', '-i', muzik, '-i', f'{d}/e.wav', '-filter_complex',
                        f'[0:v]trim=duration={L},hqdn3d=3:2:6:5,scale=640:362:flags=lanczos,loop={n - 1}:{round(L * 30)}:0,setpts=N/30/TB,format=yuv420p[v];'
                        f'[1:a]{st},atrim=duration={L},afade=t=in:d=0.05,afade=t=out:st={L - .25}:d=0.25,aloop={n - 1}:{round(L * sr)}:0[m];[2:a]{st}[e];'
                        f'[m][e]amix=inputs=2:normalize=0,alimiter=limit=0.9,afade=t=out:st={SON - 1.8}:d=1.8[a]',
                        '-map', '[v]', '-map', '[a]', '-t', str(SON), '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-profile:v', 'main', '-g', '90', '-c:a', 'aac', '-b:a', '112k',
                        '-map_metadata', '-1', '-movflags', '+faststart', str(ROOT / 'kredi/film.mp4')], check=True)
