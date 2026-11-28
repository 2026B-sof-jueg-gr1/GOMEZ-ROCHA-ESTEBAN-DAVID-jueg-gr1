"""Analisis musical con decodificacion real (miniaudio + numpy).

Salida (JSON):
  duration, bpm, beat_times, onsets, energy_per_second, band_energy_per_second,
  beats_per_second_grid

Uso: python tools/analiza.py audio/x.mp3 > tools/x.json
"""
import sys, json
import numpy as np
import miniaudio


def load(path, sr=22050):
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=sr)
    a = np.array(d.samples, dtype=np.float32)
    return a, sr


def spectral_flux(a, sr, nfft=1024, hop=256):
    n = 1 + (len(a) - nfft) // hop
    win = np.hanning(nfft).astype(np.float32)
    idx = np.arange(nfft)[None, :] + hop * np.arange(n)[:, None]
    frames = a[idx] * win
    spec = np.abs(np.fft.rfft(frames, axis=1))
    # flujo espectral con compresion logaritmica
    spec = np.log1p(10 * spec)
    flux = np.zeros(n)
    flux[1:] = np.maximum(0, spec[1:] - spec[:-1]).sum(axis=1)
    times = np.arange(n) * hop / sr
    return flux, times, spec, hop / sr


def estimate_bpm(flux, fps, lo=70, hi=180):
    f = flux - flux.mean()
    ac = np.correlate(f, f, mode='full')[len(f) - 1:]
    lags = 60.0 * fps / np.arange(lo, hi + 1)
    scores = []
    for bpm in range(lo, hi + 1):
        lag = 60.0 / bpm * fps
        # interpolar en el retardo fraccional
        i0 = int(np.floor(lag)); fr = lag - i0
        v = (1 - fr) * ac[i0] + fr * ac[min(i0 + 1, len(ac) - 1)]
        scores.append((v, bpm))
    scores.sort(reverse=True)
    return scores


def pick_onsets(flux, times, k=1.3):
    # umbral adaptativo por media movil
    win = 24  # ~0.28 s
    kernel = np.ones(win) / win
    local = np.convolve(flux, kernel, mode='same')
    thr = local * k + 1e-9
    cand = np.where((flux > thr) & (flux > np.percentile(flux, 70)))[0]
    # supresion de no maximos en 60 ms
    min_gap = int(0.06 / (times[1] - times[0]))
    out = []
    last = -999
    for i in cand:
        if i - last < min_gap:
            if out and flux[i] > flux[out[-1]]:
                out[-1] = i
            continue
        out.append(i)
        last = i
    return [round(float(times[i]), 3) for i in out]


def band_energy(a, sr, bands):
    n = len(a)
    spec = np.abs(np.fft.rfft(a * np.hanning(n)))
    freqs = np.fft.rfftfreq(n, 1 / sr)
    res = {}
    for name, (lo, hi) in bands.items():
        m = (freqs >= lo) & (freqs < hi)
        res[name] = float(np.sqrt(np.mean(spec[m] ** 2))) if m.any() else 0.0
    return res


def main():
    path = sys.argv[1]
    a, sr = load(path)
    dur = len(a) / sr
    flux, times, spec, fps = spectral_flux(a, sr)
    bpm_scores = estimate_bpm(flux, fps)
    bpm = bpm_scores[0][1]

    # pulsos: fase optima para ese BPM
    period = 60.0 / bpm
    n_beats = int(dur / period)
    best_phase, best_score = 0, -1
    for ph in np.arange(0, period, 0.005):
        s = 0.0
        for b in range(n_beats):
            t = ph + b * period
            i = int(t * fps)
            if i < len(flux):
                s += flux[i]
        if s > best_score:
            best_score, best_phase = s, ph
    beats = [round(best_phase + b * period, 3) for b in range(n_beats + 1)]

    # energia por segundo (RMS) y por banda
    per_sec = []
    for s in range(int(np.ceil(dur))):
        seg = a[s * sr:min((s + 1) * sr, len(a))]
        per_sec.append(round(float(np.sqrt(np.mean(seg ** 2))), 4))
    bands = {'bass': (30, 160), 'mids': (160, 1200), 'highs': (1200, 8000)}

    # RMS por cuarto de segundo para ver la dinamica
    q = int(0.25 * sr)
    dyn = []
    for i in range(0, len(a) - q, q):
        dyn.append(round(float(np.sqrt(np.mean(a[i:i + q] ** 2))), 4))

    print(json.dumps({
        'file': path,
        'duration': round(dur, 2),
        'bpm_candidates': [b for _, b in bpm_scores[:5]],
        'bpm': bpm,
        'phase': round(float(best_phase), 3),
        'beat_times': beats,
        'onsets': pick_onsets(flux, times),
        'energy_per_second': per_sec,
        'rms_quarter_second': dyn,
        'band_energy': band_energy(a, sr, bands),
    }, indent=1))


if __name__ == '__main__':
    main()
