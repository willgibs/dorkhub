"""Anglerfish: a female humpback anglerfish coming out of black water, lit only by her own lure.
Built facing -Y in jaw units (half the width of the mouth is 1), shot at K metres a unit: a fish about 14 cm from snout to tail base.
One sheet of skin runs from the throat, out over the gums and lips, and back over the head to the tail; the teeth stand along its lip."""
import math
import numpy as np
from kit import Nodes

K = .04
lin = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)


def sm(x, a=0., b=1.):
    x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)


class Noise:
    """Gradient noise in space, on arrays of points; about -1..1."""
    def __init__(self, seed):
        g = np.random.default_rng(seed).standard_normal((48, 48, 48, 3)); self.g = unit(g).astype(np.float32); self.o = np.random.default_rng(seed + 1).uniform(0, 48, (64, 3)); self.k = 0

    def __call__(self, P, f, octaves=1, gain=.5):
        out = 0; a = 1.
        for _ in range(octaves):
            out = out + a * self.one(P * f + self.o[self.k % 64]); self.k += 1; f *= 2.03; a *= gain
        return out

    def one(self, P):
        sh = P.shape[:-1]; Q = P.reshape(-1, 3).astype(np.float32); i = np.floor(Q).astype(np.int32); f = Q - i; i %= 48; w = f * f * f * (f * (f * 6 - 15) + 10); r = np.zeros(len(Q), np.float32)
        for dx in (0, 1):
            for dy in (0, 1):
                for dz in (0, 1):
                    g = self.g[(i[:, 0] + dx) % 48, (i[:, 1] + dy) % 48, (i[:, 2] + dz) % 48]
                    r += (g[:, 0] * (f[:, 0] - dx) + g[:, 1] * (f[:, 1] - dy) + g[:, 2] * (f[:, 2] - dz)) * (w[:, 0] if dx else 1 - w[:, 0]) * (w[:, 1] if dy else 1 - w[:, 1]) * (w[:, 2] if dz else 1 - w[:, 2])
        return (r * 1.7).reshape(sh)


def catmull(P, x, periodic=False):
    """Catmull-Rom through the rows of P at parameters x (0..n-1, or 0..n when periodic)."""
    n = len(P); i = np.floor(x).astype(int); i = i if periodic else np.clip(i, 0, n - 2); t = (x - i).reshape((-1,) + (1,) * (P.ndim - 1))
    g = (lambda k: P[k % n]) if periodic else (lambda k: np.where(((k >= 0) & (k < n)).reshape(t.shape), P[np.clip(k, 0, n - 1)], 2 * P[np.clip(k, 0, n - 1)] - P[np.clip(2 * np.clip(k, 0, n - 1) - k, 0, n - 1)]))
    a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2); return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)


def soften(P, n):
    for _ in range(n): P = .5 * P + .25 * (np.roll(P, 1, 1) + np.roll(P, -1, 1)); P[1:-1] = .5 * P[1:-1] + .25 * (P[2:] + P[:-2])
    return P


def net(c):
    """The head's control net: rows from the throat (0) through the lip (4) to the tail, columns round the mouth from the snout by the fish's left side to the chin and back."""
    tu, g = math.radians(c.opt('tu', 6.)), math.radians(c.opt('gape', 54.)); u = lambda p: np.array([0, -math.sin(p), math.cos(p)]); X = np.array([1., 0, 0])
    up = [(0, 1.5), (.42, 1.41), (.8, 1.12), (1.03, .74), (1.12, .4)]; lo = [(1.1, .42), (1.01, .82), (.78, 1.25), (.42, 1.57), (0, 1.67)]
    # body rings: (y, middle height, half width, half height), and the angle each column meets them at
    rings = [(.95, .26, 1.66, 1.78), (1.75, .3, 1.5, 1.6), (2.6, .45, .8, 1.), (3.3, .55, .15, .35)]; angs = [90, 66, 44, 22, 2, -14, -30, -46, -62, -77, -90]; cols = []
    for k in range(11):
        if k < 5: x, d = up[k]; p = tu; top = True
        elif k == 5: x, d = 1.13, .2; p = tu + g / 2; top = None
        else: x, d = lo[k - 6]; p = tu + g; top = False
        L = x * X + d * u(p) - (np.array([0, 0, .19]) * math.sin(math.pi * min(1, d / 1.75)) ** 1.3 if top is False else 0); f = 0 if top is None else min(1, d / .7); n = np.array([0, math.cos(p), math.sin(p)]) * (1 if top else -1) if top is not None else 0
        away = unit((n * f if top is not None else 0) - u(tu + g / 2) * (1 - f)); rad = unit(np.array([x * 1.1, 0, 0]) + u(p) * max(d - .75, 0) * 1.1 + 1e-9)
        o = lambda a, b: L + a * rad + b * away
        thr = lambda s: (1 - s) * L + s * np.array([x * .01, 1.25, .5])
        a = math.radians(angs[k]); ring = [np.array([w * math.copysign(abs(math.cos(a)) ** .85, math.cos(a)), y, z + h * math.sin(a)]) for y, z, w, h in rings]; belly = lambda m: (lambda v: v + (.12 if top else .34) * unit(v - np.array([0, .6, .3])))(.45 * m + .55 * ring[0])
        if top or top is None:
            hd = o(.36 if top else .3, .5) + np.array([0, 0, .10 * max(0, 1 - k / 2.5)]); mid = [o(.06, .07), o(.19, .22), hd]
        else:
            q = min(1, d / 1.1); L = L + np.array([0, -.1, .22]) * max(0, d - .7) ** 1.5; mid = [o(.1, .05), o(.24, .28), o(.3 - .3 * q, .86)]
        g_ = .14 if top else .34; inn = [thr(1.), thr(.6) + away * g_, thr(.25) + away * g_ * .8, o(-.08, .05)]; cols.append(np.stack(inn + [o(0, 0)] + mid + [belly(mid[2])] + ring))
    M = np.stack(cols, 1); R = M[:, 9:0:-1].copy(); R[..., 0] *= -1; return np.concatenate([M, R], 1)


