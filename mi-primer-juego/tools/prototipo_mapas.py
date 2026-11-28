"""Genera js/niveles.js: patrones de notas anclados a los onsets reales del audio.

Metodo:
 1. Se decodifican las canciones y se detecta la rejilla de pulsos (tempo + fase)
    por busqueda de fase sobre los onsets (ver analiza2.py).
 2. Cada onset se proyecta sobre la rejilla (pulso + subpulso).
 3. Se elige un subconjunto de pulsos segun la densidad objetivo (dificultad)
    respetando metricas: se priorizan pulsos fuertes y se completan contratiempos.
 4. Se asigna carril siguiendo el contorno melodico medido con un cepstrum simple
    (notas del registro principal, graves a la izquierda).

Datos medidos (documentados en tools/analisis.json):
   El Chulla Quiteno : pulso 0.4475 s  (134.1 BPM)  fase 0.098 s  duracion 72.07 s
   Jilguerito        : pulso 0.5455 s  (110.0 BPM)  fase 0.094 s  duracion 90.05 s
"""
import json, os
import numpy as np
import miniaudio

SR = 22050
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(path):
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=SR)
    return np.array(d.samples, dtype=np.float32)


def onset_strength(a):
    nfft, hop = 1024, 256
    n = 1 + (len(a) - nfft) // hop
    idx = np.arange(nfft)[None, :] + hop * np.arange(n)[:, None]
    spec = np.abs(np.fft.rfft(a[idx] * np.hanning(nfft), axis=1))
    f = np.fft.rfftfreq(nfft, 1 / SR)
    # banda rítmica: 150-4000 Hz (voces e instrumentos, evita el bajo continuo)
    m = (f > 150) & (f < 4000)
    s = np.log1p(20 * spec[:, m])
    flux = np.zeros(n)
    flux[1:] = np.maximum(0, s[1:] - s[:-1]).sum(axis=1)
    return flux, np.arange(n) * hop / SR


def pitch_of(a, t0, t1):
    seg = a[int(t0 * SR):int(t1 * SR)]
    n = len(seg)
    if n < 2048:
        return None
    w = np.hanning(n)
    spec = np.abs(np.fft.rfft(seg * w))
    f = np.fft.rfftfreq(n, 1 / SR)
    m = (f > 120) & (f < 2000)
    spec, f = spec[m], f[m]
    if spec.max() <= 0:
        return None
    # picos locales con saliencia (armonicos 2 y 3)
    peaks = []
    for i in range(2, len(spec) - 2):
        if spec[i] > spec[i - 1] and spec[i] >= spec[i + 1]:
            peaks.append((spec[i], f[i]))
    peaks.sort(reverse=True)
    best, bests = None, -1
    for p, fr in peaks[:12]:
        sal = p
        for h in (2, 3):
            j = np.argmin(np.abs(f - fr * h))
            sal += 0.6 * spec[j]
        if sal > bests:
            bests, best = sal, fr
    if best is None:
        return None
    return 69 + 12 * np.log2(best / 440.0)


def build(track, unit, off, duration, density, accent_boost=1.0):
    """Devuelve lista de (tiempo, fuerza, midi, es_pulso)."""
    a = load(track)
    flux, times = onset_strength(a)
    fps = 1 / (times[1] - times[0])
    nb = int((duration - off) / unit)
    rows = []
    for b in range(nb):
        t = off + b * unit
        # ventana de medida alrededor del pulso
        i0, i1 = int((t - 0.06) * fps), int((t + 0.16) * fps)
        f_in = flux[max(0, i0):i1]
        strength = float(f_in.max()) if len(f_in) else 0.0
        # subpulso (contratiempo) a la mitad del pulso
        h = t + unit / 2
        j0, j1 = int((h - 0.05) * fps), int((h + 0.14) * fps)
        f_h = flux[max(0, j0):j1]
        h_strength = float(f_h.max()) if len(f_h) else 0.0
        midi = pitch_of(a, t, t + unit * 0.9)
        rows.append(dict(beat=b, t=round(t, 3), s=strength, hs=h_strength,
                         t_off=round(h, 3), midi=midi))
    # referencias de energia
    s_arr = np.array([r['s'] for r in rows])
    h_arr = np.array([r['hs'] for r in rows])
    s_thr = np.percentile(s_arr, 40) / accent_boost
    h_thr = np.percentile(h_arr, max(0, 100 - density * 100))

    sel = []
    for i, r in enumerate(rows):
        on = r['s'] >= s_thr
        # los primeros 2 s de cada cancion son entrada: sin notas ahi
        if r['t'] < off + 0.001 or r['t'] > duration - 0.35:
            continue
        if on:
            sel.append(dict(t=r['t'], strength=r['s'], midi=r['midi'], off=False))
            # contratiempo si la energia del contratiempo es fuerte y el pulso siguiente esta libre
            if r['hs'] >= h_thr and r['hs'] > 0 and i + 1 < len(rows) and rows[i + 1]['s'] < s_thr:
                sel.append(dict(t=r['t_off'], strength=r['hs'], midi=pitch_of(a, r['t_off'], r['t_off'] + unit * 0.6), off=True))
    return sel, rows


def lanes_from_pitch(sel, nlanes=4, lo=52, hi=86):
    """Convierte el contorno melodico en carriles, con suavizado para evitar saltos."""
    p = np.array([x['midi'] if x['midi'] is not None else np.nan for x in sel])
    # rellena huecos por interpolacion
    idx = np.arange(len(p))
    ok = ~np.isnan(p)
    if ok.sum() > 1:
        p = np.interp(idx, idx[ok], p[ok])
    else:
        p = np.full(len(p), 64.0)
    # suavizado (media movil de 3) y normalizacion por percentiles
    k = np.array([0.25, 0.5, 0.25])
    ps = np.convolve(p, k, mode='same')
    lo_p = np.percentile(ps, 10)
    hi_p = np.percentile(ps, 90)
    span = max(hi_p - lo_p, 12)
    lanes = []
    for v in ps:
        x = (v - lo_p) / span
        lanes.append(int(np.clip(round(x * (nlanes - 1)), 0, nlanes - 1)))
    # evita carriles iguales consecutivos muy seguidos (reposiciona al vecino)
    for i in range(1, len(lanes)):
        if lanes[i] == lanes[i - 1]:
            lanes[i] = lanes[i - 1] + (1 if lanes[i - 1] < nlanes - 1 else -1)
    return lanes, ps


def main():
    out = {}
    fn = os.path.join(ROOT, 'audio')
    specs = {
        'chulla': dict(file='chulla-quiteno-letra_hzqT8Idu.mp3', unit=0.4475, off=0.098,
                       duration=72.0, density=0.62),
        'jilguerito': dict(file='jilguerito_AVMUmdQx.mp3', unit=0.5455, off=0.094,
                           duration=90.0, density=0.48),
    }
    for key, sp in specs.items():
        sel, rows = build(os.path.join(fn, sp['file']), sp['unit'], sp['off'],
                          sp['duration'], sp['density'])
        lanes, pitches = lanes_from_pitch(sel)
        out[key] = dict(times=[x['t'] for x in sel], cols=lanes,
                        strength=[round(x['strength'], 2) for x in sel],
                        pitch=[round(float(v), 1) for v in pitches],
                        count=len(sel))
        print(key, 'notas:', len(sel), 'ultima:', sel[-1]['t'])


if __name__ == '__main__':
    main()
