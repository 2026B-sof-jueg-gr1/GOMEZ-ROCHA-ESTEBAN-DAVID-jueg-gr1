"""Convierte los onsets detectados en una rejilla de pulsos/subdivisiones.

Salida: por cada pulso (compas de 4 pulsos = 1 compas) que subdivisiones suenan:
  '0' pulso fuerte, '&' contratiempo (corchea), 'e'/'a' semicorcheas
Uso: python tools/rejilla.py tools/chulla2.json 0.4475 0.098
"""
import sys, json
import numpy as np


def main():
    path, unit, off = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
    d = json.load(open(path))
    dur = d['duration']

    def grid(onsets, nsub=2, tol=0.35):
        """Presencia de cada subdivision (0..nsub-1) en cada pulso."""
        matrix = {}
        for t in onsets:
            k = (t - off) / unit
            beat = int(np.floor(k))
            frac = k - beat
            sub = int(round(frac * nsub)) % nsub
            err = abs(frac - sub / nsub)
            if sub == 0:
                err = min(err, min(frac, 1 - frac)) * nsub / nsub
            if err > tol / nsub:
                continue
            matrix.setdefault(beat, set()).add(sub)
        return matrix

    nb = int((dur - off) / unit) + 1
    rows = []
    for layer in ['onsets_all', 'onsets_low', 'onsets_mid', 'onsets_high']:
        g2 = grid(d[layer], 2, 0.35)
        g4 = grid(d[layer], 4, 0.3)
        line = []
        for b in range(nb):
            s2 = g2.get(b, set())
            s4 = g4.get(b, set())
            if 0 in s2:
                line.append('X')
            elif s2:
                line.append('&')
            elif s4:
                line.append('.')
            else:
                line.append(' ')
        rows.append((layer, ''.join(line)))

    print('unit=%.4f off=%.3f beats=%d  (cada bloque de 4 = 1 compas)' % (unit, off, nb))
    print('beats  ' + ''.join(str(b % 10) for b in range(nb)))
    for name, line in rows:
        print('%-12s %s' % (name.replace('onsets_', ''), line))


if __name__ == '__main__':
    main()
