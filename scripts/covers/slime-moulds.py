"""Slime moulds: Physarum polycephalum on damp agar, joining oat flakes that stand where the cities round Tokyo stand (Tero et al., Science, 2010).
The network and the fan are grown by Jeff Jones's agent model (2010). 1 unit is 1 cm; east is +x, north is +y, Takasaki's flake is the origin, and the plate is about 19 cm across."""
import ctypes, hashlib, math, os, subprocess
import numpy as np
from mathutils import Vector
from kit import Nodes, rgb

CODE = r'''
#include <stdlib.h>
#include <string.h>
#include <math.h>
// Jeff Jones's Physarum model (2010): agents that lay, smell and follow a trail. open: when each cell is first reached (1e9 never); food: what the oats give off; keep[s]: how many agents live at each stage
static unsigned X=1; static inline float rnd(){X^=X<<13;X^=X>>17;X^=X<<5;return (X>>8)*(1.f/16777216);}
void phys(int w,int h,const float*open,const float*food,int steps,int cap,const float*pop,int np,float sa,float ra,float so,float dep,float decay,float front,float wide,unsigned seed,float*trail,float*snap,int ns){
  size_t M=(size_t)w*h; X=seed*2654435761u|1; float*x=malloc(cap*4),*y=malloc(cap*4),*a=malloc(cap*4),*t=calloc(M,4),*u=calloc(M,4),*row=malloc(M*4); int n=0; memset(snap,0,M*4*ns);
  for(int s=0;s<steps;s++){ float q=(float)s/steps*(np-1); int k=(int)q; if(k>np-2)k=np-2; float want=pop[k]+(pop[k+1]-pop[k])*(q-k); int W=(int)want; if(W>cap)W=cap;
    // born at the newly opened edge (or anywhere open), and dying at random, keeping to the number wanted
    for(int tries=0;n<W&&tries<4*(W-n)+4000;tries++){float px=rnd()*(w-3)+1,py=rnd()*(h-3)+1,o=open[(int)py*w+(int)px]; if(o<=s&&(s-o<60||rnd()<.01f+(t[(int)py*w+(int)px]>.5f)*.05f)){x[n]=px;y[n]=py;a[n]=rnd()*6.2831853f;n++;}}
    while(n>W){int i=(int)(rnd()*n); n--; x[i]=x[n];y[i]=y[n];a[i]=a[n];}
    for(int i=0;i<n;i++){ float f[3]; for(int z=-1;z<2;z++){float b=a[i]+z*sa; int px=(int)(x[i]+cosf(b)*so),py=(int)(y[i]+sinf(b)*so); f[z+1]=(px<1||py<1||px>=w-1||py>=h-1||open[py*w+px]>s)?-1:t[py*w+px];}
      if(f[1]>=f[0]&&f[1]>=f[2]){} else if(f[1]<f[0]&&f[1]<f[2])a[i]+=rnd()<.5f?ra:-ra; else a[i]+=f[2]>f[0]?ra:-ra;
      float nx=x[i]+cosf(a[i]),ny=y[i]+sinf(a[i]); int px=(int)nx,py=(int)ny; if(nx<1||ny<1||nx>=w-1||ny>=h-1||open[py*w+px]>s){a[i]=rnd()*6.2831853f;} else {x[i]=nx;y[i]=ny;t[py*w+px]+=dep;} }
    for(size_t i=0;i<M;i++){float b=s-open[i]; if(b>=0){t[i]+=food[i]; if(b<wide)t[i]+=front;}}
    for(int j=1;j<h-1;j++){float*o=row+j*w,*p=t+j*w;for(int i=1;i<w-1;i++)o[i]=p[i-1]+p[i]+p[i+1];} float dk=(1-decay)/9; for(int j=2;j<h-2;j++){float*o=row+j*w,*p=t+j*w;for(int i=1;i<w-1;i++)p[i]=(o[i-w]+o[i]+o[i+w])*dk;}
    for(int z=0;z<ns;z++){int e=(int)(steps*(z+1.f)/(ns+1)); if(s>=e-30&&s<e)for(size_t i=0;i<M;i++)snap[z*M+i]+=t[i]/30;}
    if(s>=steps-40)for(size_t i=0;i<M;i++)u[i]+=t[i]/40; }
  memcpy(trail,u,M*4); free(x);free(y);free(a);free(t);free(u);free(row); }
// a map read smoothly (cubic B-spline) at n points
void samp(const float*m,int h,int w,const float*x,const float*y,float*o,long n,int wrap){for(long i=0;i<n;i++){float X=x[i],Y=y[i];if(wrap){X-=w*floorf(X/w);Y-=h*floorf(Y/h);}else if(X<2||Y<2||X>w-4||Y>h-4){o[i]=0;continue;}
 int a=(int)X,b=(int)Y;float u=X-a,v=Y-b,p[4]={(1-u)*(1-u)*(1-u)/6,(3*u*u*u-6*u*u+4)/6,(-3*u*u*u+3*u*u+3*u+1)/6,u*u*u/6},q[4]={(1-v)*(1-v)*(1-v)/6,(3*v*v*v-6*v*v+4)/6,(-3*v*v*v+3*v*v+3*v+1)/6,v*v*v/6},s=0;
 for(int j=0;j<4;j++){int c=b-1+j;if(wrap)c=(c+h)%h;const float*r=m+(size_t)c*w;float z=0;for(int i2=0;i2<4;i2++){int e=a-1+i2;if(wrap)e=(e+w)%w;z+=r[e]*p[i2];}s+=z*q[j];}o[i]=s;}}
'''
CITY = [(139.77,35.68),(139.62,35.47),(139.67,35.29),(139.49,35.34),(139.15,35.26),(139.36,35.44),(139.45,35.54),(139.34,35.66),(138.94,35.61),(138.57,35.66),(139.28,35.80),(139.49,35.92),(139.63,35.91),(139.39,36.15),(139.09,35.99),(139.01,36.32),(139.20,36.40),(139.45,36.34),(139.80,36.31),(139.88,36.56),(140.12,36.38),(140.47,36.37),(140.62,36.58),(140.20,36.08),(139.97,35.87),(140.32,35.78),(140.12,35.61),(140.80,35.74),(140.62,35.96),(140.29,35.43),(139.93,35.38),(139.87,35.01),(140.36,35.22),(138.90,35.13),(138.93,35.32),(139.72,36.09)]
LAND = [(140.9,37.1),(140.66,36.45),(140.58,36.3),(140.68,36.0),(140.88,35.74),(140.6,35.68),(140.43,35.5),(140.42,35.25),(140.3,35.12),(140.1,35.08),(139.92,34.9),(139.76,34.95),(139.80,35.15),(139.78,35.32),(139.87,35.45),(140.03,35.52),(140.07,35.6),(139.98,35.64),(139.86,35.61),(139.78,35.57),(139.76,35.5),(139.68,35.42),(139.69,35.35),(139.77,35.27),(139.69,35.12),(139.6,35.2),(139.53,35.28),(139.35,35.29),(139.17,35.21),(139.11,35.08),(139.13,34.93),(138.88,34.93),(138.82,35.08),(138.4,35.08),(138.1,35.3),(138.1,37.1)]  # the coast, roughly: the plate was cut to it
KM, LON0, LAT0, W, H, PX = .15, 138.30, 36.95, 1580, 1500, .012  # km and cm a cell
FN, FO, FP = 1100, (550, 90), .006  # the fan's own finer grid, where it starts there, cm a cell
to = lambda p: ((p[0] - LON0) * 90.4 / KM, (LAT0 - p[1]) * 111 / KM)
O = to((139.01, 36.32)); cm = lambda p: ((to(p)[0] - O[0]) * PX, (O[1] - to(p)[1]) * PX)
ptr = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float)); F = ctypes.c_float


