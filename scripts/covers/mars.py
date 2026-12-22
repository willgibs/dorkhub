"""Mars at sunset: a small white Sun going down behind a crater rim in a cold blue glow, over wind-rippled rust sand and half-buried basalt. Metres; the camera looks along +y, level."""
import functools, math, os
import numpy as np
import bpy, bmesh
from kit import rgb, Nodes

D2R = math.pi / 180
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))


@functools.lru_cache(None)
def lattice(seed): return np.random.default_rng(seed).random((48, 48, 48), dtype=np.float32)

def vnoise(P, f, seed=0):
    L = lattice(seed); Q = P * f; i = np.floor(Q).astype(np.int64); t = (Q - i).astype(np.float32); t = t * t * (3 - 2 * t); out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
                out = out + w * L[(i[..., 0] + dx) % 48, (i[..., 1] + dy) % 48, (i[..., 2] + dz) % 48]
    return out * 2 - 1

def fbm(P, f, seed=0, octaves=4, gain=.5): return sum(vnoise(P, f * 2.03 ** k, seed + k) * gain ** k for k in range(octaves))

def field(n, beta, seed, hi=8):
    """A tiling noise field, rougher as beta falls."""
    k = np.fft.fftfreq(n) * n; f = np.hypot(*np.meshgrid(k, k)); f[0, 0] = 1
    a = np.fft.fft2(np.random.default_rng(seed).standard_normal((n, n))) * f ** -beta * np.exp(-(f / (n / hi)) ** 2); a[0, 0] = 0
    t = np.fft.ifft2(a).real; return (t / t.std()).astype(np.float32)

def S(T, X, Y, tile, ang=0., ox=0., oy=0.):
    n = T.shape[0]; ca, sa = math.cos(ang), math.sin(ang); U = ((X * ca + Y * sa) / tile + ox) * n; V = ((Y * ca - X * sa) / tile + oy) * n
    i = np.floor(U); j = np.floor(V); fu = (U - i).astype(np.float32); fv = (V - j).astype(np.float32); i = i.astype(np.int64) % n; j = j.astype(np.int64) % n; i1 = (i + 1) % n; j1 = (j + 1) % n
    return (T[j, i] * (1 - fu) + T[j, i1] * fu) * (1 - fv) + (T[j1, i] * (1 - fu) + T[j1, i1] * fu) * fv

def ripples(n=768, waves=30, steps=170, seed=3, aniso=.35):
    """Crests that wander, fork and end, as wind ripples do: a stripe-forming equation run for a while, kept as the wave and its quarter-turned twin so a phase can be read anywhere."""
    k = np.fft.fftfreq(n) * n / waves; KX, KY = np.meshgrid(k, k); lin = .35 - (1 - KX ** 2 - KY ** 2) ** 2 - aniso * KY ** 2 * 2.2; u = np.random.default_rng(seed).standard_normal((n, n)) * .1; dt = .6
    for _ in range(steps): u = np.fft.ifft2((np.fft.fft2(u - dt * u ** 3)) / (1 - dt * lin)).real
    z = np.fft.ifft2(np.fft.fft2(u) * 2 * (KX > 0)); a = np.abs(z).mean(); return np.stack([z.real, z.imag]).astype(np.float32) / a

def keep(c, make, **kw):
    f = os.path.join(c.work, f".{make.__name__}-{'-'.join(map(str, kw.values()))}.npy")
    if not os.path.exists(f): np.save(f, make(**kw))
    return np.load(f)

def crest(R, X, Y, tile, ang, ox=0., oy=0., peak=.7):
    """Height 0..1 of a ripple field, sharp at the crest, steep on the lee; and how near the crest."""
    a, b = S(R[0], X, Y, tile, ang, ox, oy), S(R[1], X, Y, tile, ang, ox, oy); amp = np.clip(np.hypot(a, b), 0, 1.15); t = np.arctan2(b, a) / (2 * np.pi) + .5
    h = np.where(t < peak, (t / peak) ** 1.7, ((1 - t) / (1 - peak)) ** 1.35); return h * sm(amp * 1.3 - .15), h * amp


