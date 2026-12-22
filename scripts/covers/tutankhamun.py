"""Tutankhamun: one eye of the gold mask (Cairo, JE 60672) coming out of the dark by Carter's candle, whose flame stands in the obsidian.
Built in centimetres from the bridge of the nose: x to the right, z up, d forward. Each layer (gold, lapis, eyeball, headdress) is a height over one curved base."""
import math, os
import numpy as np
import bpy
from kit import Nodes, image

K = .01; W, D, PW = 10.2, 8.2, 2.3   # the face's cross-section: half width, depth, how square

# Seen from the front, in cm (x, z, half width): the lapis brow, the rim round the eye, the cosmetic line, the fold of the lid, the edge of the brow band
BROW = [(1.73, 3.36, .22), (2.39, 3.66, .29), (3.21, 4.0, .34), (4.03, 4.25, .37), (4.85, 4.39, .385), (5.67, 4.4, .385), (6.32, 4.27, .37), (6.9, 3.99, .335), (7.47, 3.5, .3), (7.96, 2.9, .27), (8.37, 2.28, .24), (8.78, 1.55, .2), (9.04, .95, .17), (9.24, .1, .12)]
UP = [(1.86, -.05, .15), (1.98, .24, .16), (2.17, .6, .165), (2.55, .99, .18), (3.05, 1.29, .195), (3.7, 1.51, .205), (4.44, 1.58, .21), (5.18, 1.5, .21), (5.83, 1.29, .2), (6.41, .95, .185), (6.82, .6, .17), (7.18, .16, .16)]
LOW = [(1.86, -.05, .14), (2.35, -.12, .13), (3.05, -.12, .125), (3.7, -.15, .125), (4.44, -.22, .13), (5.0, -.24, .135), (5.6, -.2, .135), (6.3, -.08, .135), (6.8, .04, .14), (7.18, .13, .15)]
TAIL = [(7.12, .14, .16), (7.7, -.16, .2), (8.3, -.5, .215), (8.8, -.94, .215), (9.12, -1.4, .2)]
FOLD = [(1.95, .95), (2.39, 1.52), (2.96, 1.97), (3.7, 2.25), (4.44, 2.34), (5.18, 2.27), (5.91, 2.05), (6.57, 1.68), (7.06, 1.19), (7.5, .5)]
BAND = [(0, 5.78), (2.5, 5.74), (4.2, 5.66), (5.55, 5.46), (6.73, 5.12), (7.31, 4.86), (7.96, 4.39), (8.54, 3.77), (9.04, 3.07), (9.4, 2.1), (9.55, .9), (9.6, -.8), (9.5, -2.6), (9.4, -6)]
IRIS = (4.36, .97, 1.19)


def sm(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def tile(rng, lam, n=1024, size=20., bw=.5, sx=1., sz=1.):
    """Band-passed noise that repeats every `size` cm, about lam cm a wave; deviation 1."""
    f = np.hypot(np.fft.fftfreq(n, size / n)[:, None] / sz, np.fft.rfftfreq(n, size / n)[None] / sx) * lam
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal((n, n))) * np.exp(-((f - 1) / bw) ** 2), s=(n, n)); return (a / a.std()).astype(np.float32)


def at(t, s, z, size=20.):
    n = t.shape[0]; i, j = (z / size * n) % n, (s / size * n) % n; i0, j0 = np.floor(i).astype(int) % n, np.floor(j).astype(int) % n; a, b = i - np.floor(i), j - np.floor(j); i1, j1 = (i0 + 1) % n, (j0 + 1) % n
    return (t[i0, j0] * (1 - b) + t[i0, j1] * b) * (1 - a) + (t[i1, j0] * (1 - b) + t[i1, j1] * b) * a


def table():
    q = np.linspace(0, math.pi / 2 - .02, 4000); x = W * np.sin(q) ** (2 / PW); d = D * (np.cos(q) ** (2 / PW) - 1); s = np.concatenate([[0], np.cumsum(np.hypot(np.diff(x), np.diff(d)))])
    tx, td = np.gradient(x), np.gradient(d); l = np.hypot(tx, td) + 1e-12; return s, x, d, -td / l, tx / l
TAB = table()
S = lambda x: np.interp(x, TAB[1], TAB[0])


def curve(pts, step=.03):
    """A smooth line through the points, evenly walked, with whatever else they carry; x becomes distance along the face."""
    p = np.array(pts, float); p[:, 0] = np.sign(p[:, 0]) * S(np.abs(p[:, 0])); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); t = np.linspace(0, 1, 60, endpoint=False)[:, None]; out = []
    for A, B, C, E in zip(q, q[1:], q[2:], q[3:]): out.append(.5 * (2 * B + (C - A) * t + (2 * A - 5 * B + 4 * C - E) * t ** 2 + (3 * B - A - 3 * C + E) * t ** 3))
    o = np.vstack(out + [p[-1:]]); l = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(o[:, :2], axis=0).T))]); x = np.linspace(0, l[-1], max(4, int(l[-1] / step))); return np.stack([np.interp(x, l, o[:, i]) for i in range(o.shape[1])], 1), x