def lib(c):
    f = os.path.join(c.work, '.phys'); src = f + '.c'
    if not os.path.exists(src) or open(src).read() != CODE: open(src, 'w').write(CODE); subprocess.run(['clang', '-O3', '-ffast-math', '-shared', '-o', f + '.dylib', src], check=True)
    return ctypes.CDLL(f + '.dylib')


def keep(c, name, make, *key):
    """Like c.cached, but only what it depends on makes it again: growing takes a minute."""
    f = os.path.join(c.work, f".{name}-{hashlib.md5(repr(key).encode()).hexdigest()[:10]}.npy")
    if not os.path.exists(f): np.save(f[:-4] + '.tmp.npy', make()); os.replace(f[:-4] + '.tmp.npy', f)
    return np.load(f)


def noise(rng, shape, lam, bw=None):
    """Noise about lam cells a wave that wraps round, deviation 1; with bw, only waves near lam."""
    f = np.hypot(np.fft.fftfreq(shape[0])[:, None], np.fft.rfftfreq(shape[1])[None]) * lam; g = np.exp(-((f - 1) / bw) ** 2) if bw else np.exp(-f ** 2 * 2)
    a = np.fft.irfft2(np.fft.rfft2(rng.standard_normal(shape)) * g, s=shape); return (a / a.std()).astype(np.float32)


