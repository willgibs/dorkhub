"""Fractals: the summit of a romanesco, lit low from one side. One rule makes it all: buds set out by the golden angle on a cone, each bud a smaller copy of the
whole, until a bud is too young to have buds of its own and is a plain bead. 1 unit is 5 cm of head."""
import math
import numpy as np
import bpy
from mathutils import Matrix, Vector
from kit import Nodes

K = .05; GA = math.radians(137.50776405)


def profile(a0, a1, n=400):
    """The side of a cone of slant 1, tip at the origin: half-angle a0 at the tip easing to a1 at its foot."""
    t = np.linspace(0, 1, n); a = np.radians(a0 + (a1 - a0) * t); d = 1 / (n - 1)
    r = np.concatenate([[0], np.cumsum((np.sin(a[1:]) + np.sin(a[:-1])) / 2) * d]); z = -np.concatenate([[0], np.cumsum((np.cos(a[1:]) + np.cos(a[:-1])) / 2) * d]); return t, r, z, a


class Head:
    def __init__(s, c, rng, view):
        s.c, s.rng, s.view = c, rng, view; s.main = profile(c.opt('a0', 40.), c.opt('a1', 33.)); s.P = profile(c.opt('b0', 36.), c.opt('b1', 30.)); s.k = c.opt('k', .178); s.pr = c.opt('prim', .0024); s.bead = c.opt('bead', .0135); s.big = c.opt('big', .046)
        s.pack = c.opt('pack', .92); s.sink = c.opt('sink', .3); s.sit = c.opt('sit', .74); s.up = c.opt('up', .25); s.up0 = c.opt('up0', .55); s.fat = c.opt('fat', 1.42); s.jit = c.opt('jit', .45); s.foot = c.opt('foot', 1.04)

    def buds(s, S, hand):
        """Buds from the tip outwards on a cone of slant S: (slant, turn, radius). Size grows with distance from the tip, as it does with age."""
        t, r, z, a = s.main if S > 1 else s.P; rng = s.rng; x = s.pr * 1.7; i = 0; out = []; wob = rng.uniform(0, 7, 2); amp = .07 * s.jit
        end = S * (.985 if S > 1 else s.c.opt('foot_', .88))
        while x < end:
            th = i * GA * hand; rho = math.hypot(s.k * x, .8 * s.pr) * (1 + amp * math.sin(th + wob[0]) + .5 * amp * math.sin(2 * th + wob[1])) * (1 + rng.normal(0, .045) * s.jit); out.append((x, th, rho))
            x += s.pack * 2 * math.sqrt(3) * ((s.k * x) ** 2 + .64 * s.pr ** 2) / (2 * math.pi * S * np.interp(x / S, t, r)); i += 1
        return out

    def slant(s, rho): return rho * s.foot / s.P[1][-1]

    def frame(s, S, x, th, rho, up=None):
        """Where a bud's tip stands on its parent, and which way it points."""
        t, r, z, a = s.main if S > 1 else s.P; al = np.interp(x / S, t, a); R, Z = S * np.interp(x / S, t, r), S * np.interp(x / S, t, z); e = Vector((math.cos(th), math.sin(th), 0))
        d = (e * math.cos(al) + Vector((0, 0, math.sin(al)))).normalized(); up = s.up if up is None else up; d = (d * (1 - up) + Vector((0, 0, up)) + Vector(s.rng.normal(0, (.055 if rho > s.bead else .035) * s.jit, 3))).normalized()
        h = -s.slant(rho) * s.P[2][-1] if rho >= s.bead else rho * 1.0; o = e * R + Vector((0, 0, Z)) + Vector(s.rng.normal(0, .05 * s.jit, 3)) * rho + d * (h - (s.sink if rho >= s.bead else s.sit) * rho)
        return o, d

    def bead_mesh(s, o, d, rho, nv, nu):
        """The youngest bud: an egg with a hint of a point, never quite round."""
        ph = np.linspace(0, 2.25, nv); th = np.linspace(0, 2 * np.pi, nu, endpoint=False); q = np.stack([np.sin(ph)[:, None] * np.cos(th), np.sin(ph)[:, None] * np.sin(th), np.cos(ph)[:, None] * np.ones(nu)], -1)
        w = 1 + s.jit * sum(s.rng.uniform(.01, .035) * np.sin(q @ s.rng.normal(0, f, 3) + s.rng.uniform(0, 7)) for f in (1.5, 2.5, 4)); q = q * w[..., None] * rho * s.fat
        q[..., 2] = q[..., 2] * 1.02 + rho * .16 * np.exp(-(ph[:, None] / .45) ** 2); M = np.array(Vector(d).to_track_quat('Z', 'Y').to_matrix()); return q @ M.T + np.array(o) - np.array(d) * rho * 1.0

    def core(s, S, nv=26, nu=40):
        t, r, z, a = s.main if S > 1 else s.P; x = np.linspace(min(.5, 2.2 * s.pr / S), 1.0, nv); th = np.linspace(0, 2 * np.pi, nu, endpoint=False); i = s.k * x * S * (.6 if S > 1 else .34) + .5 * s.pr
        return np.stack([np.outer(S * np.interp(x, t, r) - i, np.cos(th)), np.outer(S * np.interp(x, t, r) - i, np.sin(th)), np.repeat((S * np.interp(x, t, z) - i)[:, None], nu, 1)], -1)

    def flat(s, rho):
        """A whole small cone as one mesh, its tip at the origin: every bud on it is a bead."""
        S = s.slant(rho); hand = s.rng.choice([-1, 1]); parts = [(s.core(S), 0., None)]; parts.append((s.bead_mesh((0, 0, s.pr * .5), (0, 0, 1), s.pr * 1.15, 9, 14), 1., s.rng.random()))
        for x, th, r in s.buds(S, hand):
            o, d = s.frame(S, x, th, min(r, s.bead * .999)); m = r > .003; parts.append((s.bead_mesh(o, d, r, 14 if m else 9, 22 if m else 14), 1., .6 * s.rng.random() + .8 * max(0., 1 - r / .0065)))
        m = .5 + .5 * float(np.clip((rho / s.bead - 1) / 1.1, 0, 1)); h = -S * s.P[2][-1] - s.sink * rho; ce = np.array([0, 0, -h - s.sit * rho])  # a bud that has only just begun to divide is still nearly plain: its own buds are low swellings on it
        def plain(p): u = p - ce; R = np.linalg.norm(u, axis=-1, keepdims=True); return ce + u / R * (s.fat * rho * (1 - m) + R * m)
        parts = [(ce + (plain(parts[0][0]) - ce) * .84, 0., None)] + [(plain(p), k, v) for p, k, v in parts[1:]]; ld = s.rng.normal(0, .1 * s.jit, 2); return s.weld([(p + np.stack([ld[0] * p[..., 2] ** 2, ld[1] * p[..., 2] ** 2, 0 * p[..., 2]], -1) / S, k, v) for p, k, v in parts])

    def weld(s, parts):
        V, F, H, R, o = [], [], [], [], 0
        for p, k, v in parts:
            ny, nx = p.shape[:2]; i = np.arange(ny * nx).reshape(ny, nx) + o; j = np.concatenate([i, i[:, :1]], 1); F.append(np.stack([j[:-1, :-1], j[1:, :-1], j[1:, 1:], j[:-1, 1:]], -1).reshape(-1, 4)); V.append(p.reshape(-1, 3))
            H.append(np.repeat(np.linspace(1, 0, ny) if k else np.full(ny, -1.), nx)); R.append(np.full(ny * nx, .5 if v is None else v)); o += ny * nx
        return np.concatenate(V), np.concatenate(F), np.concatenate(H), np.concatenate(R)

    def mesh(s, name, W, mat):
        V, F, H, R = W; me = bpy.data.meshes.new(name); me.vertices.add(len(V)); me.vertices.foreach_set('co', (V * K).astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32))
        me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth(); me.materials.append(mat)
        for k, a in (('h', H), ('v', R)): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', a.astype(np.float32))
        return me

    def build(s, S0, mat):
        n = int(math.log(s.big / s.bead) / math.log(1.13)) + 2; s.size = [s.bead * 1.13 ** i for i in range(n)]; s.kinds = [[s.mesh(f'k{i}.{j}', s.flat(r), mat) for j in range(4)] for i, r in enumerate(s.size)]
        s.beads = [s.mesh(f'b{j}', s.weld([(s.bead_mesh((0, 0, 0), (0, 0, 1), s.bead, 18, 28), 1., s.rng.random())]), mat) for j in range(8)]; s.n = [0] * 5; s.tips = []
        s.at, s.at_k = {}, {}; s.R0 = s.view; s.grow(s.R0, S0, 0, mat)
        for me, Q in s.at.items():  # one square per bud, carrying its place, its lean and its size
            M = np.array(Q); k = M[:, 0, 3:] * 0 + np.array(s.at_k[me])[:, None]; o = M[:, :3, 3] * K; x, y = M[:, :3, 0] * k / 2, M[:, :3, 1] * k / 2; V = np.stack([o - x - y, o + x - y, o + x + y, o - x + y], 1).reshape(-1, 3)
            q = bpy.data.meshes.new('places'); n = len(Q); q.vertices.add(4 * n); q.vertices.foreach_set('co', V.astype(np.float32).ravel()); q.loops.add(4 * n); q.loops.foreach_set('vertex_index', np.arange(4 * n, dtype=np.int32)); q.polygons.add(n); q.polygons.foreach_set('loop_start', np.arange(0, 4 * n, 4, dtype=np.int32)); q.update(calc_edges=True)
            a = s.c.add(bpy.data.objects.new('places', q)); b = s.c.add(bpy.data.objects.new('bud', me)); b.parent = a; a.instance_type = 'FACES'; a.use_instance_faces_scale = True; a.instance_faces_scale = 1; a.show_instancer_for_render = a.show_instancer_for_viewport = False

    def grow(s, M, S, lev, mat):
        """The rule: a cone, and on it every bud is this again, smaller."""
        m = s.mesh('core', s.weld([(s.core(S, 60, 90), 0., None)]), mat); ob = s.c.add(bpy.data.objects.new('core', m)); ob.matrix_world = Matrix.Diagonal((1, 1, 1, 1)) @ s.scaled(M); ld = s.rng.normal(0, .05 * s.jit, 2)
        s.put(s.beads[0], M @ Matrix.Translation((0, 0, s.pr * .5)), s.pr * 1.15 / s.bead)
        for x, th, r in s.buds(S, s.rng.choice([-1, 1]) if lev else 1):
            o, d = s.frame(S, x, th, r, s.up0 if lev == 0 else None); L = M @ Matrix.Translation(o) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(s.rng.uniform(0, 6.28), 4, 'Z'); s.n[lev] += 1
            if lev == 0: s.tips.append((np.array((M @ Matrix.Translation(o)).translation), r, th))
            if r < s.bead: s.put(s.beads[s.rng.integers(8)], L, r / s.bead)
            elif r < s.big: i = min(len(s.size) - 1, int(round(math.log(r / s.bead) / math.log(1.13)))); s.put(s.kinds[i][s.rng.integers(4)], L, r / s.size[i])
            else: s.grow(L, s.slant(r), lev + 1, mat)

    def scaled(s, M):
        N = M.copy(); N.translation = M.translation * K; return N

    def put(s, me, M, k):
        s.at.setdefault(me, []).append(np.array(M)); s.at_k.setdefault(me, []).append(k)