def ribbon(s, z, C, l, far=3.2):
    """Distance to a line with a width (inside is negative) and how far along it the nearest place is."""
    w = C[:, 2] if C.shape[1] > 2 else np.zeros(len(C)); sd = np.full(s.shape, far, np.float32); al = np.zeros(s.shape, np.float32)
    ok = np.flatnonzero((s > C[:, 0].min() - far) & (s < C[:, 0].max() + far) & (z > C[:, 1].min() - far) & (z < C[:, 1].max() + far)); a, b = s.ravel()[ok].astype(np.float32), z.ravel()[ok].astype(np.float32); C = C.astype(np.float32); w = w.astype(np.float32); half = l[1] * .5; tx, ty = np.gradient(C[:, 0], l).astype(np.float32), np.gradient(C[:, 1], l).astype(np.float32); m = np.hypot(tx, ty); tx, ty = tx / m, ty / m; dw = np.gradient(w, l).astype(np.float32)
    for i in range(0, len(ok), 30000):
        k = ok[i:i + 30000]; p, r = a[i:i + 30000], b[i:i + 30000]; j = (np.hypot(p[:, None] - C[None, :, 0], r[:, None] - C[None, :, 1]) - w).argmin(1); dx, dy = p - C[j, 0], r - C[j, 1]; t = np.clip(dx * tx[j] + dy * ty[j], -half, half)
        sd.ravel()[k] = np.minimum(np.hypot(dx - t * tx[j], dy - t * ty[j]) - w[j] - t * dw[j], far); al.ravel()[k] = l[j] + t   # to the line itself, not its dots, or every edge comes out beaded
    return sd, al


class Face:
    """Everything measured at each place of a grid, once."""
    def __init__(f, s, z, T):
        f.s, f.z, f.T = s, z, T; u = f.u = np.abs(s); zz = z
        jog = .0025 * at(T['n015'], u, z) + .005 * at(T['n04'], s, z) + .01 * at(T['n1'], s, z)
        up, lu = curve(UP); lo, ll = curve(LOW); tl, lt = curve(TAIL); br, lb = curve(BROW); fo, lf = curve(FOLD); ba, lba = curve(BAND, .06)
        f.brow, f.lb = ribbon(u, z, br, lb); a, f.la = ribbon(u, z, up, lu); b, f.ll = ribbon(u, z, lo, ll); t, f.lt = ribbon(u, z, tl, lt)
        zu, zl = np.interp(u, up[:, 0], up[:, 1], left=-9, right=-9), np.interp(u, lo[:, 0], lo[:, 1], left=9, right=9); inside = (z < zu) & (z > zl)
        f.which = np.argmin(np.stack([a, b, t]), 0); f.rim = np.minimum(np.minimum(a, b), t); f.stone = np.minimum(f.brow, f.rim) + jog
        cl = np.minimum(ribbon(u, z, up[:, :2], lu)[0], ribbon(u, z, lo[:, :2], ll)[0]); f.open = np.where(inside, -cl, cl)
        d, _ = ribbon(u, z, fo, lf); zf = np.interp(u, fo[:, 0], fo[:, 1], left=-9, right=-9); f.fold = np.where(z < zf, -d, d); f.foldt = sm((u - fo[0, 0]) / .9) * sm((fo[-1, 0] - u - .05) / 1.1)
        d, _ = ribbon(u, z, ba, lba); f.band = np.where(u < np.interp(z, ba[::-1, 1], ba[::-1, 0], right=-9), -d, d)

    def eye(f):
        a, b = 3.2 * np.tanh((f.u - S(4.4)) / 3.2), 1.25 * np.tanh((f.z - .7) / 1.25); return -.16 - (a * a / 20 + b * b / 5.4)

    def smooth(f):
        """The sculpture without its cells: brow, socket, lid, nose, cheek."""
        u, z, T = f.u, f.z, f.T; g = lambda a, b, sa, sb, r=0.: np.exp(-.5 * ((((u - S(a)) * math.cos(r) + (z - b) * math.sin(r)) / sa) ** 2 + ((-(u - S(a)) * math.sin(r) + (z - b) * math.cos(r)) / sb) ** 2))
        kn = np.array([(8, .0, 2.2), (5.6, .05, 2.), (4.4, .16, 1.7), (3., .36, 1.2), (1.8, .5, .92), (.8, .66, .84), (-.4, 1.05, .86), (-1.6, 1.65, .96), (-2.6, 2.15, 1.08), (-3.3, 2.32, 1.16), (-4., 2.1, 1.2), (-4.5, 1.5, 1.2), (-4.9, .7, 1.2), (-5.3, .1, 1.2), (-9, 0, 1.2)])[::-1]
        zz = np.linspace(-9, 8, 800); r = 30; ker = np.hanning(2 * r + 1); ker /= ker.sum(); fill = lambda y: np.interp(z, zz, np.convolve(np.pad(np.interp(zz, kn[:, 0], y), r, mode='edge'), ker, 'valid'))
        nose = fill(kn[:, 1]) * np.exp(-.69 * (u / fill(kn[:, 2])) ** 2.5); ala = .95 * g(1.45, -4.2, .5, .55)
        h = np.maximum(nose, 0) + ala * (1 - .6 * sm(nose / 2)) + .3 * np.exp(-(np.clip(f.brow, 0, 9) / .85) ** 2) * sm((u - 1.2) / 1.5) - .72 * g(2.35, 2.1, .75, .85, .5) - .3 * g(4.6, 2.75, 2., .5, .05) - .28 * g(1.9, -.4, .7, 1.1, -.4) + .42 * g(4.8, -3.6, 2.3, 1.7) - .12 * g(4.6, -1.2, 2., .5)
        wide = 1.15 - .6 * sm((3. - u) / 1.6); m = np.exp(-np.clip(f.open, 0, 9) ** 2 / (.55 * wide) ** 2); h = h + (f.eye() + .12 - h) * m
        ledge = sm((f.fold + .1) / .2) * np.exp(-np.clip(f.fold, 0, 9) / .55); h = h - .15 * ledge * f.foldt + .03 * np.exp(-((f.fold + .12) / .13) ** 2) * f.foldt
        h = h * sm(-f.band / .7) - .35 * sm((f.band + .05) / .25)   # the brow band lies over the forehead, so nothing may swell through it
        return h + (.009 * at(T['n3'], f.s, z) + .002 * at(T['n1'], f.s, z) + .0007 * at(T['n04'], f.s, z)) * (1 - .6 * sm(-f.open / .1))

    def place(f, h):
        """Height above the base to a point in the scene."""
        t = TAB; q = np.clip(f.u, 0, t[0][-1]); x, d, nx, nd = (np.interp(q, t[0], t[i]) for i in range(1, 5)); z = f.z; d = d - .022 * np.clip(z - 3, 0, 9) ** 2 - .012 * np.clip(-3 - z, 0, 9) ** 2
        return np.stack([np.sign(f.s) * (x + h * nx), -(d + h * nd), z], -1) * K


