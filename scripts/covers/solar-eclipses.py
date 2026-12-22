"""Solar eclipses: the diamond ring, as totality breaks. Not modelled: tens of thousands of magnetic field lines are traced round the Sun (a potential field that turns radial at a source surface,
the standard sketch of the real corona), and each is drawn as one thread of light; the Moon, the chromosphere and the bead come from the eclipse's own geometry. Blender only develops it."""
import hashlib, math, os, time
import numpy as np
from concurrent.futures import ThreadPoolExecutor

RSS = 1.8                                                   # where the wind takes over and the field runs straight out, in Suns


def sm(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def ang(lat, lon):
    la, lo = math.radians(lat), math.radians(lon); return np.array([math.cos(la) * math.cos(lo), math.cos(la) * math.sin(lo), math.sin(la)])


def waves(P, k, seed, n=40):
    """Smooth noise at any points in space, k its fineness: a sum of random waves."""
    g = np.random.default_rng(seed); d = g.standard_normal((n, 3)); d *= (k * g.uniform(.6, 1.4, n) / np.linalg.norm(d, axis=1))[:, None]; ph = g.uniform(0, 6.28, n)
    out = np.zeros(P.shape[:-1], np.float32)
    for q, a in zip(d.astype(np.float32), ph.astype(np.float32)): out += np.cos(P @ q + a)
    return out * (2 / n) ** .5


SUNS = [((24, 80, -.1), (-12, 95, .06)), ((50, 88, -.36), (-8, 95, .06)), ((-46, 90, .36), (14, 95, -.06)), ((54, 84, -.3), (-52, 96, .3))]   # what bends the belt on the limb we see


def charges(seed):
    """The Sun's field as buried poles. x is toward us, y right, z the Sun's north. Polar caps, a few wide weak regions that bend the belt, and sunspot pairs, some set on the limb where they show as loops."""
    g = np.random.default_rng(seed); Q = [(ang(90, 0) * .58, 1.5), (ang(-90, 0) * .58, -1.5)]
    for la, lo, q in SUNS[seed % 10] + ((-34, -80, .34), (20, -100, -.26), (8, 10, .2), (-20, 160, -.2), (40, -30, -.2), (-42, 40, .2)): Q.append((ang(la, lo) * .66, q))
    for la, lo, q, s in ((24, 92, .075, 11), (-21, 84, -.085, 13), (17, -88, .08, 12), (-27, -95, -.07, 10), (44, -84, .03, 7), (-6, 96, .03, 6), (3, -93, -.03, 7)): Q += [(ang(la - s * .35, lo - s * .3) * .9, q), (ang(la + s * .55, lo + s * .4) * .9, -q)]
    for _ in range(26):
        la, lo, q, s = g.uniform(8, 38) * g.choice([-1, 1]), g.uniform(0, 360), g.uniform(.012, .05), g.uniform(5, 10); q *= 1 if la > 0 else -1; Q += [(ang(la, lo - s / 2) * .92, q), (ang(la + s * .2, lo + s / 2) * .92, -q)]
    P = np.array([p for p, _ in Q]); q = np.array([v for _, v in Q]); q -= q.mean() * 1.0; d = np.linalg.norm(P, axis=1)
    return np.concatenate([P, P * (RSS / d)[:, None] ** 2]).astype(np.float32), np.concatenate([q, -q * RSS / d]).astype(np.float32)   # each with its mirror beyond the source surface


def field(X, P, q):
    B = np.zeros_like(X)
    for p, v in zip(P, q): d = X - p; B += d * (v / np.maximum((d * d).sum(1), 1e-5) ** 1.5)[:, None]
    return B


def trace(n, seed, steps=230):
    """n field lines from the surface out: (n, steps, 3), and per line: does it come back, how strong the field where it leaves, its foot."""
    P, q = charges(seed); g = np.random.default_rng(seed + 1); z = g.uniform(-1, 1, n); a = g.uniform(0, 2 * math.pi, n); s = np.sqrt(1 - z * z)
    F = np.stack([s * np.cos(a), s * np.sin(a), z], 1).astype(np.float32); near = np.abs(F[:, 0]) < g.uniform(.12, 1.05, n); F = F[near]; n = len(F); L = np.zeros((n, steps, 3), np.float32); wide = np.ones((n, steps), np.float32); closed = np.zeros(n, bool); bs = np.zeros(n, np.float32)
    def work(i):
        X = F[i:i + 3000] * 1.002; B = field(X, P, q); sg = np.sign((B * X).sum(1))[:, None]; done = np.zeros(len(X), bool); T = L[i:i + 3000]; T[:, 0] = X
        for k in range(1, steps):
            r = np.linalg.norm(X, axis=1); h = np.clip(.05 * (r - 1) + .006, .006, .035)[:, None]; u = field(X, P, q); bb = np.linalg.norm(u, axis=1); bf = bb if k == 1 else bf; wide[i:i + 3000, k] = np.sqrt(bf / np.maximum(bb, 1e-6)); u *= sg / bb[:, None]
            v = field(X + u * h / 2, P, q); v *= sg / np.linalg.norm(v, axis=1)[:, None]; Y = X + v * h; Y[done] = X[done]; X = Y; r = np.linalg.norm(X, axis=1)
            back = ~done & (r < 1); out = ~done & (r >= RSS); closed[i:i + 3000] |= back
            if out.any(): bs[np.arange(i, i + len(X))[out]] = np.linalg.norm(field(X[out], P, q), axis=1)
            done |= back | out; T[:, k] = X
            if done.all(): T[:, k:] = X[:, None]; wide[i:i + 3000, k:] = wide[i:i + 3000, k:k + 1]; break
        closed[i:i + 3000] |= ~done
    with ThreadPoolExecutor(10) as ex: list(ex.map(work, range(0, n, 3000)))
    return L, closed, bs, F, wide


def splat(pts, w, H, W):
    """Points of light into the picture, shared between the four pixels they touch."""
    x, y = pts[:, 0] - .5, pts[:, 1] - .5; m = (x > 0) & (y > 0) & (x < W - 1.01) & (y < H - 1.01); x, y, w = x[m], y[m], w[m]; i, j = x.astype(np.int64), y.astype(np.int64); fx, fy = x - i, y - j; b = j * W + i; out = np.zeros(H * W)
    for o, k in ((0, (1 - fx) * (1 - fy)), (1, fx * (1 - fy)), (W, (1 - fx) * fy), (W + 1, fx * fy)): out += np.bincount(b + o, w * k, H * W)
    return out.reshape(H, W)


def threads(o, W, H):
    """Every field line drawn: three pictures by thread width (H, W, 3), and the mean light by distance, to flatten the enormous range as eclipse photographers do. The traced field is kept in o['work'], since no framing changes it."""
    t0 = time.time(); key = os.path.join(o['work'], f".field-{int(o['n'])}-{int(o['seed'])}-{RSS}.npz")
    if not os.path.exists(key): np.savez(key, *trace(int(o['n']), int(o['seed'])))
    L, closed, bs, F, wide = np.load(key).values(); L, wide = np.concatenate([L[:, :40], L[:, 40::2]], 1), np.concatenate([wide[:, :40], wide[:, 40::2]], 1); n = len(L); t1 = time.time(); g = np.random.default_rng(5); b0 = np.median(bs[~closed])
    top = np.linalg.norm(L, axis=2).max(1); clump = np.exp(o['clump'] * (.5 * waves(F, 18, 1) + .6 * waves(F, 50, 2) + .6 * waves(F, 130, 3)))
    belt = np.exp(-(bs / (.33 * b0)) ** 2); w = np.where(closed, o['loops'] * (1 + sm((1.45 - top) / .4)), o['hole'] + 1.3 * belt) * clump; w = np.minimum(w, np.quantile(w, .975))
    ext = RSS * np.geomspace(1.02, 3.6, 44).astype(np.float32); tail = np.where(closed[:, None, None], L[:, -1:], L[:, -1:] / np.linalg.norm(L[:, -1:], axis=2, keepdims=True) * ext[None, :, None]); L = np.concatenate([L, tail], 1); wide = np.concatenate([wide, wide[:, -1:] * np.where(closed[:, None], 1, ext[None] / RSS)], 1)
    wide = np.minimum(wide, 2.2 * np.linalg.norm(L, axis=2) ** 1.6)[..., None]
    # nothing in the wind is ruler straight: a slow drift, growing outward
    r = np.linalg.norm(L, axis=2, keepdims=True); L = L + np.minimum(r - 1, .9) * o['drift'] * np.stack([waves(L / r ** .7, 3.1, 11 + i, 14) + .4 * waves(L / r ** .9, 9., 21 + i, 14) for i in range(3)], -1)
    c, s = math.cos(math.radians(o['roll'])), math.sin(math.radians(o['roll'])); k = o['R'] * W; Y, Z = L[..., 1], L[..., 2]
    rad = np.linalg.norm(L, axis=2); bins = np.linspace(1, 6, 251)
    r0 = np.hypot(Y, Z); mid_ = (r0[:, 1:] + r0[:, :-1]) / 2; e0 = w[:, None] * ((rad[:, 1:] + rad[:, :-1]) / 2) ** -o['fall'] * np.minimum(mid_ / ((rad[:, 1:] + rad[:, :-1]) / 2), 1) ** 3 * np.hypot(np.diff(Y, axis=1), np.diff(Z, axis=1)) * k
    hh = np.histogram(mid_, bins, weights=e0 * (mid_ > .99))[0] * o['sis'] * math.exp(o['lone'] ** 2 / 2)
    u0 = np.stack([(Y * c - Z * s) * k + o['cx'] * W, o['cy'] * W - (Y * s + Z * c) * k], -1); g0 = .04 * W; seen = ((u0 > -g0) & (u0 < np.array([W + g0, H + g0])) & (r0[..., None] > .98)).all(-1).any(1); L, Y, Z, rad, wide, w, shut = (a[seen] for a in (L, Y, Z, rad, wide, w, closed)); n = len(L)
    def work(i):
        rg = np.random.default_rng(i + 7); out = np.zeros((H, W, 2)); sl = slice(i, i + 1000); m0 = len(L[sl])
        for sis in range(int(o['sis'])):                                                                                                 # each traced line leads a bundle, spreading as the field does
            J = rg.normal(0, o['strand'], (m0, 1, 2)).astype(np.float32) * wide[sl]; y, z = Y[sl] + J[..., 0], Z[sl] + J[..., 1]; rho = np.hypot(y, z); q = int(rg.random() < .2)
            u = np.stack([(y * c - z * s) * k + o['cx'] * W, o['cy'] * W - (y * s + z * c) * k], -1); A, B = u[:, :-1].reshape(-1, 2), u[:, 1:].reshape(-1, 2); ra, rb = rho[:, :-1].ravel(), rho[:, 1:].ravel(); mR = (rad[sl][:, :-1] + rad[sl][:, 1:]).ravel() / 2
            ww = np.repeat(w[sl] * np.exp(o['lone'] * rg.standard_normal(m0) * np.where(shut[sl], .4, 1)), L.shape[1] - 1); d = np.hypot(*(B - A).T); mr = (ra + rb) / 2; on = (np.maximum(ra, rb) > .99) & (d > 1e-4); lo, hi = np.minimum(A, B), np.maximum(A, B)
            vis = on & (hi[:, 0] > 0) & (hi[:, 1] > 0) & (lo[:, 0] < W) & (lo[:, 1] < H); e = ww * mR ** -o['fall'] * np.minimum(mr / mR, 1) ** 3 * d
            A, B, d, e = A[vis], B[vis], d[vis], e[vis]; N = np.ceil(d / 1.1).astype(int); id_ = np.repeat(np.arange(len(N)), N); f = ((np.arange(len(id_)) - np.repeat(np.cumsum(N) - N, N) + .5) / N[id_])[:, None]
            out[..., q] += splat(A[id_] * (1 - f) + B[id_] * f, (e / N)[id_], H, W)
        return out.astype(np.float32)
    S = np.zeros((H, W, 2), np.float32)
    with ThreadPoolExecutor(8) as ex:
        for a in ex.map(work, range(0, n, 1000)): S += a
    mid = (bins[1:] + bins[:-1]) / 2; prof = hh / (2 * math.pi * mid * (bins[1] - bins[0]) * k * k)
    print(f'COVER {n} field lines, {closed.mean():.0%} closed, traced in {t1 - t0:.0f} s, drawn in {time.time() - t1:.0f} s', flush=True); return S, np.stack([mid, prof])


def noise1(phi, seed, lo, hi, beta):
    """The Moon's mountains round its limb, as a sum of harmonics."""
    g = np.random.default_rng(seed); out = np.zeros_like(phi); k = np.unique(np.geomspace(lo, hi, 90).astype(int))
    for m in k: out += np.cos(m * phi + g.uniform(0, 6.28)) * m ** -beta * g.normal()
    return out / out.std()


def moonface(x, y):
    """The near side by earthshine: the seas where they are (latitude, longitude, radius in degrees), Tycho and Copernicus with their rays. x right, y up, in Moon radii."""
    z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1)); P = np.stack([z, x, y], -1).astype(np.float32); W = P + .035 * np.stack([waves(P, 9, 60 + i) for i in range(3)], -1) + .014 * np.stack([waves(P, 28, 70 + i) for i in range(3)], -1); W /= np.linalg.norm(W, axis=-1, keepdims=True); sea = np.zeros(x.shape, np.float32)
    for la, lo, r in ((33, -16, 18), (28, 17, 11), (8.5, 31, 13), (0, 24, 8), (17, 59, 7.5), (-8, 51, 10), (-3, 53, 9), (-15, 35, 5.5), (-24, -39, 6.5), (-21, -17, 11), (-10, -23, 8), (18, -57, 15), (35, -58, 12), (0, -50, 14), (-6, -42, 10), (7, -34, 10), (13, 4, 4), (56, -25, 6), (57, -5, 6), (56, 15, 6), (55, 32, 5)):
        sea = np.maximum(sea, sm((r + 1.5 - np.degrees(np.arccos(np.clip(W @ ang(la, lo).astype(np.float32), -1, 1)))) / 3.5))
    a = 1 - .55 * sea * (1 + .15 * waves(P, 22, 5)) + .07 * waves(P, 14, 6) + .06 * waves(P, 45, 7) + .05 * waves(P, 110, 8)
    for la, lo, r, s, m in ((-43, -11, 1.6, 34, .3), (10, -20, 1.6, 12, .22), (8, -38, 1.2, 9, .2), (24, -47, 1., 5, .35)):
        c = ang(la, lo); e1 = np.cross(c, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e2 = np.cross(c, e1); d = np.degrees(np.arccos(np.clip(P @ c.astype(np.float32), -1, 1))); t = np.arctan2(P @ e2.astype(np.float32), P @ e1.astype(np.float32)); a += m * np.exp(-d / s) * (.35 + sm(noise1(t, int(la + 90), 3, 40, .4) * .6)) + m * np.exp(-(d / r) ** 2)
    return np.clip(a, .1, 2) * z ** .25


def picture(o, W, H):
    """Corona, chromosphere and prominences, photosphere, the Moon's own faint face: (H, W, 6): silver, pink, bead, earthshine, sky, spare."""
    import kit
    S, (mid, prof) = threads(o, W, H); k = o['R'] * W; px = W / 2240; y, x = np.mgrid[0:H, 0:W].astype(np.float32); X = (x + .5 - o['cx'] * W) / k; Y = (o['cy'] * W - y - .5) / k; rho = np.hypot(X, Y)
    fine = kit.blur(S[..., 0], .8 * px) if px > .8 else S[..., 0]; t = fine + kit.blur(S[..., 1], 2. * px); t /= np.maximum(np.interp(rho, mid, prof), 1e-12)
    # the smooth light first: a white sliver at the limb, clear greys above it, black before the frame ends (the real fall is two hundredfold in one radius; photographers stack exposures to hold it).
    # Then streamers and dark lanes as large shapes, right in to the limb; the threads last, their contrast evened out so a crowded streamer shows them as well as a thin one
    q = np.maximum(rho, 1) - 1; base = 1.5 * np.exp(-q / .0075) + o['near'] * np.exp(-q / .1) + o['body'] * (1 + q) ** -o['steep']; s1, s2, s3 = kit.blur(t, 46 * px), kit.blur(t, 15 * px), kit.blur(t, 5 * px); P = np.stack([0 * X, X, Y], -1); eps = .1
    even = lambda d: np.tanh(.6 * d / (np.sqrt(kit.blur(d * d, 55 * px)) + .035)) / .6; big = np.clip(s1, .02, None); big = (big / (1 + (big / 2.4) ** 2) ** .5) ** (o['shape'] * (.75 + .25 * sm(q / .4)))
    sharp = sm(.55 + .45 * waves(P, 5.5, 41)) * (1 - .55 * sm((q - .15) / 1.1)); mids = sm(.65 + .4 * waves(P, 4, 43))
    cor = base * big * np.exp(o['crisp'] * (.34 * even(s2 / (s1 + eps) - 1) + (.10 + .13 * mids) * even(s3 / (s2 + eps) - 1) + (.03 + .13 * sharp) * even(t / (s3 + eps) - 1)))
    b = math.radians(o['bead']); bx, by = math.cos(b), math.sin(b); off = o['m'] - 1 + o['edge']; mx, my = X + bx * off, Y + by * off; rm = np.hypot(mx, my); phi = np.arctan2(my, mx); dphi = (phi - b + math.pi) % (2 * math.pi) - math.pi
    lim = lambda p, d: o['m'] + .0011 * noise1(p, 3, 5, 700, .75) * (1 - .6 * np.exp(-(d / .06) ** 2)) - o['valley'] * sum(v * np.exp(-((d - x) / w) ** 2) for x, w, v in ((0, .013, 1), (.021, .006, .93), (.036, .005, .8), (-.019, .005, .86), (-.034, .004, .75), (-.057, .003, .78))) + .0007
    edge = lim(phi, dphi); aa = 1 / k; open_ = sm((rm - edge) / (1.5 * aa) + .5)                                                       # 1 where the Moon is not
    # the chromosphere: a hair of hydrogen red, broken where the Moon's mountains cover it, only near the bead
    th = np.arctan2(Y, X); chrom = 2.6 * np.exp(-np.maximum(rm - edge, 0) / max(.0017, 1.1 / k)) * sm((.40 - np.abs(dphi)) / .14) * sm(.7 + .8 * noise1(th, 13, 14, 260, .5)); body, core = np.zeros((H, W), np.float32), np.zeros((H, W), np.float32)
    red = np.stack([np.clip(body + chrom, 0, 4), core], -1) * open_[..., None]
    # the bead: what of the Sun's face shows past the valley, and how a lens spreads something that bright
    q = np.linspace(-.12, .12, 1601); lo = lim(b + q, q); gap = np.maximum(off * np.cos(q) + np.sqrt(1 - (off * np.sin(q)) ** 2) - lo, 0)
    keep = gap > 0; q, gap = q[keep][::4], gap[keep][::4]; B = np.zeros((H, W), np.float32); tot = max(gap.sum(), 1e-9); print(f'COVER bead {math.degrees(np.ptp(q)) if len(q) else 0:.1f} degrees of limb', flush=True)
    halo = lambda d: 1 / (1 + (d / .0034) ** 2) ** 1.5 + .0046 / (1 + (d / .042) ** 2) ** 1.25 + .00022 / (1 + (d / .2) ** 2) ** 1.5
    for a, v in zip(q, gap): r_ = lo[len(lo) // 2]; B += v / tot * halo(np.hypot(mx - math.cos(b + a) * r_, my - math.sin(b + a) * r_)).astype(np.float32)
    c, s = math.cos(math.radians(-o['roll'] - o['tilt'])), math.sin(math.radians(-o['roll'] - o['tilt'])); fx, fy = mx * c - my * s, mx * s + my * c; face = np.where(rm < 1.03, moonface(fx / o['m'], fy / o['m']), 0)
    return np.stack([cor * open_, red[..., 0], B, face * (1 - open_), red[..., 1], rho], -1).astype(np.float32)


def scene(c):
    import bpy, kit
    o = dict(R=c.opt('R', c.pick(square=.56, wide=.42, hero=.47)), cx=c.opt('cx', c.pick(square=.2, wide=.2, hero=.2)), cy=c.opt('cy', c.pick(square=.18, wide=.0, hero=.18)), roll=c.opt('roll', -38.), tilt=c.opt('tilt', 8.), bead=c.opt('bead', -40.),
             n=c.opt('n', 60000), seed=c.opt('seed', 40), drift=c.opt('drift', .02), fall=c.opt('fall', 1.2), clump=c.opt('clump', 1.3), hole=c.opt('hole', .16), loops=c.opt('loops', .3), sis=c.opt('sis', 6), strand=c.opt('strand', .006), lone=c.opt('lone', .6), crisp=c.opt('crisp', 1.), shape=c.opt('shape', 1.5), steep=c.opt('steep', 5.), near=c.opt('near', .07), body=c.opt('body', .235), m=c.opt('m', 1.03), edge=c.opt('edge', -.0009), valley=c.opt('valley', .003))
    f = os.path.join(c.work, f".ecl-{c.shape}-{c.w}-{hashlib.md5(repr(sorted(o.items())).encode()).hexdigest()[:10]}.npy")
    if not os.path.exists(f): np.save(f, picture({**o, 'work': c.work}, c.w, c.h))
    cor, pink, bead, face, core, rho = np.moveaxis(np.load(f), -1, 0); v = lambda *k: np.float32(k)[None, None]
    warm = np.exp(-np.maximum(rho - 1, 0) / .3)[..., None]; silver = v(1.0, .975, .94) * warm + v(.74, .89, 1.15) * (1 - warm); lit = 1. if c.lit else c.opt('dim', .4)
    img = cor[..., None] * silver * c.opt('corona', 1.) * lit + face[..., None] * v(.8, .92, 1.1) * c.opt('earth', .011) + v(.30, .58, 1.3) * c.opt('night', .0018)
    a_ = 1 - np.exp(-1.7 * pink[..., None]); img = img * (1 - .97 * a_) + (a_ * v(1., .0, .055) * c.opt('red', .5) + core[..., None] * v(1., .10, .17) * c.opt('hot', .75)) * (1 if c.lit else .55)             # #ff2f55, and hotter inside
    if c.lit: img = img + bead[..., None] * v(1., .975, .93) * c.opt('sun', 380.)
    # a flat panel showing the traced light, so the kit's developing (curve, bloom, grain) is every cover's
    im = kit.image(arr=img[::-1].astype(np.float32)); a = c.w / c.h; m = bpy.data.materials.new('light'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = kit.Nodes(t)
    co = n('TexCoord'); mp = n('Mapping'); mp.inputs['Location'].default_value = (.5, .5, 0); mp.inputs['Scale'].default_value = (1 / a, 1, 1); n.link(co, 'Object', mp, 'Vector')
    tex = n('TexImage', interpolation='Closest', extension='EXTEND'); tex.image = im; n.link(mp, 0, tex, 'Vector'); e = n('Emission', Strength=1.0); n.link(tex, 0, e, 'Color'); n.link(e, 0, n('OutputMaterial'), 'Surface')
    c.mesh('panel', [(-a / 2, -.5, 0), (a / 2, -.5, 0), (a / 2, .5, 0), (-a / 2, .5, 0)], [[0, 1, 2, 3]], m)
    cam = bpy.data.cameras.new('cam'); cam.type, cam.ortho_scale, cam.sensor_fit = 'ORTHO', a, 'HORIZONTAL'; ob = c.add(bpy.data.objects.new('cam', cam)); ob.location = (0, 0, 2); c.scene.camera = ob
    y = c.scene.cycles; y.samples, y.use_adaptive_sampling, y.use_denoising, y.filter_width, y.device = 1, False, False, .01, 'CPU'
    c.finish.update(exposure=c.opt('ev', 0.), bloom=c.opt('bloom', .06), over=c.opt('over', 1.), vignette=c.opt('vig', .15), sat=c.opt('sat', 1.))