def ico(level):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=level, radius=1); V = np.array([v.co for v in bm.verts], np.float32); F = np.array([[v.index for v in f.verts] for f in bm.faces], np.int32); bm.free(); return V, F

def rock(U, seed, size, planes=15, edge=26, rough=1., lay=.0):
    """A wind-cut stone from directions U: flat facets with worn arrises, then hollows, grooves along the wind, chips and pits."""
    g = np.random.default_rng(seed); n = g.normal(size=(planes, 3)); n /= np.linalg.norm(n, axis=1, keepdims=True); d = g.uniform(.62, 1., planes)
    top = np.array([g.uniform(-.2, .2), g.uniform(-.25, .25), 1.]); n[0] = top / np.linalg.norm(top); d[0] = g.uniform(.5, .75)
    q = np.maximum(U @ n.T.astype(np.float32), 0) / d.astype(np.float32); r = (q ** edge).sum(1) ** (-1 / edge); P = U * r[:, None]; o = g.uniform(0, 40, 3).astype(np.float32); W = P + o
    wind = W * np.float32([.5, 2.6, 2.6]); e = .075 * fbm(W, 1.5, 3, 3) + .035 * fbm(wind, 2.2, 9, 2) + .02 * fbm(W, 7., 13, 3) + .008 * fbm(W, 26., 17, 2)
    pit = np.clip(vnoise(W, 15., 21) - .42, 0, 1) * np.clip(vnoise(W, 2.5, 23) + .3, 0, 1); e -= .09 * pit
    if lay: z = W[:, 2] * 9 + .9 * vnoise(W, 1.2, 27); e += lay * (np.abs((z % 1) - .5) - .25) * (1 - np.abs(U[:, 2])) * (1 + vnoise(W, 4., 29))
    P = P + U * (e * rough)[:, None]; t = np.clip((P[:, 2].max() - P[:, 2]) / P[:, 2].max(), 0, 1.4); P[:, :2] *= (.82 + .38 * t)[:, None]; return P * np.float32(size)

def tris(c, name, V, F, mat):
    me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype(np.int32).ravel()); me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 3, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(mat); return c.add(bpy.data.objects.new(name, me))

def turn(P, yaw, pitch=0., roll=0.):
    cy, sy, cp, sp, cr, sr = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch), math.cos(roll), math.sin(roll)
    M = np.array([[cy, -sy, 0], [sy, cy, 0], [0, 0, 1]]) @ np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]]) @ np.array([[cr, 0, sr], [0, 1, 0], [-sr, 0, cr]]); return P @ M.T.astype(np.float32)


c_ = lambda G, X, Y, a, o: .3 * S(G.C, X, Y, 11., a, o) + .035 * S(G.C, X, Y, 2.3, a + 1., o)

