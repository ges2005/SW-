"""Düşman askerlerinin sözsüz sesleri: ses/c-<tür>-<sıra>.mp3 (olum: ölürken, bagir: savaşırken, dev: dev kükremesi).

Kullanım: python3 scripts/cries.py <model klasörü>  (sonra scripts/voices.py listeyi günceller)
Piper'a tek ünlü okutulur; perde zamanla kaydırılır, ses biraz çatlatılır. Modeller CC0 ya da kamu malıdır.
"""
import pathlib, subprocess, sys, tempfile, wave
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

ROOT, MODELS, SR = pathlib.Path(__file__).resolve().parent.parent, pathlib.Path(sys.argv[1]), 22050
F, N = 'tr_TR-fahrettin-medium', 'no_NO-talesyntese-medium'
# (model, okunan ünlü, perde başı, perde sonu, uzunluk, çatlaklık)
CRIES = {
    'olum': [(F, 'Aaaah!', 1.9, 1.0, 0.8, 1.8), (F, 'Aaah!', 1.6, 0.85, 0.7, 1.8), (N, 'Aaaah!', 1.8, 0.95, 0.85, 1.8), (F, 'Aaay!', 1.7, 1.1, 0.6, 1.8)],
    'bagir': [(N, 'Aaaa!', 1.7, 1.85, 0.6, 2.2), (N, 'Aaaah!', 2.0, 1.75, 0.5, 2.0), (N, 'Aaah!', 1.55, 1.35, 0.5, 1.8), (F, 'Aaay!', 1.95, 1.75, 0.5, 1.8)],
    'dev': [(F, 'Aaaaah!', 0.95, 0.68, 1.3, 3), (F, 'Aaaah!', 0.86, 0.64, 1.1, 2.6), (F, 'Aaay!', 0.98, 0.7, 1.2, 2.6)],
}


def make(voice, text, p0, p1, secs, drive):
    with tempfile.NamedTemporaryFile(suffix='.wav') as t:
        with wave.open(t.name, 'wb') as w:
            voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=3.2, noise_scale=0.4))
        with wave.open(t.name) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
    env = np.sqrt(np.convolve(x * x, np.ones(441) / 441, 'same')); on = np.where(env > 0.15 * env.max())[0]
    x = x[on[0]:on[-1]]
    n = int(secs * SR); rate = np.linspace(p0, p1, n); pos = np.cumsum(rate)
    span = len(x) - 1
    if pos[-1] > span:  # kayıt kısa kaldıysa ünlünün ortası ileri geri sarılarak uzatılır (tıklama olmaz)
        a, b = int(span * 0.35), int(span * 0.7); pos = np.where(pos <= b, pos, b - (b - a) + np.abs((pos - b) % (2 * (b - a)) - (b - a)))
    y = np.interp(pos, np.arange(len(x)), x); y /= np.abs(y).max() + 1e-9
    hiss = np.convolve(np.random.default_rng(n).normal(size=n), [1, -0.6], 'same') * np.sqrt(np.convolve(y * y, np.ones(441) / 441, 'same'))
    y = np.tanh((y + hiss * 0.22) * drive) * (1 + (0.18 if p0 < 1 else 0.06) * np.sin(np.arange(n) * 2 * np.pi * 27 / SR))  # nefesli, biraz çatlak; devde hırıltı
    fade = np.minimum(1, np.arange(n) / (0.02 * SR)) * np.minimum(1, (n - np.arange(n)) / (0.35 * n))
    return y * fade / 1.3


if __name__ == '__main__':
    loaded = {}
    for kind, items in CRIES.items():
        for i, (m, *a) in enumerate(items):
            if (ROOT / f'ses/c-{kind}-{i}.mp3').exists():
                continue  # var olan kayıt korunur; değişeni önce sil
            v = loaded.setdefault(m, None) or loaded.__setitem__(m, PiperVoice.load(next(MODELS.rglob(m + '.onnx')))) or loaded[m]
            pcm = (np.clip(make(v, *a), -1, 1) * 32000).astype('<i2').tobytes()
            subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af',
                            ('highpass=f=60,bass=g=4:f=120' if kind == 'dev' else 'highpass=f=120') + ',lowpass=f=6500,aecho=0.9:0.9:45:0.12,loudnorm=I=-16:TP=-1.5',
                            '-ar', str(SR), '-b:a', '40k', '-map_metadata', '-1', str(ROOT / f'ses/c-{kind}-{i}.mp3')], input=pcm, check=True)
