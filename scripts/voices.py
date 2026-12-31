"""src/voices.js içindeki sözleri ses/<ordu>-<durum>-<sıra>.mp3 olarak üretir.

Kullanım: python3 scripts/voices.py <model klasörü>
Gerekenler: pip install piper-tts, ffmpeg, node ve Piper modelleri (hepsi CC0 ya da kamu malı):
  tr_TR-fahrettin-medium (CC0), en_US-norman-medium (kamu malı), en_US-joe-medium (CC0), no_NO-talesyntese-medium (CC0)
Bütün ordular erkek sesidir (temel perde 90-125 Hz). tr_TR-fettah kullanılmaz: 200 Hz civarında, kadın sesi gibi duyulur.
"""
import json, pathlib, subprocess, sys, tempfile, wave
from concurrent.futures import ThreadPoolExecutor
from piper_tts import PiperVoice, SynthesisConfig

ROOT = pathlib.Path(__file__).resolve().parent.parent
MODELS = pathlib.Path(sys.argv[1])
# ordu: (model, perde çarpanı, konuşma uzunluğu)
ARMY = [('tr_TR-fahrettin-medium', 0.92, 1.0), ('en_US-norman-medium', 0.97, 1.05), ('tr_TR-fahrettin-medium', 1.16, 1.08), ('no_NO-talesyntese-medium', 0.85, 1.0)]
PITCH = {'olum': 1.06}  # ölen tiz
# Dev sesi: yalnızca yavaş çalınarak kalınlaşır (yapay hız düzeltmesi yok, robotikleşmez); konuşma netliği tizlerle geri verilir
DEV = [('tr_TR-fahrettin-medium', 0.85), ('en_US-joe-medium', 0.8), ('tr_TR-fahrettin-medium', 0.79), ('no_NO-talesyntese-medium', 0.82)]
DEV_AF = 'highpass=f=55,equalizer=f=115:t=q:w=1:g=4,equalizer=f=320:t=q:w=1:g=-4,equalizer=f=2900:t=q:w=0.9:g=5,treble=g=4:f=5500,acompressor=threshold=-20dB:ratio=3:makeup=3,apad=pad_dur=0.25,aecho=0.9:0.95:55|90:0.13|0.08'
SLOW = {'kidemli': 1.55, 'olum': 1.1, 'laf': 1.22, 'saka': 1.08}  # uyarı uzata uzata

lines, laflar, sakalar = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', "Promise.all([import('./src/voices.js'), import('./src/sakalar.js')]).then(([m, s]) => console.log(JSON.stringify([m.VOICES, m.LAFLAR.map(l => l.soz), Object.entries(s.SAKALAR).flatMap(([k, v]) => s.adimlar(v).map(([a, n]) => [`k-${k}-${a}`, n.k, n.soz]))])))"], cwd=ROOT))
out = ROOT / 'ses'
out.mkdir(exist_ok=True)
wanted = {f'{a}-{k}-{i}.mp3' for a, v in enumerate(lines) for k, t in v.items() for i in range(len(t))} | {f'l-{i}.mp3' for i in range(len(laflar))} | {f'{k}.mp3' for k, _, _ in sakalar}
for f in out.glob('*.mp3'):
    if f.name not in wanted and not f.name.startswith(('c-', 's-', 'm-')):  # c-: scripts/cries.py, s- ve m-: scripts/sfx.py
        f.unlink()


SAKA = {0: 0.92, 2: 1.16, 3: 0.84}  # menü şakaları: hepsi Türkçe ses, konuşana göre perde
def army(a):  # 5: menü şakaları, 4: çevrimiçi laflar (Yeniçeri'nin sesi)
    saka, laf = a == 5, a >= 4; items = {'saka': [t for _, _, t in sakalar]} if saka else {'laf': laflar} if laf else lines[a]; a = 0 if saka else a % 4
    name, pitch, length = ARMY[a]
    load = lambda n: PiperVoice.load(next(MODELS.rglob(n + '.onnx')))
    voice, giant, ids = load(name), load(DEV[a][0]), []
    for key, texts in items.items():
        for i, text in enumerate(texts):
            ids.append(f'ses/{sakalar[i][0]}.mp3' if saka else f'ses/l-{i}.mp3' if laf else f'ses/{a}-{key}-{i}.mp3')
            if (ROOT / ids[-1]).exists():
                continue  # var olan kayıt korunur; sözü değişen dosyayı önce sil
            dev = key.startswith('dev')
            p = DEV[a][1] if dev else SAKA[sakalar[i][1]] if saka else pitch * PITCH.get(key, 1)
            with tempfile.NamedTemporaryFile(suffix='.wav') as t:
                with wave.open(t.name, 'wb') as w:
                    if dev:
                        giant.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=0.95, noise_scale=0.6, noise_w_scale=0.7))
                    else:
                        voice.synthesize_wav(text, w, syn_config=SynthesisConfig(length_scale=length * SLOW.get(key, 1), noise_scale=0.8))
                trim = 'silenceremove=start_periods=1:start_threshold=-55dB:start_silence=0.04'
                # perdeyi kaydır, süreyi geri al, baştaki/sondaki sessizliği at, ses düzeyini eşitle
                af = f'asetrate=22050*{p},aresample=22050,atempo={1 / p ** 0.6:.3f},{trim},areverse,{trim},areverse,highpass=f=90,acompressor=threshold=-20dB:ratio=4:makeup=4,loudnorm=I=-15:TP=-1.5,apad=pad_dur=0.05'
                if dev:
                    af = f'asetrate=22050*{p},aresample=22050,{trim},areverse,{trim},areverse,{DEV_AF},loudnorm=I=-14:TP=-1.5'
                subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', t.name, '-af', af, '-ar', '22050', '-ac', '1', '-b:a', '64k' if dev else '40k', '-map_metadata', '-1', str(ROOT / ids[-1])], check=True)
    return ids


with ThreadPoolExecutor(4) as ex:
    files = [f for ids in ex.map(army, range(6)) for f in ids]
files += sorted(f'ses/{f.name}' for q in ('c-*.mp3', 's-*.mp3', 'm-*.mp3') for f in out.glob(q))
(out / 'liste.json').write_text(json.dumps(sorted(files), indent=0) + '\n')  # hizmet çalışanı internetsiz oyun için bunları saklar
print(len(files), 'kayıt')
