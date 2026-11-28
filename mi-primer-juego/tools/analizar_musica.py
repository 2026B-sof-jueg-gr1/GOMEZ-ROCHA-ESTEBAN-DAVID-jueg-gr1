"""Analiza el MP3 sin decodificador: usa la energia compactada de cada frame
(señal de bytes de la trama) + su tamano para estimar cambios de intensidad.

No pretende ser un analisis espectral exacto, pero permite ubicar:
- segmentos de silencio / entrada de instrumentos
- golpes de percusion fuertes (picos de energia)
- BPM aproximado por autocorrelacion

Uso: python tools/analizar_musica.py audio/jilguerito_AVMUmdQx.mp3
"""
import sys, json, math
from mp3info import parse


def frame_energy(raw, off, size):
    body = raw[off + 4:off + size]
    if not body:
        return 0.0
    # Varianza de los bytes como proxy de la energia de la trama
    n = len(body)
    s = sum(body) / n
    v = sum((b - s) ** 2 for b in body) / n
    return math.sqrt(v)


def main():
    path = sys.argv[1]
    r = parse(path)
    raw = open(path, 'rb').read()
    frames = r['frames']
    times, energy = [], []
    t = 0.0
    for (off, size, sr, spf, br, mode) in frames:
        times.append(t)
        energy.append(frame_energy(raw, off, size))
        t += spf / sr

    # Suavizado en ventanas de ~50 ms (2-3 frames)
    win = 3
    sm = []
    for i in range(len(energy)):
        a = max(0, i - win); b = min(len(energy), i + win + 1)
        sm.append(sum(energy[a:b]) / (b - a))
    mx = max(sm) or 1
    sm = [v / mx for v in sm]

    # Flujo (difference positiva)
    flux = [max(0.0, sm[i] - sm[i - 1]) for i in range(1, len(sm))]
    mean = sum(flux) / len(flux)
    sd = math.sqrt(sum((f - mean) ** 2 for f in flux) / len(flux))
    thr = mean + 0.9 * sd
    onsets = []
    last_t = -1
    for i, f in enumerate(flux):
        if f > thr and times[i] - last_t > 0.14:
            onsets.append(round(times[i], 3))
            last_t = times[i]

    # Autocorrelacion sobre el flujo remuestreado a 100 Hz para hallar el pulso
    step = len(times) / times[-1]
    grid = [0.0] * (int(times[-1] * 100) + 1)
    for i, f in enumerate(flux):
        g = int(times[i] * 100)
        if g < len(grid):
            grid[g] += f
    best = (0, 0)
    for bpm in range(60, 200):
        lag = round(6000.0 / bpm)
        if lag * 2 >= len(grid):
            continue
        s = 0.0
        for i in range(0, len(grid) - lag):
            s += grid[i] * grid[i + lag]
        if s > best[1]:
            best = (bpm, s)

    # Energia media por medio segundo
    per_sec = []
    for s in range(int(times[-1])):
        seg = [sm[i] for i in range(len(times)) if s <= times[i] < s + 1]
        per_sec.append(round(sum(seg) / len(seg), 3) if seg else 0.0)

    print(json.dumps({
        'file': path,
        'duration': round(times[-1], 2),
        'bpm_estimate': best[0],
        'onsets': onsets,
        'energy_per_second': per_sec,
        'frames': len(frames)
    }, indent=1))


if __name__ == '__main__':
    main()
