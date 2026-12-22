"""The cover kit's Blender half: camera, light, materials and the finish every cover shares. Run through shoot.py (README.md)."""
import bpy, bmesh, importlib.util, json, math, os, sys, time
import numpy as np
from mathutils import Matrix, Vector

# The card shapes a cover is framed for, width x height at full size (a card shows at most half of this in CSS px)
SHAPES = {'wide': (2400, 1128), 'square': (1600, 1524), 'hero': (2240, 1600), 'tall': (1200, 1750), 'strip': (2400, 720)}
FINISH = dict(exposure=0.0, bloom=.05, over=1.0, vignette=.25, grain=1.1, look='AgX - Medium High Contrast', black=0.0, sat=1.0)


def rgb(c):
    """'#rrggbb' or (r, g, b) display values, to linear."""
    if isinstance(c, str):
        c = [int(c.lstrip('#')[i:i + 2], 16) / 255 for i in (0, 2, 4)]
        return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)
    return tuple(c)


class Nodes:
    """Short hand for a shader tree: n = Nodes(tree); tex = n('TexNoise', Scale=4); n.link(tex, 0, bsdf, 'Roughness')"""
    def __init__(self, tree):
        self.tree = tree

    def __call__(self, kind, **kw):
        node = self.tree.nodes.new('ShaderNode' + kind)
        for k, v in kw.items():
            if k in node.inputs or k.replace('_', ' ') in node.inputs:
                s = node.inputs[k if k in node.inputs else k.replace('_', ' ')]
                if isinstance(v, tuple) and len(v) == 2 and isinstance(v[0], bpy.types.Node):
                    self.tree.links.new(v[0].outputs[v[1]], s)
                elif isinstance(v, bpy.types.Node):
                    self.tree.links.new(v.outputs[0], s)
                elif isinstance(v, str) and v.startswith('#'):
                    s.default_value = (*rgb(v), 1)
                else:
                    s.default_value = (*v, 1) if s.type == 'RGBA' and len(v) == 3 else v
            else:
                setattr(node, k, v)
        return node

    def link(self, a, out, b, inp):
        self.tree.links.new(a.outputs[out], b.inputs[inp])

    def math(self, op, a, b=None, c=None, clamp=False):
        m = self.tree.nodes.new('ShaderNodeMath'); m.operation = op; m.use_clamp = clamp
        for i, v in enumerate((a, b, c)):
            if v is None: continue
            if isinstance(v, tuple): self.tree.links.new(v[0].outputs[v[1]], m.inputs[i])
            elif isinstance(v, bpy.types.Node): self.tree.links.new(v.outputs[0], m.inputs[i])
            else: m.inputs[i].default_value = v
        return m

    def ramp(self, fac, stops, mode='LINEAR'):
        """stops: [(0, '#000'), (1, '#fff')]; a number instead of a colour is a grey."""
        r = self.tree.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp; e.interpolation = mode
        while len(e.elements) < len(stops): e.elements.new(.5)
        for el, (p, c) in zip(e.elements, stops):
            el.position = p; el.color = (c, c, c, 1) if isinstance(c, (int, float)) else (*rgb(c), 1)
        src = fac if isinstance(fac, tuple) else (fac, 0)
        self.tree.links.new(src[0].outputs[src[1]], r.inputs[0])
        return r