def skin(c, N, res):
    """The sheet, resampled evenly round the lip, with how far each row is from the lip (d, along the skin; less than 0 inside the mouth)."""
    net_ = net(c); nc = int(1500 * res) // 4 * 4; x = np.linspace(0, 20, 4001); lip = catmull(net_[4], x[:-1], True); l = np.linalg.norm(np.roll(lip, -1, 0) - lip, axis=1); s = np.concatenate([[0], np.cumsum(l)])
    xs = np.interp(np.linspace(0, s[-1], nc, endpoint=False), s, x); C = catmull(net_.transpose(1, 0, 2), xs, True).transpose(1, 0, 2); rows = np.concatenate([np.linspace(0, 3, int(130 * res), endpoint=False), np.linspace(3, 5, int(110 * res), endpoint=False), np.linspace(5, 9, int(400 * res), endpoint=False), np.linspace(9, 12, int(130 * res))])
    P = catmull(C, rows); i0 = int(np.searchsorted(rows, 4.)); P = soften(P, max(2, int(10 * res))); seg = np.linalg.norm(np.diff(P, axis=0), axis=2); d = np.concatenate([np.zeros((1, nc)), np.cumsum(seg, 0)]); d -= d[i0:i0 + 1]
    P = P + .035 * np.stack([N(P, 1.1), N(P, 1.1), N(P, 1.1)], -1) * sm(np.abs(d), 0, .6)[..., None]; return P, d, i0


def normals(P):
    a = np.roll(P, -1, 1) - np.roll(P, 1, 1); b = np.gradient(P, axis=0); return unit(np.cross(a, b))


def attr(ob, **kw):
    me = ob.data; n = len(me.vertices)
    for k, v in kw.items():
        if v.ndim >= 2 and v.shape[-1] == 3: me.attributes.new(k, 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([v.reshape(n, 3), np.ones((n, 1))], 1).astype(np.float32).ravel())
        else: me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', v.astype(np.float32).ravel())


def tube(C, r, na, ell=1.):
    """A tube along the points C with radius r (per point); returns rows x na x 3."""
    T = unit(np.gradient(C, axis=0)); a = np.array([1., 0, 0]) if abs(T[0, 0]) < .8 else np.array([0, 1., 0]); S = []
    for t in T: a = a - t * (a @ t); a = a / np.linalg.norm(a); S.append(a)
    S = np.array(S); B = np.cross(T, S); th = np.linspace(0, 2 * np.pi, na, endpoint=False); return C[:, None] + r[:, None, None] * (np.cos(th)[None, :, None] * S[:, None] + ell * np.sin(th)[None, :, None] * B[:, None])


