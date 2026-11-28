"""Analisis de energia por bandas a resolucion de 100 ms (dinamica y cambios)."""
import sys, json
import numpy as np
import miniaudio

SR = 22050


def main():
    path = sys.argv[1]
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=SR)
    a = np.array(d.samples, dtype=np.float32)
    dur = len(a) / SR
    NFFT = 2048
    HOP = SR // 20  # 50 ms
    n = 1 + (len(a) - NFFT) // HOP
    idx = np.arange(NFFT)[None, :] + HOP * np.arange(n)[:, None]
    spec = np.abs(np.fft.rfft(a[idx] * np.hanning(NFFT), axis=1))
    f = np.fft.rfftfreq(NFFT, 1 / SR)
    bands = {'sub': (30, 90), 'bass': (90, 250), 'lowmid': (250, 600),
             'mid': (600, 1500), 'highmid': (1500, 3000), 'high': (3000, 9000)}
    series = {}
    for k, (lo, hi) in bands.items():
        m = (f >= lo) & (f < hi)
        series[k] = spec[:, m].mean(axis=1)
    tot = sum(series.values())
    mx = tot.max()
    # resumen por segundo
    per_sec = []
    for s in range(int(dur)):
        seg = tot[s * 20:(s + 1) * 20]
        per_sec.append(round(float(seg.mean() / mx), 3))
    # cambios de contenido armonico: razon bass/total por segundo
    ratio = []
    for s in range(int(dur)):
        sl = slice(s * 20, (s + 1) * 20)
        b = series['sub'][sl].mean() + series['bass'][sl].mean()
        t = sum(v[sl].mean() for v in series.values())
        ratio.append(round(float(b / t), 3) if t else 0)
    print(json.dumps({'duration': round(dur, 2), 'energy_per_second': per_sec, 'bass_ratio_per_second': ratio}, indent=1))


if __name__ == '__main__':
    main()
