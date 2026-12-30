/* ================= the light of Your world, to compare (trial) =================
   What the four looks (11-yw-looks.js) are drawn from: points of light, gathered into towns where a page was read and strung along the
   roads between them, on as many balls as a look asks for, or on none, as stars. And the lit air around a ball. It is the hero's
   world (13-globe-near.js), made of what one reader has read. */
/* what a point carries: where it is and how bright (4), its region and the two topics it belongs to (3), its colour (3) */
export const EACH = 10;
const HEAD = `precision highp float;uniform mat3 turn;uniform vec3 ball,ink,hue;uniform vec2 room,cam;uniform float dpr,upto,alpha,tinted,size,flat_,soft_,near_;uniform vec4 on,was,hush_;`;
const POINTS = [`attribute vec4 at;attribute vec3 who;attribute vec3 tint;varying float a;varying vec3 c;varying float k;
  float same(float x,float y){return step(abs(x-y),.5);}
  float level(float who_,vec4 s){return s.x<-.5?1.:mix(1.,mix(.13,1.,same(who_,s.x)),s.y);}
  void main(){vec3 n=flat_>.5?vec3(0.,0.,1.):turn*at.xyz;vec2 p=flat_>.5?ball.xy+(at.xy-cam*at.z)*ball.z:ball.xy+n.xy*ball.z;
  gl_Position=vec4(p.x/room.x*2.-1.,1.-p.y/room.y*2.,0.,1.);
  float up=min(who.y<0.?1.:clamp(upto-who.y,0.,1.),who.z<0.?1.:clamp(upto-who.z,0.,1.));
  float mine=max(max(same(who.y,on.z),same(who.z,on.z))*on.w,max(same(who.y,was.z),same(who.z,was.z))*was.w);
  float lv=level(who.x,on)*level(who.x,was);
  /* the furthest are lost in the lit air */
  float seen=flat_>.5?1.:smoothstep(.0,.2,n.z)*(.4+.6*smoothstep(.05,.55,n.z));
  vec2 q=(p-hush_.xy)/hush_.zw;float quiet=mix(.12,1.,smoothstep(.6,1.3,length(q)));
  float r=fract(sin(dot(at.xyz,vec3(127.1,311.7,74.7)))*43758.5453);
  a=at.w*alpha*up*max(lv,mine)*seen*quiet*(1.+1.7*mine);c=mix(mix(ink,tint,tinted),tint,mine*.85);k=at.w;
  gl_PointSize=((.7+1.15*at.w+.5*pow(r,9.))*size+.55*mine)*dpr*(1.+near_*max(0.,n.z-.4))+.8;}`,
`varying float a;varying vec3 c;varying float k;void main(){float r=length(gl_PointCoord-.5)*2.;float s=soft_>.5?exp(-r*r*5.)*(1.-r):1.-smoothstep(.4,1.,r);gl_FragColor=vec4(c,1.)*clamp(a*max(s,0.),0.,1.);}`];
/* the edge of a ball, the air lit from behind it, and a little of that light on its body. `sun`: where along the edge the light is (from
   the top, clockwise), how wide it lies, how strong; `body`: how much of the ball itself is seen */
