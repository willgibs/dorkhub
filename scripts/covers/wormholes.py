"""Wormholes: another sky, seen through a hole in ours. Traced in numpy: light through the three-parameter wormhole of James, von Tunzelmann, Franklin and Thorne (arXiv 1502.03809): a throat of radius 1,
half-length a, lensing width w. Beyond it is a volume of gas lit by its own hot star (ionised by the Stromgren balance, so its pillars have bright rims and shadows) and its own stars. Blender only develops it."""
import hashlib, math, os, time
import numpy as np
from concurrent.futures import ThreadPoolExecutor


def sm(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def unit(v):
    v = np.asarray(v, np.float32); return v / np.linalg.norm(v, axis=-1, keepdims=True)


def tile3(n, beta, seed, lo=1.):
    """A cube of cloud noise that tiles, detail at every size down to a texel."""
    k = np.fft.fftfreq(n) * n; f = np.sqrt(k[:, None, None] ** 2 + k[None, :, None] ** 2 + k[None, None, :n // 2 + 1] ** 2).astype(np.float32); f[0, 0, 0] = 1
    a = np.fft.rfftn(np.random.default_rng(seed).standard_normal((n, n, n)).astype(np.float32)) * f ** -beta * np.exp(-(lo / f) ** 4) * np.exp(-(f / (n * .4)) ** 4); a[0, 0, 0] = 0
    t = np.fft.irfftn(a, (n, n, n)); return (t / t.std()).astype(np.float32)


def look(T, P, s):
    """T read at points P (…, 3), one tile every s units; T may hold several channels."""
    n = T.shape[0]; q = P * (n / s); i = np.floor(q); f = (q - i).astype(np.float32); i = i.astype(np.int64) % n; j = (i + 1) % n; F = T.reshape(n ** 3, -1); ch = F.shape[1]; out = 0
    x, y, z = ((i[..., k], j[..., k]) for k in range(3)); fx, fy, fz = ((1 - f[..., k], f[..., k]) for k in range(3))
    for a in (0, 1):
        for b in (0, 1):
            for c in (0, 1): g = np.take(F, (x[a] * n + y[b]) * n + z[c], axis=0); w = fx[a] * fy[b] * fz[c]; out = out + (g[..., 0] * w if ch == 1 else g * w[..., None])
    return out


class Cloud:
    def __init__(self, o):
        s = int(o['seed']); self.o = o; self.T = [tile3(160, b, s * 10 + i, lo) for i, (b, lo) in enumerate(((2.05, 1.), (1.9, 1.5), (1.75, 2.)))]; self.V = np.stack([tile3(64, 2.6, s * 10 + 5 + i) for i in range(3)], -1)
        self.S = unit([math.cos(math.radians(o['off'])), math.sin(math.radians(o['off'])) * math.cos(math.radians(o['pa'])), math.sin(math.radians(o['off'])) * math.sin(math.radians(o['pa']))]) * o['far']; self.lit()

    def rho(self, P):
        """Gas at points P: clouds with ragged edges, sheets and threads, a bubble blown round the star."""
        W = look(self.V, P, 5.) ; Q = P + .16 * W; a = look(self.T[0], Q, 3.6); b = look(self.T[1], Q + .05 * W, 1.45); c = look(self.T[2], Q, .52); thread = 1 - np.abs(b + .35 * c) * 1.1
        d = np.linalg.norm(P - self.S, axis=-1); r = np.linalg.norm(P, axis=-1); n = np.exp(self.o['rough'] * (1.15 * a + .55 * b + .3 * c + .5 * np.clip(thread, -1, 1)) - .6)
        return np.minimum(n, 14) * (.05 + .95 * sm((d * (1 + .28 * a + .1 * b) - self.o['hollow']) / .4)) * sm((r - .3) / .6) * (.1 + .9 * sm(P[..., 0] / np.maximum(r, 1e-6) * .75 + .6))

    def lit(self):
        """How far the star's hard light gets, along every ray out from it: it is used up keeping the gas ionised."""
        R, T, F = 150, 120, 240; e = np.geomspace(.03, 3.4, R + 1); r = (e[1:] + e[:-1]) / 2; dr = np.diff(e); th = (np.arange(T) + .5) / T * math.pi; ph = np.arange(F) / F * 2 * math.pi
        D = np.stack([np.sin(th)[:, None] * np.cos(ph), np.sin(th)[:, None] * np.sin(ph), np.cos(th)[:, None] * np.ones(F)], -1).astype(np.float32); N = np.zeros((R, T, F), np.float32)
        def one(i): N[i] = self.rho(self.S + D * np.float32(r[i]))
        with ThreadPoolExecutor(8) as ex: list(ex.map(one, range(R)))
        w = (r ** 2 * dr)[:, None, None]; used = np.cumsum(N ** 2 * w, 0) - .5 * N ** 2 * w; tau = np.cumsum(N * dr[:, None, None], 0); self.e = (math.log(.03), math.log(3.4 / .03) / R); G = np.stack([used, tau], -1)
        for ax, wrap in ((1, False), (2, True)):                                                                                       # a star has a size, so its shadows have soft edges
            for _ in range(2): a = np.roll(G, 1, ax), np.roll(G, -1, ax); G = .5 * G + .25 * (a[0] + a[1]) if wrap else np.concatenate([G[:, :1], (.5 * G + .25 * (a[0] + a[1]))[:, 1:-1], G[:, -1:]], 1)
        self.G = G.astype(np.float32); self.dim = (R, T, F)

    def star(self, P):
        """Light used up, and dust passed, between the star and P; and the distance."""
        d = P - self.S; r = np.maximum(np.linalg.norm(d, axis=-1), 1e-4); R, T, F = self.dim; i = np.clip((np.log(r) - self.e[0]) / self.e[1] - .5, 0, R - 1.01); j = np.clip(np.arccos(np.clip(d[..., 2] / r, -1, 1)) / math.pi * T - .5, 0, T - 1.01); k = (np.arctan2(d[..., 1], d[..., 0]) / (2 * math.pi) % 1) * F
        a, b, c = i.astype(np.int64), j.astype(np.int64), k.astype(np.int64) % F; fa, fb, fc = (i - a).astype(np.float32)[..., None], (j - b).astype(np.float32)[..., None], (k - np.floor(k)).astype(np.float32)[..., None]; c1 = (c + 1) % F; G = self.G; out = 0
        for x, wx in ((a, 1 - fa), (a + 1, fa)):
            for y, wy in ((b, 1 - fb), (b + 1, fb)): out = out + wx * wy * (G[x, y, c] * (1 - fc) + G[x, y, c1] * fc)
        return out[..., 0], out[..., 1], r

    def sky(self, w):
        """The whole sky from the far mouth, w across: light (3) and how much of the stars behind gets through (3)."""
        h = w // 2; out = np.zeros((h * w, 6), np.float32); az = ((np.arange(w) + .5) / w - .5) * 2 * math.pi; th = (np.arange(h) + .5) / h * math.pi; o = self.o; K = np.float32([.72, 1., 1.32]) * o['dust']
        D = np.stack([np.sin(th)[:, None] * np.cos(az), np.sin(th)[:, None] * np.sin(az), np.cos(th)[:, None] * np.ones(w)], -1).astype(np.float32).reshape(-1, 3); steps = int(o['steps']); e = np.geomspace(.3, 3.8, steps + 1).astype(np.float32); S2 = unit([.62, -.7, .42]) * 1.2; G = unit([.25, .55, .8])
        def work(i):
            d = D[i:i + 24000]; tr = np.ones((len(d), 3), np.float32); A = np.zeros((len(d), 3), np.float32); u = np.random.default_rng(i).random(len(d)).astype(np.float32)
            for s in range(steps):
                r = e[s] + (e[s + 1] - e[s]) * u; dr = e[s + 1] - e[s]; P = d * r[:, None]; n = self.rho(P); used, tau, q = self.star(P); f = used / o['power']
                ion = 1 - sm((f - .7) / .6); hard = 1 - sm((f - .12) / .6); front = np.exp(-((f - .95) / .35) ** 2); m = n * n * (1 - sm((q - 1.2) / 1.3)) * o['gasp']
                j = (m * ion * (1 - .72 * hard))[:, None] * np.float32([1., .17, .25]) * 1.1 + (m * hard)[:, None] * np.float32([.0, .66, .60]) * .95 + (m * front)[:, None] * np.float32([.44, .10, .85]) * .45                      # hydrogen rose, doubly ionised oxygen teal, the ionisation front between
                q2 = np.linalg.norm(P - S2, axis=1); j += o['blue'] * (n * (.5 * np.exp(-1.1 * tau) / (q * q + .06) + 1.0 * np.exp(-((q2 / .8) ** 2)) / (q2 * q2 + .05)))[:, None] * np.float32([.30, .26, 1.])                    # dust lit blue by the stars it hides
                A += tr * j * dr; tr *= np.exp(-K * (n * dr)[:, None])
            # behind it all, that galaxy's own river of stars too far to tell apart, which the dust stands against
            la = d @ G; q1, q2_, q3 = look(self.T[0], d + 3, 1.7), look(self.T[1], d + 7, .8), look(self.T[2], d + 1, .3); gl = np.exp(-(np.abs(la + .06 * q1) / .3) ** 1.5) * np.exp(.45 * q1 + .3 * q2_ + .15 * q3) + .05; gl *= .25 + .75 * sm(d[:, 0] * .7 + .6); mix = sm(.5 + .4 * q1 + .8 * d[:, :1].T[0] - .2)[:, None]
            A += tr ** .8 * gl[:, None] * (np.float32([1., .62, .55]) * mix + np.float32([.42, .40, 1.]) * (1 - mix)) * o['glow']; out[i:i + 24000, :3], out[i:i + 24000, 3:] = A, tr
        t0 = time.time()
        with ThreadPoolExecutor(8) as ex: list(ex.map(work, range(0, h * w, 24000)))
        print(f'COVER far sky {w}x{h} in {time.time() - t0:.0f} s', flush=True); return out.reshape(h, w, 6)


def bend(rc, a, w, n=9000):
    """Where a ray that leaves the camera at an angle ends up: (angles, final bearing) for rays that go through, and for rays that stay. Eqs. 5 and A.7 of the paper."""
    M = w / 1.42953; lc = rc + a
    def rr(l): x = 2 * np.maximum(np.abs(l) - a, 0) / (math.pi * M); return 1 + M * (x * np.arctan(x) - .5 * np.log1p(x * x)), 2 / math.pi * np.arctan(x) * np.sign(l)
    for _ in range(40): lc += rc - rr(np.float64(lc))[0]
    crit = math.asin(1 / rc); g = np.geomspace(1e-9, 1, n); al = np.concatenate([crit * (1 - g[::-1]), crit + (math.pi * .6 - crit) * g]); b = rc * np.sin(al); l = np.full(len(al), lc); p = -np.cos(al); f = np.zeros(len(al)); live = np.arange(len(al))
    def F(l, p, b): r, d = rr(l); return p, b * b * d / r ** 3, b / r ** 2
    for _ in range(6000):
        L, Pp, B = l[live], p[live], b[live]; h = .03 * rr(L)[0]; k1 = F(L, Pp, B); k2 = F(L + h / 2 * k1[0], Pp + h / 2 * k1[1], B); k3 = F(L + h / 2 * k2[0], Pp + h / 2 * k2[1], B); k4 = F(L + h * k3[0], Pp + h * k3[1], B)
        l[live] += h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]); p[live] += h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]); f[live] += h / 6 * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]); live = live[~((np.abs(l[live]) > 400) & (l[live] * p[live] > 0))]
        if not len(live): break
    r = rr(l)[0]; f += np.arcsin(np.clip(b / r, -1, 1)); m = l < 0; return crit, (al[m], f[m]), (al[~m], f[~m])