def strands(c, name, tubes, mat, **at):
    """Many tubes with the same rows and sides, as one mesh."""
    A = np.stack(tubes); n, nr, na = A.shape[:3]; i = np.arange(n * nr * na).reshape(n, nr, na); j = np.roll(i, -1, 2); F = np.stack([i[:, :-1], j[:, :-1], j[:, 1:], i[:, 1:]], -1).reshape(-1, 4)
    import bpy
    me = bpy.data.meshes.new(name); me.vertices.add(A.size // 3); me.vertices.foreach_set('co', (A * K).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32))
    me.update(calc_edges=True); me.shade_smooth(); ob = c.add(bpy.data.objects.new(name, me)); me.materials.append(mat); attr(ob, **at); return ob


def dentition(c, rng, P, d, i0, Nn):
    """Teeth in overlapping short series, each growing longer inward: foot, direction, length, width."""
    nc = P.shape[1]; lip = P[i0]; l = np.linalg.norm(np.roll(lip, -1, 0) - lip, axis=1); s = np.cumsum(l); S = s[-1]; T = []; z = 0.; k = 0; tu, g = math.radians(c.opt('tu', 6.)), math.radians(c.opt('gape', 54.))
    corner = [int(np.argmax(lip[:, 0])), int(np.argmin(lip[:, 0]))]; sc = [s[i] for i in corner]
    while z < S:
        j = int(np.searchsorted(s, z)) % nc; dc = min(abs(z - q) for q in sc); lower = sc[0] < z < sc[1]; k += 1; ser = k % 4; mid = sm(dc, .1, 1.5)
        L = (.10 + .30 * mid) * [.45, .75, 1.15, 1.5][ser] * rng.uniform(.7, 1.2) * (1.25 if lower else 1.) * c.opt('tl', 1.); L = min(L, .84); row = -.012 - .022 * ser - rng.uniform(0, .015)
        i = int(np.argmin(np.abs(d[:i0 + 1, j] - row))); p = P[i, j]; w = (.009 + .031 * L) * rng.uniform(.85, 1.15)
        if dc > .12 and rng.uniform() > .07: T.append((p, j, i, lower, L, w, ser, z))
        z += (.062 + .05 * mid) * rng.uniform(.6, 1.5)
    out = []; cen = lip.mean(0)
    for p, j, i, lower, L, w, ser, z in T:
        ph = tu + g if lower else tu; across = np.array([0, math.cos(ph), math.sin(ph)]) * (1 if lower else -1); tan = unit(lip[(j + 5) % nc] - lip[j - 5]); inn = unit(cen * [.4, 1, 1] - p); inn -= across * (inn @ across); inn = unit(inn)
        a = across + inn * (rng.normal(.22, .12)) + tan * rng.normal(0, .16); b = across * .55 + inn * (rng.normal(.85, .16)) + tan * rng.normal(0, .3); out.append(dict(p=p, a=unit(a), b=unit(b), L=L, w=w, j=j, i=i, lower=lower, ser=ser))
    return out


def mesh_teeth(c, rng, T, mt, ms, N):
    nr, na = 34, 18; s = np.linspace(0, 1, nr); tb, sl, S1, C1 = [], [], [], []
    for t in T:
        D = t['a'][None] * (1 - s[:, None] ** 1.3) + t['b'][None] * s[:, None] ** 1.3; D = unit(D); C = t['p'] - .10 * t['L'] * t['a'] + np.cumsum(D, 0) * t['L'] * 1.1 / nr; C += (t['L'] * .02 * np.sin(s * rng.uniform(3, 7) + rng.uniform(0, 6)))[:, None] * unit(np.cross(t['a'], t['b']) + 1e-6)
        tip = .0 if rng.uniform() > .05 else .25; r = t['w'] * ((1 - s * (1 - tip)) ** .72 * (1 + .35 * np.exp(-s / .07))) * np.sqrt(np.clip((1 - s) / .015, 0, 1)); r[-1] = 1e-4 * t['w']; tb.append(tube(C, r, na, rng.uniform(.72, .95))); S1.append(np.repeat(s[:, None], na, 1)); C1.append(np.full((nr, na), rng.uniform()))
        q = np.linspace(0, 1, 14); h = .03 + .07 * t['L']; Cs = t['p'] + ((q - .45) * h * 1.6)[:, None] * t['a']; rs = t['w'] * (1.04 + 1.7 * (1 - q) ** 2.2 + .28 * np.sin(np.pi * np.clip(q * 1.15 - .15, 0, 1)) ** 2); rs[-1] = t['w'] * .9; G = tube(Cs, rs, 28); G = G + (N(G, 34.) * .14 * t['w'])[..., None] * unit(G - Cs[:, None]) + (q[:, None] * h * .5 * np.convolve(np.tile(rng.normal(0, 1, 28), 3), np.ones(5) / 5, 'same')[28:56][None])[..., None] * t['a']; sl.append(G)
    strands(c, 'teeth', tb, mt, s=np.stack(S1), v=np.stack(C1)); strands(c, 'sleeves', sl, ms)


def materials(c):
    # skin: soft, dark, scuffed; its colour, roughness and scuffs are painted on the mesh
    m, n, b = c.material('skin', IOR=1.38); at = lambda k: n('Attribute', attribute_name=k); geo = n('NewGeometry')
    mid, fine, pore = n('TexNoise', Scale=26 / K, Detail=5., Roughness=.62), n('TexNoise', Scale=120 / K, Detail=3., Roughness=.6), n('TexVoronoi', Scale=62 / K)
    for t in (mid, fine, pore): n.link(geo, 'Position', t, 'Vector')
    mul = n('Mix', data_type='RGBA', blend_type='MULTIPLY'); mul.inputs[0].default_value = 1.; n.link(at('col'), 'Color', mul, 6); n.link(n.ramp(mid, [(.3, .72), (.7, 1.28)]), 0, mul, 7); last = mul
    for sc, rad, thr, amt in ((62, .2, .62, .55), (21, .11, .72, .8)):  # minute spines and grains, pale against the dark
        vo = n('TexVoronoi', Scale=sc / K); n.link(geo, 'Position', vo, 'Vector'); sp = n('SeparateColor'); n.link(vo, 'Color', sp, 0); dot = n.math('MULTIPLY', n.math('MULTIPLY', n.ramp((vo, 'Distance'), [(rad * .5, 1.), (rad, 0.)]), n.ramp((sp, 0), [(thr, 0.), (1., 1.)])), n.math('MULTIPLY', (at('soft'), 'Fac'), amt)); mi = n('Mix', data_type='RGBA'); n.link(dot, 0, mi, 0); n.link(last, 2, mi, 6); mi.inputs[7].default_value = (*lin('#b3a79c'), 1); last = mi
    n.link(last, 2, b, 'Base Color')
    b.subsurface_method = 'RANDOM_WALK'; b.inputs['Subsurface Weight'].default_value = .35; b.inputs['Subsurface Radius'].default_value = (1., .5, .35); b.inputs['Subsurface Scale'].default_value = .03 * K
    n.link(n.math('ADD', (at('rough'), 'Fac'), n.math('MULTIPLY', n.math('SUBTRACT', mid, .5), .5), clamp=True), 0, b, 'Roughness')
    n.link(n.math('MULTIPLY', (at('soft'), 'Fac'), c.opt('sheen', .3)), 0, b, 'Sheen Weight'); n.link(at('deep'), 'Fac', b, 'Specular IOR Level'); b.inputs['Sheen Roughness'].default_value = .45; b.inputs['Sheen Tint'].default_value = (.75, .8, .85, 1)
    n.link(n.math('MULTIPLY', (at('wet'), 'Fac'), n.ramp(mid, [(.45, .1), (.65, .7)])), 0, b, 'Coat Weight'); b.inputs['Coat Roughness'].default_value = .2; b.inputs['Coat IOR'].default_value = 1.4
    b1 = n('Bump', Strength=.3, Distance=.008 * K); n.link(mid, 0, b1, 'Height'); b2 = n('Bump', Strength=.25, Distance=.004 * K); n.link(pore, 'Distance', b2, 'Height'); n.link(b1, 0, b2, 'Normal'); b3 = n('Bump', Strength=.35, Distance=.004 * K); n.link(fine, 0, b3, 'Height'); n.link(b2, 0, b3, 'Normal'); n.link(b3, 0, b, 'Normal'); n.link(b2, 0, b, 'Coat Normal')
    # teeth: clouded glass, clear through the middle and toward the tip, bright along the edges, milky at the root
    t, n, b = c.material('tooth', IOR=1.5, Roughness=.16); b.subsurface_method = 'RANDOM_WALK'; b.inputs['Subsurface Weight'].default_value = 1.; b.inputs['Subsurface Radius'].default_value = (1., .95, .85); b.inputs['Subsurface Scale'].default_value = .03 * K
    sa = n('Attribute', attribute_name='s'); f = n('LayerWeight', Blend=.42); nz = n('TexNoise', Scale=30 / K, Detail=3.); n.link(n('NewGeometry'), 'Position', nz, 'Vector')
    n.link(n.ramp((sa, 'Fac'), [(0., '#8f7a6a'), (.2, '#a19a8c'), (.7, '#b2bab5'), (1., '#dbe6e4')]), 0, b, 'Base Color'); milk = n.ramp((sa, 'Fac'), [(0., .9), (.12, .6), (.35, .14), (.8, c.opt('milk', .06)), (1., .16)]); edge = n.ramp((f, 'Facing'), [(.3, 0.), (.62, .22), (.95, .9)])
    al = n.math('ADD', milk, edge); al = n.math('MULTIPLY', al, n.ramp(nz, [(.3, .7), (.65, 1.1)]), clamp=True); n.link(al, 0, b, 'Alpha'); bp = n('Bump', Strength=.12, Distance=.004 * K); n.link(nz, 0, bp, 'Height'); n.link(bp, 0, b, 'Normal'); gs = n('BsdfAnisotropic', Roughness=.1); n.link(bp, 0, gs, 'Normal'); fr = n('Fresnel', IOR=1.3); mx = n('MixShader'); n.link(n.math('MULTIPLY', fr, .8), 0, mx, 0); n.link(b, 0, mx, 1); n.link(gs, 0, mx, 2); n.link(mx, 0, next(x for x in t.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface')
    # gum sleeves: wet, thin, dark flesh
    g, n, b = c.material('gum', Base_Color=lin(c.opt('gum', '#3d2a27')) ** (1 / 2.2), Roughness=.52, IOR=1.33); b.inputs['Base Color'].default_value = (*lin(c.opt('gum', '#2f2523')), 1); b.subsurface_method = 'RANDOM_WALK'; b.inputs['Subsurface Weight'].default_value = .8; b.inputs['Subsurface Radius'].default_value = (1., .65, .55); b.inputs['Subsurface Scale'].default_value = .02 * K; b.inputs['Coat Weight'].default_value = .12; b.inputs['Coat Roughness'].default_value = .3
    nz = n('TexNoise', Scale=60 / K, Detail=4.); n.link(n('NewGeometry'), 'Position', nz, 'Vector'); bp = n('Bump', Strength=.4, Distance=.01 * K); n.link(nz, 0, bp, 'Height'); n.link(bp, 0, b, 'Normal'); return m, t, g


def fish(c, rng, N, ms, mt, mg):
    res = c.opt('res', .55 if c.w < 1000 and c.h < 1000 else .8 if max(c.w, c.h) < 1500 else 1.15); P, d, i0 = skin(c, N, res); nc = P.shape[1]; n = normals(P); lipz = P[i0]
    if (n[i0 + 40] * (P[i0 + 40] - P[i0 - 20])).sum() < 0: n = -n
    T = dentition(c, rng, P, d, i0, n); cor = [np.array([s * 1.13, -.1, .1]) for s in (1, -1)]; dc = np.minimum(np.linalg.norm(P - cor[0], axis=2), np.linalg.norm(P - cor[1], axis=2)); out = sm(d, .02, .2); inside = sm(-d, .01, .12)
    h = np.zeros(d.shape, np.float32); at = lambda q, r: np.exp(-((P - np.array(q)) ** 2).sum(2) / (2 * r * r))
    a_, b_ = int(np.argmax(lipz[:, 0])), int(np.argmin(lipz[:, 0])); jj = np.arange(nc); jaw = np.repeat((sm(jj, a_ - .02 * nc, a_ + .06 * nc) * sm(-jj, -b_ - .02 * nc, -b_ + .06 * nc))[None], len(d), 0); top = 1 - jaw  # 1 on the lower jaw
    # bone and slack under the skin
    h += .05 * N(P, 1.9, 2) * out; low = N(P, 2.6); W = np.stack([N(P, 2.2), N(P, 2.2), N(P, 2.2)], -1)
    # folds: long soft creases that follow the lip, gathering at the corner of the mouth
    dw = d + .09 * N(P, 1.7) + .03 * N(P, 5.); fold = lambda q, w: np.exp(-((dw - q) / w) ** 2)
    arc = lambda f: sm(N(P * [1, .3, 1], f), -.3, .35); h -= out * (.05 * fold(.17, .04) * arc(1.) * (.12 + .88 * top) + .06 * fold(.47, .08) * arc(.8) * (.25 + .75 * top) + .06 * fold(.98, .11) * arc(.7)); gather = np.exp(-(dc / .55) ** 2) * out
    h += gather * (.03 * np.sin(dc * 34 + 5 * low) * sm(dc, .05, .2)); Q = P + .22 * W; cr = np.abs(N(Q, 3.4)); h -= out * (.006 + .02 * top) * np.exp(-(cr / .07) ** 1.3) * sm(N(P, 1.3), -.1, .45); cr2 = np.abs(N(Q, 8.5)); h -= .008 * np.exp(-(cr2 / .12) ** 1.3) * (.35 + .65 * out) * sm(low, -.2, .5)
    h += .012 * N(P, 5.5) * out + .0045 * N(P, 17., 3, .55) + .012 * inside * N(P, 3.)
    # brow, snout, chin; the lure's groove
    for s in (1, -1): h += .10 * at((s * .5, .42, 1.62), .13) + .04 * at((s * .2, .02, 1.6), .05) - .05 * at((s * .2, -.03, 1.62), .018)
    chin = lipz[int(np.argmin(lipz[:, 1]))]; h += .06 * at((0, chin[1] - .15, chin[2] - .15), .17) + .42 * at((0, .05, .4), .3) * inside + .05 * at((0, .12, 1.66), .1); eyes = []
    for s in (1, -1):  # a small eye under a ring of skin
        q = np.array([s * c.opt('ex', .66), c.opt('ey', .3), c.opt('ez', 1.38)]); i, j = np.unravel_index(np.argmin(((P - q) ** 2).sum(2) + 9 * (d < .1)), d.shape); e = P[i, j]; R = .046; r = np.linalg.norm(P - e, axis=2); h += .026 * np.exp(-((r - .088) / .034) ** 2) * (1 + .5 * N(P, 9.)) - .045 * np.exp(-(r / .055) ** 4); eyes.append((e, n[i, j], R))
    # warts, pits and old scars
    pale = np.zeros_like(h); ok = np.argwhere((d > .06) & (d < 2.2)); w = int(26 * res)
    for k in range(c.opt('warts', 700)):
        i, j = ok[rng.integers(len(ok))]; r = .008 * rng.lognormal(.2, .45); ii = np.arange(max(0, i - w), min(len(d), i + w)); jj = np.arange(j - w, j + w) % nc; q = P[np.ix_(ii, jj)] - P[i, j]; g = np.exp(-(q ** 2).sum(2) / (2 * r * r)); sg = 1 if k % 3 else -1.1; h[np.ix_(ii, jj)] += sg * .55 * r * g; pale[np.ix_(ii, jj)] += (.5 if sg > 0 else -.3) * g * rng.uniform(.2, 1.4)
    for k in range(c.opt('scars', 26)):
        i, j = ok[rng.integers(len(ok))]; e = P[i, j]; t = unit(rng.standard_normal(3)); t = unit(t - n[i, j] * (t @ n[i, j])); q = P - e; u = q @ t; v = np.linalg.norm(q - u[..., None] * t, axis=2) + .012 * np.sin(u * 40 + k); g = np.exp(-(v / .009) ** 2 - (u / rng.uniform(.05, .2)) ** 4); h -= .008 * g; pale += rng.uniform(.3, .9) * g
    # gums rise round each tooth
    for t in T:
        w2 = int(20 * res); ii = np.arange(max(0, t['i'] - w2), min(len(d), t['i'] + w2)); jj = np.arange(t['j'] - w2, t['j'] + w2) % nc; q = P[np.ix_(ii, jj)] - P[t['i'], t['j']]; h[np.ix_(ii, jj)] += .8 * t['w'] * np.exp(-(q ** 2).sum(2) / (2 * (1.9 * t['w']) ** 2))
    h *= 1 - .45 * jaw * out; X = P + h[..., None] * n; ridge = np.clip(h / .05, -1, 1); mot = sm(N(P, 3.2, 3), -.5, .6); scuff = sm(N(P, 9., 4, .65) + .35 * ridge, .28, .75) * sm(N(P, 2.1), -.3, .4)
    dark, brown, worn, gum = lin('#1d1512'), lin('#48362d'), lin('#94837a'), lin(c.opt('gum', '#3d2a27')); col = dark + (brown - dark) * mot[..., None]; col = col + (worn - col) * np.clip(.55 * scuff * out + .5 * np.clip(pale, 0, 1), 0, .85)[..., None]
    lipm = np.exp(-(d / .05) ** 2); col = col + (gum * .6 - col) * (.8 * lipm + .5 * inside * sm(.2 + d, 0, .2))[..., None]; col = col + (lin('#45332f') - col) * (.8 * inside)[..., None]; col *= ((1 - c.opt('inner', .72) * sm(-d, .2, .9)) * (1 - .95 * sm(-d, .8, 1.5)))[..., None] * (1 + .55 * np.clip(ridge, -1, 0))[..., None] * (1 - .4 * np.clip(-pale, 0, 1))[..., None]
    lit_ = jaw * sm(d, -.02, .06) * (1 - sm(d, .3, .8)); dim = 1 - .3 * jaw * sm(d, .1, .8); far = 1 - sm(-d, .8, 1.4); col = col * ((1 - .8 * lit_) * dim * (1 + .4 * out * (1 - jaw)))[..., None]; rough = .5 + .06 * jaw + .16 * scuff - .16 * lipm - .1 * inside; wet = np.clip(.08 + (.4 - .28 * jaw) * lipm + .9 * inside * far + .3 * sm(low) * out, 0, 1) * dim * (1 - .7 * lit_); ob = c.surface('skin', X * K, ms, wrap=True); attr(ob, col=col, rough=rough, wet=wet, deep=.5 * (1 - .5 * sm(-d, .04, .3)) * far * dim * (1 - .75 * lit_), soft=sm(d, .03, .2) * (1 - .85 * jaw) * dim * (.5 + .5 * mot)); mesh_teeth(c, rng, T, mt, mg, N)
    em, en, eb = c.material('eye', Roughness=.4, IOR=1.4); eb.inputs['Coat Weight'].default_value = .7; eb.inputs['Coat Roughness'].default_value = .1; er = en('Attribute', attribute_name='r'); en.link(en.ramp((er, 'Fac'), [(0., '#10171b'), (.34, '#0e1417'), (.46, '#222c31'), (.62, '#20292d'), (.9, '#0b0c0d')]), 0, eb, 'Base Color')
    for e, nn, R in eyes:
        th = np.linspace(0, np.pi / 1.6, 40); ph = np.linspace(0, 2 * np.pi, 64, endpoint=False); a = unit(np.cross(nn, [0, 0, 1.])); b_ = np.cross(nn, a); o = e - nn * R * .32; S = o + R * (np.cos(th)[:, None, None] * nn + np.sin(th)[:, None, None] * (np.cos(ph)[None, :, None] * a + np.sin(ph)[None, :, None] * b_)); q = c.surface('eye', S * K, em, wrap=True); attr(q, r=np.repeat((th / (np.pi / 2))[:, None], 64, 1))


def bezier(p, n):
    p = np.array(p, float); t = np.linspace(0, 1, n)[:, None]
    while len(p) > 1 and p.ndim == 2: p = p[:, None] * np.ones((1, n, 1)); break
    while len(p) > 1: p = p[:-1] * (1 - t) + p[1:] * t
    return p[0]


def lure(c, rng, N, ms):
    """The rod and its bulb: a clouded window round a bright core, sheathed in dark skin that ends in a ragged edge, with a small dark crest."""
    import bpy
    E = np.array([c.opt('lx', c.pick(square=.84, wide=1.04)), c.opt('ly', c.pick(square=-1.2, wide=-1.26)), c.opt('lz', c.pick(square=1.27, wide=1.4))]); b0 = np.array([0, .14, 1.60]); C = bezier([b0, b0 + [-.02, -.06, c.opt('arc', c.pick(square=.6, wide=.4))], E + [-.05, .5, .78], E + [0, .09, .22], E], 260); L = np.linalg.norm(np.diff(C, axis=0), axis=1).sum(); s = np.linspace(0, 1, 260)
    r = .075 * np.exp(-s / .07) + .018 + .008 * sm(s, .75, 1.) + .009 * np.exp(-s / .35); G = tube(C, r, 64); G = G + (r[:, None] * (.10 * N(G * [1, 1, 1], 16., 2) + .025 * np.sin(s * L * 120 + 2 * np.sin(s * 23))[:, None]))[..., None] * unit(G - C[:, None]); mr = ms.copy(); q_ = next(x for x in mr.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); q_.inputs['Subsurface Radius'].default_value = (.9, .9, 1.); q_.inputs['Subsurface Weight'].default_value = .4; ob = c.surface('rod', G * K, mr, wrap=True)
    pale = sm(s, .1, .5)[:, None] * (.6 + .4 * sm(N(G, 12., 2), -.4, .5)); col = lin('#241a17') + (lin('#4e4c50') - lin('#241a17')) * pale[..., None]; col = col * (1 - .93 * sm(s, .8, .94))[:, None, None]; attr(ob, col=col, rough=np.full(pale.shape, .42), wet=np.full(pale.shape, .3) * (1 - sm(s, .85, .95))[:, None], deep=np.full(pale.shape, .5) * (1 - sm(s, .85, .95))[:, None], soft=np.full(pale.shape, .8))
    ax = unit(C[-1] - C[-9]); R = c.opt('bulb', .125); q = np.linspace(0, 1, 150); prof = np.interp(q, [0, .08, .2, .36, .52, .68, .82, .92, .97, 1], [.23, .33, .6, .88, 1., .9, .68, .43, .26, 0.]); prof = np.convolve(np.pad(prof, 5, mode='edge'), np.ones(11) / 11, 'valid'); prof[-1] = 1e-3; A = E + ((q - .17) * 2.6 * R)[:, None] * ax; B = tube(A, prof * R, 128, .86); nb = unit(B - A[:, None]); wob = N(B, 6.) * .08 + .02 * N(B, 26., 2); th = np.linspace(0, 2 * np.pi, 128, endpoint=False)
    crest = np.exp(-((np.abs((th - 1.9 + np.pi) % (2 * np.pi) - np.pi)) / .42) ** 2)[None] * np.exp(-((q - .4) / .2) ** 2)[:, None]; B = B + (R * (wob * sm(q, 0, .2)[:, None] * prof[:, None] + .05 * crest))[..., None] * nb
    pig = np.clip(sm(.44 - q[:, None] + .22 * N(B, 9., 3) + .12 * np.cos(3 * th)[None], -.05, .1) + sm(crest + .25 * N(B, 20.), .35, .8) * .85 + .75 * sm(N(B, 42., 2), .32, .6) * sm(.8 - q, 0, .4)[:, None], 0, 1)
    m, n, b = c.material('esca', IOR=1.33, Roughness=.3); at = lambda k: n('Attribute', attribute_name=k); b.inputs['Base Color'].default_value = (*lin('#0f0b0b'), 1); b.inputs['Coat Weight'].default_value = .7; b.inputs['Coat Roughness'].default_value = .12
    gl = n('BsdfTransparent'); gl.inputs['Color'].default_value = (.7, .92, .92, 1); em = n('Emission'); em.inputs['Color'].default_value = (*lin(c.opt('glow', '#46d8dc')), 1); nz = n('TexNoise', Scale=14 / K, Detail=3., Distortion=.3); n.link(n('NewGeometry'), 'Position', nz, 'Vector'); lw = n('LayerWeight', Blend=.5)
    n.link(n.math('MULTIPLY', n.math('MULTIPLY', n.ramp(nz, [(.3, .45), (.7, 1.)]), n.math('ADD', n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1., (lw, 'Facing')), 2.2), 1.6), .22)), c.opt('shell', .8) if c.lit else 0.), 0, em, 'Strength'); add = n('AddShader'); n.link(gl, 0, add, 0); n.link(em, 0, add, 1)
    mx = n('MixShader'); n.link(at('pig'), 'Fac', mx, 0); n.link(add, 0, mx, 1); n.link(b, 0, mx, 2); o = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'); n.link(mx, 0, o, 'Surface'); bulb = c.surface('esca', B * K, m, wrap=True); attr(bulb, pig=pig); bulb.visible_shadow = False
    mid = E + ax * R * 1.25; core = c.emitter('core', c.opt('core_col', '#86f4ee'), 1. if c.lit else 0.); Q = tube(mid + (np.linspace(-1, 1, 40) * R * .6)[:, None] * ax, R * .62 * np.sqrt(np.clip(1 - np.linspace(-1, 1, 40) ** 2, 0, 1)) + 1e-4, 48); tr = core.node_tree; n = Nodes(tr); e = next(x for x in tr.nodes if x.type == 'EMISSION'); lw = n('LayerWeight', Blend=.5); nz = n('TexNoise', Scale=12 / K, Detail=3.); n.link(n('NewGeometry'), 'Position', nz, 'Vector'); st = n.math('MULTIPLY', n.math('POWER', n.math('SUBTRACT', 1., (lw, 'Facing')), 3.6), n.ramp(nz, [(.3, .7), (.7, 1.)])); n.link(n.math('MULTIPLY', st, c.opt('core', 2.6) if c.lit else 0.), 0, e, 'Strength'); ad = n('AddShader'); n.link(e, 0, ad, 0); n.link(n('BsdfTransparent'), 0, ad, 1); n.link(ad, 0, next(x for x in tr.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface'); q_ = c.surface('core', Q * K, core, wrap=True); q_.visible_shadow = False; return mid, (bulb, q_)


def snow(c, rng, mid, N):
    """Marine snow: ragged little flakes, thickest near nothing in particular; only those near the lure show."""
    m, n, b = c.material('snow', Roughness=.8); b.inputs['Base Color'].default_value = (.3, .32, .32, 1); T = []
    for k in range(c.opt('snow', 260)):
        p = mid + rng.normal(0, 1, 3) * [1.3, 1.1, 1.1]; r = .0026 * rng.lognormal(0, .6); s = np.linspace(0, 1, 7); a = unit(rng.standard_normal(3)); C = p + ((s - .5) * r * rng.uniform(2, 5))[:, None] * a + np.cumsum(rng.normal(0, .25 * r, (7, 3)), 0); T.append(tube(C, r * np.sin(np.pi * s) * rng.uniform(.5, 1.3, 7) + 1e-5, 7))
    ob = strands(c, 'snow', T, m)


def scene(c):
    from mathutils import Vector
    if '@' in c.state:  # a draft with its own settings, several to a run: --state lit@az=20:el=4
        st, kv = c.state.split('@'); c.lit = st == 'lit'; c.opts = {**c.opts, **dict(q.split('=') for q in kv.split(':'))}
    rng = np.random.default_rng(c.opt('seed', 4)); N = Noise(c.opt('seed', 4)); ms, mt, mg = materials(c); fish(c, rng, N, ms, mt, mg); mid, own = lure(c, rng, N, ms); snow(c, rng, mid, N); V = lambda *a: Vector([float(q) for q in a]) * K
    az, el = math.radians(c.opt('az', c.pick(square=36., wide=44., tall=34.))), math.radians(c.opt('el', c.pick(square=9., wide=9.))); at = V(c.opt('ax', c.pick(square=.1, wide=-.66, tall=.1)), c.opt('ay', -.35), c.opt('atz', c.pick(square=.8, wide=.82))); D = c.opt('D', c.pick(square=7.1, wide=11.9)) * K; dirv = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    cam = c.camera(at + dirv * D, at, lens=c.opt('lens', 85.), fstop=c.opt('f', 36.), focus=V(c.opt('fx', .35), c.opt('fy', -.65), c.opt('fz', 1.)), roll=c.opt('roll', 0.))
    # the lure is the light
    col = c.opt('glow_l', '#84e8ec'); lamp = c.light('POINT', V(*mid), c.opt('lure', .46), col, size=.09 * K, lit_only=True)
    if lamp:  # the bulb shines by its own glow, not by the lamp inside it
        import bpy
        grp = bpy.data.collections.new('own'); [grp.objects.link(o) for o in own]; lamp.light_linking.receiver_collection = grp
        for k in grp.collection_objects: k.light_linking.link_state = 'EXCLUDE'
    c.light('POINT', V(c.opt('sx', 1.), c.opt('sy', -2.8), c.opt('sz', 1.)), c.opt('scat', .2), '#66c4c9', size=.6 * K, lit_only=True)  # the lure's light, scattered back by the water
    hz = c.emitter('haze', c.opt('hazec', '#28aecb'), 1.); t = hz.node_tree; n = Nodes(t); g = n('TexCoord'); ln = n('VectorMath', operation='LENGTH'); n.link(g, 'Object', ln, 0); e = next(x for x in t.nodes if x.type == 'EMISSION'); fall = n.math('SUBTRACT', n.math('DIVIDE', 1., n.math('ADD', n.math('MULTIPLY', n.math('POWER', (ln, 'Value'), 1.7), 60.), 1.)), 1 / 61., clamp=True); n.link(n.math('MULTIPLY', fall, c.opt('haze', .16)), 0, e, 'Strength'); tr = n('BsdfTransparent'); add = n('AddShader'); n.link(e, 0, add, 0); n.link(tr, 0, add, 1); n.link(add, 0, next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface')
    if c.lit:
        q = c.grid('haze', 2, 2, (2, 2), mat=hz); q.location = V(*mid); q.scale = (1.5 * K,) * 3; q.rotation_euler = cam.rotation_euler; q.visible_diffuse = q.visible_glossy = q.visible_shadow = q.visible_transmission = False
    rim = c.opt('rim', .035) * (1 if c.lit else c.opt('rimd', 13.)); c.light('AREA', V(-1.5, 4.5, 6.), rim, '#5f9ad0', at=V(0, .3, 1.), size=3 * K); c.light('AREA', V(4.5, 3.2, 4.5), rim * .5, '#4f86c0', at=V(.5, .5, .8), size=2 * K); c.sky('#0a2030', c.opt('amb', .004))
    c.finish.update(exposure=c.opt('ev', 0.) if c.lit else c.opt('evd', 0.), bloom=c.opt('bloom', .06), vignette=.3)
