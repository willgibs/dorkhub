/* ================= the body of the globe: a world at night =================
   A ball of fine points under one light, drawn by the graphics card, so forty thousand of them cost the page nothing.
   The points are the lights of a world: they gather into land around the topics, crowd at each one, and run along the
   threads between them, which are its roads. So what there is to see turning is what there is to read, and a thread that
   lights is its own points lighting. The one light stands above and behind, to the left: the edge is bright there and
   gives out down the other side, and the face turned to the reader stays dark, which leaves the composer in the quiet. It
   is all in the page's ink; colour belongs to what is lit (13-globe.js). Where a browser draws with the processor instead
   (`soft`: no graphics card, or acceleration turned off), one moving globe would take five cores, so there it is drawn
   once and holds still. */
/* the look from close to, which only a wide screen has (13-globe.js), is a file of its own, so a phone never loads it; the
   build has a wide screen fetch it with the page. Null where it couldn't be had: then the usual look does */
let NEAR = /** @type {typeof import('./13-globe-near.js') | null | undefined} */ (undefined);
export const comeNear = () => import('./13-globe-near.js').then(m => { NEAR = m; }, () => { NEAR = null; });
const LAND = 36000, ROAD = 200;
const HEAD = 'precision highp float;uniform mat3 turn;uniform vec3 ball,sun,ink;uniform vec2 room,wave;uniform vec4 calm,words,spark,hue,road;uniform float dpr,come,said,tail;';
/* how much of the light reaches a point facing n: all of it at the crown, a little of it along the whole edge */
const LIGHT = 'float light(vec3 n){float day=max(0.,dot(n,sun));float edge=pow(1.-abs(n.z),3.);float up=.5-.5*n.y;return day*.85+edge*(.08+.45*up*up)*(.45+.55*smoothstep(-.6,.6,-n.x));}'
  /* it comes up from the crown, down both sides, as the page arrives */
  + 'float risen(vec2 n,float late){float a=acos(clamp(-n.y,-1.,1.))/3.14159;return smoothstep(a-.12,a+.22,come*1.45-late);}'
  /* the quiet around the composer; and behind the words on the globe, while there are any */
  + 'float clear(vec2 p){vec2 q=(p-calm.xy)/calm.zw;q*=q;return sqrt(length(q));}'
  + 'float hush(vec2 p){return mix(1.,.1+.9*smoothstep(.55,1.25,length((p-words.xy)/words.zw)),said);}';
const PLACE = 'vec4 put(vec2 p){return vec4(p.x/room.x*2.-1.,1.-p.y/room.y*2.,0.,1.);}';
const SHADERS = {
  /* the edge, what light there is on the body, and the thin air outside it */
  air: ['attribute vec2 at;varying vec2 p;void main(){p=at*room;gl_Position=put(p);}',
    `varying vec2 p;float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 v=(p-ball.xy)/ball.z;float d=length(v);vec2 n=v/max(d,.0001);
    float top=max(0.,dot(n,normalize(sun.xy))),lit=pow(top,2.8),px=(d-1.)*ball.z;
    float line=exp(-px*px/.5)*(.05+.6*lit);
    float in_=d<1.?light(vec3(v,sqrt(max(0.,1.-d*d))))*.062+smoothstep(.8,1.,d)*lit*.075:0.;
    float out_=d>1.?exp(-(d-1.)*17.)*lit*.085:0.;
    float a=(line+in_*smoothstep(.72,1.6,clear(p))+out_)*risen(n,0.);a+=(grain(p)-.5)/255.;
    vec2 g=v-spark.xy;float pool=d<1.?spark.w*exp(-dot(g,g)*hue.w*.8)*.2*smoothstep(1.,.985,d)*smoothstep(.9,1.6,clear(p)):0.;
    gl_FragColor=vec4(ink,1.)*clamp(a,0.,1.)*(1.-pool)+vec4(hue.rgb,1.)*pool;}`],
  /* `at`: a point and how bright it is. `way`: the two topics whose road it is on, and how far along; nowhere for the rest.
     `spark`: a light on the ground, its colour and reach in `hue`; `wave`: a ring going out from it, how far and how strong.
     `road`: the topic a light left, the one it is bound for (or all of them), how far it is, and how strong */
  points: [`attribute vec4 at;attribute vec3 way;varying float a;varying vec3 c;
    float same(float x,float y){return step(abs(x-y),.5);}
    void main(){vec3 n=turn*at.xyz;vec2 p=ball.xy+n.xy*ball.z;gl_Position=put(p);
    float l=light(n),w=at.w,away=distance(n,spark.xyz),ring=(away-wave.x)*24.;
    float glow=spark.w*exp(-away*away*hue.w)+wave.y*exp(-ring*ring);
    float any=step(road.y,-.5),out_=same(way.x,road.x)*max(any,same(way.y,road.y)),back=same(way.y,road.x)*max(any,same(way.x,road.y));
    float past=road.z-mix(1.-way.z,way.z,out_),lit=max(out_,back)*road.w*smoothstep(0.,.015,past)*(.25+.75*exp(-max(0.,past)*tail));
    float rest=w*.6+(.1+1.5*w)*l*.8,box=clear(p);
    a=smoothstep(-.02,.14,n.z)*(rest*smoothstep(.8,1.6,box)+(glow*(.22+1.3*w)+lit*1.25)*smoothstep(1.02,1.4,box))*hush(p)*risen(n.xy/max(length(n.xy),.0001),.3*fract(at.x*917.));
    c=mix(ink,hue.rgb,min(1.,glow*1.6+lit*1.4));gl_PointSize=(.85+.8*w+.25*l+.6*glow+.7*lit)*dpr+1.;}`,
  'varying float a;varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(c,1.)*clamp(a,0.,1.)*(1.-smoothstep(.45,1.,r));}'],
};