def heat(T):
    """The colour of a star at T kelvin, its brightest channel at 1."""
    x = np.asarray(T, np.float64)[:, None]; w = np.array([610., 545., 455.]) * 1e-9; B = w ** -5 / (np.exp(.014388 / (w * x)) - 1); B /= B @ np.array([.3, .5, .2])[:, None]; B = B / (w ** -5 / (np.exp(.014388 / (w * 6200)) - 1) / (w ** -5 / (np.exp(.014388 / (w * 6200)) - 1) @ np.array([.3, .5, .2]))); return (B / B.max(1, keepdims=True)).astype(np.float32)


def eq(T, D):
    """An all-sky picture read in directions D."""
    h, w = T.shape[:2]; u = (np.arctan2(D[..., 1], D[..., 0]) / (2 * math.pi) + .5) * w - .5; v = np.clip(np.arccos(np.clip(D[..., 2], -1, 1)) / math.pi * h - .5, 0, h - 1.001); i, j = np.floor(u), np.floor(v); fu, fv = (u - i).astype(np.float32)[..., None], (v - j).astype(np.float32)[..., None]; i, j = i.astype(np.int64) % w, j.astype(np.int64); i1 = (i + 1) % w
    return (T[j, i] * (1 - fu) + T[j, i1] * fu) * (1 - fv) + (T[j + 1, i] * (1 - fu) + T[j + 1, i1] * fu) * fv


