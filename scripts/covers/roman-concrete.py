"""Roman concrete: inside the Pantheon, looking up from the floor as one shaft of sun comes through the oculus and lands on the coffers. Metres; the dome's centre is the origin, the floor 21.65 below."""
import functools, math, os
import numpy as np
import bpy
from mathutils import Matrix
from kit import rgb, Nodes, blur, image

R, RO, D2R = 21.65, 4.4, math.pi / 180                     # 43.3 m across; the oculus 30 Roman feet
sm = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1))
STEP = 2 * math.pi / 28; M0 = .6                           # 28 to a ring, five rings; squares on a sphere, so each ring starts a fixed step up a Mercator scale: height = R tanh(2 pi m / 28)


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


def dome(c, mat):
    """The inner skin as one sheet: how far each point is let into the concrete, coffer by coffer, in metres."""
    q = c.opt('q', 1. if c.w * c.h > 1.5e6 else .6); nu, nv = int(116 * q), int(116 * q); lam = np.arange(28 * nu + 1) / nu * STEP
    top = math.atanh(math.sin(math.acos(RO / R))) / STEP; m = np.concatenate([np.linspace(0, M0, int(60 * q), endpoint=False), M0 + np.arange(5 * nv) / nv, np.linspace(M0 + 5, top, int(330 * q))]); psi = m * STEP
    phi = np.arcsin(np.tanh(psi)); L, F = np.meshgrid(lam.astype(np.float32), phi.astype(np.float32)); _, MM = np.meshgrid(lam, m); MM = MM.astype(np.float32); U = np.stack([np.cos(F) * np.sin(L), np.cos(F) * np.cos(L), np.sin(F)], -1); P = U * R
    ring = np.floor(MM - M0).astype(int); inside = (ring >= 0) & (ring < 5); u = ((L / STEP) % 1 - .5) * STEP * np.cos(F) * R; v = np.zeros_like(u); half = np.ones_like(u); dep = np.zeros_like(u); deep = np.zeros_like(u)
    chip = .016 * fbm(P, 2.6, 3, 3) + .05 * np.clip(fbm(P, 1.3, 7, 3) - .33, 0, 1)                   # arrises worn, here and there knocked off
    for r in range(5):
        a, b = (np.arcsin(np.tanh((M0 + r + k) * STEP)) for k in (0, 1)); mid = (a + b) / 2; pw = STEP * math.cos(mid) * R; ph = (b - a) * R; w = pw * c.opt('open', .77); hh = ph * c.opt('open', .77) * 1.02; s = ring == r; vv = (F - mid) * R
        n = 4 if r < 4 else 3; each = .062 * w * c.opt('deep', .6); look = math.atan2(R + R * math.sin(mid), R * math.cos(mid)) - mid; shift = each * math.tan(look)      # how far a step seems to slide when it's seen from the floor
        d = np.zeros_like(u)
        for i in range(n):
            ins = i * .092 * w; sx = np.minimum(w / 2 - ins - u, u + w / 2 - ins); sy = np.minimum(hh / 2 - ins + shift * i - vv, vv + hh / 2 - ins - shift * i); e = np.minimum(sx, sy) + chip * (1.3 if i == 0 else .8); d += each * (1 if i < n - 1 else .8) * sm(e / .05 + .5)
        dep = np.where(s, d, dep); deep = np.where(s, d / (each * n), deep)
    big = .05 * fbm(P, .22, 11, 3) + .012 * fbm(P, 1.7, 15, 3) + .004 * fbm(P, 8., 19, 2)            # nothing cast by hand is a true sphere
    lift = .03 * np.sin(MM * 9.) * sm((MM - 5.75) / .1) * .25; Q = U * (R + dep + big + lift)[..., None]; ob = c.surface('dome', Q, mat)
    for name, arr in (('deep', deep), ('lam', L), ('phi', F)): ob.data.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', arr.astype(np.float32).ravel())
    print('COVER dome', Q.shape, flush=True); return ob

def lathe(c, name, prof, mat, n=720):
    a = np.linspace(0, 2 * np.pi, n + 1); prof = np.array(prof, float); return c.surface(name, np.stack([prof[:, :1] * np.sin(a)[None], prof[:, :1] * np.cos(a)[None], np.broadcast_to(prof[:, 1:], (len(prof), n + 1))], -1), mat)

