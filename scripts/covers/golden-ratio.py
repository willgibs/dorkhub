"""Golden ratio: a sunflower's face against a low sun. Every floret stands 137.508 degrees round from the last; the two families of spirals are only what that packing does.
1 unit is the disc's radius, 6 cm. Florets open from the rim inwards, so the rim is oldest: curled stigmas, then dark tubes capped with pollen, then buds, then green."""
import math
import numpy as np
import bpy
from mathutils import Matrix, Vector
from kit import Nodes

K = .06; GA = math.radians(137.50776405)


def lin(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2


YEL, ORG, OCH, OLV, GRN, LIM, UMB, INK, POL, STG, MAR, TAN = [lin(h) for h in ('#f2bd10', '#e39c10', '#c0981c', '#857f2a', '#66702a', '#a8a83e', '#4a2010', '#1c0c08', '#f6b52a', '#c9741a', '#4e1c18', '#d8a24a')]


def sm(x):
    x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)


def mix(a, b, t): return a + (b - a) * np.asarray(t)[..., None]


class Parts:
    """Sheets of points gathered into one mesh, each point with its colour and how thin it is there."""
    def __init__(s): s.V, s.F, s.C, s.T, s.n = [], [], [], [], 0

    def sheet(s, P, col, thin=0., wrap=False):
        ny, nx = P.shape[:2]; i = np.arange(ny * nx).reshape(ny, nx) + s.n; j = np.concatenate([i, i[:, :1]], 1) if wrap else i
        s.F.append(np.stack([j[:-1, :-1], j[:-1, 1:], j[1:, 1:], j[1:, :-1]], -1).reshape(-1, 4)); s.V.append(P.reshape(-1, 3)); s.C.append(np.broadcast_to(col, (ny, nx, 3)).reshape(-1, 3)); s.T.append(np.broadcast_to(thin, (ny, nx)).reshape(-1)); s.n += ny * nx

    def tube(s, path, rad, col, nu=10, thin=0., cap=True):
        """A round tube down a path; its last ring closes."""
        path = np.asarray(path, float); n = len(path); T = np.gradient(path, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; ref = np.array([.31, .87, .13]); A = np.cross(T, ref); A /= np.linalg.norm(A, axis=1)[:, None]; B = np.cross(T, A)
        rad = np.broadcast_to(rad, n).copy(); a = np.linspace(0, 2 * np.pi, nu, endpoint=False)
        if cap: rad[-1] *= .05
        P = path[:, None] + rad[:, None, None] * (np.cos(a)[None, :, None] * A[:, None] + np.sin(a)[None, :, None] * B[:, None]); s.sheet(P, np.asarray(col)[:, None] if np.ndim(col) == 2 else col, thin, True)

    def grains(s, at, r, col, rng):
        """Pollen: small rough balls."""
        a = np.linspace(0, 2 * np.pi, 6, endpoint=False); ph = np.linspace(0, np.pi, 5); q = np.stack([np.sin(ph)[:, None] * np.cos(a), np.sin(ph)[:, None] * np.sin(a), np.cos(ph)[:, None] * np.ones(6)], -1)
        for p in at: s.sheet(p + q * r * rng.uniform(.7, 1.25), col * rng.uniform(.75, 1.2), 0., True)

    def mesh(s, name, mat):
        V, F = np.concatenate(s.V), np.concatenate(s.F); me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', (V * K).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(mat)
        me.attributes.new('col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', np.concatenate([np.concatenate(s.C), np.ones((len(V), 1))], 1).astype(np.float32).ravel()); me.attributes.new('thin', 'FLOAT', 'POINT').data.foreach_set('value', np.concatenate(s.T).astype(np.float32)); return me


# A floret, in units of the distance to its neighbours; z is up out of the disc, +x points away from the disc's middle
def bract(p, rng, g, h):
    """The papery scale that folds round the outside of every floret and ends in a dark point."""
    v = np.linspace(0, 1, 16)[:, None]; u = np.linspace(-1, 1, 13)[None]; half = 1.45 * (1 - np.clip((v - .3) / .7, 0, 1) ** 1.5 * .97) * (1 - .0 * v); a = u * half; r = .54 * (1 + .1 * v) * (1 - .5 * np.clip((v - .5) / .5, 0, 1) ** 1.4); w = rng.uniform(-.06, .06)
    P = np.stack([r * np.cos(a) + w * v ** 2, r * np.sin(a) + rng.uniform(-.06, .06) * v ** 2, h * (v - .12 * np.abs(u) ** 1.5 * v) + 0 * a - .2], -1); keel = np.exp(-(u / .12) ** 2) * .03; P[..., 0] += keel * (1 - v[..., 0:1])[:, 0:1]
    base, tip = mix(TAN * .55, GRN * .6, g), mix(MAR, GRN * .75, min(1., g * 1.2)); c = base + (tip - base) * sm((v - .45 + .12 * np.cos(u * 9)) / .4)[..., None]; p.sheet(P, c * (1 - .25 * np.cos(u * 22) ** 8 * (1 - v))[..., None], .6)


def bud(p, rng, g, h, seam):
    """A closed floret: five petals still joined, so the top is a five-pointed star of seams."""
    nv, nu = 26, 40; v = np.linspace(0, 1, nv)[:, None]; a = np.linspace(0, 2 * np.pi, nu, endpoint=False)[None]; r = .47 * (np.clip(1 - np.clip((v - .62) / .38, 0, 1) ** 2.2, 0, 1) ** .5) * (.78 + .22 * sm(v / .5)); f = np.abs(np.sin(2.5 * a)) ** .6
    top = sm((v - .35) / .5); r = r * (1 - seam * top * (1 - f)); ln = rng.normal(0, .05, 2); z = h * v + .035 * top * f * (v > .8); P = np.stack([r * np.cos(a) + ln[0] * v ** 2, r * np.sin(a) + ln[1] * v ** 2, z - .1 + 0 * a], -1)
    col = mix(mix(OCH, OLV, .2), LIM * .8, g); tip = mix(mix(YEL, OLV, .12), GRN * 1.25, g); c = col + (tip - col) * sm((v - .5) / .4)[..., None]; p.sheet(P, c * (.35 + .65 * f * top + .65 * (1 - top))[..., None], .35, True)


def corolla(p, rng, open_, age):
    """An open floret's yellow tube and its five pointed lobes, rolled back."""
    nv, nu = 14, 40; v = np.linspace(0, 1, nv)[:, None]; a = np.linspace(0, 2 * np.pi, nu, endpoint=False)[None]; r = .2 + .17 * sm(v / .7) + .012 * np.cos(5 * a); P = np.stack([r * np.cos(a), r * np.sin(a), .95 * v + 0 * a - .1], -1)
    p.sheet(P, mix(TAN * .6, YEL, sm(v / .8)) + 0 * a[..., None], .5, True); t0 = rng.uniform(0, 7)
    for k in range(5):
        L = rng.uniform(.42, .55); v = np.linspace(0, 1, 14)[:, None]; u = np.linspace(-1, 1, 9)[None]; w = .235 * (1 - v ** 1.7) + .004; curl = open_ * rng.uniform(.8, 1.25) * v * 1.9; rr = .37 + np.cumsum(np.sin(curl), 0) * L / 14; zz = .85 + np.cumsum(np.cos(curl), 0) * L / 14 - .04 * (u ** 2 - 1) * 0
        cup = .07 * (u ** 2) * (1 - v); q = np.stack([(rr - cup) + 0 * u, u * w, zz + .02 * u ** 2], -1); b = t0 + k * 2 * np.pi / 5 + rng.normal(0, .06); R = np.array([[math.cos(b), -math.sin(b), 0], [math.sin(b), math.cos(b), 0], [0, 0, 1]])
        c = mix(YEL, ORG, .25 + .5 * age * sm((v - .55) / .45)) * (1 - .28 * np.exp(-(u / .16) ** 2))[..., None]; p.sheet(q @ R.T, c, .85)


def anthers(p, rng, z0, z1, load, shrunk=0.):
    """Five dark anthers fused into a tube, pushed up through the petals, pollen heaped on the top."""
    n = 16; v = np.linspace(0, 1, n); ln = rng.normal(0, .1, 2); path = np.stack([ln[0] * v ** 1.6, ln[1] * v ** 1.6, z0 + (z1 - z0) * v], 1); nu = 30; a = np.linspace(0, 2 * np.pi, nu, endpoint=False)[None]
    r = (.155 - .035 * shrunk) * (1 - .3 * sm((v - .86) / .14))[:, None] * (1 - .16 * (1 - np.abs(np.sin(2.5 * a)) ** .7)); P = path[:, None] + np.stack([r * np.cos(a), r * np.sin(a), 0 * r + .05 * np.abs(np.sin(2.5 * a)) * (v[:, None] > .93)], -1); c = mix(UMB, INK, sm(v / .8 - .1))[:, None] * (.6 + .6 * np.abs(np.sin(2.5 * a)))[..., None]
    p.sheet(P, c, .1, True); top = path[-1]
    if load:
        q = rng.normal(0, 1, (int(90 * load), 3)); q /= np.linalg.norm(q, axis=1)[:, None]; q[:, 2] = np.abs(q[:, 2]) * 1.05 - .25; p.grains(top + q * (.115 * (1 + .55 * rng.random((len(q), 1)))), .038, POL, rng); b = np.linspace(0, np.pi, 7)[:, None]; aa = np.linspace(0, 2 * np.pi, 12, endpoint=False)[None]
        p.sheet(top + .115 * np.stack([np.sin(b) * np.cos(aa), np.sin(b) * np.sin(aa), np.cos(b) + 0 * aa], -1), POL * .7, 0., True)
    side = rng.random((int(30 + 30 * load), 2)); j = (side[:, 0] ** .6 * (n - 1)).astype(int); p.grains(path[j] + .16 * np.stack([np.cos(side[:, 1] * 6.28), np.sin(side[:, 1] * 6.28), 0 * side[:, 1]], 1), .02, POL, rng); return top


def stigmas(p, rng, top, amount):
    """The style splits in two and each arm curls back on itself, furred, with pollen caught in the fur."""
    st = np.linspace(0, 1, 6)[:, None]; e = top + np.array([0, 0, .26]); p.tube(top + (e - top) * st, .055, STG * .8, 8, .3, cap=False); b0 = rng.uniform(0, 3.14)
    for s_ in (0, 1):
        b = b0 + s_ * math.pi + rng.normal(0, .25); m = 26; tot = amount * rng.uniform(.85, 1.2); t = np.linspace(0, 1, m); ang = tot * t ** .8; L = rng.uniform(.95, 1.15); k = L / m; x = np.cumsum(np.sin(ang)) * k * (1 - .15 * t); z = np.cumsum(np.cos(ang)) * k * (1 - .15 * t); tw = rng.normal(0, .12)
        path = e + np.stack([x * math.cos(b) - tw * t ** 2 * math.sin(b), x * math.sin(b) + tw * t ** 2 * math.cos(b), z], 1); r = .066 * (1 - .55 * t ** 2.2); p.tube(path, r, mix(STG * 1.15, ORG * .8, t), 10, .5)
        n = 150; j = rng.integers(1, m - 1, n); q = rng.normal(0, 1, (n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]
        for i in range(0, n, 1):  # fur
            A = path[j[i]] + q[i] * r[j[i]] * .9; p.tube(np.stack([A, A + q[i] * .022, A + q[i] * .045]), np.array([.011, .009, .004]), STG * 1.5, 4, .8)
        n = int(rng.uniform(14, 46)); j = rng.integers(1, m, n); q = rng.normal(0, 1, (n, 3)); q /= np.linalg.norm(q, axis=1)[:, None]; p.grains(path[j] + q * (r[j] + .02)[:, None], .026, POL, rng)


def hairs(p, rng, n, r, h):
    """Short pale hairs on a bud's shoulders, there to catch the light from behind."""
    for a, v, k in zip(rng.uniform(0, 6.28, n), rng.uniform(.45, 1, n), rng.uniform(.7, 1.3, n)):
        q = r * math.sqrt(max(0, 1 - max(0, (v - .5) / .5) ** 2.2)); o = np.array([q * math.cos(a), q * math.sin(a), h * v - .08]); d = np.array([math.cos(a) * (1.1 - v), math.sin(a) * (1.1 - v), .5]) + rng.normal(0, .25, 3); d *= .16 * k / np.linalg.norm(d)
        p.tube(np.stack([o, o + d * .5, o + d + np.array([0, 0, .02])]), np.array([.011, .008, .003]), TAN * 1.1, 3, .7)


def floret(kind, rng, g):
    """kind: 0 a green bud, 1 a ripe bud, 2 shedding pollen, 3 stigmas out."""
    p = Parts()
    if kind == 0: bract(p, rng, g, rng.uniform(1.4, 1.65)); bud(p, rng, g, rng.uniform(.9, 1.05), .07); hairs(p, rng, 46, .42, .9)
    elif kind == 1: bract(p, rng, g, rng.uniform(1.6, 1.9)); bud(p, rng, g, rng.uniform(1.15, 1.45), .1); hairs(p, rng, 60, .44, 1.2)
    elif kind == 2: bract(p, rng, 0, 1.2); corolla(p, rng, 1., .2); anthers(p, rng, .5, rng.uniform(2.0, 2.4), 1.)
    else: bract(p, rng, 0, 1.3); corolla(p, rng, 1.35, .8); t = anthers(p, rng, .4, rng.uniform(1.25, 1.5), .0, 1.); stigmas(p, rng, t, rng.uniform(4.2, 5.6))
    return p


def ray(p, rng, L, W):
    """One ray petal: a long pleated blade, thin enough for the sun to come through."""
    nv, nu = 90, 60; v = np.linspace(0, 1, nv)[:, None]; u = np.linspace(-1, 1, nu)[None]; w = W * np.clip(v / .16, 0, 1) ** .55 * (1 - np.clip((v - .3) / .7, 0, 1) ** 2.6 * .985); ph = rng.uniform(0, 7, 5)
    pl = .035 * np.cos(u * 5.2 + ph[0] * .15) + .012 * np.cos(u * 17 + ph[1]) + .004 * np.cos(u * 46 + ph[2]); up = rng.uniform(.3, .95); a = up - rng.uniform(.5, 1.2) * v ** 1.3 + .1 * np.sin(v * 5 + ph[3]); x = np.cumsum(np.cos(a), 0) * L / nv; z = np.cumsum(np.sin(a), 0) * L / nv
    P = np.stack([x + 0 * u, u * w + .07 * L * np.sin(v * 2.2 + ph[4]) * v, z + pl * np.sqrt(w / W + .02) + .1 * W * u ** 2 * (1 - .6 * v) + .02 * np.sin(9 * v + 3 * u + ph[3]) * v], -1)
    c = mix(ORG * .9, YEL, sm(v / .35)) * (1 - .16 * np.cos(u * 23 + ph[1] + .3 * np.sin(v * 9)) ** 6 - .1 * np.cos(u * 57 + ph[2]) ** 4)[..., None]; p.sheet(P, c, 1.)


def tissue(c):
    m, n, b = c.material('sunflower', IOR=1.4, Roughness=.5); t = m.node_tree; col = n('Attribute', attribute_name='col'); thin = n('Attribute', attribute_name='thin'); oi = n('ObjectInfo'); geo = n('NewGeometry')
    mid = n('TexNoise', Scale=140 / K, Detail=4.0, Roughness=.6); fine = n('TexVoronoi', Scale=420 / K); big = n('TexNoise', Scale=6 / K, Detail=2.0)
    for x in (mid, fine, big): n.link(geo, 'Position', x, 'Vector')
    hs = n('HueSaturation'); n.link(col, 'Color', hs, 'Color'); n.link(n.math('MULTIPLY_ADD', (oi, 'Random'), .03, .485), 0, hs, 'Hue'); n.link(n.math('ADD', n.math('MULTIPLY_ADD', (oi, 'Random'), .3, .55), n.math('MULTIPLY', mid, .6)), 0, hs, 'Value'); n.link(hs, 0, b, 'Base Color')
    n.link(n.math('MULTIPLY_ADD', mid, .3, .36), 0, b, 'Roughness'); b.inputs['Specular IOR Level'].default_value = c.opt('spec', .35)
    b1 = n('Bump', Strength=.35, Distance=.0009 * K); n.link(mid, 0, b1, 'Height'); b2 = n('Bump', Strength=.25, Distance=.0003 * K); n.link(fine, 'Distance', b2, 'Height'); n.link(b1, 0, b2, 'Normal'); n.link(b2, 0, b, 'Normal')
    tr = n('BsdfTranslucent'); g = n('Gamma', Gamma=1.12); n.link(hs, 0, g, 'Color'); n.link(g, 0, tr, 'Color'); n.link(b2, 0, tr, 'Normal'); mx = n('MixShader'); n.link(n.math('MULTIPLY', (thin, 'Fac'), c.opt('trans', .75)), 0, mx, 0); t.links.new(b.outputs[0], mx.inputs[1]); t.links.new(tr.outputs[0], mx.inputs[2])
    n.link(mx, 0, next(x for x in t.nodes if x.type == 'OUTPUT_MATERIAL'), 'Surface'); return m


def disc(c):
    """Where every floret stands: the n-th is n golden angles round, and as far out as the ones before it need room. Buds in the middle are smaller."""
    N = c.opt('N', 1500); n = np.arange(N) + .5; size = .5 + .5 * sm(n / N / .55); area = size ** 2; r = np.sqrt(np.cumsum(area) / area.sum()); space = size * math.sqrt(math.pi * 2 / math.sqrt(3) / area.sum()); th = n * GA
    return n / N, r, th, space


def dome(r, c): return .1 * (1 - r ** 2) - c.dip * np.exp(-(r / .2) ** 2)


def spirals(r, th):
    """Counts the spirals the way a botanist does: for florets near a radius, the index steps to the nearest neighbours either side."""
    P = np.stack([r * np.cos(th), r * np.sin(th)], 1); out = {}
    for lo, hi in ((.35, .45), (.55, .65), (.75, .85), (.9, .97)):
        c = {}
        for i in np.where((r > lo) & (r < hi))[0]:
            d = np.hypot(*(P - P[i]).T); d[i] = 9
            for j in np.argsort(d)[:6]: c[abs(int(j) - int(i))] = c.get(abs(int(j) - int(i)), 0) + 1
        out[lo] = sorted(c, key=c.get, reverse=True)[:3]
    return out


def scene(c):
    if '@' in c.state:  # several tries in one turn at the card: --state lit@el=20+w=1,lit@el=30
        a, b = c.state.split('@'); c.lit = a == 'lit'; c.opts = {**c.opts, **dict(kv.split('=') for kv in b.split('+') if '=' in kv)}
    rng = np.random.default_rng(c.opt('seed', 4)); c.dip = c.opt('dip', .05); mat = tissue(c); age, r, th, sp = disc(c); print('COVER spirals', spirals(r, th))
    nk = 7; kinds = {}; gs = np.linspace(1, 0, 6)
    for i, g in enumerate(gs): kinds[(0, i)] = [floret(0, rng, g).mesh('f', mat) for _ in range(4)]; kinds[(1, i)] = [floret(1, rng, g).mesh('f', mat) for _ in range(4)]
    for k in (2, 3): kinds[(k, 0)] = [floret(k, rng, 0).mesh('f', mat) for _ in range(c.opt('var', 14))]
    e0, e1, e2 = c.opt('e0', .3), c.opt('e1', .56), c.opt('e2', .79); at = {}
    for i in range(len(r)):
        x = r[i] + rng.normal(0, .009); k = 0 if x < e0 else 1 if x < e1 else 2 if x < e2 else 3; g = 1 - sm((x - .12) / (e1 - .12)); j = int(round((1 - float(g)) * 5)) if k < 2 else 0; m = kinds[(k, j)][rng.integers(len(kinds[(k, j)]))]
        d = .004; s = (dome(r[i] + d, c) - dome(r[i] - d, c)) / (2 * d); er = Vector((math.cos(th[i]), math.sin(th[i]), 0)); up = Vector((0, 0, 1)) - er * float(s) * .8 + er * (.28 * r[i] ** 2 * c.opt('splay', 1.)); up = (up + Vector(rng.normal(0, .045, 3))).normalized()
        X = (er - up * er.dot(up)).normalized(); X = (Matrix.Rotation(rng.normal(0, .15), 3, up) @ X); Y = up.cross(X); at.setdefault(m, []).append((np.array(er * float(r[i])) + np.array([0, 0, float(dome(r[i], c))]) + np.append(rng.normal(0, .035, 2) * sp[i], 0), np.array(X), np.array(Y), sp[i] * rng.uniform(.93, 1.07)))
    for me, Q in at.items():
        V = np.concatenate([[o * K + (a * x + b * y) * k / 2 for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for o, x, y, k in Q]); n = len(Q); q = bpy.data.meshes.new('places'); q.vertices.add(4 * n); q.vertices.foreach_set('co', V.astype(np.float32).ravel()); q.loops.add(4 * n); q.loops.foreach_set('vertex_index', np.arange(4 * n, dtype=np.int32))
        q.polygons.add(n); q.polygons.foreach_set('loop_start', np.arange(0, 4 * n, 4, dtype=np.int32)); q.update(calc_edges=True); a = c.add(bpy.data.objects.new('places', q)); b = c.add(bpy.data.objects.new('floret', me)); b.parent = a; a.instance_type = 'FACES'; a.use_instance_faces_scale = True; a.show_instancer_for_render = False
    R, A = np.meshgrid(np.linspace(0, 1.03, 60), np.linspace(0, 2 * np.pi, 160, endpoint=False), indexing='ij'); p = Parts(); p.sheet(np.stack([R * np.cos(A), R * np.sin(A), dome(R, c) - .012], -1), OLV * .35, 0., True); c.add(bpy.data.objects.new('disc', p.mesh('disc', mat)))
    for i in range(c.opt('rays', 34)):
        p = Parts(); L = rng.uniform(.95, 1.3); ray(p, rng, L, rng.uniform(.15, .21)); ob = c.add(bpy.data.objects.new('ray', p.mesh('ray', mat))); a = i * GA + rng.normal(0, .05); q = 1.01 + .02 * (i % 2); ob.location = Vector((q * math.cos(a), q * math.sin(a), -.03 - .03 * (i % 3))) * K; ob.rotation_euler = (rng.normal(0, .25), 0, a + rng.normal(0, .08))
    el = math.radians(c.opt('el', 50.)); w = c.opt('w', c.pick(square=1.35, wide=2.05)); lens = 100.; D = w * lens / 36; sp_ = math.radians(c.opt('spin', 0.)); at_ = Vector((c.opt('ax', c.pick(square=-.42, wide=-.42)), c.opt('ay', c.pick(square=.27, wide=.12)), .05)); cam = at_ + Vector((0, -math.cos(el), math.sin(el))) * D; foc = Vector((c.opt('fx', -.45), c.opt('fy', -.12), .13))
    c.camera(cam * K, at_ * K, lens=lens, fstop=c.opt('f', 11.), focus=foc * K, roll=c.opt('roll', -13.))
    la, le = math.radians(c.opt('la', 40.)), math.radians(c.opt('le', 15.)); d = Vector((math.sin(la) * math.cos(le), math.cos(la) * math.cos(le), math.sin(le)))
    pool = Vector((c.opt('px', c.pick(square=.02, wide=.12)), c.opt('py', c.pick(square=.12, wide=.05)), .08))
    c.light('SPOT', (pool + d * 14) * K, c.opt('sun', 27.) * 4 * math.pi * (14 * K) ** 2, c.opt('warm', '#ffe0ae'), at=pool * K, size=.3 * K, angle=c.opt('cone', 9.), blend=1., lit_only=True)
    c.light('AREA', Vector((-3, -5, 6)) * K, (c.opt('fill', .22) if c.lit else c.opt('dk', .65)), '#e0a878' if c.lit else '#b9a894', size=4 * K)
    c.scene.cycles.adaptive_threshold = .02
    c.finish.update(exposure=c.opt('ev', .35) if c.lit else c.opt('evd', 0.), bloom=.05, vignette=.35, sat=c.opt('sat', 1.1))