def put(ob, **attrs):   # 'where' is the place on the face: Cycles keeps the name 'uv' for itself
    me = ob.data
    for k, v in attrs.items():
        if v.ndim == 3: me.attributes.new(k, 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', v.astype(np.float32).ravel())
        else: me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32).ravel())
    return ob


def scratches(rng, n=4096, size=20.):
    """Three thousand years of handling: fine short lines, mostly along the polisher's stroke, a few long ones, and pinpricks."""
    a = np.zeros((n, n), np.float32)
    for num, lo, hi, dep, spread in ((30000, .04, .3, .3, .45), (2600, .15, 1.0, .5, .7), (60, .4, 2.0, .7, 1.4)):
        L = rng.uniform(lo, hi, num) ** 1.2; th = rng.normal(.12, spread, num); m = int(hi * n / size * 1.1); t = np.linspace(-.5, .5, m)[None]; bend = rng.normal(0, .06, num)[:, None]
        x = rng.uniform(0, size, num)[:, None] + L[:, None] * t * np.cos(th)[:, None] - bend * t ** 2 * L[:, None]; y = rng.uniform(0, size, num)[:, None] + L[:, None] * t * np.sin(th)[:, None] + bend * t ** 2 * L[:, None]
        v = (dep * rng.uniform(.2, 1, num) ** 2)[:, None] * (1 - (2 * np.abs(t)) ** 3); np.maximum.at(a, ((y / size * n).astype(int) % n, (x / size * n).astype(int) % n), v.astype(np.float32))
    p = rng.integers(2, n - 2, (2, 2600)); 
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1): np.maximum.at(a, (p[0] + dy, p[1] + dx), (rng.uniform(.1, .9, p.shape[1]) ** 2 * (1 if dx == dy == 0 else .5)).astype(np.float32))
    return .5 * a + .125 * (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1))


def scratched(c):
    f = os.path.join(c.work, '.scratches.npy')   # the same whatever the knobs, so not c.cached
    if not os.path.exists(f): np.save(f, scratches(np.random.default_rng(3)))
    return np.load(f)


