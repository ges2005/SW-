"""src/voices.js ve src/sakalar.js içindeki sözleri ses/*.mp3 olarak üretir.

Kullanım: python3 scripts/voices.py <Supertonic klasörü> [<Whisper klasörü>] [--yeniden ad,ad…]
Gerekenler: pip install sherpa-onnx numpy, ffmpeg, node ve github.com/k2-fsa/sherpa-onnx sürümlerinden
  tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11 (kod MIT, model OpenRAIL-M; © Supertone Inc.)
  asr-models/sherpa-onnx-whisper-small (MIT; yoksa anlaşılırlık ölçülmez, yalnızca tonlamaya bakılır)
İnsan gibi duyulsun diye: her karakter ayrı bir kişidir (perde oynatılmaz), her söz birkaç kez okunur ve en anlaşılır,
en canlı okuma seçilir, üstüne sert işlem değil yalnızca hafif bir mekân yankısı eklenir.
Seslerin yapay zekâyla üretildiği README.md'de yazar.
"""
import difflib, json, pathlib, re, struct, subprocess, sys, tempfile, unicodedata
from concurrent.futures import ProcessPoolExecutor
import numpy as np
import sherpa_onnx as so

ROOT = pathlib.Path(__file__).resolve().parent.parent
ARG = [a for a in sys.argv[1:] if not a.startswith('--')]
YENI = sys.argv[sys.argv.index('--yeniden') + 1].split(',') if '--yeniden' in sys.argv else []
ARG = [a for a in ARG if a.split(',') != YENI]
MODEL, KULAK, SR, TUR = pathlib.Path(ARG[0]), pathlib.Path(ARG[1]) if len(ARG) > 1 else None, 44100, 7

