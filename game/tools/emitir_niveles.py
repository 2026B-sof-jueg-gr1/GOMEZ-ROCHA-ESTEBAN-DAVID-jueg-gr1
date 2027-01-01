"""Integra el emisor de niveles.js (evita problemas de comillas en la consola)."""
import json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

HEADER = """/* ==========================================================================
   PATRONES DE NOTAS GENERADOS DESDE EL AUDIO REAL
   Generado por tools/generar_mapas.py + tools/emitir_niveles.py - no editar a mano.

   Rejilla medida con flujo espectral (tools/ajuste_rejilla.py):
     EL CHULLA QUITENO : 134.2 BPM (pulso 0.4471 s), fase 0.096 s, 72.07 s
     JILGUERITO        : 110.0 BPM (pulso 0.5455 s), fase 0.048 s, 90.05 s
   Deriva del tempo en toda la cancion: < 20 ms.
   Cada nota coincide con un ataque (onset) medido en la grabacion.

   k: tap = nota normal | hold = nota sostenida (d = duracion en s)
   s: fuerza del ataque normalizada, se usa para intensidad visual
   ========================================================================== */
window.PATRONES = {
"""


def main():
    d = json.load(open(os.path.join(ROOT, 'tools', 'mapas.json')))
    out = [HEADER]
    for key in ('chulla', 'jilguerito'):
        m = d[key]
        out.append('  %s: {\n' % key)
        out.append('    bpm: %s, unit: %s, offset: %s, duration: %s,\n'
                   % (round(m['bpm'], 2), m['unit'], m['off'], m['dur']))
        out.append('    notes: [\n')
        chunk = []
        for x in m['notes']:
            s = "{ t: %s, c: %d, k: '%s'" % (x['t'], x['c'], x['k'])
            if x['k'] == 'hold':
                s += ', d: %s' % x['d']
            s += ', s: %s }' % (x['s'] if x['s'] > 0.01 else 0.01)
            chunk.append(s)
        for i in range(0, len(chunk), 3):
            out.append('      ' + ', '.join(chunk[i:i + 3]) + ',\n')
        out.append('    ]\n  },\n')
    out.append('};\n')
    open(os.path.join(ROOT, 'js', 'niveles.js'), 'w', encoding='utf-8').write(''.join(out))
    print('niveles.js escrito')


if __name__ == '__main__':
    main()