def gold(c, scr, name='gold', tint=('#f8d18a', '#ffdc96'), rough=(.21, .29)):
    m, n, b = c.material(name, Metallic=1.0); uv = n('Attribute', attribute_name='where'); cm = n('VectorMath', operation='SCALE'); n.link(uv, 'Vector', cm, 0); cm.inputs['Scale'].default_value = 20.
    im = n('TexImage'); im.image = scr; im.interpolation = 'Cubic'; n.link(uv, 'Vector', im, 'Vector'); big = n('TexNoise', Vector=cm, Scale=.55, Detail=5.0, Roughness=.62); mid = n('TexNoise', Vector=cm, Scale=3.2, Detail=6.0, Roughness=.68); fine = n('TexNoise', Vector=cm, Scale=60.0, Detail=3.0)
    st = n('Mapping', Vector=cm, Scale=(1.6, 11., 1.)); brush = n('TexNoise', Vector=st, Scale=2.2, Detail=6.0, Roughness=.72); dirt = n('Attribute', attribute_name='dirt')
    film = n('MapRange', interpolation_type='SMOOTHSTEP', Value=n.math('ADD', n.math('MULTIPLY', big, .55), n.math('MULTIPLY', mid, .45)), From_Min=.38, From_Max=.7)   # breath, wax, old varnish: duller patches
    col = n('MixRGB', Fac=film, Color1=tint[1], Color2=tint[0]); grime = n.math('MULTIPLY', (dirt, 'Fac'), n('MapRange', Value=mid, From_Min=.3, From_Max=.62), clamp=True); n.link(n('MixRGB', Fac=n.math('MULTIPLY', grime, .85), Color1=col, Color2='#3a1c0a'), 0, b, 'Base Color')
    r = n.math('ADD', n('MapRange', Value=film, To_Min=rough[0], To_Max=rough[1]), n.math('ADD', n.math('MULTIPLY', n.math('SUBTRACT', brush, .5), .16), n.math('MULTIPLY', im, .22))); n.link(n.math('ADD', r, n.math('MULTIPLY', grime, .35), clamp=True), 0, b, 'Roughness')
    n.link(n.math('SUBTRACT', 1., n.math('MULTIPLY', grime, .6)), 0, b, 'Metallic')
    b1 = n('Bump', Strength=c.opt('brush', .3), Distance=.004 * K); n.link(brush, 0, b1, 'Height'); b2 = n('Bump', Strength=c.opt('scr', .45), Distance=.006 * K, invert=True); n.link(im, 0, b2, 'Height'); n.link(b1, 0, b2, 'Normal')
    b3 = n('Bump', Strength=.12, Distance=.0015 * K); n.link(fine, 0, b3, 'Height'); n.link(b2, 0, b3, 'Normal'); n.link(b3, 0, b, 'Normal'); return m if name == 'gold' else glass(c, m, n, b)


def lapis(c):
    """Afghan lapis: ultramarine in clouds, pale calcite veins, brassy pyrite in drifts, each stone cut from a different bit."""
    m, n, b = c.material('lapis', IOR=1.5); uv = n('Attribute', attribute_name='where'); cm = n('VectorMath', operation='SCALE'); n.link(uv, 'Vector', cm, 0); cm.inputs['Scale'].default_value = 20.; piece = n('Attribute', attribute_name='piece')
    v = n('VectorMath', operation='ADD'); n.link(cm, 0, v, 0); off = n('CombineXYZ', Z=n.math('MULTIPLY', (piece, 'Fac'), 37.)); n.link(off, 0, v, 1)
    big = n('TexNoise', Vector=v, Scale=1.5, Detail=6.0, Roughness=.65, Distortion=.6); mid = n('TexNoise', Vector=v, Scale=9.0, Detail=5.0, Roughness=.7); gr = n('TexVoronoi', Vector=v, Scale=70.0); grc = n('SeparateColor'); n.link(gr, 'Color', grc, 0)
    t = n.math('ADD', n.math('MULTIPLY', n('MapRange', Value=big, From_Min=.32, From_Max=.68), .55), n.math('ADD', n.math('MULTIPLY', n('MapRange', Value=mid, From_Min=.3, From_Max=.7), .3), n.math('ADD', n.math('MULTIPLY', (grc, 'Red'), .14), n.math('MULTIPLY', n.math('SUBTRACT', n.math('FRACT', n.math('MULTIPLY', (piece, 'Fac'), 7.31)), .5), .12))))
    col = n.ramp(t, [(.18, '#070f4a'), (.38, '#1a36c0'), (.62, '#2f5cf6'), (.92, '#86a4fa')])
    vn = n('TexNoise', Vector=v, Scale=1.9, Detail=7.0, Roughness=.6, Distortion=1.6); vein = n.math('MULTIPLY', n('MapRange', interpolation_type='SMOOTHSTEP', Value=n.math('ABSOLUTE', n.math('SUBTRACT', vn, .5)), From_Min=.016, From_Max=.0), n('MapRange', Value=big, From_Min=.45, From_Max=.65), clamp=True)
    c1 = n('MixRGB', Fac=n.math('MULTIPLY', vein, .45), Color1=col, Color2='#b9c0d0')
    py = n('TexVoronoi', Vector=v, Scale=26.0); pc = n('SeparateColor'); n.link(py, 'Color', pc, 0); drift = n('MapRange', Value=n('TexNoise', Vector=v, Scale=1.1, Detail=4.0, Roughness=.7), From_Min=.46, From_Max=.66)
    fl = n.math('MULTIPLY', n.math('LESS_THAN', (py, 'Distance'), n.math('MULTIPLY', (pc, 'Green'), .34)), n.math('LESS_THAN', (pc, 'Red'), n.math('MULTIPLY', drift, .75)))
    p2 = n('TexVoronoi', Vector=v, Scale=9.0); pd = n('SeparateColor'); n.link(p2, 'Color', pd, 0); rag = n.math('ADD', (p2, 'Distance'), n.math('MULTIPLY', n.math('SUBTRACT', n('TexNoise', Vector=v, Scale=60.0, Detail=2.0), .5), .22))
    fl = n.math('MAXIMUM', fl, n.math('MULTIPLY', n.math('LESS_THAN', rag, n.math('MULTIPLY', (pd, 'Green'), .24)), n.math('LESS_THAN', (pd, 'Red'), n.math('MULTIPLY', drift, .7))))
    n.link(n('MixRGB', Fac=fl, Color1=c1, Color2='#f0c878'), 0, b, 'Base Color'); n.link(fl, 0, b, 'Metallic'); n.link(n('MapRange', Value=mid, From_Min=.3, From_Max=.7, To_Min=.12, To_Max=.3), 0, b, 'Roughness')
    b1 = n('Bump', Strength=.2, Distance=.006 * K); n.link(n.math('SUBTRACT', mid, n.math('MULTIPLY', vein, .6)), 0, b1, 'Height'); b2 = n('Bump', Strength=.25, Distance=.002 * K); n.link(gr, 'Distance', b2, 'Height'); n.link(b1, 0, b2, 'Normal'); n.link(b2, 0, b, 'Normal'); return m