def attic(c, mat):
    """The storey under the dome, hardly seen: blind windows and square panels by turns, each in its frame."""
    lam = np.linspace(0, 2 * np.pi, 28 * 60 + 1); z = np.linspace(-1.4, -9., 260); L, Z = np.meshgrid(lam, z); k = np.floor(L / STEP).astype(int) % 2; u = np.abs(((L / STEP) % 1 - .5) * STEP * R); w, h = np.where(k, 1.15, 1.5), np.where(k, 1.9, 1.35); e = np.minimum(w - u, h - np.abs(Z + 4.6))
    d = .22 * sm(e / .06 + .5) + np.where(k, .7, .06) * sm((e - .3) / .06 + .5) - .12 * sm((e + .28) / .06 + .5) * (1 - sm(e / .06 + .5)); r = R - .1 + d; return c.surface('attic', np.stack([r * np.sin(L), r * np.cos(L), Z], -1), mat)

def mix(n, f, a, b, blend='MIX'):
    m = n('MixRGB', blend_type=blend)
    for i, v in ((0, f), (1, a), (2, b)):
        if isinstance(v, bpy.types.Node): n.link(v, 0, m, i)
        elif isinstance(v, tuple) and isinstance(v[0], bpy.types.Node): n.link(v[0], v[1], m, i)
        elif i == 0: m.inputs[0].default_value = v
        else: m.inputs[i].default_value = (*rgb(v), 1)
    return m

def concrete(c):
    """Nineteen centuries of it: clouded, streaked by the rain that comes in, patched, pitted, dirt in the corners, the lime wash of 1753 worn off the edges."""
    m, n, b = c.material('concrete', Roughness=.93, Specular_IOR_Level=.15); geo = n('NewGeometry'); A = lambda k: (n('Attribute', attribute_name=k), 'Fac')
    T = lambda src=None, **k: (lambda t: (n.link(src or geo, 0 if src or True else 0, t, 'Vector'), t)[1])(n('TexNoise', **k)); cloud, mid, grain, fine = T(Scale=.32, Detail=7., Roughness=.62), T(Scale=2.2, Detail=6., Roughness=.65), T(Scale=17., Detail=5., Roughness=.7), T(Scale=70., Detail=3.)
    st = n('CombineXYZ'); n.link(n.math('MULTIPLY', A('lam'), 24.), 0, st, 0); n.link(n.math('MULTIPLY', A('phi'), 1.6), 0, st, 1); streak = n('TexNoise', Scale=1., Detail=5., Roughness=.6); n.link(st, 0, streak, 'Vector')
    lay = n('CombineXYZ'); n.link(n.math('MULTIPLY', A('phi'), 40.), 0, lay, 0); n.link(n.math('MULTIPLY', A('lam'), 1.2), 0, lay, 1); lift = n('TexNoise', Scale=1., Detail=3.); n.link(lay, 0, lift, 'Vector')
    col = n.ramp(cloud, [(.3, '#4a3d31'), (.46, '#74644f'), (.6, '#958571'), (.74, '#b8ab97')]); col = mix(n, .75, col, n.ramp(mid, [(.28, .55), (.5, .95), (.75, 1.2)]), 'MULTIPLY')
    col = mix(n, n.math('MULTIPLY', n.ramp(streak, [(.5, 0), (.68, 1)]), n.math('MULTIPLY', n.ramp(mid, [(.35, .2), (.65, .85)]), n.ramp(n.math('DIVIDE', A('phi'), 1.4), [(.6, .8), (.93, .25)]))), col, '#3f352d'); col = mix(n, n.math('MULTIPLY', n.ramp(streak, [(.3, .45), (.42, 0)]), n.ramp(n.math('DIVIDE', A('phi'), 1.4), [(.55, 1), (.8, .1)])), col, '#c9bfae'); col = mix(n, .5, col, n.ramp(lift, [(.35, .75), (.6, 1.08)]), 'MULTIPLY')
    pv = n('TexVoronoi', Scale=.5); wp = n('VectorMath', operation='ADD'); n.link(geo, 0, wp, 0); n.link(mid, 1, wp, 1); n.link(wp, 0, pv, 'Vector'); s = n('SeparateColor'); n.link(pv, 'Color', s, 0); col = mix(n, n.math('MULTIPLY', n.ramp((s, 0), [(.8, 0), (.83, .35)]), n.ramp(mid, [(.3, 0), (.6, 1)])), col, '#9c907f'); col = mix(n, n.math('MULTIPLY', n.ramp((s, 1), [(.8, 0), (.83, .4)]), n.ramp(mid, [(.3, 1), (.6, 0)])), col, '#5d5145')
    col = mix(n, n.math('MULTIPLY', n.ramp(A('deep'), [(.05, 0), (.9, .55)]), n.ramp(mid, [(.3, 1), (.7, .4)])), col, '#33291f'); pit = n('TexVoronoi', Scale=6.5); n.link(geo, 0, pit, 'Vector'); hole = n.math('MULTIPLY', n.ramp((pit, 0), [(0, 1), (.17, 0)]), n.ramp(cloud, [(.48, 0), (.6, 1)])); col = mix(n, n.math('MULTIPLY', hole, .8), col, '#1c1612')
    col = mix(n, n.ramp(grain, [(.35, .5), (.55, 0)]), col, '#40362c'); n.link(col, 0, b, 'Base Color')
    ck = n('TexVoronoi', feature='DISTANCE_TO_EDGE', Scale=.42); n.link(wp, 0, ck, 'Vector'); crack = n.math('MULTIPLY', n.ramp((ck, 0), [(0, 1), (.006, 0)]), n.ramp(cloud, [(.5, 0), (.56, 1)]))
    h = 0
    for t, a in ((mid, .07), (grain, .026), (fine, .004), (hole, -.03), (crack, -.03), (lift, .02)): h = n.math('ADD', h, n.math('MULTIPLY', t, a))
    bump = n('Bump', Strength=.85, Distance=1.); n.link(h, 0, bump, 'Height'); n.link(bump, 0, b, 'Normal'); return m


