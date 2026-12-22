"""Snowflakes: one stellar dendrite, grown by Gravner and Griffeath's snow crystal model (2008) under changing weather, cast in clear ice and lit from behind over dark wool.
Lengths are in units of half a millimetre or so: the crystal is 2 units from middle to tip, about 4 mm across in life."""
import ctypes, hashlib, math, os, subprocess
import numpy as np
from mathutils import Vector
from kit import Nodes, blur

GROW = r'''
#include <stdlib.h>
#include <string.h>
// Gravner and Griffeath's mesoscopic snow crystal (2008). Axial hex grid N x N; stages: n rows of {radius to reach, rho, beta, alpha, theta, kappa, mu, gamma}
int grow(int N,int R,int maxt,const float*st,int ns,float sigma,unsigned seed,float*c,float*T,int*steps){
  size_t M=(size_t)N*N; float*d=malloc(M*4),*e=malloc(M*4),*K=calloc(M,4),*b=calloc(M,4); unsigned char*a=calloc(M,1),*in=calloc(M,1); int h=N/2; int o[6]={1,-1,N,-N,N-1,1-N};
  unsigned x=seed*2654435761u+1; int s=0; float rho=st[1]; memset(c,0,M*4); for(size_t i=0;i<M;i++){T[i]=-1;d[i]=e[i]=rho;}
  int*lo=malloc(N*4),*hi=malloc(N*4); for(int y=0;y<N;y++){int v=y-h,l=-R,r=R; if(-R-v>l)l=-R-v; if(R-v<r)r=R-v; lo[y]=l+h; hi[y]=r+h; if(abs(v)<=R)for(int i=lo[y];i<=hi[y];i++)in[y*N+i]=1;}
  size_t C=(size_t)h*N+h; a[C]=1;c[C]=1;d[C]=0;T[C]=0; for(int k=0;k<6;k++)K[C+o[k]]+=1; int rad=0,cap=4096,n=0; size_t*L=malloc(M*sizeof(size_t)); for(int k=0;k<6;k++)L[n++]=C+o[k]; unsigned char*q=calloc(M,1); for(int i=0;i<n;i++)q[L[i]]=1; q[C]=1; size_t*A=malloc(M*sizeof(size_t));
  int t=0; for(;t<maxt;t++){ while(s<ns-1&&rad>=st[s*8])s++; const float*p=st+s*8; if(rad>=st[(ns-1)*8])break; float be=p[2],al=p[3],th=p[4],ka=p[5],mu=p[6],ga=p[7];
    if(p[1]!=rho){float f=p[1]/rho; for(size_t i=0;i<M;i++)d[i]*=f; rho=p[1];}
    for(int y=h-R+1;y<h+R;y++){float*D=d+y*N,*E=e+y*N,*k=K+y*N;unsigned char*aa=a+y*N; int l=lo[y]+1,r=hi[y]-1;
      for(int i=l;i<=r;i++)E[i]=(D[i]*(1.f+k[i])+D[i-1]+D[i+1]+D[i-N]+D[i+N]+D[i+N-1]+D[i-N+1])*(1.f/7)*(aa[i]?0.f:1.f);
}
    {float*z=d;d=e;e=z;}
    for(int i=0;i<n;i++){size_t j=L[i]; b[j]+=(1-ka)*d[j]; c[j]+=ka*d[j]; d[j]=0;}
    int m=0; for(int i=0;i<n;i++){size_t j=L[i]; int k=(int)K[j],g=0; if(k<=2)g=b[j]>=be; else if(k==3){g=b[j]>=1; if(!g&&b[j]>=al){float u=d[j]; for(int z=0;z<6;z++)u+=d[j+o[z]]; g=u<th;}} else g=1; if(g)A[m++]=j;}
    for(int i=0;i<m;i++){size_t j=A[i]; a[j]=1; c[j]+=b[j]; b[j]=0; d[j]=0; T[j]=t+1; int v=(int)(j/N)-h,u=(int)(j%N)-h,w=abs(u+v),rr=abs(u)>abs(v)?abs(u):abs(v); if(w>rr)rr=w; if(rr>rad)rad=rr; for(int z=0;z<6;z++)K[j+o[z]]+=1;}
    if(m){int w=0; for(int i=0;i<n;i++)if(!a[L[i]])L[w++]=L[i]; n=w; for(int i=0;i<m;i++)for(int z=0;z<6;z++){size_t j=A[i]+o[z]; if(!q[j]&&in[j]){q[j]=1;L[n++]=j;}}}
    for(int i=0;i<n;i++){size_t j=L[i]; d[j]+=mu*b[j]+ga*c[j]; b[j]*=1-mu; c[j]*=1-ga;}
    if(sigma>0)for(int i=0;i<n;i++){x^=x<<13;x^=x>>17;x^=x<<5; d[L[i]]*=(x&1024)?1+sigma:1-sigma;}
    if(rad>=R-3)break; }
  *steps=t; for(size_t i=0;i<M;i++)if(!a[i])c[i]=0; free(d);free(e);free(K);free(b);free(a);free(in);free(lo);free(hi);free(L);free(q);free(A); return rad; }
// distance to the nearest zero cell, squared (Felzenszwalb)
static void d1(const float*f,float*d,int n,int*v,float*z){int k=0;v[0]=0;z[0]=-1e20f;z[1]=1e20f;for(int q=1;q<n;q++){float s;for(;;){int p=v[k];s=((f[q]+(float)q*q)-(f[p]+(float)p*p))/(2.f*(q-p));if(s<=z[k]&&k>0)k--;else break;}k++;v[k]=q;z[k]=s;z[k+1]=1e20f;}k=0;for(int q=0;q<n;q++){while(z[k+1]<q)k++;d[q]=(float)(q-v[k])*(q-v[k])+f[v[k]];}}
void edt(float*a,int h,int w){int m=h>w?h:w;float*f=malloc(m*4),*d=malloc(m*4),*z=malloc((m+1)*4);int*v=malloc(m*4);for(int x=0;x<w;x++){for(int y=0;y<h;y++)f[y]=a[y*w+x];d1(f,d,h,v,z);for(int y=0;y<h;y++)a[y*w+x]=d[y];}
 for(int y=0;y<h;y++){memcpy(f,a+y*w,w*4);d1(f,a+y*w,w,v,z);}free(f);free(d);free(z);free(v);}
'''
# the weather it fell through: until the arms are this long (in cells), rho, beta, alpha, theta, kappa, mu, gamma as in the paper
PLATE, FERN, LEAF = (.38, 1.06, .35, .112, .001, .14, .00006), (.6, 1.3, .08, .025, .003, .07, .00005), (.45, 1.3, .08, .025, .003, .07, .00005)
STAGES = [(110, *PLATE), (260, *FERN), (350, *LEAF), (440, *PLATE)]
R = 440


