"""Vuelca un piano-roll de texto: filas = notas (escala cromatica), columnas = tiempo.

Uso: python tools/pianoroll.py audio/jilguerito_AVMUmdQx.mp3 CHART  # CHART: '-' bajo, '*' medio, '#' alto
"""
import sys, json
import numpy as np
import miniaudio

SR, NFFT, HOP = 22050, 4096, 512


def load(path):
    d = miniaudio.decode_file(path, output_format=miniaudio.SampleFormat.FLOAT32,
                              nchannels=1, sample_rate=SR)
    return np.array(d.samples, dtype=np.float32)


def chroma_notes(a, t0, t1, top=8):
    seg = a[int(t0 * SR):int(t1 * SR)]
    if len(seg) < NFFT:
        return []
    w = np.hanning(len(seg))
    spec = np.abs(np.fft.rfft(seg * w))
    freqs = np.fft.rfftfreq(len(seg), 1 / SR)
    m = (freqs > 60) & (freqs < 4000)
    spec, freqs = spec[m], freqs[m]
    # picos locales
    peaks = [i for i in range(1, len(spec) - 1) if spec[i] > spec[i - 1] and spec[i] > spec[i + 1]]
    peaks.sort(key=lambda i: -spec[i])
    out = []
    used = []
    for i in peaks[:60]:
        midi = 69 + 12 * np.log2(freqs[i] / 440.0)
        if any(abs(midi - u) < 0.6 for u in used):
            continue
        used.append(midi)
        out.append((round(float(midi), 1), float(spec[i])))
        if len(out) >= top:
            break
    return out


def main():
    path = sys.argv[1]
    names = sys.argv[2] if len(sys.argv) > 2 else '---***###'
    a = load(path)
    dur = len(a) / SR
    step = 0.25
    print('t(s) | notas (midi:nombre) por cuarto de segundo, separadas por " | "')
    i = 0
    while i < dur:
        t0 = i * step
        notes = chroma_notes(a, t0, t0 + step)
        nn = lambda m: ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'][int(round(m)) % 12] + str(int(round(m)) // 12 - 1)
        print('%5.2f | %s' % (t0, ', '.join(nn(m) + (names[k] if k < len(names) else '') for k, (m, e) in enumerate(notes[:6]))))
        i += 1


if __name__ == '__main__':
    main()