def flesh(c):
    m, n, b = c.material('romanesco', IOR=1.4); b.subsurface_method = 'RANDOM_WALK'; b.inputs['Subsurface Weight'].default_value = 1; b.inputs['Subsurface Radius'].default_value = (.75, 1., .22); b.inputs['Subsurface Scale'].default_value = c.opt('sss', .006) * K
    geo = n('NewGeometry'); h = n('Attribute', attribute_name='h'); v = n('Attribute', attribute_name='v'); oi = n('ObjectInfo')
    big = n('TexNoise', Scale=5 / K, Detail=3.0); mid = n('TexNoise', Scale=60 / K, Detail=5.0, Roughness=.6); fine = n('TexNoise', Scale=420 / K, Detail=3.0); cell = n('TexVoronoi', Scale=520 / K)
    for t in (big, mid, fine, cell): n.link(geo, 'Position', t, 'Vector')
    e = n.math('ADD', (h, 'Fac'), n.math('MULTIPLY', n.math('SUBTRACT', mid, .5), .35)); col = n.ramp(e, [(0., '#141f06'), (.12, c.opt('c0', '#41690f')), (.42, c.opt('c1', '#86ad2a')), (.8, c.opt('c2', '#a9c840')), (1., c.opt('c3', '#cbdd78'))])
    vary = n('HueSaturation'); n.link(col, 0, vary, 'Color'); n.link(n.math('MULTIPLY_ADD', (oi, 'Random'), .035, .482), 0, vary, 'Hue'); n.link(n.math('ADD', n.math('MULTIPLY_ADD', (v, 'Fac'), .22, .72), n.math('ADD', n.math('MULTIPLY', big, .35), n.math('MULTIPLY', n.math('SUBTRACT', fine, .5), .5))), 0, vary, 'Value')
    spot = n('TexNoise', Scale=22 / K, Detail=6.0, Roughness=.7); n.link(geo, 'Position', spot, 'Vector'); br = n.ramp(spot, [(.585, 0.), (.68, 1.)]); mix = n('MixRGB', Color2='#7d5a24'); n.link(n.math('MULTIPLY', br, c.opt('blem', .55)), 0, mix, 0); n.link(vary, 0, mix, 1)
    dust = n('LayerWeight', Blend=.35); dm = n('MixRGB', Color2='#d3e0a0'); n.link(n.math('MULTIPLY', n.math('MULTIPLY', (dust, 'Facing'), n.ramp(big, [(.35, .2), (.65, 1.)])), n.math('MULTIPLY', n.math('MULTIPLY', mid, (h, 'Fac'), clamp=True), c.opt('dust', .8)), clamp=True), 0, dm, 0); n.link(mix, 0, dm, 1); n.link(dm, 0, b, 'Base Color')
    n.link(n.math('MULTIPLY_ADD', mid, .35, c.opt('rough', .3)), 0, b, 'Roughness'); b.inputs['Specular IOR Level'].default_value = c.opt('spec', .42)
    b1 = n('Bump', Strength=.35, Distance=.0035 * K); n.link(mid, 0, b1, 'Height'); b2 = n('Bump', Strength=.3, Distance=.0009 * K); n.link(cell, 'Distance', b2, 'Height'); n.link(b1, 0, b2, 'Normal'); n.link(b2, 0, b, 'Normal'); return m