class Ground:
    """The sand: swells, big sharp ripples, small ones riding on them, scour and drift round every large stone."""
    def __init__(self, c):
        self.R1 = keep(c, ripples, seed=c.opt('rs', 3)); self.R2 = keep(c, ripples, seed=8, waves=36, aniso=.2); self.A = field(1024, 1.7, 1); self.B = field(1024, 1.35, 2); self.C = field(1024, 2.7, 4, 40); self.stones = []
        self.lam, self.amp, self.ang = c.opt('lam', 1.05), c.opt('amp', .115), c.opt('rang', -20.) * D2R; self.swell = c.opt('swell', 1.)
    def base(self, X, Y):
        far = np.hypot(X, Y); return self.swell * (.05 * S(self.A, X, Y, 23., .3) * sm(far / 14) + .5 * S(self.A, X, Y, 210., 1.1, .32, .61) * sm((far - 14) / 45) + 2.4 * S(self.A, X, Y, 1500., 2.1, .1, .3) * sm((far - 120) / 300))
    def __call__(self, X, Y, parts=False):
        z = self.base(X, Y); wx = c_(self, X, Y, .5, 0.); wy = c_(self, X, Y, 1.9, .4)
        patch = .35 + .65 * sm(S(self.A, X, Y, 31., .8, .2, .7) * .6 + .75); calm = 1.; add = 0.
        for (x, y, r, h, yaw) in self.stones:                                   # the wind blows from the right and a little towards us: hollow in front of a stone, a tapering drift behind
            dx, dy = X - x, Y - y; m = (np.abs(dx) < 9 * r + 1) & (np.abs(dy) < 6 * r + 1)
            if not m.any(): continue
            a = (dx * -.94 + dy * -.34) / r; b = (dx * .34 - dy * .94) / r; q = np.hypot(a, b)
            add = add + np.where(m, h * (.42 * np.exp(-np.maximum(q - .75, 0) ** 2 / .16) * sm(a * .7 + .75) + .5 * np.exp(-(b / (.75 - .1 * np.clip(a, 0, 4))) ** 2) * sm(a) * np.exp(-np.maximum(a - .6, 0) / 1.5) - .16 * np.exp(-(q - 1.25) ** 2 / .12) * sm(-a * .8 + .3)), 0)
            calm = calm * np.where(m, 1 - .8 * np.exp(-np.maximum(q - .8, 0) ** 2 / .8), 1)
        h1, c1 = crest(self.R1, X + wx, Y + wy, self.lam * 30, self.ang); h2, c2 = crest(self.R2, X + .3 * wx, Y + .3 * wy, .125 * 36, self.ang + .5, .3, .2)
        z = z + self.amp * patch * calm * h1 + add + .005 * h2 * (1 - .75 * c1) * sm(S(self.B, X, Y, 5., 2.2) * .7 + .6) * (.4 + .6 * calm) + .004 * S(self.B, X, Y, 1.3, .4)
        return (z, c1 * patch * calm, h1) if parts else z


def sky(n, d, sun, c):
    """Colour of the dusty sky in direction d: grey-brown, darker away from the Sun and overhead, with the blue scattered forward close round it."""
    vm = lambda op, *a: (lambda v: ([n.link(x[0], x[1], v, i) if isinstance(x, tuple) and isinstance(x[0], bpy.types.Node) else setattr(v.inputs[i], 'default_value', x) for i, x in enumerate(a)], v)[1])(n('VectorMath', operation=op))
    s = n('SeparateXYZ'); n.link(d[0], d[1], s, 0); dot = vm('DOT_PRODUCT', d, tuple(sun)); el = n.math('MULTIPLY', n.math('ARCSINE', (s, 2)), 1 / D2R); ep = n.math('MAXIMUM', el, 0.)
    th = n.math('MULTIPLY', n.math('ARCCOSINE', n.math('MINIMUM', (dot, 1), .9999999)), 1 / D2R); ex = lambda x, k: n.math('EXPONENT', n.math('MULTIPLY', x, -1 / k)); L = c.lit
    blue = n.math('MULTIPLY', n.math('ADD', n.math('MULTIPLY', ex(th, c.opt('g1', 1.25)), c.opt('a1', 1.7) if L else .0), n.math('MULTIPLY', ex(th, c.opt('g2', 4.6)), c.opt('a2', .4) if L else c.opt('d2', .085))), n.math('SUBTRACT', 1., n.math('MULTIPLY', ex(ep, 1.6), .35)))
    brown = n.math('MULTIPLY', n.math('ADD', c.opt('b0', .02), n.math('MULTIPLY', n.math('MULTIPLY', ex(th, c.opt('g3', 17.)), ex(ep, c.opt('g4', 9.))), c.opt('b1', .13))), 1. if L else c.opt('db', .14))
    def tint(col, f): v = n('VectorMath', operation='SCALE'); v.inputs[0].default_value = col; n.link(f, 0, v, 'Scale'); return v
    a = n('VectorMath', operation='ADD'); n.link(tint((.22, .49, 1.), blue), 0, a, 0); n.link(tint((1., .73, .55), brown), 0, a, 1); return a, dot