def eyestone(c):
    """White quartz with an obsidian disc let into it, polished as one wet-looking curve; red paint at the corners."""
    m, n, b = c.material('eye', IOR=1.5, Roughness=.06); uv = n('Attribute', attribute_name='where'); cm = n('VectorMath', operation='SCALE'); n.link(uv, 'Vector', cm, 0); cm.inputs['Scale'].default_value = 20.
    iris = n('Attribute', attribute_name='iris'); red = n('Attribute', attribute_name='red'); cloud = n('TexNoise', Vector=cm, Scale=1.8, Detail=6.0, Roughness=.6, Distortion=.5); vn = n('TexNoise', Vector=cm, Scale=1.3, Detail=8.0, Roughness=.62, Distortion=1.2)
    crack = n('MapRange', interpolation_type='SMOOTHSTEP', Value=n.math('ABSOLUTE', n.math('SUBTRACT', vn, .5)), From_Min=.008, From_Max=.0); white = n.ramp(cloud, [(.28, '#a9b6bd'), (.5, '#d9e0e2'), (.74, '#f2f5f3')]); w2 = n('MixRGB', Fac=n.math('MULTIPLY', crack, .14), Color1=white, Color2='#5d5a55')
    w2 = n('MixRGB', Fac=(n('Attribute', attribute_name='shade'), 'Fac'), Color1=w2, Color2='#45362e')
    w3 = n('MixRGB', Fac=n.math('MULTIPLY', (red, 'Fac'), n('MapRange', Value=n('TexNoise', Vector=cm, Scale=7.0, Detail=5.0, Roughness=.7), From_Min=.25, From_Max=.6, To_Min=.45, To_Max=1.), clamp=True), Color1=w2, Color2='#b3261a')
    k = n('MapRange', interpolation_type='SMOOTHSTEP', Value=(iris, 'Fac'), From_Min=.012, From_Max=-.012); seam = n('MapRange', interpolation_type='SMOOTHSTEP', Value=n.math('ABSOLUTE', (iris, 'Fac')), From_Min=.05, From_Max=.0)
    w4 = n('MixRGB', Fac=n.math('MULTIPLY', seam, .7), Color1=w3, Color2='#1c120c'); n.link(n('MixRGB', Fac=k, Color1=w4, Color2='#040303'), 0, b, 'Base Color'); n.link(n('MapRange', Value=cloud, From_Min=.3, From_Max=.7, To_Min=.04, To_Max=.1), 0, b, 'Roughness')
    b.subsurface_method = 'RANDOM_WALK'; n.link(n.math('MULTIPLY', n.math('SUBTRACT', 1., k), .8), 0, b, 'Subsurface Weight'); b.inputs['Subsurface Radius'].default_value = (1., .9, .8); b.inputs['Subsurface Scale'].default_value = .22 * K
    b1 = n('Bump', Strength=.08, Distance=.01 * K, Height=cloud); n.link(b1, 0, b, 'Normal'); return m


def glass(c, m, n, b):
    """The headdress: weathered dark blue glass wherever the stripe mask says so, over the gold."""
    g = n('BsdfPrincipled', IOR=1.5); out = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'); uv = n('Attribute', attribute_name='where'); cm = n('VectorMath', operation='SCALE'); n.link(uv, 'Vector', cm, 0); cm.inputs['Scale'].default_value = 20.
    big = n('TexNoise', Vector=cm, Scale=1.2, Detail=7.0, Roughness=.7); n.link(n.ramp(big, [(.3, '#101a4a'), (.5, '#1c2f7c'), (.72, '#3f549c')]), 0, g, 'Base Color'); n.link(n('MapRange', Value=big, From_Min=.3, From_Max=.7, To_Min=.2, To_Max=.5), 0, g, 'Roughness'); n.link(n('Bump', Strength=.3, Distance=.01 * K, Height=big), 0, g, 'Normal')
    mix = n('MixShader'); n.link(n('MapRange', Value=(n('Attribute', attribute_name='blue'), 'Fac'), From_Min=.012, From_Max=-.012), 0, mix, 'Fac'); n.link(b, 0, mix, 1); n.link(g, 0, mix, 2); n.link(mix, 0, out, 'Surface'); return m


def nemes(c, T, mg, step):
    """The headcloth past the brow band: gold bands standing over blue glass, fanning from the brow."""
    fine = step
    for sgn in (1, -1): cloth(c, T, mg, max(.012, fine * 1.4) if sgn > 0 else .04, sgn)


