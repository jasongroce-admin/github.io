"""Speaks every line the game needs with Kokoro-82M, a free speech model (Apache 2.0, https://github.com/thewh1teagle/kokoro-onnx).
  node lines.mjs > lines.json; node -e "import('./cast.mjs').then(c=>console.log(JSON.stringify(c.VOICES)))" > cast.json
  python3 say.py kokoro-v1.0.onnx voices-v1.0.bin lines.json cast.json ../ [shard shards]
Lines that are already recorded are left alone, so only new wording takes time. Then: node index.mjs"""
import sys, os, json, re, subprocess
import numpy as np, onnxruntime as ort
from kokoro_onnx import Kokoro
model, styles, lines, cast, out = sys.argv[1:6]; shard, shards = (int(sys.argv[6]), int(sys.argv[7])) if len(sys.argv) > 7 else (0, 1)
lines, cast = json.load(open(lines)), json.load(open(cast))
def mark(s):
    a, b = 2166136261, 5381
    for c in s: a = ((a ^ ord(c)) * 16777619) & 0xffffffff; b = ((b * 33) & 0xffffffff) ^ ord(c)
    def z(n):
        d = ''
        while n: n, r = divmod(n, 36); d = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + d
        return d.rjust(7, '0')
    return (z(a) + z(b))[:12]
LET = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'ay,bee,see,dee,ee,eff,gee,aitch,eye,jay,kay,ell,em,en,oh,pee,cue,are,ess,tee,you,vee,double you,ex,why,zee'.split(',')))
KEEP = {'EMS': 'E M S', 'AED': 'A E D', 'CPR': 'C P R', 'COPD': 'C O P D', 'TV': 'T V', 'PD': 'P D', 'SUV': 'S U V', 'OK': 'okay', 'ID': 'I D', 'DUI': 'D U I', 'CO': 'C O'}
SOUND = {'HOO': 'hoo', 'GAAAH': 'gah', 'WAAAH': 'wah', 'YOW': 'yow', 'BONK': 'bonk'}
def words(t):
    t = t.strip()
    if re.fullmatch(r'[A-Z]', t): return LET[t] + '.'
    t = re.sub(r'\b911\b', 'nine one one', t); t = re.sub(r'\b0\b', 'zero', t); t = re.sub(r'\bP (\d)\b', r'pee \1', t); t = re.sub(r'\b17 (\d)\b', r'seventeen \1', t)
    t = re.sub(r'\b[A-Z]{2,}\b', lambda m: KEEP.get(m[0]) or SOUND.get(m[0]) or m[0].lower(), t); t = re.sub(r'\bHm+\b|\bMm+\b', 'Hmm', t); t = t.replace('’', "'").replace('‘', "'")
    t = re.sub(r"'(\d\d)\b", r'\1', t); t = t[:1].upper() + t[1:]
    return t if re.search(r'[.!?…]$', t) else t + ','
def drawl(p, n=1):
    # a light Southern accent, written in speech sounds: "mah" for my (but never "far" for fire), "talkin'", and "now" with a wide start
    p = re.sub(r'aɪ(?![ptkfsθʃɚəɹɐ])', 'aː', p).replace('aʊ', 'æʊ')
    if n > 1: p = re.sub(r'ɛ(?=[nm])', 'ɪ', p).replace('ɡɛt', 'ɡɪt').replace('kˈænt', 'kˈeɪnt').replace('kænt', 'keɪnt') # further south: pin and pen sound the same, "git" and "cain't"
    return re.sub(r'(?<!ˈ)(?<!ˌ)ɪŋ(?=[\s,.!?;:]|$)', 'ɪn', p)
jobs = []; order = ['fchief', 'pchief', 'dispatch', 'you_m', 'you_f', 'partner', 'm1', 'f1', 'm2', 'f2', 'm3', 'f3', 'm4', 'f4']
for e in lines:
    for v in e['v']: jobs.append((order.index(v) if v in order else 6.5, v, mark(e['k']), e['t'], 1 if e.get('f') else 0))
jobs.sort(); jobs = [j for i, j in enumerate(jobs) if i % shards == shard]
o = ort.SessionOptions(); o.intra_op_num_threads = 1 if shards > 1 else 0; k = Kokoro.from_session(ort.InferenceSession(model, o, providers=['CPUExecutionProvider']), styles)
S = {v: sum(k.get_voice_style(n) * w for n, w in c['mix'].items()) / sum(c['mix'].values()) for v, c in cast.items()}
def trim(a, r):
    w = r // 100; n = len(a) // w; e = np.sqrt((a[:n * w].reshape(n, w) ** 2).mean(1)); on = np.where(e > max(.004, e.max() * .025))[0]
    if not len(on): return a
    s, f = max(0, (on[0] - 3) * w), min(len(a), (on[-1] + 7) * w); a = a[s:f].copy(); q = min(len(a) // 4, r // 100); a[:q] *= np.linspace(0, 1, q); a[-q:] *= np.linspace(1, 0, q); return a
for i, (_, v, m, t, frag) in enumerate(jobs):
    p = f'{out}/{v}/{m}.mp3'
    if os.path.exists(p): continue
    os.makedirs(f'{out}/{v}', exist_ok=True); c = cast[v]
    try:
        say = drawl(k.tokenizer.phonemize(words(t), 'en-us'), c['drawl']) if c.get('drawl') else words(t)
        a, r = k.create(say, is_phonemes=bool(c.get('drawl')), voice=S[v], speed=float(np.clip(c['pace'] / c['size'], .5, 2)), lang='en-us')
    except Exception as x: print('FAIL', v, t, x, flush=True); continue
    a = trim(np.asarray(a, dtype=np.float32), r); loud = np.sqrt((a[np.abs(a) > .01] ** 2).mean()) if (np.abs(a) > .01).any() else .1; a = np.tanh(a * .12 / loud * 1.0)
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(int(r * c['size'])), '-ac', '1', '-i', '-', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', p + '.tmp.mp3'], input=a.astype('<f4').tobytes(), check=True); os.replace(p + '.tmp.mp3', p)
    if i % 200 == 0: print(i, len(jobs), flush=True)
print('done', flush=True)