def lib(c):
    f = os.path.join(c.work, '.grow'); src = f + '.c'
    if not os.path.exists(src) or open(src).read() != GROW: open(src, 'w').write(GROW); subprocess.run(['clang', '-O3', '-ffast-math', '-shared', '-o', f + '.dylib', src], check=True)
    return ctypes.CDLL(f + '.dylib')


def keep(c, name, make, *key):
    """Like c.cached, but only what it depends on makes it again: growing takes a minute."""
    f = os.path.join(c.work, f".{name}-{hashlib.md5(repr(key).encode()).hexdigest()[:10]}.npy")
    if not os.path.exists(f): np.save(f[:-4] + '.tmp.npy', make()); os.replace(f[:-4] + '.tmp.npy', f)
    return np.load(f)


ptr = lambda a: a.ctypes.data_as(ctypes.POINTER(ctypes.c_float))


def grown(c):
    N, st = 1100, np.float32(STAGES); m, T, s = np.zeros((N, N), np.float32), np.zeros((N, N), np.float32), ctypes.c_int()
    lib(c).grow(N, 540, 200000, ptr(st), len(st), ctypes.c_float(2e-5), ctypes.c_uint(c.opt('seed', 1)), ptr(m), ptr(T), ctypes.byref(s)); return np.stack([m, T])