class Cover:
    """One cover in one shape and one state. `lit` is False for the dark picture; light that belongs to the subject is added with lit_only."""
    def __init__(self, shape, state, size, samples, opts):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.shape, self.state, self.lit, self.opts = shape, state, state == 'lit', opts
        self.scene = s = bpy.context.scene
        W, H = SHAPES[shape]; k = size / max(W, H); self.w, self.h = round(W * k), round(H * k); self.aspect = W / H
        s.render.resolution_x, s.render.resolution_y, s.render.resolution_percentage = self.w, self.h, 100
        s.render.engine = 'CYCLES'; c = s.cycles; off = bool(os.environ.get('KIT_CPU'))
        prefs = bpy.context.preferences.addons['cycles'].preferences
        try:
            prefs.compute_device_type = 'METAL'; prefs.get_devices()
            for d in prefs.devices: d.use = d.type == 'METAL'
            c.device = 'CPU' if off else 'GPU'
        except Exception: c.device = 'CPU'
        if off: s.render.threads_mode, s.render.threads = 'FIXED', int(os.environ.get('KIT_THREADS', '8'))
        c.samples, c.use_adaptive_sampling, c.adaptive_threshold = samples, True, .01
        c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, 'OPENIMAGEDENOISE', 'RGB_ALBEDO_NORMAL', 'ACCURATE'
        try: c.denoising_use_gpu = not off
        except Exception: pass
        c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.volume_bounces, c.transparent_max_bounces = 12, 4, 6, 12, 1, 16
        c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 10; c.filter_width = 1.4
        s.view_settings.view_transform = 'AgX'
        self.world = w = bpy.data.worlds.new('w'); s.world = w; w.use_nodes = True; self.sky((0, 0, 0), 0)
        self.finish = dict(FINISH); self.seed = 1; self.work = '.'

    def opt(self, name, default):
        v = self.opts.get(name, default)
        return type(default)(v) if isinstance(default, (int, float)) else v

    def pick(self, **by_shape):
        """A value per shape: c.pick(wide=…, square=…); any shape left out takes the first."""
        return by_shape.get(self.shape, next(iter(by_shape.values())))

    def sky(self, color, strength):
        bg = next(n for n in self.world.node_tree.nodes if n.type == 'BACKGROUND')
        bg.inputs[0].default_value = (*rgb(color), 1); bg.inputs[1].default_value = strength

    def add(self, ob):
        self.scene.collection.objects.link(ob); return ob

    def mesh(self, name, verts, faces, mat=None, smooth=False):
        me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
        if smooth: me.shade_smooth()
        ob = self.add(bpy.data.objects.new(name, me))
        if mat: me.materials.append(mat)
        return ob

    def grid(self, name, nx, ny, size, height=None, mat=None, center=(0, 0)):
        """A smooth sheet of nx x ny points; height(X, Y) takes and returns numpy arrays."""
        X, Y = np.meshgrid(np.linspace(-size[0] / 2, size[0] / 2, nx) + center[0], np.linspace(-size[1] / 2, size[1] / 2, ny) + center[1])
        Z = height(X, Y) if height else np.zeros_like(X); i = np.arange(nx * ny).reshape(ny, nx)
        return self.surface(name, np.stack([X, Y, Z], -1), mat)

    def surface(self, name, P, mat=None, wrap=False):
        """A smooth sheet from an array of points, rows x cols x 3; wrap joins the last column to the first."""
        ny, nx = P.shape[:2]; i = np.arange(nx * ny).reshape(ny, nx); j = np.concatenate([i, i[:, :1]], 1) if wrap else i
        F = np.stack([j[:-1, :-1], j[:-1, 1:], j[1:, 1:], j[1:, :-1]], -1).reshape(-1, 4)
        me = bpy.data.meshes.new(name); me.vertices.add(nx * ny); me.vertices.foreach_set('co', P.astype(np.float32).ravel())
        me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel().astype(np.int32)); me.polygons.add(len(F))
        me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.shade_smooth()
        ob = self.add(bpy.data.objects.new(name, me))
        if mat: me.materials.append(mat)
        return ob

    def material(self, name, **kw):
        """A Principled material; returns (material, Nodes, its BSDF). Keywords are its sockets, spaces as underscores."""
        m = bpy.data.materials.new(name); m.use_nodes = True; n = Nodes(m.node_tree)
        b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
        for k, v in kw.items():
            s = b.inputs[k.replace('_', ' ')]
            s.default_value = (*rgb(v), 1) if s.type == 'RGBA' else v
        return m, n, b

    def emitter(self, name, color, strength):
        m = bpy.data.materials.new(name); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = Nodes(t)
        e = n('Emission', Color=(*rgb(color), 1), Strength=strength); o = n('OutputMaterial'); n.link(e, 0, o, 'Surface'); return m

    def light(self, kind, loc, power, color='#ffffff', at=(0, 0, 0), size=.1, size_y=None, spread=None, angle=None, blend=.5, lit_only=False, camera=False):
        """kind: AREA, SPOT, POINT or SUN. lit_only: it belongs to the subject and is off in the dark picture."""
        if lit_only and not self.lit: return None
        l = bpy.data.lights.new('light', kind); l.energy, l.color = power, rgb(color)
        if kind == 'AREA':
            l.size = size
            if size_y: l.shape, l.size_y = 'RECTANGLE', size_y
            else: l.shape = 'DISK'
            if spread: l.spread = math.radians(spread)
        elif kind == 'SUN': l.angle = math.radians(angle or .5)
        else:
            l.shadow_soft_size = size
            if kind == 'SPOT': l.spot_size, l.spot_blend = math.radians(angle or 40), blend
        ob = self.add(bpy.data.objects.new('light', l)); ob.location = loc; self.aim(ob, at); ob.visible_camera = camera
        return ob

    def card(self, loc, at, size, strength, color='#ffffff', round_=False, edge=.0, lit_only=False, diffuse=False):
        """A glowing panel seen only in reflections and through glass, so it shapes a shiny subject without lighting the ground.
        size: (w, h). edge: 0..1, how much of it fades to nothing at its rim."""
        if lit_only and not self.lit: return None
        w, h = size if isinstance(size, tuple) else (size, size); N = 48
        if round_: v = [(w / 2 * math.cos(2 * math.pi * i / N), h / 2 * math.sin(2 * math.pi * i / N), 0) for i in range(N)]; f = [list(range(N))]
        else: v = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]; f = [[0, 1, 2, 3]]
        m = self.emitter('card', color, strength)
        if edge:
            t = m.node_tree; n = Nodes(t); e = next(x for x in t.nodes if x.type == 'EMISSION'); g = n('TexCoord'); d = n('VectorMath', operation='LENGTH'); sc = n('VectorMath', operation='DIVIDE')
            n.link(g, 'Object', sc, 0); sc.inputs[1].default_value = (w / 2, h / 2, 1); n.link(sc, 0, d, 0); r = n('MapRange', interpolation_type='SMOOTHERSTEP'); n.link(d, 'Value', r, 0)
            r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = 1 - edge, 1, strength, 0; n.link(r, 0, e, 'Strength')
        ob = self.mesh('card', v, f, m); ob.location = loc; self.aim(ob, at); ob.visible_camera = ob.visible_shadow = False; ob.visible_diffuse = diffuse; return ob

    def cached(self, name, make, *key):
        """A slow numpy result, kept beside the pictures until anything in its key changes. Work in batches: a whole array of rays times facets can take all of the Mac's memory."""
        import hashlib
        f = os.path.join(self.work, f".{name}-{hashlib.md5(repr((key, self.opts)).encode()).hexdigest()[:10]}.npy")
        if not os.path.exists(f): np.save(f, make())
        return np.load(f)

    def update(self):
        bpy.context.view_layer.update()

    def aim(self, ob, at, roll=0):
        d = Vector(at) - Vector(ob.location); q = d.to_track_quat('-Z', 'Y')
        ob.rotation_euler = (q.to_matrix() @ Matrix.Rotation(math.radians(roll), 3, 'Z')).to_euler()

    def camera(self, loc, at, lens=85, fstop=None, focus=None, roll=0, shift=(0, 0), clip=.001):
        """lens is for a 36 mm wide frame whatever the shape. focus: a point to hold sharp (default: at)."""
        cam = bpy.data.cameras.new('cam'); cam.lens, cam.sensor_width, cam.sensor_fit, cam.clip_start, cam.clip_end = lens, 36, 'HORIZONTAL', clip, 1e5
        cam.shift_x, cam.shift_y = shift; ob = self.add(bpy.data.objects.new('cam', cam)); ob.location = loc; self.aim(ob, at, roll)
        if fstop:
            cam.dof.use_dof = True; cam.dof.aperture_fstop = fstop; cam.dof.aperture_blades = 0
            f = Vector(focus if focus is not None else at) - Vector(loc); bpy.context.view_layer.update()
            cam.dof.focus_distance = abs((ob.matrix_world.to_3x3().inverted() @ f).z)
        self.scene.camera = ob; return ob

    def hull(self, name, points, mat=None):
        """A convex solid from its corner points, flat facets joined up: cut stones, dressed blocks, crystals."""
        bm = bmesh.new(); [bm.verts.new(p) for p in points]; bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); r = bmesh.ops.convex_hull(bm, input=bm.verts)
        bmesh.ops.delete(bm, geom=list({v for v in r['geom_interior'] + r['geom_unused'] if isinstance(v, bmesh.types.BMVert)}), context='VERTS')
        bmesh.ops.dissolve_limit(bm, angle_limit=2e-4, verts=bm.verts, edges=bm.edges); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); ob = self.add(bpy.data.objects.new(name, me))
        if mat: me.materials.append(mat)
        return ob