const AIR = ['attribute vec2 at;varying vec2 p;void main(){p=at*room;gl_Position=vec4(at.x*2.-1.,1.-at.y*2.,0.,1.);}',
  `varying vec2 p;uniform vec4 sun,land_;uniform float air_;
  float h31(vec3 q){q=fract(q*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
  float vn(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);}
  float ridge(float v,float k){return pow(1.-abs(2.*v-1.),k);}
  float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
  void main(){vec2 v=p-ball.xy;float d=length(v),h=d-ball.z,k=clamp(ball.z/1500.,.1,1.2);if(h>1100.*k+60.){discard;}
  float t=atan(v.x,-v.y)-sun.x;t=mod(t+3.14159,6.28318)-3.14159;float u=t/sun.y,uu=u*u,core=exp(-uu*2.2),mid=1./(1.+uu*1.5),far=1./(1.+uu*.35),s=sun.z;
  float line,low,mist,sky;
  if(h>0.){line=exp(-h/.8);low=exp(-h/((3.+15.*core*s)*k+.6))*mid*s;mist=exp(-h/((16.+50.*mid*s)*k+1.))*mid*s;sky=exp(-h/((60.+135.*far*s)*k+2.))*far*s;}
  else{line=exp(h/.8);low=exp(h/((2.+5.*core)*k+.5))*mid*s;mist=exp(h/((14.+44.*core)*k+1.))*mid*s*.6;sky=exp(h/(150.*k+2.))*far*s*.5;}
  vec3 warm=mix(hue,vec3(1.),.8),soft=mix(hue,ink,.1);
  float edge=line*(.1+.66*mid*s);vec3 l=mix(ink,warm,.6)*edge+warm*low*.6*air_+mix(soft,warm,.3*core)*mist*.38*air_+soft*sky*.21*air_;
  float a=edge+(low*.6+mist*.38+sky*.21)*air_;
  /* its body is a shade off the dark around it, so it hides what is behind */
  if(h<0.){float b=clamp(-h/1.5,0.,1.)*sun.w;l=l+vec3(.016,.017,.021)*b*(1.-a);a=max(a,b);}
  /* and its ground: a web of small lights over the land, which run together from here */
  if(h<-1.5&&land_.x>0.){vec3 n=vec3(v/ball.z,sqrt(max(0.,1.-d*d/(ball.z*ball.z)))),o=n*turn+land_.z;float f=land_.y,land=smoothstep(.4,.58,vn(o*3.1*f+4.)*.6+vn(o*8.3*f+9.)*.4),big=ridge(vn(o*14.*f+21.),9.),mid_=ridge(vn(o*31.*f+3.),7.),fine=ridge(vn(o*83.*f+5.),4.),dust=vn(o*240.*f);
    vec2 q=(p-hush_.xy)/hush_.zw;float quiet=mix(.1,1.,smoothstep(.6,1.3,length(q)));
    float g=land*(.05+.5*big*(.35+.65*fine)+.34*mid_*fine+.1*fine*dust)*(.45+.55*dust)*smoothstep(0.,.3,n.z)*quiet*land_.x;l+=ink*g;a+=g;}
  l*=alpha;a*=alpha;float n=(grain(p)+grain(p+7.31)-1.)/255.;gl_FragColor=vec4(clamp(l,0.,1.)+n*step(.002,a),clamp(a,0.,1.));}`];
const NAMES = ['turn', 'ball', 'ink', 'hue', 'room', 'cam', 'dpr', 'upto', 'alpha', 'tinted', 'size', 'flat_', 'soft_', 'near_', 'on', 'was', 'hush_', 'sun', 'air_', 'land_'];