def dots(xy, F, H, W, px):
    """Stars as a lens draws them: small, the bright ones bigger, never stretched, because a star has no width to stretch."""
    out = np.zeros((H, W, 3), np.float32); m = (xy[:, 0] > -40) & (xy[:, 0] < W + 40) & (xy[:, 1] > -40) & (xy[:, 1] < H + 40) & (F.max(1) > 1e-4); xy, F = xy[m], F[m]; big = F.max(1) > .6
    x, y = xy[~big, 0] - .5, xy[~big, 1] - .5; q = (x > 0) & (y > 0) & (x < W - 1.01) & (y < H - 1.01); x, y, f = x[q], y[q], F[~big][q]; i, j = x.astype(int), y.astype(int); fx, fy = x - i, y - j
    for c in range(3):
        for o, k in ((0, (1 - fx) * (1 - fy)), (1, fx * (1 - fy)), (W, (1 - fx) * fy), (W + 1, fx * fy)): out[..., c] += np.bincount(j * W + i + o, k * f[:, c], H * W).reshape(H, W)
    k = np.exp(-np.arange(-3, 4) ** 2 / (2 * (.62 * max(px, .7)) ** 2)); k /= k.sum()
    for ax in (0, 1): out = sum(np.roll(out, s, ax) * v for s, v in zip(range(-3, 4), k)).astype(np.float32)
    for (x, y), f in zip(xy[big], F[big]):
        s = (.72 + .16 * math.log1p(f.max())) * max(px, .7); R = int(min(8 + 5 * f.max() ** .5, 70) * max(px, .7)) + 3; x0, y0 = int(x), int(y); X0, X1, Y0, Y1 = max(x0 - R, 0), min(x0 + R, W), max(y0 - R, 0), min(y0 + R, H)
        if X0 >= X1 or Y0 >= Y1: continue
        d2 = (np.arange(X0, X1) + .5 - x)[None] ** 2 + (np.arange(Y0, Y1) + .5 - y)[:, None] ** 2; g = (1 + d2 / (3.2 * s * s)) ** -2.6 * np.clip(1.15 - d2 ** .5 / R, 0, 1); out[Y0:Y1, X0:X1] += (g * .26 / (s * s))[..., None] * f
    return out