def shaft(c, cam, D, zt):
    """The light on its way through the air, summed along every line of sight: a round beam with a soft edge, dust turning slowly in it."""
    k = c.opt('half', 2 if c.w > 1000 else 1); W, H = c.w // int(k), c.h // int(k); M = np.array(cam.matrix_world)[:3]; C = M[:, 3]; f = cam.data.lens / 36; u, v = np.meshgrid((np.arange(W) + .5) / W - .5 + cam.data.shift_x, ((np.arange(H) + .5) / H - .5) / (W / H) + cam.data.shift_y)
    V = np.stack([u / f, v / f, -np.ones_like(u)], -1); V /= np.linalg.norm(V, axis=-1, keepdims=True); V = V @ M[:, :3].T; A = np.array([-D[0] / D[2], -D[1] / D[2]])
    q0 = C[:2] - (zt - C[2]) * A; dq = V[..., :2] + V[..., 2:] * A     # where a point, carried back up the beam, meets the opening
    r = RO + .8; a = (dq ** 2).sum(-1); b = (dq * q0).sum(-1); cc = (q0 ** 2).sum() - r * r; disc = b * b - a * cc; ok = disc > 0; s = np.sqrt(np.maximum(disc, 0)); t0 = np.maximum((-b - s) / a, .5); t1 = (-b + s) / a; bb = V @ C; far = -bb + np.sqrt(np.maximum(bb * bb - C @ C + R * R, 0)); t1 = np.minimum(t1, far); ok &= t1 > t0; out = np.zeros((H, W), np.float32)
    N = 26; g = c.opt('hg', .45); idx = np.flatnonzero(ok); ph = (1 - g * g) / (1 + g * g + 2 * g * (V.reshape(-1, 3)[idx] @ D)) ** 1.5; rng = np.random.default_rng(3); jit = rng.random(len(idx))
    for i in range(0, len(idx), 200000):
        j = idx[i:i + 200000]; ta, tb = t0.ravel()[j], t1.ravel()[j]; ts = ta[:, None] + (tb - ta)[:, None] * ((np.arange(N)[None] + jit[i:i + 200000, None]) / N); P = (C + V.reshape(-1, 3)[j][:, None] * ts[..., None]).astype(np.float32)
        q = q0 + dq.reshape(-1, 2)[j][:, None] * ts[..., None]; L = (zt - P[..., 2]) / -D[2]; e = (RO - np.hypot(q[..., 0], q[..., 1])) / (.25 + .03 * L); W_ = P + np.float32([.6, .2, 0]) * vnoise(P, .16, 5)[..., None]; dust = np.clip(1 + c.opt('dust', .8) * fbm(W_, .34, 9, 5, .68), .1, 4)
        out.ravel()[j] = (sm(e + .5) * dust * (1 + c.opt('gain', .5) * np.clip(L / 30, 0, 1))).mean(1) * (tb - ta) * ph[i:i + 200000]
    out = blur(out[..., None], 1.2)[..., 0]
    # motes near the lens, a few big and soft, most of them specks
    M_ = int(c.opt('motes', 700)); mx, my, ms = rng.random(M_) * W, rng.random(M_) * H, (.45 + rng.pareto(2.6, M_) * .5) * W / 700; mot = np.zeros_like(out)
    for x, y, sz, br in zip(mx, my, ms, rng.random(M_) ** 3):
        sz = min(sz, 5 * W / 700); r_ = int(sz * 2) + 2; X0, Y0 = int(x), int(y)
        if r_ < X0 < W - r_ and r_ < Y0 < H - r_: yy, xx = np.mgrid[-r_:r_ + 1, -r_:r_ + 1]; mot[Y0 - r_:Y0 + r_ + 1, X0 - r_:X0 + r_ + 1] += br * sm((sz - np.hypot(xx - x % 1, yy - y % 1)) / .8 + .5) / max(sz / (W / 700), .7) ** 1.2
    air = blur(out[..., None], .05 * W)[..., 0]; return out + mot * out * c.opt('mote', .7) + air * c.opt('halo', .16)