def haze(c, m, n, surf, sun, dist, cap=1.):
    """Dust between us and it: what's far takes the colour of the sky low down in that direction."""
    geo = n('NewGeometry'); d = n('VectorMath', operation='SCALE'); d.inputs['Scale'].default_value = -1; n.link(geo, 'Incoming', d, 0); fl = n('VectorMath', operation='MULTIPLY'); n.link(d, 0, fl, 0); fl.inputs[1].default_value = (1, 1, 0); up = n('VectorMath', operation='ADD'); n.link(fl, 0, up, 0); up.inputs[1].default_value = (0, 0, c.opt('lift', .15)); lift = n('VectorMath', operation='NORMALIZE'); n.link(up, 0, lift, 0)
    col, _ = sky(n, (lift, 0), sun, c); e = n('Emission', Strength=c.opt('hz', .62)); n.link(mix(n, 1., col, '#dfa27c', 'MULTIPLY'), 0, e, 'Color'); cam = n('CameraData'); f = n.math('MULTIPLY', n.math('SUBTRACT', 1., n.math('EXPONENT', n.math('MULTIPLY', (cam, 'View Distance'), -1 / dist))), cap)
    f = n.math('MULTIPLY', f, (n('LightPath'), 'Is Camera Ray')); mx = n('MixShader'); n.link(f, 0, mx, 0); n.link(surf, 0, mx, 1); n.link(e, 0, mx, 2); n.link(mx, 0, next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface')

def mix(n, f, a, b, blend='MIX'):
    m = n('MixRGB', blend_type=blend)
    for i, v in ((0, f), (1, a), (2, b)):
        if isinstance(v, bpy.types.Node): n.link(v, 0, m, i)
        elif isinstance(v, tuple) and isinstance(v[0], bpy.types.Node): n.link(v[0], v[1], m, i)
        elif i == 0: m.inputs[0].default_value = v
        else: m.inputs[i].default_value = (*rgb(v), 1)
    return m

def sand(c, sun):
    m, n, b = c.material('sand', Roughness=1., Specular_IOR_Level=0.); geo = n('NewGeometry'); at = n('Attribute', attribute_name='crest')
    T = lambda **k: (lambda t: (n.link(geo, 'Position', t, 'Vector'), t)[1])(n('TexNoise', **k)); big, grain, fine = T(Scale=.9, Detail=5.), T(Scale=95., Detail=4., Roughness=.75), T(Scale=420., Detail=2.)
    col = n.ramp(big, [(.3, '#6f3828'), (.55, '#87482f'), (.75, '#9a5c42')]); col = mix(n, n.ramp((at, 'Fac'), [(.45, 0), (.95, .75)]), col, '#5e2f22'); col = mix(n, n.ramp(grain, [(.5, 0), (.72, .7)]), col, '#4a2416'); col = mix(n, n.ramp(fine, [(.6, 0), (.75, .5)]), col, '#b0745a'); n.link(col, 0, b, 'Base Color')
    h = n.math('ADD', n.math('MULTIPLY', grain, .0035), n.math('MULTIPLY', fine, .0012)); bump = n('Bump', Strength=.9, Distance=1.); n.link(h, 0, bump, 'Height'); n.link(bump, 0, b, 'Normal'); haze(c, m, n, b, sun, c.opt('air', 190.)); return m

def basalt(c, sun):
    """Dark, fine-grained, pitted; rust dust lying on whatever faces up and caught in the hollows."""
    m, n, b = c.material('basalt', Roughness=.85, Specular_IOR_Level=c.opt('spec', .02)); geo = n('NewGeometry'); pos = n('TexCoord')
    T = lambda **k: (lambda t: (n.link(geo, 'Position', t, 'Vector'), t)[1])(n('TexNoise', **k)); big, mid, fine = T(Scale=3.5, Detail=6.), T(Scale=26., Detail=5., Roughness=.65), T(Scale=190., Detail=3.); v = n('TexVoronoi', Scale=44.); n.link(geo, 'Position', v, 'Vector')
    col = n.ramp(big, [(.3, '#2b2522'), (.6, '#4a3e38'), (.8, '#5f4f46')]); s = n('SeparateXYZ'); n.link(geo, 'Normal', s, 0); up = n.math('ADD', n.math('MULTIPLY', (s, 2), .9), n.math('MULTIPLY', n.math('SUBTRACT', mid, .5), 1.3)); dust = n.ramp(up, [(.45, 0), (1., .8)])
    col = mix(n, dust, col, '#6e3f2b'); pit = n.math('MULTIPLY', n.ramp((v, 0), [(0, 1), (.32, 0)]), n.ramp(big, [(.45, 0), (.6, 1)])); col = mix(n, n.math('MULTIPLY', pit, .6), col, '#120d0c'); n.link(col, 0, b, 'Base Color')
    n.link(n.math('ADD', .5, n.math('MULTIPLY', dust, .45)), 0, b, 'Roughness'); h = n.math('ADD', n.math('ADD', n.math('MULTIPLY', mid, .011), n.math('MULTIPLY', fine, .0022)), n.math('MULTIPLY', pit, -.006)); bump = n('Bump', Strength=.8, Distance=1.); n.link(h, 0, bump, 'Height'); n.link(bump, 0, b, 'Normal'); haze(c, m, n, b, sun, c.opt('air', 190.)); return m


# the large stones, by hand for each frame: across (-1 to 1 of the half frame), metres away, half-size, height as a part of it, how proud of the sand, yaw, seed, bedding
STONES = {
    'strip': [(.56, 5.6, .46, .62, .38, .5, 11, .1), (.38, 6.2, .19, .7, .35, 1.9, 12, 0), (.78, 7.2, .26, .6, .3, 2.4, 13, .06), (-.30, 6.8, .38, .55, .3, 3.6, 14, .1), (-.45, 7.4, .15, .7, .3, .2, 15, .08), (-.88, 5.5, .27, .6, .2, .9, 26, .06), (.08, 9.5, .33, .55, .3, .8, 17, .08), (-.62, 13, .5, .5, .3, 2.2, 18, .1), (.86, 14, .55, .55, .3, .3, 19, .1), (-.14, 24, .6, .6, .3, 1.4, 28, 0), (.44, 30, .8, .5, .3, 2.6, 21, 0)],
}

def ridge(c, a, j, base, amp, seed):
    """How high the crater's rim stands, in degrees, at bearings a."""
    q = np.stack([a / D2R * .11 + 5 * j + c.opt('ro', 0.), a * 0, a * 0], -1).astype(np.float32); return np.maximum(base + amp * (1.1 * vnoise(q, 1., seed) + .45 * vnoise(q, 2.7, seed + 1) + .16 * fbm(q, 8., seed + 2, 4)), .05)

def scene(c):
    if '@' in c.state: c.state, kv = c.state.split('@'); c.lit = c.state == 'lit'; c.opts = {**c.opts, **dict(x.split('=') for x in kv.split(':'))}        # lit@ev=1:h=2, to try several settings in one turn
    lens = c.opt('lens', c.pick(strip=42., wide=42., square=68.)); fl = lens / 36; h = c.opt('h', c.pick(strip=.82, wide=1., square=1.25)); hy = c.opt('hor', c.pick(strip=.475, wide=.47, square=.45))      # hor: the flat horizon's height in the frame, from the bottom
    sx = c.opt('sx', c.pick(strip=.655, wide=.66, square=.62)); saz = math.atan((sx - .5) / fl); rim = (c.opt('rim', 2.4), .5, 31); sel = (float(ridge(c, np.array([saz]), 0, *rim)[0]) + c.opt('up', .06)) * D2R; sun = np.array([math.sin(saz) * math.cos(sel), math.cos(saz) * math.cos(sel), math.sin(sel)])
    G = Ground(c); g0 = float(G.base(np.zeros(1), np.zeros(1))[0]); half = .5 / fl; st = STONES.get(c.shape, STONES['strip']); k = c.opt('near', c.pick(strip=1.62, wide=1.1, square=1.4)); placed = []
    for (u, y, r, ht, out, yaw, seed, lay) in st: y *= k; r *= c.opt('big', c.pick(strip=1.4, wide=1., square=1.)); G.stones.append((u * half * y, y, r, ht * r, yaw)); placed.append((u * half * y, y, r, ht, out, yaw, seed, lay))
    # sand, fitted to the lens: rows close where they show, down to the frame's foot
    w = c.w; low = hy / c.aspect / fl; g = h / low * .8; gs = []
    while g < 6000: gs.append(g); g += min(g * g / (h * w * fl) / c.opt('q', 3.2 if c.w > 1000 else 6.), .05 * g)
    Y = np.array(gs)[:, None]; X = np.linspace(-.56, .56, int(w * .8))[None] / fl * Y; Y = np.broadcast_to(Y, X.shape); Z, cr, _ = G(X, Y, True); print('COVER sand', X.shape, flush=True); mat = sand(c, sun); ob = c.surface('sand', np.stack([X, Y, Z - g0], -1), mat); ob.data.attributes.new('crest', 'FLOAT', 'POINT').data.foreach_set('value', cr.astype(np.float32).ravel())
    bas = basalt(c, sun); U, F = ico(7 if c.w > 1000 else 6)
    for (x, y, r, ht, out, yaw, seed, lay) in placed:
        P = rock(U, seed, (r, r * .72, r * ht * 1.6), lay=lay); g_ = np.random.default_rng(seed); P = turn(P, yaw, g_.uniform(-.22, .22), g_.uniform(-.2, .2)); z = float(G.base(np.array([x]), np.array([y]))[0]) - g0; P[:, 2] += z + r * ht * (out - .3); P[:, 0] += x; P[:, 1] += y; tris(c, 'stone', P, F, bas)
    # stones of every smaller size, in drifts and lags: more in the troughs, thick in some places and none in others
    rng = np.random.default_rng(c.opt('ps', c.pick(strip=5, wide=9, square=5))); N = int(c.opt('peb', 60000)); y = h / low * .85 * np.exp(rng.random(N) ** 1.15 * math.log(90 / (h / low * .85))); x = rng.uniform(-.55, .55, N) / fl * y; z, cr, h1 = G(x, y, True)
    clump = S(G.A, x, y, 17., .6, .15, .4) + .7 * S(G.B, x, y, 4.3, 1.4); keep = rng.random(N) < np.clip(sm((clump - c.opt('clump', -.1)) / 1.6) * (1.15 - h1) ** 2 + .015, 0, 1); r = .006 * (1 - rng.random(N) * (1 - (.006 / .13) ** 1.75)) ** (-1 / 1.75)
    near = np.maximum(y / 700, 0); keep &= r > near; x, y, z, r = x[keep], y[keep], z[keep] - g0, r[keep]; print('COVER pebbles', len(x), flush=True)
    kinds = {lv: (ico(lv), [rock(ico(lv)[0], 200 + s, (1, rng.uniform(.65, .95), rng.uniform(.5, .8)), planes=11, edge=18, rough=1.1) for s in range(24)]) for lv in (2, 3, 5)}; px = r / y * fl * c.w
    for lv, sel_ in ((2, px < 5), (3, (px >= 5) & (px < 22)), (5, px >= 22)):
        (_, F1), shapes = kinds[lv]; V, FF, o = [], [], 0
        for i in np.flatnonzero(sel_): P = turn(shapes[rng.integers(24)] * r[i], rng.uniform(0, 6.3), rng.uniform(-.4, .4), rng.uniform(-.4, .4)); V.append(P + np.float32([x[i], y[i], z[i] + r[i] * rng.uniform(-.25, .15)])); FF.append(F1 + o); o += len(P)
        if V: tris(c, f'pebbles{lv}', np.concatenate(V), np.concatenate(FF), bas)
    # the rim of the crater, kilometres off, in two layers, and only the camera sees it
    for j, (dist, base, amp, seed, dark) in enumerate(((5000., *rim, .5), (4000., .75, .35, 47, .28))):
        a = np.linspace(-1, 1, 3000) * math.atan(.6 / fl) * 1.05; e = ridge(c, a, j, base, amp, seed) * D2R
        top = np.stack([np.sin(a) * dist, np.cos(a) * dist, np.tan(e) * dist], -1); bot = top * [1, 1, 0] - [0, 0, 500]; m = bpy.data.materials.new('rim'); m.use_nodes = True; n = Nodes(m.node_tree); geo = n('NewGeometry'); d = n('VectorMath', operation='SCALE'); d.inputs['Scale'].default_value = -1; n.link(geo, 'Incoming', d, 0)
        col, _ = sky(n, (d, 0), sun, c); s = n('SeparateXYZ'); n.link(d, 0, s, 0); up = n.math('MULTIPLY', (s, 2), 1 / (base * D2R)); em = n('Emission'); n.link(mix(n, 1., col, '#d8b9a6', 'MULTIPLY'), 0, em, 'Color'); n.link(n.math('MULTIPLY', n.ramp(up, [(0, 1.), (1, .62)]), dark * c.opt('rimk', 1.)), 0, em, 'Strength'); n.link(em, 0, next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface')
        ob = c.surface('rim', np.stack([bot, top]), m); ob.visible_shadow = ob.visible_diffuse = ob.visible_glossy = False
    # sky, with the Sun's own disc for the camera: 0.35 degrees across, as it is from Mars
    t = c.world.node_tree; n = Nodes(t); bg = next(x for x in t.nodes if x.type == 'BACKGROUND'); tc = n('TexCoord'); nd = n('VectorMath', operation='NORMALIZE'); n.link(tc, 0, nd, 0); col, dot = sky(n, (nd, 0), sun, c); tot = col
    if c.lit:
        cr_ = n('VectorMath', operation='CROSS_PRODUCT'); n.link(nd, 0, cr_, 0); cr_.inputs[1].default_value = tuple(sun); ln = n('VectorMath', operation='LENGTH'); n.link(cr_, 0, ln, 0); R = .175 * D2R; mr = n('MapRange', interpolation_type='SMOOTHSTEP'); n.link(ln, 1, mr, 0); mr.inputs[1].default_value, mr.inputs[2].default_value, mr.inputs[3].default_value, mr.inputs[4].default_value = R * 1.06, R * .94, 0, 1
        f = n.math('MULTIPLY', n.math('MULTIPLY', mr, n.math('GREATER_THAN', (dot, 1), 0.)), n.math('MULTIPLY', (n('LightPath'), 0), c.opt('disc', 45.))); v = n('VectorMath', operation='SCALE'); v.inputs[0].default_value = (.93, .97, 1.); n.link(f, 0, v, 'Scale'); tot = n('VectorMath', operation='ADD'); n.link(col, 0, tot, 0); n.link(v, 0, tot, 1)
    boost = n('MixRGB', blend_type='MIX'); fill = n('VectorMath', operation='SCALE'); n.link(tot, 0, fill, 0); fill.inputs['Scale'].default_value = .5; n.link(n('LightPath'), 0, boost, 0); amb = n('VectorMath', operation='ADD'); n.link(fill, 0, amb, 0); amb.inputs[1].default_value = tuple(np.array([1., .7, .5]) * c.opt('fill', .17 if c.lit else .055)); n.link(amb, 0, boost, 1); n.link(tot, 0, boost, 2); n.link(boost, 0, bg, 'Color'); bg.inputs[1].default_value = 1.
    c.light('SUN', tuple(sun * 100), c.opt('sun', 8.), '#cfe0ff', angle=.35, lit_only=True)
    au = sun + [0, 0, c.opt('aul', .055)]; c.light('SUN', tuple(au * 100), c.opt('aur', 8.5), '#cbd9f6', angle=c.opt('aua', 10.), lit_only=True)          # most of the beam arrives as the glow round it, so shadows have soft edges
    f = np.array([0, c.opt('fy', st[0][1] * k), 0]); c.camera((0, 0, h), (0, 10, h), lens=lens, shift=(0, (.5 - hy) / c.aspect), fstop=c.opt('f', 5.6) / 1., focus=tuple(f), clip=.1)
    c.scene.cycles.diffuse_bounces = 3; c.finish.update(exposure=c.opt('ev', .6 if c.lit else .6), bloom=c.opt('bloom', .3), over=c.opt('over', 2.5), vignette=.3, sat=c.opt('sat', 1.08))