def fields(c, sub, crystal):
    """The crystal on a square grid, sub samples a cell: is it ice, how much ice, when it froze, how far from the edge (in cells)."""
    m, T = crystal; N = m.shape[0]; h = N // 2; S = int(2 * 455 * sub) | 1; y, x = (np.mgrid[0:S, 0:S].astype(np.float32) - S // 2) / sub
    v = y / (3 ** .5 / 2) + h; u = x - (v - h) / 2 + h; v, u = np.clip(v, 0, N - 1.01), np.clip(u, 0, N - 1.01); i, j = np.floor(v).astype(int), np.floor(u).astype(int); fv, fu = v - i, u - j; up = fu + fv > 1
    def at(a):  # linear on the lattice's own triangles
        p, q, r = a[i, j + 1], a[i + 1, j], np.where(up, a[i + 1, j + 1], a[i, j]); return np.where(up, r * (fu + fv - 1) + p * (1 - fv) + q * (1 - fu), r * (1 - fu - fv) + p * fu + q * fv).astype(np.float32)
    ice = (m > 0).astype(np.float32); a = blur(at(ice), .75 * sub); 
    d = np.where(a > .5, 1e12, 0).astype(np.float32); lib(c).edt(ptr(d), S, S); d = np.sqrt(d) / sub
    fill = lambda s: blur(at(m), s * sub) / (blur(at(ice), s * sub) + 1e-3)
    return np.stack([a, fill(.55), fill(2.2), d, blur(at(np.maximum(T, 0)), 1.5 * sub) / (blur(at(ice), 1.5 * sub) + 1e-3)]).astype(np.float32)


def crystal(c, mat):
    sub, seed = c.opt('sub', 3.), c.opt('seed', 1)
    a, fine, soft, d, T = keep(c, 'fields', lambda: fields(c, sub, keep(c, 'grown', lambda: grown(c), STAGES, seed, GROW)), sub, STAGES, seed, GROW); S = a.shape[0]; k = 2. / R
    inside = a > .5; lo, hi = np.percentile(fine[inside][::50], (3, 97)); f, s = [np.clip((q - lo) / (hi - lo), -.2, 1.6) for q in (fine, soft)]
    w = c.opt('bevel', 2.8); e = np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1)); rim = np.exp(-((d - 5.) / 2.4) ** 2)
    step = lambda n, h: h * sum(1 / (1 + np.exp(-(T - t) / (t * .012))) for t in np.geomspace(300, T.max() * .9, n))
    top = e * (c.opt('thick', 4.5) + c.opt('fine', 2.6) * f + c.opt('soft', 5.) * s + c.opt('rim', 1.2) * rim - step(9, c.opt('step', .6))); bot = -e * (c.opt('thick', 4.5) * .7 + 1.2 * f + 1.5 * s)
    # keep the cells that touch ice, and pull their outer corners onto the crystal's edge
    y, x = (np.mgrid[0:S, 0:S].astype(np.float32) - S // 2) / sub; gy, gx = np.gradient(a, 1 / sub); g = gx ** 2 + gy ** 2 + 1e-4; t = np.where(inside, 0, np.clip((.5 - a) / g, 0, 1.2 / np.sqrt(g) / sub))
    X, Y = x + gx * t, y + gy * t; cells = inside[:-1, :-1] | inside[1:, :-1] | inside[:-1, 1:] | inside[1:, 1:]; idx = np.arange(S * S).reshape(S, S)
    q = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1)[cells]; used = np.unique(q); new = np.full(S * S, -1); new[used] = np.arange(len(used)); q = new[q]; n = len(used)
    edge = ~inside.ravel()[used]; P = lambda z: np.stack([X.ravel()[used], Y.ravel()[used], np.where(edge, 0, z.ravel()[used])], 1); bmap = np.where(edge, np.arange(n), np.arange(n) + n)
    V = np.concatenate([P(top), P(bot)]) * k; F = np.concatenate([q, bmap[q][:, ::-1]]).astype(np.int32)
    import bpy; me = bpy.data.meshes.new('ice'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype(np.float32).ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.ravel()); me.polygons.add(len(F))
    me.polygons.foreach_set('loop_start', np.arange(0, F.size, 4, dtype=np.int32)); me.update(calc_edges=True); me.validate(); me.shade_smooth(); me.materials.append(mat); return c.add(bpy.data.objects.new('ice', me))


