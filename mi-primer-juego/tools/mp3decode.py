"""Decodificador MPEG-1 Layer III minimo (sin dependencias externas).

Objetivo: obtener la forma de onda real para analisis musical (onsets, BPM, RMS).
Soporta MPEG-1 Layer III (44.1/48 kHz, mono/estereo/joint) que es lo que usan
las canciones del juego.

Uso:
   python tools/mp3decode.py audio/jilguerito_AVMUmdQx.mp3 48000 out.f32
"""
import sys, math, struct
from mp3info import parse

# ---------------------------------------------------------------- Huffman
BITS_TABLE = """1 1
2 3
3 3
4 5
5 5
6 5
7 5
8 9
9 11
10 11
11 11
12 11
13 11
14 11
15 11
16 13
17 13
18 13
19 13
20 13
21 13
22 17
23 17
24 17
25 23
26 25
27 25
28 25
29 27
30 27
31 29
32 31
33 31"""
_heff_bits = {}
for line in BITS_TABLE.strip().split('\n'):
    a, b = line.split()
    _heff_bits[int(a)] = int(b)

_heff_codes = {}
j = 0
for i in range(1, 33):
    _heff_codes[i] = j
    j = (j + 1) << (_heff_bits[i + 1] - _heff_bits[i])

# Tablas de Linbits (ISO 11172-3 Tabla 3-B.4) para tablas 16..31
_LINBITS = [0] * 32
for t, v in {16: 1, 17: 2, 18: 3, 19: 4, 20: 6, 21: 8, 22: 10, 23: 13, 24: 4,
             25: 5, 26: 6, 27: 7, 28: 8, 29: 9, 30: 11, 31: 13}.items():
    _LINBITS[t] = v

PRETAB = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
          0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]  # reemplazado abajo


def build_pretab():
    # ISO 11172-3 Tabla 3-B.5: exp. de particion 4 y 6
    a4 = [0] * 32
    for i in range(1, 16):
        a4[i] = i
    a4[16] = 0
    t = -1
    for i in range(17, 23):
        a4[i] = 16 if t < 0 else 15
        t += 1 if t >= 0 else 0
    a4[23] = 0  # placeholders
    return a4


def _read_huffman(buf, bitpos, table):
    """buf: bytes, bitpos: int. Devuelve (x, y, nuevo bitpos)."""
    if table == 0:
        return None
    # leer bits hasta 19 y buscar en el arbol
    for nb in range(1, 20):
        if bitpos + nb > len(buf) * 8:
            return (0, 0, bitpos + nb)
        val = 0
        for k in range(nb):
            byte = buf[(bitpos + k) >> 3]
            val = (val << 1) | ((byte >> (7 - ((bitpos + k) & 7))) & 1)
        hv = 0
        for i in range(1, nb + 1):
            hv = (hv << 1) | 1
        # busqueda directa en arbol
        res = _decode_entry(table, buf, bitpos)
        return res
    return (0, 0, bitpos)


_LINBITS_BY_TABLE = _LINBITS
