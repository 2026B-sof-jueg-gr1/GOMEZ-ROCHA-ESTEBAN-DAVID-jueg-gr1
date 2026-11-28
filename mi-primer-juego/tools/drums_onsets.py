"""Genera js/drums.js: golpes de bateria medidos en los stems de drums de cada nivel.

Uso (desde la raiz del repo):
    python tools/drums_onsets.py

Entrada : audio/audio [drums] - chulla.mp3   audio/audio [drums] - jilgero.mp3
Salida  : js/drums.js  ->  window.DRUMS = { chulla: {hits:[[t, tipo, fuerza], ...]}, jilguerito: {...} }

  tipo   : 0 bombo (40-150 Hz) | 1 caja (150-2500 Hz) | 2 platillo/hat (5-10 kHz)
  fuerza : 0..1, normalizada por stem (percentil 99.5 del flujo espectral de cada banda)

El juego usa estos golpes para (1) anclar cada nota al instante exacto del golpe
de bateria y (2) decidir que tan exigente es la ventana de tiempo y como responde
el sonido / personaje al presionar una tecla.
"""
import os, subprocess, json
import numpy as np

SR = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STEMS = {
    'chulla': 'audio/audio [drums] - chulla.mp3',
    'jilguerito': 'audio/audio [drums] - jilgero.mp3',
}
BANDS = {0: (40, 150), 1: (150, 2500), 2: (5000, 10000)}
WEIGHT = {0: 1.0, 1: 1.0, 2: 0.8}


def load(path):
    try:
        import miniaudio
        d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                                  nchannels=1, sample_rate=SR)
        return np.array(d.samples, dtype=np.float32)
    except ImportError:
        raw = subprocess.check_output(['ffmpeg', '-loglevel', 'error', '-i', path, '-ac', '1',
                                       '-ar', str(SR), '-f', 'f32le', '-'])
        return np.frombuffer(raw, dtype=np.float32)


def band_flux(a, nfft=1024, hop=128):
    n = 1 + (len(a) - nfft) // hop
    idx = np.arange(nfft)[None, :] + hop * np.arange(n)[:, None]
    spec = np.abs(np.fft.rfft(a[idx] * np.hanning(nfft), axis=1))
    f = np.fft.rfftfreq(nfft, 1 / SR)
    out = {}
    for k, (lo, hi) in BANDS.items():
        m = (f >= lo) & (f < hi)
        s = np.log1p(30 * spec[:, m])
        fl = np.zeros(n)
        fl[1:] = np.maximum(0, s[1:] - s[:-1]).sum(axis=1)
        out[k] = fl / max(1e-9, np.percentile(fl, 99.5))
    return out, np.arange(n) * hop / SR


def pick(a):
    fl, t = band_flux(a)
    mix = sum(WEIGHT[k] * fl[k] for k in fl)
    thr = 0.2 * np.percentile(mix, 99.5)
    hits, last = [], -9.0
    for i in range(2, len(mix) - 2):
        v = mix[i]
        if v > thr and v >= mix[i - 1] and v > mix[i + 1] and v >= mix[i - 2] and v >= mix[i + 2]:
            if t[i] - last >= 0.07:
                hits.append(i); last = t[i]
            elif mix[hits[-1]] < v:
                hits[-1] = i; last = t[i]
    out = []
    w = 4  # +-23 ms para decidir el timbre del golpe
    for i in hits:
        seg = slice(max(0, i - w), i + w + 1)
        e = {k: WEIGHT[k] * fl[k][seg].max() for k in fl}
        tipo = max(e, key=e.get)
        fuerza = float(min(1.0, sum(e.values()) / 1.6))
        if fuerza >= 0.12:
            out.append([round(float(t[i]), 3), int(tipo), round(fuerza, 2)])
    return out


def main():
    data = {}
    for key, rel in STEMS.items():
        a = load(os.path.join(ROOT, rel))
        data[key] = {'hits': pick(a), 'duration': round(len(a) / SR, 2)}
        n = data[key]['hits']
        print(key, len(n), 'golpes  bombo/caja/hat =',
              [sum(1 for h in n if h[1] == k) for k in (0, 1, 2)])
    js = ['/* Golpes de bateria medidos en audio/*[drums]*.mp3 - generado por tools/drums_onsets.py',
          '   hits: [t(s), tipo(0 bombo,1 caja,2 hat), fuerza(0..1)] - no editar a mano. */',
          'window.DRUMS = {']
    for key, d in data.items():
        rows = ['[%s,%d,%s]' % (h[0], h[1], h[2]) for h in d['hits']]
        lines = [', '.join(rows[i:i + 8]) for i in range(0, len(rows), 8)]
        js.append("  %s: { duration: %s, hits: [\n    %s\n  ] }," % (key, d['duration'], ',\n    '.join(lines)))
    js.append('};')
    with open(os.path.join(ROOT, 'js', 'drums.js'), 'w', encoding='utf-8') as f:
        f.write('\n'.join(js) + '\n')


if __name__ == '__main__':
    main()