def blur(a, s):
    """A gaussian, near enough: three box passes an axis, edges held."""
    r = max(1, int(round(s * .9)))
    for ax in (0, 1):
        for _ in range(3):
            pad = [(0, 0)] * a.ndim; pad[ax] = (r + 1, r); c = np.cumsum(np.pad(a, pad, mode='edge'), axis=ax, dtype=np.float64); n = a.shape[ax]
            a = ((np.take(c, np.arange(2 * r + 1, 2 * r + 1 + n), axis=ax) - np.take(c, np.arange(n), axis=ax)) / (2 * r + 1)).astype(np.float32)
    return a


def image(path=None, arr=None, space='Linear Rec.709'):
    if path:
        im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = space; w, h = im.size
        px = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(px); bpy.data.images.remove(im); return px.reshape(h, w, 4)[..., :3].copy()
    h, w = arr.shape[:2]; im = bpy.data.images.new('x', w, h, alpha=False, float_buffer=True); im.colorspace_settings.name = space
    b = np.ones((h, w, 4), np.float32); b[..., :3] = arr; im.pixels.foreach_set(b.ravel()); return im


def develop(scene, lin, out, f, seed=7):
    """Linear light to the finished PNG: exposure, bloom, vignette, the film curve, grain. Shared by every cover, so they sit together."""
    h, w = lin.shape[:2]; k = max(w, h) / 2400; lin = np.clip(np.nan_to_num(lin), 0, None) * 2 ** f['exposure']
    if f['bloom']:
        hot = np.clip(lin - f['over'], 0, 40); lin = lin + f['bloom'] * (.5 * blur(hot, 6 * k) + .3 * blur(hot, 26 * k) + .35 * blur(hot, 110 * k))
    if f['sat'] != 1:
        g = (lin @ np.float32([.2126, .7152, .0722]))[..., None]; lin = np.clip(g + (lin - g) * f['sat'], 0, None)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); d = np.hypot((x / w - .5) * 2, (y / h - .5) * 2) / 1.414; lin = lin * (1 - f['vignette'] * d ** 2.2)[..., None]
    s = scene.render.image_settings; scene.view_settings.look = f['look']
    try: s.media_type = 'IMAGE'
    except Exception: pass
    s.file_format, s.color_mode, s.color_depth = 'PNG', 'RGB', '16'; tmp = out + '.16.png'; im = image(arr=lin); im.save_render(tmp, scene=scene); bpy.data.images.remove(im)
    v = image(tmp, space='Non-Color'); os.remove(tmp); v = np.clip((v - f['black']) / (1 - f['black']), 0, 1)
    n = np.random.default_rng(seed).standard_normal((h, w, 1)).astype(np.float32); n = .75 * n + .75 * blur(n, .8); lum = v.max(2, keepdims=True)
    v = v + n * (f['grain'] / 255) * np.clip(lum * 60, .35, 1) * (1 - .6 * np.clip((lum - .3) / .6, 0, 1)); v = np.round(np.clip(v, 0, 1) * 255) / 255
    o = image(arr=v, space='Non-Color'); s.color_depth = '8'; o.file_format = 'PNG'; o.filepath_raw = out; o.save(); bpy.data.images.remove(o); return v


