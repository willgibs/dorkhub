/* ================= the body of the globe: its light, its surface and its threads at rest =================
   A ball of fine points under one light, drawn by the graphics card, so fifteen thousand of them cost the page nothing.
   The light stands above and behind it: its edge is bright at the crown and gives out down the sides, the points gather
   along it, and the face turned to the reader stays dark, which is what leaves the composer in the quiet. The points
   are denser over some parts than others, so there is something to see turning. It is all in the page's ink; colour
   belongs to the threads and topics (13-globe.js). Where a browser draws with the processor instead (`soft`: no graphics
   card, or acceleration turned off), one moving globe would take five cores, so there it is drawn once and holds still. */
const COUNT = 15000;
const HEAD = 'precision highp float;uniform mat3 turn;uniform vec3 ball,sun,ink;uniform vec2 room;uniform vec4 calm,words;uniform float dpr,gain,paper,come,said;';
/* how much of the light reaches a point facing n: all of it at the crown, a little of it along the whole edge */
const LIGHT = 'float light(vec3 n){float day=max(0.,dot(n,sun));float edge=pow(1.-abs(n.z),3.);float up=.5-.5*n.y;return day*.9+edge*(.1+.5*up*up);}'
  /* it comes up from the crown, down both sides, as the page arrives */
  + 'float risen(vec2 n){float a=acos(clamp(-n.y,-1.,1.))/3.14159;return smoothstep(a-.12,a+.22,come*1.3);}'
  /* the quiet around the composer, and behind the words on the globe while there are any */
  + 'float hush(vec2 p){return smoothstep(.72,1.7,length((p-calm.xy)/calm.zw))*mix(1.,.12+.88*smoothstep(.55,1.25,length((p-words.xy)/words.zw)),said);}';
const PLACE = 'vec4 put(vec2 p){return vec4(p.x/room.x*2.-1.,1.-p.y/room.y*2.,0.,1.);}';
const SHADERS = {
  /* the edge, what light there is on the body, and the thin air outside it */
  air: ['attribute vec2 at;varying vec2 p;void main(){p=at*room;gl_Position=put(p);}',
    `varying vec2 p;float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 v=(p-ball.xy)/ball.z;float d=length(v);vec2 n=v/max(d,.0001);
    float top=max(0.,dot(n,normalize(sun.xy))),lit=pow(top,2.6),px=(d-1.)*ball.z;
    float line=exp(-px*px/.5)*(.07+mix(.55,.34,paper)*lit);
    float in_=d<1.?light(vec3(v,sqrt(max(0.,1.-d*d))))*mix(.062,.03,paper)+smoothstep(.8,1.,d)*lit*mix(.06,.02,paper):0.;
    float out_=d>1.?exp(-(d-1.)*17.)*lit*mix(.075,.016,paper):0.;
    float a=(line+in_*hush(p)+out_)*risen(n);a+=(grain(p)-.5)/255.;
    gl_FragColor=vec4(ink,1.)*clamp(a,0.,1.);}`],
  points: [`attribute vec4 at;varying float a;void main(){vec3 n=turn*at.xyz;vec2 p=ball.xy+n.xy*ball.z;gl_Position=put(p);
    float l=light(n);a=smoothstep(-.02,.1,n.z)*(.03+l*.8)*mix(.3,1.,at.w)*hush(p)*risen(n.xy/max(length(n.xy),.0001))*gain;
    gl_PointSize=(1.05+.75*at.w+.5*l)*dpr+1.;}`,
  'varying float a;void main(){float r=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(ink,1.)*clamp(a,0.,1.)*(1.-smoothstep(.55,1.,r));}'],
  /* the threads: hairlines over the surface, thinning to nothing at both ends, and hidden by the ball where they pass behind it */
  threads: [`attribute vec4 at;varying float a;void main(){vec3 n=turn*at.xyz;vec2 p=ball.xy+n.xy*ball.z;gl_Position=put(p);
    float r=length(n.xy),shown=n.z>0.?1.:smoothstep(.995,1.01,r);
    a=shown*(.08+.2*light(n/max(length(n),.001)))*(.3+.7*sin(at.w*3.14159))*hush(p)*risen(n.xy/max(r,.0001))*gain;}`,
  'varying float a;void main(){gl_FragColor=vec4(ink,1.)*clamp(a,0.,1.);}'],
};