# Kişiler: (modelin 10 sesinden karışım, hız, perde çarpanı). 0-4 kadın, 5-9 erkek. Devden ve hayvanlardan başkasının perdesi 1'dir.
KISI = {
    'asker0': ({5: 1}, 1.05, 1), 'asker1': ({7: 1}, 1.05, 1), 'asker2': ({8: 1}, 1.02, 1), 'asker3': ({6: 1}, 1.05, 1),
    'dev0': ({6: 0.6, 9: 0.4}, 1.1, 0.84), 'dev1': ({7: 0.5, 6: 0.5}, 1.1, 0.86), 'dev2': ({9: 1}, 1.1, 0.86), 'dev3': ({6: 1}, 1.1, 0.83),
    'magaza': ({8: 0.5, 5: 0.5}, 1.12, 1), 'odul': ({9: 0.6, 5: 0.4}, 1.08, 1), 'sira': ({7: 0.5, 9: 0.5}, 1.05, 1), 'puan': ({8: 0.6, 9: 0.4}, 1.02, 1),
    'geri': ({5: 0.5, 7: 0.5}, 1.08, 1), 'dil': ({9: 1}, 1.08, 1), 'reklam': ({7: 0.6, 5: 0.4}, 1.12, 1), 'gizli': ({8: 0.5, 7: 0.5}, 1, 1),
    'yuva': ({1: 1}, 1.05, 1.22), 'balik': ({8: 0.7, 5: 0.3}, 1.05, 1.1), 'koyun': ({9: 0.5, 5: 0.5}, 1.05, 1.06),
}
AD = list(KISI)
YAVAS = {'kidemli': 0.94, 'uyku': 0.9, 'devolum': 0.92, 'devcekil': 0.95}
BAGIR = {'saldir', 'guc', 'dev', 'zafer', 'devsaldir', 'us', 'kidemli', 'sinir', 'kaktus'}  # bağırırken insanın sesi tizleşir: böyle okuma yeğlenir
KORO = {'0-guc-0', '0-zafer-0'}  # hep bir ağızdan: üç ayrı asker haykırır
# Okunuşu yazılışından farklı olanlar. Konuşurken "bir daha" değil "bi daha" denir; <laugh>, <breath>, <sigh> gülme, nefes ve iç çekmedir.
OKU = {
    'Ver mehteri!': 'Ver mehterii!', 'Hihihi! Dur ağam, gıdıklanıyorum!': '<laugh> Hihihi! Dur ağam, gıdıklanıyorum!', 'Hohoho! Zırhın içinden nasıl gıdıkladın?': '<laugh> Hohoho! Zırhın içinden nasıl gıdıkladın?',
    'Hah hah! Sakalımda kuş uyuyordu, uyandırdın!': '<laugh> Hah hah! Sakalımda kuş uyuyordu, uyandırdın!', 'Beş dakika daha, anne...': '<breath> Beş dakka daha, anne...', 'Olum akıllı ol lan! Elin kolun rahat dursun!': 'Olum, akıllı ol lan! Elin kolun rahat dursun!',
    'Emret reis!': 'Emret, reis!', 'Buyur ağam!': 'Buyur, ağam!', 'Üs elden gidiyor reis!': 'Üs elden gidiyor, reis!', 'Savulun ulan!': 'Savulun, ulan!', 'Bıyık bıyık, bıyıcık bıyık! Bıyık?': 'Bıyık, bıyık! Bıyıcık, bıyık. Bıyık?',
    'Kom igjen!': 'Kom ijen!', 'Å nei, skjegget mitt!': 'Å nej, skegget mitt!', 'Skjegget vokser!': 'Skegget vokser!', 'Gi plass til meg.': 'Ji plass till mej.',
}
KISALT = [(r'\bBir daha\b', 'Bi daha'), (r'\bbir daha\b', 'bi daha'), (r'\bbir şey', 'bi şey'), (r'\bbir de\b', 'bi de'), (r'\bBir de\b', 'Bi de')]
# Sahrani'nin Arapça sözleri Arap harfleriyle okutulur (sözler aynı, söyleyiş sahici); Türkçe karışık olanlar Türkçe okunur
ARAP = {
    'Neam ya seydi!': 'نَعَمْ يا سَيِّدي!', 'Ene cahiz!': 'أنا جاهِز!', 'Tefaddal ya zaim!': 'تفضل يا زعيم!', 'Yalla yalla!': 'يَلّا يَلّا!', 'Heyya bina!': 'هَيّا بِنا!', 'Hadır!': 'حاضِر!',
    'Hücum yalla!': 'هُجوم يَلّا!', 'Yalla, idribu!': 'يَلّا، اِضْرِبوا!', 'Ya şabab, ilel kıtal!': 'يا شَباب، إلى القِتال!', 'İrcau, yalla!': 'اِرْجِعوا، يَلّا!', 'İlel vaha!': 'إلى الواحة!',
    'Ya veyli!': 'يا وَيْلي!', 'Eynel ma!': 'أَيْنَ الماء!', 'Ah, ya cemeli!': 'آه، يا جَمَلي!', 'Maşallah, ene batal!': 'ما شاءَ الله، أنا بَطَل!', 'Ene esed!': 'أنا أَسَد!', 'En nasru lena! Yalla!': 'النصر لنا! يلا!',
}
DEV_AF = 'highpass=f=45,equalizer=f=115:t=q:w=1:g=3,equalizer=f=320:t=q:w=1:g=-3,equalizer=f=2900:t=q:w=0.9:g=3,'
SAF = lambda s: re.sub(r'[^\w]', '', ''.join(c for c in unicodedata.normalize('NFD', re.sub(r'<\w+>', '', s).lower().replace('i̇', 'i').replace('ı', 'i')) if not unicodedata.combining(c)))


