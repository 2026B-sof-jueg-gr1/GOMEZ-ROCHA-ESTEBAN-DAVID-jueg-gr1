"""Analisis fino: tempo, rejilla de pulsos por tramos y onsets por banda.

Uso: python tools/analiza2.py audio/jilguerito_AVMUmdQx.mp3 > tools/jilguerito2.json
"""
import sys, json
import numpy as np
import miniaudio

SR = 22050
NFFT = 1024
HOP = 256
FPS = SR / HOP


def load(path):
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=SR)
    return np.array(d.samples, dtype=np.float32)


def spectrogram(a):
    n = 1 + (len(a) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    frames = a[idx] * np.hanning(NFFT).astype(np.float32)
    return np.abs(np.fft.rfft(frames, axis=1))


def grid_search(onset_times, lo=0.22, hi=0.80, step=0.0005):
    """Busca el periodo (segundos por pulso) y la fase que mejor explican los onsets."""
    t = np.asarray(onset_times)
    res = []
    for unit in np.arange(lo, hi, step):
        ph = (t / unit) % 1.0
        z = np.mean(np.exp(2j * np.pi * ph))
        conc = abs(z)
        off = (np.angle(z) / (2 * np.pi) * unit) % unit
        res.append((conc, unit, off))
    res.sort(reverse=True)
    return res


def snap(onset_times, unit, off, tol=0.09):
    """Se queda con un onset por pulso (el mas fuerte) y devuelve los pulsos."""
    t = np.asarray(onset_times)
    k = np.round((t - off) / unit)
    kept = {}
    for idx, kk in enumerate(k):
        d = abs((t[idx] - off) - kk * unit)
        if d > tol * unit:
            continue
        if kk not in kept or d < kept[kk][1]:
            kept[kk] = (t[idx], d)
    return {int(kk): v[0] for kk, v in sorted(kept.items())}


def main():
    path = sys.argv[1]
    a = load(path)
    dur = len(a) / SR
    spec = spectrogram(a)
    freqs = np.fft.rfftfreq(NFFT, 1 / SR)
    logspec = np.log1p(20 * spec)

    def flux_of(mask):
        s = logspec[:, mask]
        f = np.zeros(len(s))
        f[1:] = np.maximum(0, s[1:] - s[:-1]).sum(axis=1)
        return f

    all_f = flux_of(np.ones(len(freqs), bool))
    low = flux_of(freqs < 250)
    mid = flux_of((freqs >= 250) & (freqs < 1500))
    hi = flux_of(freqs >= 1500)

    times = np.arange(len(all_f)) / FPS

    def peaks(f, k=1.25, min_gap=0.07, pct=65):
        local = np.convolve(f, np.ones(24) / 24, mode='same')
        thr = local * k + np.percentile(f, 40)
        cand = np.where((f > thr) & (f > np.percentile(f, pct)))[0]
        out, last = [], -999
        gap = int(min_gap / (times[1] - times[0]))
        for i in cand:
            if i - last < gap:
                if out and f[i] > f[out[-1]]:
                    out[-1] = i
                continue
            out.append(i); last = i
        return [round(float(times[i]), 3) for i in out]

    on_all = peaks(all_f)
    res = grid_search(on_all)
    conc, unit, off = res[0]

    def per_bar(onset_list, unit, off, bars_of=4):
        counts = {}
        for t in onset_list:
            b = int(np.floor(((t - off) / unit) / bars_of))
            counts[b] = counts.get(b, 0) + 1
        return {str(k): v for k, v in sorted(counts.items())}

    # RMS por segundo
    rms = [round(float(np.sqrt(np.mean(a[s * SR:(s + 1) * SR] ** 2))), 4) for s in range(int(dur))]

    # Centoide / presencia de voz por segundo (energia 300-3400)
    voice = freqs[(freqs > 300) & (freqs < 3400)]
    vmask = (freqs > 300) & (freqs < 3400)
    v_energy = logspec[:, vmask].mean(axis=1)
    v_per_sec = [round(float(v_energy[int(s * FPS):int((s + 1) * FPS)].mean()), 3) for s in range(int(dur))]

    print(json.dumps({
        'file': path,
        'duration': round(dur, 2),
        'pulse_seconds': round(float(unit), 4),
        'pulse_bpm': round(60 / unit, 1),
        'pulse_offset': round(float(off), 3),
        'grid_concentration': round(float(conc), 3),
        'top_grids': [{'unit': round(float(u), 4), 'bpm': round(60 / u, 1), 'conc': round(float(c), 3)} for c, u, o in res[:5]],
        'onsets_all': on_all,
        'onsets_low': peaks(low),
        'onsets_mid': peaks(mid),
        'onsets_high': peaks(hi),
        'onsets_per_4pulses': per_bar(on_all, unit, off, 4),
        'rms_per_second': rms,
        'voice_per_second': v_per_sec,
    }, indent=1))


if __name__ == '__main__':
    main()