/* ---------- the surface ---------- */
const smooth = x => { const s = Math.max(0, Math.min(1, x)); return s * s * (3 - 2 * s); };
const roll = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
function noise(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(x - i), v = smooth(y - j), w = smooth(z - k); let sum = 0;
  for (let c = 0; c < 8; c++) { const a = c & 1, b = c >> 1 & 1, d = c >> 2; sum += roll(i + a, j + b, k + d) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w); }
  return sum;
}
let POINTS = /** @type {Float32Array | null} */ (null);
/* spread evenly, each with how dense its part of the world is */
function points() {
  if (POINTS) return POINTS; POINTS = new Float32Array(COUNT * 4);
  for (let i = 0; i < COUNT; i++) {
    const y = -1 + (i + .5) * 2 / COUNT, r = Math.sqrt(1 - y * y), x = Math.cos(i * 2.399963) * r, z = Math.sin(i * 2.399963) * r;
    const n = .6 * noise(x * 1.7 + 5, y * 1.7 + 5, z * 1.7 + 5) + .28 * noise(x * 3.9 + 9, y * 3.9 + 9, z * 3.9 + 9) + .12 * noise(x * 9 + 3, y * 9 + 3, z * 9 + 3);
    POINTS.set([x, y, z, smooth((n - .43) / .14)], i * 4);
  }
  return POINTS;
}

/* one canvas for the visit: a browser allows only so many, and the front page is left and come back to all day */
let KEPT = null;
/** the body's canvas, put first in `stage`, and how to draw on it; null where the browser can't @param {HTMLElement} stage */
export function globeBody(stage) {
  if (!KEPT) KEPT = make();
  if (KEPT) stage.prepend(KEPT.canvas);
  return KEPT;
}
function make() {
  const canvas = document.createElement('canvas'); canvas.className = 'globe globe-body'; canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl) return null;
  /* Chromium names its real renderer only through the extension */
  const plain = String(gl.getParameter(gl.RENDERER)), ext = plain === 'WebKit WebGL' && gl.getExtension('WEBGL_debug_renderer_info');
  const soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : plain);
  let stale = true;
  let kit = /** @type {Record<string, any> | null} */ (null), arcs = /** @type {Float32Array<ArrayBuffer>} */ (new Float32Array(0)), step = 1;
  /** @param {string[]} src */
  const program = src => {
    const p = gl.createProgram();
    [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => { const s = gl.createShader(type); gl.shaderSource(s, HEAD + LIGHT + (i ? '' : PLACE) + src[i]); gl.compileShader(s); gl.attachShader(p, s); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    return { p, at: gl.getAttribLocation(p, 'at'), u: Object.fromEntries(['turn', 'ball', 'sun', 'ink', 'room', 'calm', 'words', 'dpr', 'gain', 'paper', 'come', 'said'].map(n => [n, gl.getUniformLocation(p, n)])) };
  };
  const buffer = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; };
  const build = () => {
    const made = { air: program(SHADERS.air), points: program(SHADERS.points), threads: program(SHADERS.threads) };
    if (!made.air || !made.points || !made.threads) return;
    kit = { ...made, quad: buffer(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])), dust: buffer(points()), lines: buffer(arcs) };
    stale = true; gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  };
  /* the graphics card can be taken away (a laptop asleep, a phone short of memory) and given back */
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; });
  canvas.addEventListener('webglcontextrestored', build);
  build(); if (!kit) return null;
  return {
    canvas, soft,
    /** what is on it is no longer what was drawn */
    get stale() { return stale; },
    /** @param {number} w @param {number} h @param {number} d pixels to a CSS pixel */
    size(w, h, d) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); stale = true; },
    /** the threads, each `n` places long: x, y, z and how far along it is @param {Float32Array<ArrayBuffer>} data @param {number} n */
    threads(data, n) { arcs = data; step = n; if (kit) kit.lines = buffer(arcs); stale = true; },
    /** @param {{ turn: number[], ball: number[], sun: number[], ink: number[], room: number[], calm: number[], words: number[], said: number, dpr: number, gain: number, paper: number, come: number }} o */
    draw(o) {
      if (!kit) return; stale = false;
      gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pen = (prog, buf, size) => {
        const { u } = prog; gl.useProgram(prog.p); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(prog.at); gl.vertexAttribPointer(prog.at, size, gl.FLOAT, false, 0, 0);
        gl.uniformMatrix3fv(u.turn, false, o.turn); gl.uniform3fv(u.ball, o.ball); gl.uniform3fv(u.sun, o.sun); gl.uniform3fv(u.ink, o.ink); gl.uniform2fv(u.room, o.room); gl.uniform4fv(u.calm, o.calm); gl.uniform4fv(u.words, o.words); gl.uniform1f(u.said, o.said);
        gl.uniform1f(u.dpr, o.dpr); gl.uniform1f(u.gain, o.gain); gl.uniform1f(u.paper, o.paper); gl.uniform1f(u.come, o.come);
      };
      pen(kit.air, kit.quad, 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      pen(kit.points, kit.dust, 4); gl.drawArrays(gl.POINTS, 0, COUNT);
      pen(kit.threads, kit.lines, 4); for (let i = 0; i < arcs.length / 4; i += step) gl.drawArrays(gl.LINE_STRIP, i, step);
    },
  };
}