def isler():  # [dosya adı, kişi, durum, söz, dil]
    veri = "Promise.all([import('./src/voices.js'), import('./src/sakalar.js')]).then(([m, s]) => console.log(JSON.stringify([m.VOICES, m.LAFLAR.map(l => l.soz), s.KAYITLAR])))"
    ordular, laflar, sakalar = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', veri], cwd=ROOT)); o = []
    for a, v in enumerate(ordular):
        for k, sozler in v.items():
            for i, t in enumerate(sozler):
                dev = k.startswith('dev') and (k != 'dev' or a != 0)  # Yeniçeri'de devin gelişini askerler haykırır
                o.append((f'{a}-{k}-{i}', f'dev{a}' if dev else f'asker{a}', k, ARAP.get(t, t) if a == 2 else t, 'la' if t == 'Deus vult!' else ['tr', 'en', 'ar' if t in ARAP else 'tr', 'no'][a]))
    for i, t in enumerate(laflar):
        o += [(f'l-{i}' + (f'-{a}' if a else ''), f'asker{a}', 'laf', t, 'tr') for a in range(4)]
    for ad, ses, t in sakalar:
        k = ad.split('-')[1]; kisi = {'buz': 'balik', 'gur': 'asker0', 'gid': f'asker{ses}', 'sinir': f'asker{ses}', 'uyku': f'asker{ses}', 'kaktus': f'asker{ses}'}.get(k, k)
        o.append((ad, 'asker3' if ses == 3 else kisi, k, t, 'tr'))
    return o