def overlay(c, cam, L, color, k):
    """The summed light, laid over the picture as a pane just in front of the lens that adds and hides nothing."""
    h, w = L.shape; im = image(arr=(L[..., None] * np.float32(rgb(color)) * k).astype(np.float32)); m = bpy.data.materials.new('air'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = Nodes(t); tex = n('TexImage', interpolation='Cubic', extension='EXTEND'); tex.image = im; n.link(n('UVMap'), 0, tex, 'Vector')
    e = n('Emission'); n.link(tex, 0, e, 'Color'); ad = n('AddShader'); n.link(e, 0, ad, 0); n.link(n('BsdfTransparent'), 0, ad, 1); n.link(ad, 0, n('OutputMaterial'), 'Surface'); d = .3; hw = .5 / (cam.data.lens / 36) * d; hh = hw / c.aspect; ox, oy = cam.data.shift_x * 2 * hw, cam.data.shift_y * 2 * hw
    ob = c.mesh('air', [(-hw + ox, -hh + oy, -d), (hw + ox, -hh + oy, -d), (hw + ox, hh + oy, -d), (-hw + ox, hh + oy, -d)], [[0, 1, 2, 3]], m); uv = ob.data.uv_layers.new(name='uv').data
    for l, p in zip(uv, ((0, 0), (1, 0), (1, 1), (0, 1))): l.uv = p
    ob.matrix_world = cam.matrix_world; ob.visible_diffuse = ob.visible_glossy = ob.visible_shadow = ob.visible_transmission = ob.visible_volume_scatter = False


def scene(c):
    if '@' in c.state: c.state, kv = c.state.split('@'); c.lit = c.state == 'lit'; c.opts = {**c.opts, **dict(x.split('=') for x in kv.split(':'))}        # lit@ev=1:h=2, to try several settings in one turn
    el, az = c.opt('el', 39.) * D2R, c.opt('az', -30.) * D2R; D = np.array([math.cos(el) * math.sin(az), math.cos(el) * math.cos(az), -math.sin(el)])                   # a low winter sun: the light lands 2 x el from the crown
    conc = concrete(c); dome(c, conc); zr = math.sqrt(R * R - RO * RO); zt = zr + 1.4
    lathe(c, 'rim', [(RO + .02, zr - .02), (RO - .06, zr + .05), (RO - .06, zr + .3), (RO + .05, zr + .34), (RO + .05, zt), (RO + .5, zt + .1), (R * .6, zt - 1.), (R * 1.3, 2.), (R * 1.3, 0)], conc)
    m, n, b = c.material('wall', Base_Color='#4a4138', Roughness=.8); lathe(c, 'cornice', [(R + .1, .25), (R - .25, .2), (R - .75, .05), (R - .8, -.18), (R - .62, -.3), (R - .6, -.55), (R - .3, -.62), (R - .25, -.95), (R - .1, -1.), (R - .1, -1.4)], m); attic(c, m); lathe(c, 'lower', [(R - .1, -8.95), (R + .3, -9.), (R + .3, -R)], m, 96); lathe(c, 'floor', [(R, -R), (.01, -R)], m, 96)
    # the camera, on the floor at eye height
    if not c.lit: c.light('POINT', (0, 0, zr - 7.), c.opt('dfill', 800.), '#8fb0ee', size=1.5)          # skylight just inside the opening, raking the rings nearest it
    lands = lambda e, a: R * np.array([math.sin(2 * e) * math.sin(a), math.sin(2 * e) * math.cos(a), math.cos(2 * e)]); hit = lands(el, az); ref = lands(31.8 * D2R, -32.1 * D2R)          # the frame is set by a fixed point, so moving the sun moves only the light
    loc = np.array([c.opt('cx', 7.6), c.opt('cy', -11.8), 1.6 - R])
    lens = c.opt('lens', c.pick(tall=43., wide=28., square=31.)); f = lens / 36; ox, oy = c.opt('ox', c.pick(tall=.6, wide=.7, square=.56)), c.opt('oy', c.pick(tall=.295, wide=.26, square=.3)); run = c.opt('run', c.pick(tall=241., wide=198., square=231.)) * D2R
    unit = lambda v: v / np.linalg.norm(v); ray = lambda x, y: unit(np.array([(x - .5) / f, (.5 - y) / c.aspect / f, -1.])); frame = lambda o, q: np.stack([o, unit(q - (q @ o) * o), np.cross(o, unit(q - (q @ o) * o))], 1)
    o_c = ray(ox, oy); p_c = ray(ox + .2 * math.cos(run), oy - .2 * math.sin(run) * c.aspect); M = frame(unit(np.array([0, 0, zr]) - loc), unit(ref - loc)) @ frame(o_c, p_c).T
    cam = c.camera(tuple(loc), tuple(loc + [0, 1, 1]), lens=lens, clip=.05); cam.matrix_world = Matrix([[*M[i], loc[i]] for i in range(3)] + [[0, 0, 0, 1]]); c.update(); v = M.T @ (hit - loc); print('COVER lands at', round(.5 + f * v[0] / -v[2], 2), round(.5 - f * v[1] / -v[2] * c.aspect, 2), flush=True)
    sky = ('#a8c8ff', c.opt('sky', 5.)) if c.lit else ('#31425f', c.opt('dsky', .6)); c.sky(*sky); c.light('AREA', (0, 0, zt - .1), c.opt('skyw', 450. if c.lit else 160.), '#a9c4ff', at=(0, 0, -20), size=2 * RO)
    c.light('SUN', tuple(-D * 100), c.opt('sun', 55.), '#ffdcaa', angle=.53, lit_only=True); c.light('AREA', tuple(hit * .965), c.opt('bounce', 2400.), '#ffcb92', at=(0, 0, -6), size=7., lit_only=True); c.light('POINT', tuple(hit * .87), c.opt('glow', 2600.), '#ffc387', size=2.2, lit_only=True)
    if c.lit: overlay(c, cam, shaft(c, cam, D, zt), '#ffd097', c.opt('beam', .15))
    c.scene.cycles.diffuse_bounces = 3; c.scene.cycles.samples = min(c.scene.cycles.samples, 448); c.scene.cycles.adaptive_threshold = .02; c.finish.update(exposure=c.opt('ev', -.45 if c.lit else 0.), bloom=c.opt('bloom', .25), over=1.5, vignette=.35, sat=c.opt('sat', 1.))