def cloth(c, T, mg, step, sgn):
    x, z = np.meshgrid(np.arange(0, 14.5 if sgn > 0 else 19, step), np.arange(-7, 9, step)); xk = 8.6; d0 = np.interp(xk, TAB[1], TAB[2]); sl = (d0 - np.interp(xk - .05, TAB[1], TAB[2])) / .05
    e = np.clip(x - xk, 0, 99); d = np.where(x < xk, np.interp(x, TAB[1], TAB[2]), d0 + sl * e + .03 * np.minimum(e, 10) ** 2) - .022 * np.clip(z - 3, 0, 9) ** 2 - .02 * np.clip(z - 7, 0, 9) ** 2
    s = S(np.minimum(x, W * .999)) + np.clip(x - W * .999, 0, 99); ba, l = curve(BAND, .06); dist, _ = ribbon(s, z, ba, l, far=30.); sd = np.where(s < np.interp(z, ba[::-1, 1], ba[::-1, 0], right=-9), -dist, dist)
    h = .12 * sm((sd + .02) / .08) - 1.4 * sm(-(sd + .03) / .3) + .06 * np.exp(-((sd - .07) / .06) ** 2) + .1 * sm((sd - 1.0) / .12)
    xx = np.where(x < 9.5, x, 9.5 + 3 * (1 - np.exp(-np.clip(x - 9.5, 0, 99) / 3))); ph = (np.degrees(np.arctan2(xx - 5.95, z)) + 6) / 16.5; gz, gx = np.gradient(ph, step); w = np.abs(ph - np.round(ph))
    blue = np.where(np.hypot(gx, gz) > 1, 9, (w - .235) / np.maximum(np.hypot(gx, gz), 1e-3)); blue = np.maximum(blue, 1.15 - sd) + .015 * at(T['n1'], x, z) + .006 * at(T['n015'], x, z)
    h += -.09 * sm((.02 - blue) / .05) + .03 * np.exp(-((blue - .07) / .06) ** 2) + .02 * at(T['n3'], x, z) + .004 * at(T['n1'], x, z)
    P = np.stack([x, -(d + h), z], -1) * K; keep = sd > -.5; r0 = np.flatnonzero(keep.any(1)); uv = np.stack([x / 20, z / 20, 0 * x], -1)
    Q = np.where(keep[..., None], P, P + np.array([0, 3 * K, 0])) * np.array([sgn, 1, 1]); fl = (lambda a: a) if sgn > 0 else (lambda a: a[:, ::-1])
    put(c.surface('nemes', fl(Q), mg), where=fl(uv), blue=fl(blue), dirt=fl(.8 * np.exp(-np.clip(blue - .02, 0, 9) / .06) * (blue > 0) + .8 * np.exp(-np.abs(sd) / .05)))


def ear(c, T, mg):
    """The ears stand clear of the cloth, a rolled rim, an inner fold, a bowl, a pierced lobe."""
    r, a = np.meshgrid(np.linspace(0, 1, 90), np.linspace(0, 2 * np.pi, 220, endpoint=False), indexing='ij'); C, Sn = np.cos(a), np.sin(a); v = 4.1 * r * Sn; low = sm((-v - 1.4) / 1.4); up = 1 - low; u = 1.45 * r * C * (1 - .22 * low + .1 * np.clip(Sn, 0, 1)); roll = np.sqrt(np.clip(1 - ((r - .85) / .15) ** 2, 0, 1)); g = lambda x0, z0, sx, sz: np.exp(-.5 * (((u - x0) / sx) ** 2 + ((v - z0) / sz) ** 2))
    h = .5 * roll * (.45 + .55 * up) * sm((r - .6) / .1) + .34 + .22 * np.exp(-((r - .52) / .12) ** 2) * sm((C + .5) / .8) * up * sm(r / .4) - .3 * g(-.25, -.3, .45, 1.1) + .3 * low * (1 - r ** 6) - .5 * g(.0, -3.0, .13, .16) + .012 * at(T['n1'], u + 5, v)
    for sgn in (1, -1):
        P = np.stack([sgn * (11. + u + .22 * v * .3), 4.75 + .42 * u - h + .9 * (r > .995), -2.35 + v], -1); P = P if sgn > 0 else P[:, ::-1]; put(c.surface('ear', P * K, mg, wrap=True), where=np.stack([u / 20 + .3, v / 20, 0 * u], -1) if sgn > 0 else np.stack([u / 20 + .3, v / 20, 0 * u], -1)[:, ::-1], dirt=.7 * np.exp(-((r - .69) / .04) ** 2))


def cobra(c, T, mg):
    """The foot of the royal cobra on the brow band, almost lost in the dark above the eye: a ribbed throat between two blue bars."""
    x, z = np.meshgrid(np.linspace(.1, 3., 150), np.linspace(5.92, 10, 200)); q = (x - 1.55) / 1.38; body = np.sqrt(np.clip(1 - np.abs(q) ** 3.2, 0, 1)); mid = np.abs(q) < .42
    h = (.42 + .3 * (z - 5.9)) * body * (.55 + .45 * sm((z - 5.92) / .25)) + .035 * np.abs(np.sin(z * 9)) * mid - .3; blue = np.where((np.abs(q) > .47) & (np.abs(q) < .86) & (z > 7.1), -.05, .05)
    put(c.surface('cobra', np.stack([x, -(h - .022 * (z - 3) ** 2), z], -1) * K, mg), where=np.stack([x / 20 + .5, z / 20, 0 * x], -1), blue=blue, dirt=.6 * mid * (1 - np.abs(np.sin(z * 9))) ** 2)