def tonlama(x, sr=SR):  # (perde Hz, yarım ses cinsinden oynaklık): tekdüze okuma 1-2, canlı konuşma 3-5
    x = x[::4]; sr //= 4; n, o = int(sr * 0.045), []; P = np.hanning(n); oz = lambda w: np.fft.irfft(np.abs(np.fft.rfft(w, 2 * n)) ** 2)[:n]; pen = oz(P) / oz(P)[0]
    for i in range(0, len(x) - n, sr // 100):
        w = x[i:i + n] * P
        if (w * w).sum() < 1e-3 * n / 100: continue
        a, b = sr // 420, sr // 65; r = oz(w); r = r[a:b] / r[0] / pen[a:b]; k = np.argmax(r > 0.88 * r.max()); k += np.argmax(r[k:k + 12])  # ilk güçlü tepe: pencere payı düşülmüş özilinti
        if r[k] > 0.5: o.append(sr / (a + k))
    if len(o) < 5: return 0, 0
    o = np.array(o); m = np.median(o); return m, float(np.std(12 * np.log2(o[(o > m / 1.9) & (o < m * 1.9)] / m)))


def kirp(x, esik=0.006):  # baştaki ve sondaki sessizlik gider, nefes kalır
    w = SR // 100; e = np.sqrt(np.convolve(x * x, np.ones(w) / w, 'same')); i = np.where(e > esik)[0]
    if not len(i): return x
    y = x[max(0, i[0] - SR // 50):i[-1] + SR // 12].copy(); k = SR // 100; y[:k] *= np.linspace(0, 1, k); y[-5 * k:] *= np.linspace(1, 0, 5 * k); return y


def mekan(x, sure, guc):  # kısa, doğal yankı: sönen gürültüyle evriştirilir (tekrarlı yankı gibi tenekeleşmez)
    n = int(SR * sure); h = np.random.default_rng(7).normal(size=n) * np.exp(-6.9 * np.arange(n) / n); h = np.convolve(h, np.ones(6) / 6, 'same'); h[:SR // 120] = 0; h *= guc / np.sqrt((h * h).sum())
    m = len(x) + n; return np.fft.irfft(np.fft.rfft(x, 2 * m) * np.fft.rfft(h, 2 * m))[:m] + np.pad(x, (0, n))


def perde(x, p): return x if p == 1 else np.interp(np.arange(0, len(x) - 1, p), np.arange(len(x)), x)


T = R = None
def kur(ses):
    global T; m = lambda f: str(MODEL / f)
    T = so.OfflineTts(so.OfflineTtsConfig(model=so.OfflineTtsModelConfig(num_threads=1, provider='cpu', supertonic=so.OfflineTtsSupertonicModelConfig(
        duration_predictor=m('duration_predictor.int8.onnx'), text_encoder=m('text_encoder.int8.onnx'), vector_estimator=m('vector_estimator.int8.onnx'), vocoder=m('vocoder.int8.onnx'), tts_json=m('tts.json'), unicode_indexer=m('unicode_indexer.bin'), voice_style=ses))))


def oku(soz, kisi, dil, hiz):
    for a, b in KISALT: soz = re.sub(a, b, soz)
    if dil == 'no': soz = soz.translate(str.maketrans('øØæÆ', 'öÖäÄ')).replace('hjem', 'jem')  # model Norveççe bilmez; İsveççe okununca sözler aynen anlaşılıyor
    g = so.GenerationConfig(); g.sid = AD.index(kisi); g.speed = hiz; g.num_steps = 16; g.extra = {'lang': {'no': 'sv', 'la': 'it'}.get(dil, dil)}
    return kirp(np.array(T.generate(soz, g).samples, 'f8'))


def duy(x, soz, dil):  # Whisper'ın duyduğu ile sözün benzerliği
    global R
    if not KULAK: return 1, ''
    if not R or R[0] != dil:
        f = lambda s: str(next(KULAK.glob(f'*{s}'))); R = (dil, so.OfflineRecognizer.from_whisper(f('encoder.int8.onnx'), f('decoder.int8.onnx'), f('tokens.txt'), language=dil, num_threads=1))
    y = np.interp(np.arange(0, len(x), SR / 16000), np.arange(len(x)), np.convolve(x, np.ones(3) / 3, 'same')); s = R[1].create_stream()
    s.accept_waveform(16000, np.concatenate([np.zeros(4000), y / (np.abs(y).max() + 1e-9) * 0.7, np.zeros(8000)]).astype('f4')); R[1].decode_stream(s); return difflib.SequenceMatcher(None, SAF(soz), SAF(s.result.text)).ratio(), s.result.text.strip()


def yaz(x, dosya, dev, sert, db):
    w = SR // 50; e = np.convolve(x * x, np.ones(w) / w, 'same')[::w]; x = x * 10 ** (db / 20) / np.sqrt(e[e > e.max() * 0.01].mean())
    af = (DEV_AF if dev else 'highpass=f=70,') + ('acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=1.6,' if sert else 'acompressor=threshold=-16dB:ratio=2:attack=10:release=150:makeup=1.2,') + 'alimiter=limit=0.8:attack=3:release=60:level=0,aresample=32000'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', af, '-ac', '1', '-b:a', '56k', '-map_metadata', '-1', str(dosya)], input=x.astype('<f4').tobytes(), check=True)


def puanla(x, soz, dil, bagir, olcu):
    s, duyulan = duy(x, soz, dil); hz, oyn = tonlama(x); sap = np.log2(max(hz, 60) / olcu)
    return min(s, 0.97) + 0.12 * min(oyn, 4.5) / 4.5 + 0.08 * np.clip(sap, -0.5, 0.8) * bagir - 0.2 * max(0, abs(sap) - (0.8 if bagir else 0.4)), s, oyn, hz, duyulan


TABAN = {5: 145, 6: 93, 7: 110, 8: 120, 9: 92}
def uret(i):
    ad, kisi, k, soz, dil = i; karisim, hiz, p = KISI[kisi]; hiz *= YAVAS.get(k, 1); okunan = OKU.get(soz, soz); olcu = sum(TABAN.get(s, 200) * w for s, w in karisim.items()); en, dev = None, kisi.startswith('dev'); bagir = k in BAGIR and not dev
    for t in range(TUR):
        h = hiz * (0.94, 1, 1.06)[t % 3]  # insan her seferinde aynı hızda söylemez
        if ad in KORO:  # öndeki asker, arkada iki ayrı ses: süreleri birbirine uydurulur
            on = oku(okunan, 'asker0', dil, h * 0.95); x = np.zeros(len(on) + SR // 5); x[:len(on)] = on
            for kim, gec, g in (('geri', 0.02, 0.45), ('asker3', 0.035, 0.45)):
                y = oku(okunan, kim, dil, h * 0.95); y = oku(okunan, kim, dil, h * 0.95 * np.clip(len(y) / len(on), 0.8, 1.25)); d = int(gec * SR); y = y[:len(x) - d]; x[d:d + len(y)] += y * g
        elif kisi == 'koyun' and okunan.startswith('Meee! '):  # yalnızca melerken titrer, sonra adam gibi konuşur
            me = oku('Meeee!', kisi, dil, h * 0.8); tt = np.arange(len(me)) / SR; me = np.interp(np.arange(len(me)) + 0.0011 * SR * np.sin(2 * np.pi * 8.5 * tt), np.arange(len(me)), me) * (1 + 0.35 * np.sin(2 * np.pi * 8.5 * tt))
            x = np.concatenate([me, np.zeros(SR // 8), oku(okunan[6:], kisi, dil, h)])
        else: x = oku(okunan, kisi, dil, h)
        q = puanla(x, soz, dil, bagir, olcu)
        if not en or q[0] > en[0][0]: en = (q, x)
        if t >= 3 and en[0][1] > 0.95 and en[0][2] > 2.5: break
    q, x = en; x = perde(x, p)
    x = mekan(x, *((0.5, 0.16) if dev else (0.45, 0.2) if ad in KORO else (0.28, 0.1)))
    yaz(x, ROOT / f'ses/{ad}.mp3', dev, bagir, -13.5 if dev or ad in KORO else -15)
    return f'{q[1]:.2f} ±{q[2]:.1f} {q[3] * p:.0f}Hz {len(x) / SR:.1f}s {ad}: {soz} → {q[4]}'


if __name__ == '__main__':
    liste, out = isler(), ROOT / 'ses'; out.mkdir(exist_ok=True); adlar = {i[0] for i in liste}
    for f in out.glob('*.mp3'):
        if f.stem in YENI or f.stem not in adlar and not f.name.startswith(('c-', 's-', 'm-')): f.unlink()  # c-: scripts/cries.py, s- ve m-: scripts/sfx.py
    ham = (MODEL / 'voice.bin').read_bytes(); d = struct.unpack('<6q', ham[:48]); n1 = d[1] * d[2]; v = np.frombuffer(ham[48:], '<f4'); ttl, dp = v[:d[0] * n1].reshape(d[0], n1), v[d[0] * n1:].reshape(d[0], -1)
    kar = np.array([[KISI[a][0].get(s, 0) for s in range(d[0])] for a in AD], 'f4')
    with tempfile.NamedTemporaryFile(suffix='.bin') as t:  # kişilerin sesleri: modelin seslerinden karışımlar
        t.write(struct.pack('<6q', len(AD), d[1], d[2], len(AD), d[4], d[5]) + (kar @ ttl).astype('<f4').tobytes() + (kar @ dp).astype('<f4').tobytes()); t.flush()
        with ProcessPoolExecutor(4, initializer=kur, initargs=(t.name,)) as ex:  # var olan kayıt korunur; --yeniden yalnızca adı verilenleri baştan okur
            for s in ex.map(uret, sorted((i for i in liste if not (out / f'{i[0]}.mp3').exists() and (not YENI or i[0] in YENI)), key=lambda i: i[4])): print(s, flush=True)
    files = sorted(f'ses/{f.name}' for f in out.glob('*.mp3')); (out / 'liste.json').write_text(json.dumps(files, indent=0) + '\n')  # hizmet çalışanı internetsiz oyun için bunları saklar
    print(len(files), 'kayıt')