/* ---------- the surface ----------
   Made as the page arrives, so it is written to be quick: plain numbers into arrays of a known size. */
const smooth = x => { const s = Math.max(0, Math.min(1, x)); return s * s * (3 - 2 * s); };
let seed = 11; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296, bell = () => (rnd() + rnd() + rnd() - 1.5) * 1.4;
/* smooth noise from a small table of chance, for coordinates above 0 */
let TABLE = /** @type {Float32Array | null} */ (null);
function noise(x, y, z) {
  const T = /** @type {Float32Array} */ (TABLE), i = x | 0, j = y | 0, k = z | 0; let u = x - i, v = y - j, w = z - k; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); w *= w * (3 - 2 * w);
  const at = (i & 15) | (j & 15) << 4 | (k & 15) << 8, X = ((i + 1) & 15) - (i & 15), Y = (((j + 1) & 15) - (j & 15)) << 4, Z = (((k + 1) & 15) - (k & 15)) << 8;
  const line = a => T[a] + (T[a + X] - T[a]) * u, face = a => { const p = line(a); return p + (line(a + Y) - p) * v; }, near = face(at);
  return near + (face(at + Z) - near) * w;
}
/** the world the topics make, the same on every visit @param {number[][]} homes where each topic is
    @param {{ a: number, b: number, arc: number[][] }[]} ways the threads: the topics at their ends, and the places along them */
function world(homes, ways) {
  seed = 11; TABLE = new Float32Array(4096).map(rnd);
  const lights = homes.map((_, i) => 90 + 45 * ways.filter(e => e.a === i || e.b === i).length);
  const land = new Float32Array((LAND + lights.reduce((a, b) => a + b, 0)) * 4), roads = new Float32Array(ways.length * ROAD * 7); let o = 0;
  const put = (to, x, y, z, w) => { const l = 1 / Math.sqrt(x * x + y * y + z * z); to[o++] = x * l; to[o++] = y * l; to[o++] = z * l; to[o++] = w; };
  /* fine and even, each nudged off the lattice, and in no order, so no rows show however many are drawn; bright on land, which lies around the topics, its coast
     wherever the noise puts it; and hardly there at sea */
  const order = Uint32Array.from({ length: LAND }, (_, i) => i); for (let i = LAND - 1; i > 0; i--) { const j = rnd() * (i + 1) | 0, n = order[i]; order[i] = order[j]; order[j] = n; }
  const gap = Math.sqrt(4 * Math.PI / LAND) * 1.15, hx = homes.map(h => h[0]), hy = homes.map(h => h[1]), hz = homes.map(h => h[2]);
  for (let i = 0; i < LAND; i++) {
    const n = order[i], h = -1 + (n + .5) * 2 / LAND, r = Math.sqrt(1 - h * h), x = Math.cos(n * 2.399963) * r + (rnd() - .5) * gap, y = h + (rnd() - .5) * gap, z = Math.sin(n * 2.399963) * r + (rnd() - .5) * gap;
    let near = 0; for (let k = 0; k < hx.length; k++) { const d = hx[k] * x + hy[k] * y + hz[k] * z; if (d > near) near = d; }
    const reach = (near - .9) / .1, coast = noise(x * 2.6 + 9, y * 2.6 + 9, z * 2.6 + 9) * .7 + noise(x * 7 + 11, y * 7 + 11, z * 7 + 11) * .3 - .5;
    put(land, x, y, z, .006 + smooth((reach * .5 + coast * 2.4 - .02) / .3) * (.14 + .16 * rnd()) + .2 * smooth(reach * 1.5 - .6) * rnd());
  }
  /* a topic's own lights, more of them the more it is tied to */
  homes.forEach((c, i) => { for (let k = 0; k < lights[i]; k++) { const s = .008 + .05 * rnd() ** 1.6; put(land, c[0] + bell() * s, c[1] + bell() * s, c[2] + bell() * s, (.25 + .6 * rnd() ** 2) * (1 - s * 9)); } });
  o = 0;
  for (const { a, b, arc } of ways) for (let k = 0; k < ROAD; k++) {
    const s = (k + rnd()) / ROAD, f = s * (arc.length - 1), i = Math.min(arc.length - 2, f | 0), p = arc[i], q = arc[i + 1], g = f - i, off = rnd() < .16 ? .009 : .0016;
    put(roads, p[0] + (q[0] - p[0]) * g + bell() * off, p[1] + (q[1] - p[1]) * g + bell() * off, p[2] + (q[2] - p[2]) * g + bell() * off, .07 + .24 * rnd() ** 2); roads[o++] = a; roads[o++] = b; roads[o++] = s;
  }
  return { land, roads };
}