def flame(c, loc, h, strength):
    t = np.linspace(0, 1, 40); r = .13 * np.sin(np.pi * t ** .6) ** .8 * (1 - t) ** .3; a = np.linspace(0, 2 * np.pi, 24, endpoint=False)
    P = np.stack([r[:, None] * np.cos(a), r[:, None] * np.sin(a), (t[:, None] - .4) * np.ones_like(a)], -1) * h * K + np.array(loc)
    m = c.emitter('flame', '#ffc27a', strength); nt = m.node_tree; n = Nodes(nt); e = next(x for x in nt.nodes if x.type == 'EMISSION'); g = n('Attribute', attribute_name='up'); n.link(n.ramp((g, 'Fac'), [(0, '#20202c'), (.16, '#a8541c'), (.34, '#ffce8c'), (.62, '#ffd9a0'), (.85, '#ffb052'), (1, '#c84a10')]), 0, e, 'Color')
    ob = c.surface('flame', P, m, wrap=True); put(ob, up=np.repeat(t[:, None], 24, 1)); ob.visible_camera = False; return ob


def scene(c):
    from mathutils import Vector
    if '@' in c.state: c.lit, c.opts = c.state.startswith('lit'), {**c.opts, **dict(k.split('=') for k in c.state.split('@')[1].split('+'))}   # several drafts in one run: --state lit@fw=16+az=30
    rng = np.random.default_rng(c.opt('seed', 11)); T = {k: tile(rng, l) for k, l in (('n3', 3.2), ('n1', 1.1), ('n04', .42), ('n015', .16))}; fine = c.opt('step', .022 if c.w < 1000 else .013 if c.w < 1500 else .0085)
    scr = image(arr=np.repeat(scratched(c)[..., None], 3, 2), space='Non-Color'); mg = gold(c, scr); ml, me_ = lapis(c), eyestone(c)

    sx = np.concatenate([np.arange(-S(10.1), .6, fine * 2), np.arange(.6, S(10.12), fine)]); f = Face(*np.meshgrid(sx, np.arange(-6., 6.6, fine)), T); H = f.smooth()
    cell = f.stone; hole = np.minimum(cell, np.where(f.open < 0, -.3, 9)); lip = .032 * np.exp(-((cell - .055) / .045) ** 2) * (f.open > 0); h = H + lip - .28 * sm((.014 - hole) / .022)
    dirt = np.exp(-np.clip(cell, 0, 9) / .05) + .8 * np.exp(-(np.clip(f.fold - .1, -.05, 9) / .1) ** 2) * f.foldt * (f.fold > 0) + 1.1 * sm((f.u - S(9.15)) / .6); uv = np.stack([f.s / 20, f.z / 20, 0 * f.s], -1)
    put(c.surface('gold', f.place(h), mg), where=uv, dirt=dirt)

    q = Face(*np.meshgrid(np.arange(S(1.3), S(9.6), fine), np.arange(-1.9, 5.1, fine)), T); Hs = q.smooth(); half = np.where(q.brow < q.rim, .34, .17); sd = -q.stone - .014
    joint = np.full(q.s.shape, 9., np.float32); piece = np.zeros(q.s.shape, np.float32)
    for mask, l, cuts, base in ((q.brow < q.rim, q.lb, (2.9, 5.35, 8.1), 1.), ((q.brow >= q.rim) & (q.which == 0), q.la, (1.15, 2.9, 4.7), 6.), ((q.brow >= q.rim) & (q.which == 1), q.ll, (1.5, 3.1), 11.), ((q.brow >= q.rim) & (q.which == 2), q.lt, (.12, 1.5), 15.)):
        piece[mask] = base
        for i, k in enumerate(cuts): dl = l + .05 * at(T['n1'], q.s, q.z) - k; joint = np.where(mask, np.minimum(joint, np.abs(dl)), joint); piece = np.where(mask & (dl > 0), base + i + 1, piece)
    e = np.clip(sd, 0, .055); ps = np.where(sd > 0, .012 + .055 * sm(sd / half) - .055 + np.sqrt(np.maximum(.055 ** 2 - (.055 - e) ** 2, 0)), -.25) - .035 * np.exp(-(joint / .014) ** 2) + .006 * np.sin(piece * 9.1)
    Ps = q.place(Hs + ps); uvs = np.stack([q.s / 20, q.z / 20, 0 * q.s], -1)
    o = Face(*np.meshgrid(np.arange(S(1.75), S(7.3), fine), np.arange(-.45, 1.9, fine)), T); Po = o.place(np.where(o.open < .1, o.eye() - .05, -1.)); uvo = np.stack([o.s / 20, o.z / 20, 0 * o.s], -1)
    ir = np.hypot(o.s - S(IRIS[0]), o.z - IRIS[1]) - IRIS[2]; red = np.exp(-np.clip(o.s - S(2.15), 0, 9) / .34) + np.exp(-np.clip(S(6.85) - o.s, 0, 9) / .3)
    lid = o.z - np.interp(o.s, curve(UP)[0][:, 0], curve(UP)[0][:, 1]) + .2; shade = np.clip(.62 * np.exp(-np.clip(-lid, 0, 9) / .2) + .42 * sm((np.abs(o.s - S(IRIS[0])) - 1.2) / 1.7) + .4 * np.exp(-np.clip(-.05 - o.open, 0, 9) / .07), 0, .85)
    for sgn in (1, -1):
        A = np.array([sgn, 1, 1]); fl = (lambda a: a) if sgn > 0 else (lambda a: a[:, ::-1])
        put(c.surface('lapis', fl(Ps * A), ml), where=fl(uvs + (0 if sgn > 0 else .37)), piece=fl(piece)); put(c.surface('eye', fl(Po * A), me_), where=fl(uvo + (0 if sgn > 0 else .41)), iris=fl(ir), red=fl(red), shade=fl(shade))
    mc = gold(c, scr, 'cloth', ('#f3c87c', '#ffd98e'), (.25, .38)); nemes(c, T, mc, fine); md = gold(c, scr, 'dusty', ('#94642c', '#b98a48'), (.36, .5)); cobra(c, T, md)
    ear(c, T, md)

    c.scene.cycles.glossy_bounces = 2   # gold in gold in gold goes blood red in the crevices; the real one goes dark

    # the camera
    az, el = math.radians(c.opt('az', 12.)), math.radians(c.opt('el', -6.)); A = Vector((c.opt('ax', c.pick(wide=1.95, square=4.75)), 1.2, c.opt('az_', c.pick(wide=.9, square=1.)))) * K; dist = c.opt('D', 62.) * K; eye = A + Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))) * dist
    fw = c.opt('fw', c.pick(wide=19.5, square=11.5)); lens = 36 * c.opt('D', 62.) / fw; iu = np.array([[S(IRIS[0])]]); iz = np.array([[IRIS[1]]]); fi = Face(iu, iz, T); ic = Vector(fi.place(fi.eye() - .05)[0, 0])
    c.camera(eye, A, lens=lens, fstop=c.opt('f', 9.), focus=ic, roll=c.opt('roll', 0.))
    # the candle stands where the obsidian shows it to us: at (fx, fz) from the iris's middle, cm
    j = Face(iu + c.opt('fx', .3), iz + c.opt('fz', -.12), T); w = .02; P0 = Vector(j.place(j.eye() - .05)[0, 0]); ju, jz = Face(j.s + w, j.z, T), Face(j.s, j.z + w, T); n_ = (Vector(ju.place(ju.eye() - .05)[0, 0]) - P0).cross(Vector(jz.place(jz.eye() - .05)[0, 0]) - P0).normalized()
    v = (P0 - eye).normalized(); r = v - 2 * v.dot(n_) * n_; fl = P0 + r * c.opt('fd', 17.) * K; print('flame', [round(x / K, 1) for x in fl])
    if not c.lit: c.card(P0 + r * 17 * K, P0, (1.3 * K, 3.4 * K), c.opt('glint', 5.), '#ffc488', round_=True, edge=.8)   # the doorway, far behind us
    if c.lit:
        wick = flame(c, fl, c.opt('fh', 9.), c.opt('cand', 24.)); lamp = c.light('POINT', fl, c.opt('candle', .5), '#ffcd90', size=1.6 * K); all_ = bpy.data.collections.new('candle-lit'); lamp.light_linking.receiver_collection = all_
        for ob in list(c.scene.collection.objects):
            if ob.type == 'MESH' and not ob.name.startswith(('eye', 'flame', 'card')): all_.objects.link(ob)
        glow = c.light('POINT', fl, c.opt('quartz', 4.), '#fff0e0', size=1.1 * K); glow.visible_glossy = False; eyes = bpy.data.collections.new('eyes'); glow.light_linking.receiver_collection = wick.light_linking.receiver_collection = eyes; [eyes.objects.link(ob) for ob in list(c.scene.collection.objects) if ob.name.startswith('eye')]
    for k, (loc, size, st, col, lit) in enumerate(c_cards(c)):
        c.card(Vector(loc) * K, Vector((4, 0, 1)) * K, (size[0] * K, size[1] * K), st * (1 if c.lit else c.opt('night', .17) if not lit else 0), col, round_=True, edge=.9, diffuse=True)
    c.sky('#0a0704', c.opt('sky', .02))
    c.finish.update(exposure=c.opt('ev', .4) if c.lit else c.opt('evd', 0.), bloom=.06, vignette=.35, sat=1.12)


def c_cards(c):
    k = c.opt('cards', 1.)
    return [((34, -22, 10), (26, 40), 1.6 * k, '#ffd8a2', False), ((14, -44, -26), (30, 16), .35 * k, '#ffca8c', True), ((-30, -8, 22), (14, 30), .25 * k, '#ffd6a0', False)]