/* one for the visit: a browser allows only so many */
let KEPT = /** @type {any} */ (null);
/** @returns {{ canvas: HTMLCanvasElement, soft: boolean, size: (w: number, h: number, d: number) => void, load: (data: Float32Array) => void, draw: (scene: any) => void } | null} */
export const lights = () => (KEPT ||= make());
function make() {
  const canvas = document.createElement('canvas'); canvas.className = 'yw-gl'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true }); if (!gl) return null;
  const plain = String(gl.getParameter(gl.RENDERER)), ext = plain === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : plain);
  let kit = /** @type {any} */ (null), held = /** @type {Float32Array | null} */ (null);
  const program = (/** @type {string[]} */ src) => {
    const p = gl.createProgram(); [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => { const s = /** @type {WebGLShader} */ (gl.createShader(type)); gl.shaderSource(s, HEAD + src[i]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p);
    return { p, u: Object.fromEntries(NAMES.map(n => [n, gl.getUniformLocation(p, n)])), a: Object.fromEntries(['at', 'who', 'tint'].map(n => [n, gl.getAttribLocation(p, n)])) };
  };
  const buffer = (/** @type {Float32Array} */ data) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const build = () => { kit = { points: program(POINTS), air: program(AIR), quad: buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])), data: held && buffer(held) }; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; }); canvas.addEventListener('webglcontextrestored', build); build();
  const set = (/** @type {any} */ prog, /** @type {any} */ o) => { for (const n of NAMES) { const v = o[n], at = prog.u[n]; if (at == null || v == null) continue; if (n === 'turn') gl.uniformMatrix3fv(at, false, v); else if (typeof v === 'number') gl.uniform1f(at, v); else /** @type {any} */ (gl)[`uniform${v.length}fv`](at, v); } };
  return {
    canvas, soft,
    size(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) { const x = Math.round(w * d), y = Math.round(h * d); if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; } },
    load(/** @type {Float32Array} */ data) { held = data; if (!kit) return; if (kit.data) gl.deleteBuffer(kit.data); kit.data = buffer(data); },
    /** @param {{ all: any, parts: any[] }} scene all: what every part shares. A part is `air`, or a run of the points: `from`, `count` */
    draw({ all, parts }) {
      if (!kit) return; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); let last = null;
      for (const o of parts) {
        const prog = o.sun ? kit.air : kit.points;
        if (prog !== last) {
          gl.useProgram(prog.p); last = prog; for (let i = 0; i < 3; i++) gl.disableVertexAttribArray(i);
          if (o.sun) { gl.bindBuffer(gl.ARRAY_BUFFER, kit.quad); gl.enableVertexAttribArray(prog.a.at); gl.vertexAttribPointer(prog.a.at, 2, gl.FLOAT, false, 0, 0); }
          else { if (!kit.data) return; gl.bindBuffer(gl.ARRAY_BUFFER, kit.data); [['at', 4, 0], ['who', 3, 4], ['tint', 3, 7]].forEach(([n, size, skip]) => { const at = prog.a[n]; if (at < 0) return; gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, /** @type {number} */ (size), gl.FLOAT, false, EACH * 4, /** @type {number} */ (skip) * 4); }); }
        }
        set(prog, { ...all, ...o }); if (o.sun) gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); else if (o.count > 0) gl.drawArrays(gl.POINTS, o.from, o.count);
      }
    },
  };
}

/* ---------- making the points ---------- */
let seed = 11; export const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296; export const reseed = (n = 11) => { seed = n; };
export const bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.4;
let TABLE = /** @type {Float32Array | null} */ (null);
/** smooth noise, 0 to 1 @param {number} x @param {number} y @param {number} z */
export function noise(x, y, z) {
  if (!TABLE) { const was = seed; seed = 5; TABLE = new Float32Array(4096).map(rnd); seed = was; } const T = TABLE;
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const g = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => /** @type {Float32Array} */ (T)[(a & 15) | (b & 15) << 4 | (c & 15) << 8], mix = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;
  return mix(mix(mix(g(i, j, k), g(i + 1, j, k), u), mix(g(i, j + 1, k), g(i + 1, j + 1, k), u), v), mix(mix(g(i, j, k + 1), g(i + 1, j, k + 1), u), mix(g(i, j + 1, k + 1), g(i + 1, j + 1, k + 1), u), v), w);
}
/** how much of a web of lights runs through here, 0 to 1 */
export const web = (/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ f, /** @type {number} */ sharp) => (1 - Math.abs(2 * noise(x * f + 40, y * f + 40, z * f + 40) - 1)) ** sharp;
/** a list of points that grows */
export function pen(room = 60000) {
  let a = new Float32Array(room * EACH), n = 0;
  return {
    get n() { return n; }, get data() { return a.subarray(0, n * EACH); },
    put(/** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z, /** @type {number} */ w, /** @type {number} */ g, /** @type {number} */ p, /** @type {number} */ q, /** @type {number[]} */ c) {
      if ((n + 1) * EACH > a.length) { const b = new Float32Array(a.length * 2); b.set(a); a = b; }
      const o = n++ * EACH; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = w; a[o + 4] = g; a[o + 5] = p; a[o + 6] = q; a[o + 7] = c[0]; a[o + 8] = c[1]; a[o + 9] = c[2];
    },
  };
}