/* the topics and threads it is a world of */
let LAID = /** @type {{ homes: number[][], ways: { a: number, b: number, arc: number[][] }[] } | null} */ (null);
/* one canvas for the visit: a browser allows only so many, and the front page is left and come back to all day */
let KEPT = null;
/** the body's canvas, put first in `stage`, and how to draw on it; null where the browser can't @param {HTMLElement} stage */
export function globeBody(stage) {
  if (!KEPT) KEPT = make();
  if (KEPT) stage.prepend(KEPT.canvas);
  return KEPT;
}
/** the same world, drawn once on a canvas of its own: the foot of the front page (13-foot.js), while the hero is out of sight. False where
    it can't be @param {HTMLCanvasElement} to @param {number} w @param {number} h @param {number} d @param {any} o as draw's */
export function worldOn(to, w, h, d, o) {
  if (!KEPT || !LAID) return false; const { canvas } = KEPT;
  KEPT.size(w, h, d); KEPT.draw({ ...o, room: [w, h], dpr: d });
  if (to.width !== canvas.width || to.height !== canvas.height) { to.width = canvas.width; to.height = canvas.height; }
  const c = to.getContext('2d'); c.globalCompositeOperation = 'copy'; c.drawImage(canvas, 0, 0); KEPT.clear(); return true;
}
function make() {
  const canvas = document.createElement('canvas'); canvas.className = 'globe globe-body'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  /* Chromium names its real renderer only through the extension */
  const plain = String(gl.getParameter(gl.RENDERER)), ext = plain === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info');
  const soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : plain);
  let stale = true;
  let kit = /** @type {Record<string, any> | null} */ (null), lights = /** @type {ReturnType<typeof world> | null} */ (null);
  /** @param {string[]} src */
  const program = src => {
    const p = gl.createProgram();
    [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + LIGHT + (i ? '' : PLACE) + src[i]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return { p, at: gl.getAttribLocation(p, 'at'), way: gl.getAttribLocation(p, 'way'), u: name => gl.getUniformLocation(p, name) };
  };
  /* where each of what is drawn from (draw's `o`) goes in a program */
  const known = prog => ({ ...prog, u: Object.fromEntries(['turn', 'ball', 'sun', 'ink', 'room', 'wave', 'calm', 'words', 'spark', 'hue', 'road', 'dpr', 'come', 'said', 'tail', 'also', 'homes', 'part', 'dawn', 'rise'].map(n => [n, prog.u(n)])) });
  const fill = () => { if (kit && lights) { kit.land = buffer(lights.land); kit.roads = buffer(lights.roads); } };
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const build = () => {
    const air = program(SHADERS.air), points = program(SHADERS.points); if (!air || !points) return;
    kit = { air: known(air), points: known(points), quad: buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])) }; fill();
    stale = true; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  /* the graphics card can be taken away (a laptop asleep, a phone short of memory) and given back */
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; });
  canvas.addEventListener('webglcontextrestored', build);
  build(); if (!kit) return null;
  /* from close to: made the first time it is asked for */
  const near = (o, pen, from) => {
    if (!NEAR) return NEAR === undefined; const { ALSO, nearShaders, towns } = NEAR;
    if (!kit.near) { const src = nearShaders(LAID.homes.length), town = towns(LAID.homes, LAID.ways), air = program(src.air), points = program(src.points); if (!air || !points) { NEAR = null; return false; } kit.near = { air: known(air), points: known(points), town: buffer(town), n: town.length / 4, halo: buffer(new Float32Array(LAID.homes.flatMap(h => [...h, 1]))), homes: new Float32Array(LAID.homes.flat()) }; }
    const { air, points, town, n, halo, homes } = kit.near, u = points.u;
    pen(air); from(kit.quad, air.at, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    pen(points); gl.uniform3fv(u.homes, homes); gl.uniformMatrix3fv(u.also, false, ALSO[0]); gl.disableVertexAttribArray(points.way); gl.vertexAttrib3f(points.way, -9, -9, 0);
    gl.uniform1f(u.part, 190); from(halo, points.at, 4); gl.drawArrays(gl.POINTS, 0, LAID.homes.length);
    from(kit.land, points.at, 4); ALSO.forEach((m, i) => { gl.uniform1f(u.part, i); gl.uniformMatrix3fv(u.also, false, m); gl.drawArrays(gl.POINTS, 0, LAND); }); gl.uniformMatrix3fv(u.also, false, ALSO[0]);
    gl.uniform1f(u.part, 90); from(town, points.at, 4); gl.drawArrays(gl.POINTS, 0, n);
    gl.uniform1f(u.part, 290); from(kit.roads, points.at, 4, 7); from(kit.roads, points.way, 3, 7, 4); gl.drawArrays(gl.POINTS, 0, lights.roads.length / 7); return true;
  };
  return {
    canvas, soft,
    /** what is on it is no longer what was drawn */
    get stale() { return stale; },
    /** its size, given again only where it is another: that takes longer than a drawing does @param {number} w @param {number} h @param {number} d pixels to a CSS pixel */
    size(w, h, d) { const x = Math.round(w * d), y = Math.round(h * d); if (canvas.width !== x || canvas.height !== y) { canvas.width = x; canvas.height = y; } stale = true; },
    /** nothing on it, until it is next drawn */
    clear() { gl.clear(gl.COLOR_BUFFER_BIT); stale = true; },
    /** what it is a world of @param {number[][]} homes @param {{ a: number, b: number, arc: number[][] }[]} ways */
    world(homes, ways) {
      /* the same world all visit, unless its towns are laid out another way (13-globe.js seat) */
      if (LAID && homes.every((h, i) => h[0] === LAID.homes[i][0])) return;
      lights = world(homes, ways); LAID = { homes, ways }; if (kit) kit.near = null; fill(); stale = true;
    },
    /** @param {{ turn: number[], ball: number[], sun: number[], ink: number[], room: number[], wave: number[], calm: number[], words: number[], spark: number[], hue: number[], road: number[], said: number, dpr: number, come: number, tail: number, dawn?: number[], rise?: number[] }} o */
    draw(o) {
      if (!kit || !lights) return; stale = false;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pen = prog => { gl.useProgram(prog.p); for (const [n, at] of Object.entries(prog.u)) { const v = o[n]; if (!at || v == null) continue; if (n === 'turn' || n === 'also') gl.uniformMatrix3fv(at, false, v); else if (n === 'homes') gl.uniform3fv(at, v); else if (typeof v === 'number') gl.uniform1f(at, v); else gl[`uniform${v.length}fv`](at, v); } };
      const from = (buf, at, size, all = size, skip = 0) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, all * 4, skip * 4); };
      if (o.dawn && LAID && near(o, pen, from)) return;
      const { air, points } = kit;
      pen(air); from(kit.quad, air.at, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      pen(points); from(kit.land, points.at, 4); gl.disableVertexAttribArray(points.way); gl.vertexAttrib3f(points.way, -9, -9, 0);
      /* less of the land for a smaller ball, so it is as fine; then every topic's own lights */
      gl.drawArrays(gl.POINTS, 0, Math.round(LAND * Math.min(1, (o.ball[2] / 640) ** 2))); gl.drawArrays(gl.POINTS, LAND, lights.land.length / 4 - LAND);
      from(kit.roads, points.at, 4, 7); from(kit.roads, points.way, 3, 7, 4); gl.drawArrays(gl.POINTS, 0, lights.roads.length / 7);
    },
  };
}
