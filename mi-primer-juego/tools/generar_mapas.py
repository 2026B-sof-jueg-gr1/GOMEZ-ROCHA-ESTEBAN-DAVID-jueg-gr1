"""Genera js/niveles.js: patrones anclados a los onsets reales del audio.

Rejillas medidas con tools/ajuste_rejilla.py (deriva < 20 ms en toda la cancion):
  El Chulla Quiteno : pulso 0.4471 s (134.2 BPM), fase 0.096 s, 72.07 s
  Jilguerito        : pulso 0.5455 s (110.0 BPM), fase 0.048 s, 90.05 s

Por cada pulso se mide la fuerza de onset (flujo espectral 150-4000 Hz) en una
ventana de +-90 ms alrededor del pulso, se ajusta el instante exacto al pico
(para no heredar el error de fase) y se calcula la altura tonal del tramo.

Luego:
  - El Chulla: densidad alta (pulsos + contratiempos) => "piano tiles" festivo.
  - Jilguerito: densidad menor, notas largas (sostenidas) en las frases vocales,
    silencios donde respira la voz => lectura de partitura, otra sensacion.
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
    nfft, hop = 1024, 128
    n = 1 + (len(a) - nfft) // hop
    idx = np.arange(nfft)[None, :] + hop * np.arange(n)[:, None]
    spec = np.abs(np.fft.rfft(a[idx] * np.hanning(nfft), axis=1))
    f = np.fft.rfftfreq(nfft, 1 / SR)
    m = (f > 150) & (f < 4000)
    s = np.log1p(20 * spec[:, m])
    flux = np.zeros(n)
    flux[1:] = np.maximum(0, s[1:] - s[:-1]).sum(axis=1)
    flux = np.convolve(flux, np.array([0.2, 0.6, 0.2]), mode='same')
    return flux, np.arange(n) * hop / SR


def bands(a, nfft=2048, hop=110):
    n = 1 + (len(a) - nfft) // hop
    idx = np.arange(nfft)[None, :] + hop * np.arange(n)[:, None]
    spec = np.abs(np.fft.rfft(a[idx] * np.hanning(nfft), axis=1))
    f = np.fft.rfftfreq(nfft, 1 / SR)
    def band(lo, hi):
        m = (f >= lo) & (f < hi)
        return spec[:, m].mean(axis=1)
    return dict(sub=band(30, 90), bass=band(90, 250), mid=band(250, 1500), high=band(1500, 6000))


def pitch_of(a, t0, t1):
    i0, i1 = int(t0 * SR), int(min(t1, len(a) / SR) * SR)
    seg = a[i0:i1]
    if len(seg) < 3000:
        return None
    spec = np.abs(np.fft.rfft(seg * np.hanning(len(seg))))
    f = np.fft.rfftfreq(len(seg), 1 / SR)
    m = (f > 130) & (f < 1400)  # registro principal (voz e instrumentos guia)
    spec, f = spec[m], f[m]
    if spec.max() <= 0:
        return None
    peaks = [i for i in range(2, len(spec) - 2)
             if spec[i] > spec[i - 1] and spec[i] >= spec[i + 1]]
    peaks.sort(key=lambda i: -spec[i])
    best, bs = None, -1
    for i in peaks[:10]:
        sal = spec[i]
        for h in (2, 3):
            j = int(np.argmin(np.abs(f - f[i] * h)))
            sal += 0.5 * spec[j]
        if sal > bs:
            bs, best = sal, f[i]
    if best is None:
        return None
    return float(69 + 12 * np.log2(best / 440.0))


def analyse(track, unit, off, dur):
    a = load(track)
    flux, times = onset_strength(a)
    bd = bands(a)
    fps = 1 / (times[1] - times[0])
    hp = 1 / (len(a) / len(a))  # placeholder
    nb = int((dur - off) / unit)
    rows = []
    for b in range(nb):
        t = off + b * unit
        i0, i1 = int((t - 0.09) * fps), int((t + 0.09) * fps)
        seg = flux[max(0, i0):i1]
        if len(seg):
            k = int(np.argmax(seg))
            peak = float(seg[k])
            peak_t = float(times[max(0, i0) + k])
        else:
            peak, peak_t = 0.0, t
        # contratiempo
        th = t + unit / 2
        j0, j1 = int((th - 0.07) * fps), int((th + 0.09) * fps)
        hseg = flux[max(0, j0):j1]
        hpeak = float(hseg.max()) if len(hseg) else 0.0
        pitch = pitch_of(a, peak_t, peak_t + unit * 0.85)
        # bandas en el pulso
        bi = int(peak_t / 0.005) if False else int(peak_t * SR / 110)
        bi = min(bi, len(bd['sub']) - 1)
        rows.append(dict(beat=b, t=round(peak_t, 3), grid=round(t, 3), s=peak,
                         th=round(th, 3), hs=hpeak, midi=pitch,
                         sub=float(bd['sub'][bi]), bass=float(bd['bass'][bi]),
                         mid=float(bd['mid'][bi]), high=float(bd['high'][bi])))
    return rows


def lanes_from_pitch(sel, lo_pct=12, hi_pct=88, nlanes=4):
    p = np.array([x['midi'] if x['midi'] is not None else np.nan for x in sel], float)
    idx = np.arange(len(p))
    ok = ~np.isnan(p)
    if ok.sum() > 2:
        p = np.interp(idx, idx[ok], p[ok])
    else:
        p[:] = 64.0
    p = np.convolve(p, np.array([0.2, 0.6, 0.2]), mode='same')
    lo = np.percentile(p, lo_pct)
    hi = np.percentile(p, hi_pct)
    span = max(hi - lo, 8.0)
    lanes = [int(np.clip(round(((v - lo) / span) * (nlanes - 1)), 0, nlanes - 1)) for v in p]
    for i in range(1, len(lanes)):
        if lanes[i] == lanes[i - 1]:
            lanes[i] = lanes[i - 1] + (1 if lanes[i - 1] < nlanes - 1 else -1)
        # si el carril se mueve 3 posiciones de golpe y hay tiempo, se suaviza
    return lanes, [round(float(v), 1) for v in p]


def build_chulla():
    unit, off, dur = 0.4471, 0.096, 72.0
    rows = analyse(os.path.join(ROOT, 'audio', 'chulla-quiteno-letra_hzqT8Idu.mp3'), unit, off, dur)
    s = np.array([r['s'] for r in rows])
    hs = np.array([r['hs'] for r in rows])
    thr_on = np.percentile(s, 22)       # entra la mayoria de pulsos
    thr_h = max(np.percentile(hs, 55), np.percentile(s, 55))
    sel = []
    for i, r in enumerate(rows):
        if r['t'] < 1.30 or r['t'] > dur - 0.45:
            continue
        if r['s'] >= thr_on:
            sel.append(dict(t=r['t'], midi=r['midi'], strength=r['s'], kind='tap'))
            # contratiempo cuando el pulso siguiente es debil (curva de dificultad natural)
            nxt = rows[i + 1] if i + 1 < len(rows) else None
            if r['hs'] >= thr_h and r['hs'] > 0 and nxt and nxt['s'] < thr_on:
                sel.append(dict(t=round(r['th'], 3), midi=pitch_of(load(os.path.join(ROOT, 'audio', 'chulla-quiteno-letra_hzqT8Idu.mp3')), r['th'], r['th'] + 0.3), strength=r['hs'], kind='tap'))
    lanes, pitches = lanes_from_pitch(sel)
    # el primer acorde (1.4 s) es una nota de luz
    notes = []
    for i, x in enumerate(sel):
        notes.append(dict(t=x['t'], c=lanes[i], k=x['kind'], s=round(x['strength'] / 100, 2)))
    return dict(unit=unit, off=off, dur=dur, bpm=60 / unit, notes=notes)


def build_jilguerito():
    unit, off, dur = 0.5455, 0.048, 90.0
    rows = analyse(os.path.join(ROOT, 'audio', 'jilguerito_AVMUmdQx.mp3'), unit, off, dur)
    s = np.array([r['s'] for r in rows])
    thr = np.percentile(s, 4)           # casi todos los pulsos con contenido
    thr_hold = np.percentile(s, 62)
    notes = []
    prev_end = -9
    i = 0
    while i < len(rows):
        r = rows[i]
        if r['t'] < 1.90 or r['t'] > dur - 0.7:
            i += 1
            continue
        if r['s'] < thr or r['t'] < prev_end + unit * 0.55:
            i += 1
            continue
        # se sostiene mientras los pulsos siguientes conserven energia
        hold_beats = 0
        j = i + 1
        while (j < len(rows) and hold_beats < 2 and r['s'] >= thr_hold
               and rows[j]['s'] >= thr_hold * 0.95):
            hold_beats += 1
            j += 1
        dur_hold = round(hold_beats * unit, 2) if hold_beats else 0
        notes.append(dict(t=r['t'], midi=r['midi'], strength=r['s'],
                          kind='hold' if hold_beats else 'tap', dur=dur_hold))
        prev_end = r['t'] + (dur_hold if dur_hold else unit * 0.3)
        i = j if hold_beats else i + 1
    lanes, pitches = lanes_from_pitch(notes, 14, 86)
    out = []
    for i, n in enumerate(notes):
        out.append(dict(t=n['t'], c=lanes[i], k=n['kind'], d=n['dur'], s=round(n['strength'] / 100, 2)))
    return dict(unit=unit, off=off, dur=dur, bpm=60 / unit, notes=out)


if __name__ == '__main__':
    c = build_chulla()
    j = build_jilguerito()
    print('chulla', len(c['notes']), 'holds', sum(1 for n in c['notes'] if n['k'] == 'hold'))
    print('jilguerito', len(j['notes']), 'holds', sum(1 for n in j['notes'] if n['k'] == 'hold'))
    json.dump(dict(chulla=c, jilguerito=j), open(os.path.join(ROOT, 'tools', 'mapas.json'), 'w'), indent=0)
