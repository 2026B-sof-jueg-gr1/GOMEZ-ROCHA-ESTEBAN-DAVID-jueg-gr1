"""Ajuste fino de rejilla: busca (tempo, fase) que maximiza la fuerza de onset en cada pulso,
luego mide la deriva del tempo por tramos.

Uso: python tools/ajuste_rejilla.py audio/jilguerito_AVMUmdQx.mp3 0.5455 0.094
"""
import sys
import numpy as np
import miniaudio

SR = 22050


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
    # suavizado leve
    k = np.array([0.2, 0.6, 0.2])
    flux = np.convolve(flux, k, mode='same')
    return flux, np.arange(n) * hop / SR


def main():
    path = sys.argv[1]
    unit0 = float(sys.argv[2])
    off0 = float(sys.argv[3])
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=SR)
    a = np.array(d.samples, dtype=np.float32)
    flux, times = onset_strength(a)
    fps = 1 / (times[1] - times[0])
    dur = len(a) / SR
    best = None
    for unit in np.arange(unit0 - 0.006, unit0 + 0.006, 0.0002):
        nb = int((dur - 0.3) / unit)
        for off in np.arange(off0 - 0.05, off0 + 0.05, 0.004):
            tt = off + unit * np.arange(nb)
            ii = (tt * fps).astype(int)
            ii = ii[(ii > 2) & (ii < len(flux) - 2)]
            if len(ii) < 10:
                continue
            score = float(np.mean(flux[ii]))
            if best is None or score > best[0]:
                best = (score, unit, off)
    score, unit, off = best
    print('best unit=%.4f  off=%.3f  score=%.1f  -> BPM %.2f' % (unit, off, score, 60 / unit))
    # deriva: ajusta fase por tramos de 8 s
    print('deriva por tramos:')
    for k in range(0, int(dur // 8)):
        t0, t1 = k * 8, (k + 1) * 8
        bb = np.arange(int((t1 - off) / unit) - 1, int((t1 - off) / unit) + 1)
        tt = off + unit * bb
        best2 = None
        for dt in np.arange(-0.06, 0.06, 0.004):
            ii = ((tt + dt) * fps).astype(int)
            ii = ii[(ii > 2) & (ii < len(flux) - 2)]
            sc = float(np.mean(flux[ii]))
            if best2 is None or sc > best2[0]:
                best2 = (sc, dt)
        print('  %2d-%2ds  desfase %+.3f s' % (t0, t1, best2[1]))


if __name__ == '__main__':
    main()
