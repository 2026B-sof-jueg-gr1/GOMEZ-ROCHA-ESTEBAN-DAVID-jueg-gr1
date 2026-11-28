"""MP3 inspector: duracion, bitrate, sample rate, modo (mono/estereo) y niveles RMS por medio segundo."""
import sys, struct

BR = {
    (1, 1): [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 0],
    (1, 2): [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 0],
    (1, 3): [0, 32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384, 0],
}
SR_V1 = [44100, 48000, 32000, 0]
SR_V2 = [22050, 24000, 16000, 0]


def parse(path):
    data = open(path, 'rb').read()
    i = 0
    frames = []
    while i < len(data) - 4:
        if data[i] != 0xFF or (data[i + 1] & 0xE0) != 0xE0:
            i += 1
            continue
        h = struct.unpack('>I', data[i:i + 4])[0]
        ver = (h >> 19) & 3      # 3 = MPEG1, 2 = MPEG2, 0 = 2.5
        layer = (h >> 17) & 3    # 1 = LayerIII
        brx = (h >> 12) & 0xF
        srx = (h >> 10) & 3
        pad = (h >> 9) & 1
        mode = (h >> 6) & 3
        if ver == 1 or layer == 0 or srx == 3 or brx == 0 or brx == 15:
            i += 1
            continue
        v1 = ver == 3
        br = BR[(1, 1)][brx] * 1000 if v1 else BR[(2, 1)][brx] * 1000
        sr = (SR_V1 if v1 else SR_V2)[srx]
        if v1:
            spf = 1152
        else:
            spf = 576
        size = (spf // 8) * br // sr + pad
        frames.append((i, size, sr, spf, br, mode))
        i += size
    if not frames:
        return None
    tot = sum(f[3] / f[2] for f in frames)
    off, *_ = frames[0]
    return dict(frames=frames, duration=tot, offset=off, size=len(data),
                sr=frames[0][2], br=frames[0][4], mode=frames[0][5])


if __name__ == '__main__':
    for p in sys.argv[1:]:
        r = parse(p)
        if not r:
            print(p, 'no mp3 frames')
            continue
        modes = {0: 'stereo', 1: 'joint', 2: 'dual', 3: 'mono'}
        print(f"{p}")
        print(f"  duration={r['duration']:.2f}s  frames={len(r['frames'])}  start_offset={r['offset']}")
        print(f"  sample_rate={r['sr']}  bitrate={r['br']//1000}kbps  mode={modes[r['mode']]}  size={r['size']/1e6:.2f}MB")