def picture(o, W, H, far):
    rc, crit_px = o['rc'], o['R'] * W; crit, (a1, f1), (a2, f2) = bend(rc, o['a'], o['w']); fl = crit_px / math.tan(crit); px = W / 2240; cx, cy = o['cx'] * W, o['cy'] * W; y, x = np.mgrid[0:H, 0:W].astype(np.float32); x = x + .5 - cx; y = cy - y - .5; R = np.hypot(x, y); ux, uy = x / np.maximum(R, 1e-6), y / np.maximum(R, 1e-6)
    # our own sky: nearly empty, one thin river of far starlight running behind the hole
    g = np.random.default_rng(3); hw = 2048; az = ((np.arange(hw) + .5) / hw - .5) * 2 * math.pi; th = (np.arange(hw // 2) + .5) / (hw // 2) * math.pi; Dn = np.stack([np.sin(th)[:, None] * np.cos(az), np.sin(th)[:, None] * np.sin(az), np.cos(th)[:, None] * np.ones(hw)], -1).astype(np.float32)
    N = tile3(96, 1.9, 77); pole = unit([.035, math.sin(math.radians(o['river'])), math.cos(math.radians(o['river']))]); lat = Dn @ pole; n1, n2 = look(N, Dn, 1.1), look(N, Dn + 5, .42); near = np.exp(-((lat + .03 * n1) / .13) ** 2) * np.exp(.4 * n1 + .15 * n2) * (1 - .8 * sm(.5 + 1.1 * look(N, Dn + 9, .8)) * np.exp(-((lat - .09 - .02 * n2) / .05) ** 2)); near = (near + .28)[..., None] * np.float32([.95, .92, 1.]) 
    img = np.zeros((H, W, 3), np.float32); own = np.zeros((H, W, 3), np.float32); tr = np.zeros((H, W, 3), np.float32); taps = 7; r2, u2 = np.zeros((H, W), np.float32), 0
    def row(i):
        s = slice(i, i + 64)
        for t in range(taps):
            al = np.arctan(np.maximum(R[s] + (t + .5) / taps - .5, 0) / fl); thru = al < crit; psi = np.where(thru, np.interp(al, a1, f1), np.interp(al, a2, f2)); D = np.stack([np.cos(psi), np.sin(psi) * ux[s], np.sin(psi) * uy[s]], -1).astype(np.float32)
            e = eq(far, D); img[s] += e[..., :3] * thru[..., None] / taps; tr[s] += e[..., 3:] * thru[..., None] / taps; own[s] += eq(near, D) * ~thru[..., None] / taps
    with ThreadPoolExecutor(8) as ex: list(ex.map(row, range(0, H, 64)))
    def images(D, F, al, f, sign):
        """Every image of each star the hole makes: the same way round, then the other way, then round again."""
        ps = np.arccos(np.clip(D[:, 0], -1, 1)); c = np.stack([D[:, 1], D[:, 2]], 1) / np.maximum(np.sin(ps), 1e-6)[:, None]; k = np.argsort(f); fs, as_ = f[k], al[k]; P, L = [], []
        for turn, si in ((ps, 1), (2 * math.pi - ps, -1), (2 * math.pi + ps, 1)):
            A = np.interp(turn, fs, as_, left=np.nan, right=np.nan); B = np.interp(turn + 1e-3, fs, as_, left=np.nan, right=np.nan); mu = np.abs(np.sin(A) * (B - A) / 1e-3) / np.maximum(np.abs(np.sin(ps)), 1e-4); ok = np.isfinite(mu); r = np.tan(A[ok]) * fl; P.append(np.stack([cx + r * c[ok, 0] * si, cy - r * c[ok, 1] * si], 1)); L.append(F[ok] * mu[ok, None])
        return np.concatenate(P), np.concatenate(L)
    n = int(o['stars']); z = g.uniform(-1, 1, n); a = g.uniform(0, 6.2832, n); D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1); S = unit([math.cos(math.radians(o['off'])), math.sin(math.radians(o['off'])) * math.cos(math.radians(o['pa'])), math.sin(math.radians(o['off'])) * math.sin(math.radians(o['pa']))])
    m = int(n * .012); D[:m] = unit(S + g.standard_normal((m, 3)) * g.gamma(1.2, .05, m)[:, None]); T = np.exp(g.normal(8.75, .42, n)); T[:m] = g.uniform(11000, 30000, m); F = np.minimum(.016 * g.random(n) ** -.86, 60); F[:m] *= 2.2; m1 = np.interp([1e-3], a1, f1)[0] / 1e-3; mu0 = 1 / m1 ** 2                                       # so a star straight ahead keeps its own brightness
    p, L = images(D, (F / mu0)[:, None] * heat(T) * eq(far[..., 3:], D.astype(np.float32)) ** .5, a1, f1, 1); there = dots(p, L.astype(np.float32), H, W, px) * np.clip((crit_px - R + 1)[..., None], 0, 1)
    n = int(o['ours']); z = g.uniform(-1, 1, n); a = g.uniform(0, 6.2832, n); D = np.stack([np.sqrt(1 - z * z) * np.cos(a), np.sqrt(1 - z * z) * np.sin(a), z], 1); m = int(n * .72); D[:m] -= pole * (D[:m] @ pole)[:, None] * g.uniform(.72, 1, m)[:, None]; D = unit(D); keep = np.exp(.9 * look(N, D.astype(np.float32), 1.1)) * (1 - .75 * sm(.5 + 1.1 * look(N, D.astype(np.float32) + 9, .8))) > g.random(n) * 1.6; D = D[keep]; n = len(D); F = np.minimum(.013 * g.random(n) ** -.8, 9)
    p, L = images(D, F[:, None] * heat(np.exp(g.normal(8.7, .35, n))), a2, f2, 1); L = np.minimum(L, 9); own_ = dots(p, L.astype(np.float32), H, W, px) * np.clip((R - crit_px + 1)[..., None], 0, 1)
    return np.concatenate([img, there, own, own_], -1)


def scene(c):
    import bpy, kit
    sky = dict(seed=c.opt('seed', 4), off=c.opt('off', 25.), pa=c.opt('pa', 120.), far=c.opt('far', 1.15), hollow=c.opt('hollow', .3), glow=c.opt('glow', .05), gasp=c.opt('gasp', .7), rough=c.opt('rough', 1.), dust=c.opt('dust', 1.5), power=c.opt('power', .5), blue=c.opt('blue', .16), steps=c.opt('steps', 120 if c.w > 1000 else 70), wide=c.opt('wide', 3072 if c.w > 1500 else 2048 if c.w > 1000 else 1024))
    o = dict(R=c.opt('R', c.pick(square=.46, wide=.33)), cx=c.opt('cx', c.pick(square=.64, wide=.7)), cy=c.opt('cy', c.pick(square=.65, wide=.35)), rc=c.opt('rc', 3.), a=c.opt('a', .01), w=c.opt('w', .2), river=c.opt('river', 35.), stars=c.opt('stars', 60000), ours=c.opt('ours', 420000), off=sky['off'], pa=sky['pa'])
    tag = lambda d: hashlib.md5(repr(sorted(d.items())).encode()).hexdigest()[:10]; f = os.path.join(c.work, f'.sky-{tag(sky)}.npy')
    if not os.path.exists(f): np.save(f, Cloud(sky).sky(int(sky['wide'])))
    p = os.path.join(c.work, f'.hole-{c.shape}-{c.w}-{tag({**sky, **o})}.npy')
    if not os.path.exists(p): np.save(p, picture(o, c.w, c.h, np.load(f)))
    L = np.load(p); gas, there, river, ours = (L[..., i:i + 3] for i in (0, 3, 6, 9)); img = river * (c.opt('milk', .0015) if c.lit else c.opt('dmilk', .017)) + ours * (c.opt('own', .9) if c.lit else c.opt('down', 4.))
    if c.lit: img = img + gas * c.opt('gas', 1.4) + there * c.opt('sun', 1.3)
    # a flat panel showing the traced light, so the kit's developing (curve, bloom, grain) is every cover's
    im = kit.image(arr=img[::-1].astype(np.float32)); a = c.w / c.h; m = bpy.data.materials.new('light'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = kit.Nodes(t)
    co = n('TexCoord'); mp = n('Mapping'); mp.inputs['Location'].default_value = (.5, .5, 0); mp.inputs['Scale'].default_value = (1 / a, 1, 1); n.link(co, 'Object', mp, 'Vector')
    tex = n('TexImage', interpolation='Closest', extension='EXTEND'); tex.image = im; n.link(mp, 0, tex, 'Vector'); e = n('Emission', Strength=1.0); n.link(tex, 0, e, 'Color'); n.link(e, 0, n('OutputMaterial'), 'Surface')
    c.mesh('panel', [(-a / 2, -.5, 0), (a / 2, -.5, 0), (a / 2, .5, 0), (-a / 2, .5, 0)], [[0, 1, 2, 3]], m)
    cam = bpy.data.cameras.new('cam'); cam.type, cam.ortho_scale, cam.sensor_fit = 'ORTHO', a, 'HORIZONTAL'; ob = c.add(bpy.data.objects.new('cam', cam)); ob.location = (0, 0, 2); c.scene.camera = ob
    y = c.scene.cycles; y.samples, y.use_adaptive_sampling, y.use_denoising, y.filter_width, y.device = 1, False, False, .01, 'CPU'
    c.finish.update(exposure=c.opt('ev', 0.), bloom=c.opt('bloom', .06), over=c.opt('over', 1.), vignette=c.opt('vig', .15), sat=c.opt('sat', 1.2))