def ice(c):
    import bpy
    m = bpy.data.materials.new('ice'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = Nodes(t); o = n('OutputMaterial')
    g = n('BsdfGlass', IOR=1.31, Roughness=c.opt('rough', .012)); g.inputs['Color'].default_value = (.975, .99, 1, 1); geo = n('NewGeometry')
    tex = n('TexNoise', Scale=60.0, Detail=5.0); n.link(geo, 'Position', tex, 'Vector'); b = n('Bump', Strength=c.opt('bump', .05), Distance=.004); n.link(tex, 0, b, 'Height'); n.link(b, 0, g, 'Normal')
    tr = n('BsdfTransparent'); tr.inputs[0].default_value = (.8, .85, .9, 1); lp = n('LightPath'); mx = n('MixShader'); n.link(lp, 'Is Shadow Ray', mx, 0); n.link(g, 0, mx, 1); n.link(tr, 0, mx, 2); n.link(mx, 0, o, 'Surface'); return m


def rime(c, ob, mat, rng):
    """A few cloud droplets that froze on as it fell: clear beads some 30 thousandths of a millimetre across."""
    import bpy, bmesh
    me = ob.data; V = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', V); V = V.reshape(-1, 3); V = V[V[:, 2] > .012]; bm = bmesh.new(); hubs = V[rng.integers(0, len(V), 9)]
    for i in range(c.opt('beads', 46)):
        near = hubs[rng.integers(9)] + rng.normal(0, .16, 3) if i % 3 else V[rng.integers(len(V))]; p = V[np.argmin(((V[:, :2] - near[:2]) ** 2).sum(1))]; r = .0075 * rng.lognormal(.25, .42)
        v = bmesh.ops.create_icosphere(bm, subdivisions=3, radius=r)['verts']; bmesh.ops.scale(bm, vec=(1, rng.uniform(.85, 1), .8), verts=v); bmesh.ops.translate(bm, vec=(p[0], p[1], p[2] + r * .35), verts=v)
    m = bpy.data.meshes.new('rime'); bm.to_mesh(m); bm.free(); m.shade_smooth(); m.materials.append(mat); o = c.add(bpy.data.objects.new('rime', m)); o.parent = ob


def wool(c, rng):
    """Dark wool: loose fibres about as thick as a side branch, crimped, heaped up toward the crystal and thinning out below it."""
    import bpy
    m, n, b = c.material('wool', Base_Color=c.opt('dye', '#2b2520'), Roughness=.55, Specular_IOR_Level=.6, Sheen_Weight=.2)
    cu = bpy.data.curves.new('wool', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = 1; cu.bevel_resolution = 3; cu.materials.append(m)
    for i in range(c.opt('hairs', 900)):
        z = -c.opt('deep', 1.5) - abs(rng.normal(0, .8)); p = np.array([rng.uniform(-3.6, 3.6), rng.uniform(-3, 4.5), z]); a = rng.normal(.5, .9); M = 70; ds = rng.uniform(.03, .06)
        wob = np.cumsum(rng.normal(0, .06, M)) + rng.uniform(.3, 1.1) * np.sin(np.arange(M) * rng.uniform(.12, .4) + rng.uniform(0, 6)); th = a + wob; lift = rng.uniform(.05, .28) * np.sin(np.arange(M) * rng.uniform(.1, .25) + rng.uniform(0, 6))
        P = p + np.stack([np.cumsum(np.cos(th)), np.cumsum(np.sin(th)), np.cumsum(lift)], 1) * ds; P -= P[M // 2] - p; P[:, 2] = np.minimum(P[:, 2], -.6)
        s = cu.splines.new('POLY'); s.points.add(M - 1); s.points.foreach_set('co', np.concatenate([P, np.ones((M, 1))], 1).astype(np.float32).ravel()); s.points.foreach_set('radius', np.full(M, rng.uniform(.008, .017), np.float32)); s.use_smooth = True
    return c.add(bpy.data.objects.new('wool', cu))


def lamps(c, lobes, ring):
    """The light, told by direction and never seen itself, only what the ice bends or mirrors toward us: soft lobes (direction, width in degrees, strength, colour) and a faint ring round the line of sight, the way a dark-field microscope is lit."""
    from kit import rgb
    t = c.world.node_tree; n = Nodes(t); bg = next(x for x in t.nodes if x.type == 'BACKGROUND'); d = n('TexCoord'); total = None
    def add(v, col, k):
        nonlocal total
        m = n('VectorMath', operation='SCALE'); m.inputs[0].default_value = rgb(col); n.link(v, 0, m, 'Scale'); q = n.math('MULTIPLY', v, k); n.link(q, 0, m, 'Scale')
        if total is None: total = m
        else: a = n('VectorMath', operation='ADD'); n.link(total, 0, a, 0); n.link(m, 0, a, 1); total = a
    def dot(v):
        x = n('VectorMath', operation='DOT_PRODUCT'); n.link(d, 'Generated', x, 0); x.inputs[1].default_value = tuple(v); return (x, 'Value')
    for v, w, k, col in lobes: add(n.math('EXPONENT', n.math('MULTIPLY', n.math('SUBTRACT', dot(v), 1.), 1 / (1 - math.cos(math.radians(w))))), col, k)
    fwd, inner, outer, k, col, side, low = ring; a = n.math('ARCCOSINE', dot(fwd)); r = n.ramp(n.math('DIVIDE', a, math.radians(90)), [(inner / 90, 0), ((inner + 9) / 90, 1), (outer / 90, .35), (min(.99, outer * 1.7 / 90), 0)]); add(n.math('MULTIPLY', r, n.math('MULTIPLY_ADD', dot(side), .5 - low / 2, .5 + low / 2)), col, k)
    lp = n('LightPath'); s = n.math('SUBTRACT', 1., (lp, 'Is Camera Ray')); n.link(total, 0, bg, 'Color'); n.link(s, 0, bg, 'Strength'); c.scene.cycles.use_auto_tile = False; c.world.cycles.sampling_method = 'MANUAL'; c.world.cycles.sample_map_resolution = 1024


def scene(c):
    if '@' in c.state: st, o = c.state.split('@'); c.opts = {**c.opts, **dict(q.split('=') for q in o.split('+'))}; c.lit = st == 'lit'  # several tries in one run: --state lit@el=50+f=.3,lit@el=60
    rng = np.random.default_rng(5); gl = ice(c); ob = crystal(c, gl); rime(c, ob, gl, np.random.default_rng(c.opt('drops', 8))); ob.rotation_euler = (math.radians(c.opt('tx', 0.)), math.radians(c.opt('ty', 0.)), math.radians(c.opt('spin', -27.))); wool(c, rng)
    el, az, D = math.radians(c.opt('el', 50.)), math.radians(c.opt('az', 0.)), c.opt('dist', 9.); at = Vector((c.opt('ax', c.pick(square=-.3, wide=-.74)), c.opt('ay', c.pick(square=.44, wide=.24)), 0)); back = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    c.camera(at + back * D, at, lens=c.opt('lens', c.pick(square=128., wide=100.)), fstop=c.opt('f', .5), focus=(c.opt('fx', .1), c.opt('fy', -.1), 0), roll=c.opt('roll', 0.))
    fwd = -back; right = Vector((math.cos(az), math.sin(az), 0)); up = right.cross(fwd); dim = 1 if c.lit else c.opt('dark', .04)
    def off(phi, th): p, t = math.radians(phi), math.radians(th); return fwd * math.cos(t) + (right * math.cos(p) + up * math.sin(p)) * math.sin(t)  # th degrees off the line of sight, toward phi (0 right, 90 up)
    n = ob.rotation_euler.to_matrix() @ Vector((0, 0, 1)); mir = fwd - 2 * fwd.dot(n) * n; sheen = (mir + Vector((c.opt('sx', .25), c.opt('sy', .12), 0))).normalized()
    lamps(c, [(off(c.opt('kphi', 60.), c.opt('kth', 27.)), 13., c.opt('key', 18.) * dim, '#a9cbff'), (off(c.opt('kphi', 60.) + 8, c.opt('kth', 27.) + 3), 3., c.opt('hot', 130.) * dim, '#e6f0ff'),
              (off(c.opt('wphi', 235.), c.opt('wth', 31.)), c.opt('ww', 7.), c.opt('warm', 15.) * (c.lit * 1.), c.opt('warmc', '#ffa02a')), (sheen, c.opt('sw', 11.), c.opt('sheen', 2.2) * dim, '#9fc2ff')], (fwd, c.opt('inner', 11.), c.opt('outer', 42.), c.opt('ring', 2.5) * dim, c.opt('ringc', '#7aa6ff'), off(c.opt('kphi', 60.), 90), c.opt('low', .25)))
    c.light('AREA', (2.5, 6, 1.6), c.opt('rimw', 24.) * dim, '#c9b9a6', at=(0, 0, -1.6), size=2.)
    c.scene.cycles.max_bounces = 16; c.scene.cycles.transmission_bounces = 14; c.scene.cycles.sample_clamp_indirect = 0
    c.finish.update(exposure=c.opt('ev', .4), bloom=.06, vignette=.4, look=c.opt('look', 'AgX - Medium High Contrast'))