def water(c, H, rng, cam, foc, w):
    """A few beads of water, each sitting on a plain bud near the point of focus that the camera can see."""
    m, n, b = c.material('water'); b.inputs['Roughness'].default_value = .01; b.inputs['IOR'].default_value = 1.333; b.inputs['Transmission Weight'].default_value = 1
    M = np.array([q for me in H.beads for q in H.at.get(me, [])]); r = np.array([k for me in H.beads for k in H.at_k.get(me, [])]) * H.bead; O = M[:, :3, 3] - M[:, :3, 2] * r[:, None]; R = r * H.fat  # every plain bud as a ball
    M2 = [(q[:3, 3] - q[:3, 2] * k * H.size[i] * .9, k * H.size[i] * .9) for i, ms in enumerate(H.kinds) for me in ms for q, k in zip(H.at.get(me, []), H.at_k.get(me, []))]; Oa = np.concatenate([O, [x[0] for x in M2]]); Ra = np.concatenate([R, [x[1] for x in M2]])
    a = np.linspace(0, 2 * np.pi, 48, endpoint=False); ph = np.linspace(0, np.pi, 26); d0 = (foc - cam) / np.linalg.norm(foc - cam); made = 0
    for i in rng.permutation(np.where((np.abs((O - foc) @ d0) < .13 * w) & (np.linalg.norm(O - foc, axis=1) < .42 * w) & (r > .0055))[0]):
        if made >= c.opt('drops', 12): break
        n_ = (cam - O[i]) / np.linalg.norm(cam - O[i]) + np.array([-.35, 0, .55]) + rng.normal(0, .3, 3); n_ /= np.linalg.norm(n_); p = O[i] + n_ * R[i]; v = p - cam; L = np.linalg.norm(v); v /= L; t = (Oa - cam) @ v; hide = (np.linalg.norm(Oa - cam - t[:, None] * v, axis=1) < Ra) & (t < L - .001); hide[i] = False
        if hide.any(): continue
        q = r[i] * rng.uniform(.4, .95); wob = 1 + .05 * np.cos(2 * a + rng.uniform(0, 7)) + .03 * np.cos(3 * a + rng.uniform(0, 7)); B = np.array(Vector(n_).to_track_quat('Z', 'Y').to_matrix())
        P = np.stack([np.sin(ph)[:, None] * np.cos(a) * wob, np.sin(ph)[:, None] * np.sin(a) * wob, np.cos(ph)[:, None] * np.ones(48) * .78], -1) * q; ob = c.surface('drop', (P @ B.T + p + n_ * q * .12) * K, m, wrap=True); ob.visible_shadow = False; made += 1
    print('COVER drops', made)