def run(c, open_, food, steps, pop, sa, so, front, wide):
    h, w = open_.shape; pop = np.float32(pop); t, s = np.zeros((h, w), np.float32), np.zeros((3, h, w), np.float32); r = math.pi / 180; op, fo = open_.astype(np.float32), food.astype(np.float32)
    lib(c).phys(w, h, ptr(op), ptr(fo), steps, 1000000, ptr(pop), len(pop), F(sa * r), F(45 * r), F(so), F(1.), F(.1), F(front), F(wide), 7, ptr(t), ptr(s), 3); return np.concatenate([t[None], s])


def inside(poly, x, y):
    r = np.zeros(x.shape, bool); P = np.array(poly)
    for (x0, y0), (x1, y1) in zip(P, np.roll(P, -1, 0)): r ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0 + 1e-9) + x0)
    return r


def network(c):
    """Out from Tokyo over the whole land as a sheet, then most of it dies back and what joins the oats stays."""
    rng = np.random.default_rng(3); y, x = np.mgrid[0:H, 0:W].astype(np.float32); land = inside([to(p) for p in LAND], x, y); land[:40] = land[-40:] = land[:, :40] = land[:, -40:] = False
    T = np.hypot(x - to(CITY[0])[0], y - to(CITY[0])[1]) * (1 + .13 * noise(rng, (H, W), 160)) * 1.35; food = sum(4. * (np.hypot(x - to(p)[0], y - to(p)[1]) < 12) for p in CITY)
    return run(c, np.where(land, T, 1e9), food, 4400, [2e4, 1.2e5, 2.6e5, 4e5, 3.4e5, 2.8e5, 2.4e5], 40, 22, 0, 1)


def fan(c):
    """The new front: let out from one flake, still a net of fine veins that has had no time to thin."""
    rng = np.random.default_rng(4); y, x = np.mgrid[0:FN, 0:FN].astype(np.float32); r = np.hypot(x - FO[0], y - FO[1]); a = np.arctan2(x - FO[0], y - FO[1]) / math.radians(68)
    T = r * (1 + .55 * np.abs(a) ** 3) * (1 + .10 * noise(rng, (FN, FN), 260) + .05 * noise(rng, (FN, FN), 90)) * 600 / 760; return np.concatenate([run(c, T, 3. * (r < 16), 600, [1e4, 1.4e5, 3.6e5, 6.5e5], 30, 9, .15, 60), T[None].astype(np.float32)])


def solid(c, name, X, Y, Z, base, on, mat, **attr):
    """A closed body standing on base over the cells of a grid where on is true."""
    import bpy
    ny, nx = X.shape; cells = on[:-1, :-1] | on[1:, :-1] | on[:-1, 1:] | on[1:, 1:]; i = np.arange(nx * ny).reshape(ny, nx); q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1)[cells]
    used = np.unique(q); new = np.full(nx * ny, -1); new[used] = np.arange(len(used)); q = new[q]; n = len(used); P = np.stack([a.ravel()[used] for a in (X, Y, Z)], 1); B = P.copy(); B[:, 2] = base.ravel()[used]
    off = ~on.ravel()[used]; P[off, 2] = B[off, 2]; V = np.concatenate([P, B]).astype(np.float32); Q = np.concatenate([q, np.where(off, np.arange(n), np.arange(n) + n)[q][:, ::-1]]).astype(np.int32)
    me = bpy.data.meshes.new(name); me.vertices.add(2 * n); me.vertices.foreach_set('co', V.ravel()); me.loops.add(Q.size); me.loops.foreach_set('vertex_index', Q.ravel()); me.polygons.add(len(Q))
    me.polygons.foreach_set('loop_start', np.arange(0, Q.size, 4, dtype=np.int32)); me.update(calc_edges=True)
    for k, v in attr.items(): me.attributes.new(k, 'FLOAT', 'POINT').data.foreach_set('value', np.tile(v.ravel()[used], 2).astype(np.float32))
    me.validate(); me.shade_smooth(); me.materials.append(mat); return c.add(bpy.data.objects.new(name, me))