def main():
    a = json.loads(sys.argv[sys.argv.index('--') + 1]); spec = importlib.util.spec_from_file_location('cover_scene', a['scene']); mod = importlib.util.module_from_spec(spec)
    sys.path.insert(0, os.path.dirname(a['scene'])); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); spec.loader.exec_module(mod)
    for shape, state, out in a['jobs']:
        t = time.time(); c = Cover(shape, state, a['size'], a['samples'], a['opts']); c.work = os.path.dirname(out); mod.scene(c); exr = out[:-4] + '.exr'
        if a.get('border'):
            x0, y0, x1, y1 = a['border']; r = c.scene.render; r.use_border, r.use_crop_to_border = True, True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0, x1, 1 - y1, 1 - y0
        c.scene.cycles.seed = c.seed; r = c.scene.render.image_settings
        try: r.media_type = 'IMAGE'
        except Exception: pass
        r.file_format, r.color_depth, r.exr_codec = 'OPEN_EXR', '32', 'ZIP'; c.scene.render.filepath = exr; bpy.ops.render.render(write_still=True)
        v = develop(c.scene, image(exr), out, c.finish)
        if not a.get('keep'): os.remove(exr)
        print(f"COVER {out} {v.shape[1]}x{v.shape[0]} in {time.time() - t:.0f} s  median {np.median(v) * 255:.0f}, brightest {np.percentile(v.max(2), 99.5) * 255:.0f}", flush=True)


if __name__ == '__main__':
    main()