def scene(c):
    if '@' in c.state:  # several tries in one turn at the card: --state lit@el=20+w=1,lit@el=30
        a, b = c.state.split('@'); c.lit = a == 'lit'; c.opts = {**c.opts, **dict(kv.split('=') for kv in b.split('+') if '=' in kv)}
    rng = np.random.default_rng(c.opt('seed', 3)); mat = flesh(c); az, el = math.radians(c.opt('az', 0.)), math.radians(c.opt('el', 29.)); w = c.opt('w', c.pick(square=.72, wide=1.3)); lens = c.opt('lens', 100.); D = w * lens / 36
    at = Vector((c.opt('ax', c.pick(square=-.1, wide=-.25)), 0, c.opt('az_', c.pick(square=-.2, wide=-.225)))); back = Vector((0, -math.cos(el), math.sin(el))); cam = at + back * D; foc = Vector((c.opt('fx', 0.), c.opt('fy', -.13), c.opt('fz', -.13)))
    import time; t0 = time.time(); H = Head(c, rng, Matrix.Rotation(az, 4, 'Z') @ Matrix.Rotation(math.radians(c.opt('tip', 0.)), 4, 'Y')); H.build(c.opt('S', 1.7), mat); print('COVER buds', H.n, f'{time.time() - t0:.1f} s')
    if c.opt('bud', 0.):  # one bud on the near flank instead of the summit
        t = min(H.tips, key=lambda t: abs(t[1] - c.opt('bud', 0.)) * 4 + abs(math.atan2(t[0][0], -t[0][1]) - math.radians(c.opt('side', 0.)))); foc = Vector(t[0]); at = foc + Vector((c.opt('ax', 0.), 0, c.opt('az_', 0.))); cam = at + back * D; print('COVER bud', t)
    c.camera(cam * K, at * K, lens=lens, fstop=c.opt('f', c.pick(square=20., wide=20.)), focus=foc * K)
    la, le = math.radians(c.opt('la', -88.)), math.radians(c.opt('le', 22.)); d = Vector((math.sin(la) * math.cos(le), math.cos(la) * math.cos(le), math.sin(le)))
    c.light('SPOT', (foc + d * 9) * K, c.opt('key', 32.), '#fff3dc', at=(foc + Vector((0, 0, c.opt('kz', -.1)))) * K, size=.22 * K, angle=c.opt('cone', 26.), blend=.7, lit_only=True)
    c.light('AREA', (foc + Vector((4.5, 4, 1.5))) * K, c.opt('rim', .6), '#a8c9a0', at=foc * K, size=2.5 * K)
    if not c.lit: c.light('AREA', (foc + Vector((.3, -.75, .55))) * K, c.opt('moon', .0036), '#a9c7b4', at=(foc + Vector((0, -.1, -.15))) * K, size=.2 * K)
    c.light('AREA', (foc + Vector((.6, -1.4, 2.6))) * K, c.opt('fill', .018) * (1 if c.lit else .12), '#a9c7b4', at=(foc + Vector((0, -.4, -.3))) * K, size=.5 * K)
    water(c, H, rng, np.array(cam), np.array(foc), w)
    c.scene.cycles.adaptive_threshold = .02  # the lens blur and the denoiser hide the rest
    c.finish.update(exposure=c.opt('ev', 0.) if c.lit else c.opt('evd', 0.), bloom=.04, vignette=.35, sat=c.opt('sat', 1.08))