def scene(c):
    if '@' in c.state: st, o = c.state.split('@'); c.opts = {**c.opts, **dict(q.split('=') for q in o.split('+'))}; c.lit = st == 'lit'  # several tries in one run: --state lit@el=50+f=.3,lit@el=60
    import bpy
    net, fn = keep(c, 'net', lambda: network(c), CODE, CITY, LAND), keep(c, 'fan', lambda: fan(c), CODE); L = lib(c); rng = np.random.default_rng(11)
    tile = {k: noise(rng, (1024, 1024), k, .6) for k in (24, 64)}
    # the camera, low and close, from the north looking south over the plate
    az, el, D = math.radians(c.opt('az', 101.)), math.radians(c.opt('el', 23.)), c.opt('dist', c.pick(square=10.9, wide=13.5)); at = Vector((c.opt('ax', c.pick(square=.6, wide=1.3)), c.opt('ay', c.pick(square=.9, wide=.9)), 0)); eye = at + D * Vector((math.cos(az) * math.cos(el), math.sin(az) * math.cos(el), math.sin(el)))
    lens = c.opt('lens', c.pick(square=60., wide=46.)); cam = c.camera(eye, at, lens=lens, fstop=c.opt('f', .3), focus=(c.opt('fx', 1.2), c.opt('fy', 1.4), .05), shift=(0, c.opt('shy', c.pick(square=.088, wide=.012)))); c.update(); M = np.array(cam.matrix_world)
    # ground points fitted to it: about a point a pixel wherever it looks
    k = c.opt('res', 1.) * max(1., c.w / 1400); nx, ny = int(1500 * k), int(1500 * k / c.aspect * 1.25); u = np.linspace(-.56, .56, nx) * 36 / lens; v = np.linspace(-.66, .5, ny) / c.aspect * 36 / lens + c.opt('shy', c.pick(square=.088, wide=.012)) * 36 / lens
    d = np.stack(np.broadcast_arrays(u[None], v[:, None], -1.), -1) @ M[:3, :3].T; far = 26.; t = np.where(d[..., 2] < -1e-3, -eye.z / np.minimum(d[..., 2], -1e-3), 1e9); rows = (t.max(1) < 60) & (t.min(1) * 1. < far + 8); d, t = d[rows], t[rows]
    X, Y = (eye.x + d[..., 0] * t).astype(np.float32), (eye.y + d[..., 1] * t).astype(np.float32)
    def at_(m, x, y, wrap=0): x, y = np.ascontiguousarray(x, np.float32), np.ascontiguousarray(y, np.float32); m = np.ascontiguousarray(m, np.float32); o = np.zeros(x.shape, np.float32); L.samp(ptr(m), m.shape[0], m.shape[1], ptr(x), ptr(y), ptr(o), ctypes.c_long(x.size), wrap); return o
    grain = lambda lam, s=0: at_(tile[24], X / lam * 24 + s, Y / lam * 24 + s, 1)
    dome = lambda lam, q: np.sqrt(np.clip(.5 + .33 * grain(lam, q), 0, 1))
    # the old network, giving way where the new front has gone over it
    mx, my = X / PX + O[0], O[1] - Y / PX; fd = math.radians(c.opt('fd', 140.)); fx = (-X * math.sin(fd) + Y * math.cos(fd)) / FP + FO[0]; fy = (X * math.cos(fd) + Y * math.sin(fd)) / FP + FO[1]
    gone = at_(fn[4], fx, fy); gone = np.where(gone > 0, gone, 1e4); edge = (600 - gone) / 600 * 760 * FP  # cm behind the front
    alive = np.clip(-edge / .3 + .2, 0, 1); T = np.maximum(net[0], np.maximum(net[3] * .55, net[2] * .22)); G = at_(T, mx, my); old = at_(net[1], mx, my); lt = np.log(np.maximum(G, 1e-4) / c.opt('thr', 1.8)) - 6 * (1 - alive)
    # the oats
    oat, tone, over = np.full(X.shape, -1., np.float32), np.zeros(X.shape, np.float32), np.zeros(X.shape, np.float32)
    for i, p in enumerate(CITY):
        cx, cy = cm(p); a, b2, th = rng.uniform(.36, .43), rng.uniform(.28, .33), rng.uniform(0, 3.14); ph = rng.uniform(0, 6, 4); near = np.hypot(X - cx, Y - cy) < .6
        if not near.any(): continue
        x, y = X[near] - cx, Y[near] - cy; p1, p2 = x * math.cos(th) + y * math.sin(th), -x * math.sin(th) + y * math.cos(th); g = np.arctan2(p2 / b2, p1 / a); q = np.hypot(p1 / a, p2 / b2) / (1 + .05 * np.cos(3 * g + ph[0]) + .04 * np.cos(5 * g + ph[1]) + .025 * np.cos(9 * g + ph[2]) + .02 * np.cos(17 * g + ph[3]))
        fib = at_(tile[24], p1 / .5 * 24 + 90 * i, p2 / .035 * 24, 1); z = np.where(q < 1, .125 * np.sqrt(np.clip(1 - q ** 3, 0, 1)) * (1 + .1 * p1 / a) + .03 * (p1 / a) ** 2 - .035 * np.exp(-(p2 / .022) ** 2) * np.clip(1.1 - q, 0, 1) + (.002 * fib + .0018 * grain(.08, 60 * i)[near]) * (1 - q ** 4), -1.); oat[near] = np.where(z > oat[near], z, oat[near]); tone[near] = np.exp(-(p2 / .03) ** 2) * .4 + .1 * fib + .25 * np.clip(q - .8, 0, 1) * 5; over[near] = np.maximum(over[near], np.clip((1.02 - q) / .3, 0, 1))
    lump = c.opt('lump', .22) * grain(.2) + .06 * grain(.06, 300) + .25 * grain(.6, 70); h1 = c.opt('sig', 3.8) * PX * np.sqrt(np.maximum(2 * (np.minimum(lt, 4.2) + lump * (lt > -.8)), 0))
    lf = np.log(np.maximum(at_(fn[0], fx, fy), 1e-4) / c.opt('fthr', 1.5)); h2 = c.opt('fsig', 3.4) * FP * np.sqrt(np.maximum(2 * (np.minimum(lf, 3.) + lump * 1.1 * (lf > -1)), 0)) * (edge > 0)
    w = .34 + .1 * grain(.9, 9); b = np.clip(edge / w, 0, 2); rim = c.opt('rim', .11) * np.sqrt(np.clip(1 - (1 - b) ** 2, 0, 1)) * (.45 + .6 * dome(.26, 50) + .25 * dome(.1, 120)) * np.where(b < 1, 1, .5 + .5 * np.cos(np.pi * np.clip(b - 1, 0, 1)))
    sm = lambda q: np.clip(q, 0, 1) ** 2 * (3 - 2 * np.clip(q, 0, 1)); web = .013 * sm((lf + 2.6 + .5 * grain(.35, 90)) / 1.8) * (edge > 0) + .010 * sm((lt + 1.1 + .4 * grain(.3, 95)) / 1.2)  # the thin film between and beside the veins
    h = (h1 ** 4 + h2 ** 4 + rim ** 4 + web ** 4) ** .25 * (1 - over * np.clip(c.opt('bare', 1.05) + .4 * grain(.3, 410), 0, 1))
    # what everything stands on, drawn up a little where the slime wets it
    wet = np.clip(np.maximum(lt, lf * (edge > 0)) / 2.4 + 1, 0, 1); agar = .004 * grain(1.7, 33) + .0012 * grain(.3, 77) + .012 * wet ** 2; base = np.maximum(agar, oat) - .004
    m, n, bs = c.material('plasmodium', Base_Color='#ffb800', Roughness=.3, Specular_IOR_Level=c.opt('spec', .2), Subsurface_Weight=1., Coat_Weight=c.opt('coat', .9), Coat_Roughness=.06, Coat_IOR=1.34); bs.inputs['Subsurface Radius'].default_value = (1., 1., .35); bs.inputs['Subsurface Scale'].default_value = c.opt('sss', .04)
    at1 = n('Attribute', attribute_name='thick'); geo = n('NewGeometry'); g1 = n('TexNoise', Scale=26.0, Detail=6.0, Roughness=.65); n.link(geo, 'Position', g1, 'Vector'); g2 = n('TexVoronoi', Scale=70.0); n.link(geo, 'Position', g2, 'Vector')
    mixv = n.math('ADD', n.math('MULTIPLY', (at1, 'Fac'), 5.5), n.math('MULTIPLY', n.math('SUBTRACT', g1, .5), 1.4)); gg = c.opt('gg', 1.); hx = lambda q: '#ff%02x%02x' % (round(255 * (1.055 * (q * gg) ** (1 / 2.4) - .055)), 12); col = n.ramp(mixv, [(0, hx(.52)), (.35, hx(.49)), (.7, hx(.43)), (1, hx(.32))]); n.link(col, 0, bs, 'Base Color')
    bp = n('Bump', Strength=.6, Distance=.016); hh = n.math('ADD', n.math('MULTIPLY', (g2, 'Distance'), -.7), g1); n.link(hh, 0, bp, 'Height'); n.link(bp, 0, bs, 'Normal'); r2 = n.ramp(g1, [(.3, .28), (.7, .5)]); n.link(r2, 0, bs, 'Roughness')
    tl = n('BsdfTranslucent'); tl.inputs[0].default_value = (1., c.opt('tg', .78), .0, 1); n.link(bp, 0, tl, 'Normal'); mx = n('MixShader'); mx.inputs[0].default_value = c.opt('glow', .5); out = next(x for x in m.node_tree.nodes if x.type == 'OUTPUT_MATERIAL'); n.link(bs, 0, mx, 1); n.link(tl, 0, mx, 2); n.link(mx, 0, out, 'Surface')  # the lamp shines through it
    solid(c, 'plasmodium', X, Y, base + h, base - .004, h > .003, m, thick=h)
    m, n, bs = c.material('oat', Base_Color='#cdb98c', Roughness=.55, Subsurface_Weight=.5, Subsurface_Scale=.02, Specular_IOR_Level=.4, Coat_Weight=.35, Coat_Roughness=.25); bs.inputs['Subsurface Radius'].default_value = (1., .8, .5); at1 = n('Attribute', attribute_name='tone'); sp = n('TexNoise', Scale=45.0, Detail=4.0); geo = n('NewGeometry'); n.link(geo, 'Position', sp, 'Vector')
    col = n.ramp(n.math('ADD', (at1, 'Fac'), n.math('MULTIPLY', n.math('SUBTRACT', sp, .5), 1.1)), [(0, '#dccda6'), (.5, '#c4b082'), (1, '#8a6c44')]); n.link(col, 0, bs, 'Base Color'); bp = n('Bump', Strength=.4, Distance=.008); n.link(sp, 0, bp, 'Height'); n.link(bp, 0, bs, 'Normal')
    solid(c, 'oat', X, Y, oat, np.full(X.shape, -.01, np.float32), oat > 0, m, tone=tone)
    m, n, bs = c.material('agar', Base_Color='#060708', Roughness=.2, Specular_IOR_Level=c.opt('aspec', .5), IOR=1.34); at1 = n('Attribute', attribute_name='wet'); at2 = n('Attribute', attribute_name='trace'); t1 = n('TexNoise', Scale=1.6, Detail=8.0, Roughness=.6); geo = n('NewGeometry'); n.link(geo, 'Position', t1, 'Vector')
    ro = n.math('SUBTRACT', n.math('ADD', n.ramp(t1, [(.35, .05), (.7, .17)]), n.math('MULTIPLY', (at2, 'Fac'), .12)), n.math('MULTIPLY', (at1, 'Fac'), .1), clamp=True); n.link(ro, 0, bs, 'Roughness')
    col = n.ramp(n.math('ADD', n.math('MULTIPLY', (at1, 'Fac'), .6), n.math('MULTIPLY', (at2, 'Fac'), .25)), [(0, '#050607'), (1, '#1d1606')]); n.link(col, 0, bs, 'Base Color'); t2 = n('TexNoise', Scale=30.0, Detail=6.0); n.link(geo, 'Position', t2, 'Vector'); bp = n('Bump', Strength=.12, Distance=.01); n.link(t2, 0, bp, 'Height'); n.link(bp, 0, bs, 'Normal')
    ob = c.surface('agar', np.stack([X, Y, agar], -1), m)
    for k_, v_ in (('wet', wet ** 2), ('trace', np.clip(old / 3, 0, 1))): ob.data.attributes.new(k_, 'FLOAT', 'POINT').data.foreach_set('value', v_.astype(np.float32).ravel())
    # condensation: beads of water standing on the bare agar
    import bmesh; ok = np.flatnonzero(((h < .003) & (oat < 0) & (wet < .02) & (np.hypot(X - eye.x, Y - eye.y) < 15)).ravel()); bm = bmesh.new()
    for i in range(c.opt('beads', 420)):
        j = ok[rng.integers(len(ok))]; rr = min(.05, .0085 * rng.lognormal(0, .7)); v = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=rr)['verts']; bmesh.ops.scale(bm, vec=(1, rng.uniform(.8, 1.), .62), verts=v); bmesh.ops.translate(bm, vec=(X.ravel()[j], Y.ravel()[j], agar.ravel()[j] + .12 * rr), verts=v)
    me = bpy.data.meshes.new('beads'); bm.to_mesh(me); bm.free(); me.shade_smooth(); m, n, bs = c.material('water', Base_Color='#ffffff', Roughness=.0, IOR=1.33, Transmission_Weight=1.); me.materials.append(m); c.add(bpy.data.objects.new('beads', me))
    # one lamp, low and beyond, raking back toward us through the yellow
    dim = 1 if c.lit else c.opt('dark', .035); f = Vector((at.x - eye.x, at.y - eye.y, 0)).normalized(); r = Vector((-f.y, f.x, 0)) * -1; la = math.radians(c.opt('lel', 19.)); ld = (f * math.cos(math.radians(c.opt('laz', 38.))) + r * math.sin(math.radians(c.opt('laz', 38.)))) * math.cos(la) + Vector((0, 0, math.sin(la)))
    aim = Vector((c.opt('lx', .9), c.opt('ly', .9), 0)); c.light('SPOT', aim + ld * 26, c.opt('key', 100000.) * dim, '#ffefd6', at=aim, size=c.opt('ls', 2.), angle=c.opt('cone', 24.), blend=1.); hi = f * math.cos(math.radians(52)) + r * .25 + Vector((0, 0, math.sin(math.radians(52)))); tp = c.light('SPOT', aim + hi * 16, c.opt('top', 11000.) * dim, '#ffefd6', at=aim, size=3., angle=c.opt('tcone', 34.), blend=1.); tp.visible_glossy = False; c.light('AREA', eye + Vector((0, 0, 9)) - r * 6, c.opt('fill', 60.) * (1 if c.lit else .35), '#ffe6c8', at=at, size=8.); c.sky('#0e0c0a', .15)
    c.card(at + f * 9 + r * c.opt('cx', 3.) + Vector((0, 0, c.opt('cz', 4.6))), at, (9, 4.5), c.opt('damp', .9), '#f4ead8', edge=1., lit_only=True)  # only the wet agar sees it
    c.scene.view_settings.view_transform = 'Filmic'  # AgX bleaches a bright yellow to tan; Physarum is chrome yellow, amber where it is thick
    c.scene.cycles.sample_clamp_indirect = 6; c.finish.update(exposure=c.opt('ev', .35), bloom=.05, vignette=.4, sat=c.opt('sat', 1.45), look=c.opt('look', 'Very High Contrast'))
