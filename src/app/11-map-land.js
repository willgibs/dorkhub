/* ================= the land of Your world, drawn by the graphics card =================
   The front page's globe again, close enough to stand on: a ball of fine points under one light, with land that rises from
   it. The map is flat where it is kept (src/shared/atlas.js); here it is laid over the ball about wherever it is looked at
   from, so the middle of the view is always true and the rest falls away to a horizon. The points come in levels, each four
   times finer than the last and fixed to the ground, so going closer brings up new ones between those already there.
   Ground stands in front of ground behind it. It is all in the page's ink; colour is a topic's kind.
   Where a browser draws with the processor instead (`soft`), there are fewer points and nothing glides.
   This keeps no state but what is on the card: 11-map-paint.js says what to draw. */
import { heightAt, noise } from '../shared/atlas.js';

const TOP = 128, CELL = 5, HOME = 64;

/* ---------- where a point of the map is on screen ----------
   `eye`: { x, y, k } what is in the middle and how close; `ball`: the ball's radius in the map's units; `tilt`: how far it is
   leaned back; `rise`: how high the highest ground stands. The shader does the same. */
/** @typedef {{ x: number, y: number, k: number, ball: number, tilt: number, rise: number, cx: number, cy: number }} Eye */
/** @param {Eye} e @param {number} x @param {number} y @param {number} [up] height @param {number[]} [out] x, y, and how much it faces the reader: under 0 is over the horizon */
export function project(e, x, y, up = 0, out = [0, 0, 0]) {
  const dx = (x - e.x) / e.ball, dy = (y - e.y) / e.ball, a = Math.hypot(dx, dy), s = a > 1e-6 ? Math.sin(Math.min(a, Math.PI)) / a : 1, r = 1 + up / e.ball, nx = dx * s * r, ny = dy * s * r, nz = Math.cos(Math.min(a, Math.PI)) * r, c = Math.cos(e.tilt), t = Math.sin(e.tilt), px = e.ball * e.k;
  out[0] = e.cx + nx * px; out[1] = e.cy + (ny * c - nz * t + t) * px; out[2] = nz * c + ny * t; return out;
}
/** the point of the map under a point of the screen; off the ball, the nearest on its edge @param {Eye} e @param {number} sx @param {number} sy @returns {[number, number]} */
export function unproject(e, sx, sy) {
  const px = e.ball * e.k, c = Math.cos(e.tilt), t = Math.sin(e.tilt); let u = (sx - e.cx) / px, v = (sy - e.cy) / px - t; const l = Math.hypot(u, v); if (l > .9995) { u *= .9995 / l; v *= .9995 / l; }
  const w = Math.sqrt(Math.max(0, 1 - u * u - v * v)), ny = v * c + w * t, nz = -v * t + w * c, a = Math.acos(Math.max(-1, Math.min(1, nz))), s = Math.sin(a) || 1; return [e.x + u * a / s * e.ball, e.y + ny * a / s * e.ball];
}

const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2D;
uniform vec4 eye,field;uniform vec2 room,mid,tilt;uniform vec3 ink,sun;uniform float dpr,fat,paper,come,gain,rise;
uniform sampler2D high,near,places;
float hash(ivec3 p){uint h=uint(p.x)*374761393u^uint(p.y)*668265263u^uint(p.z)*2246822519u;h=(h^(h>>13))*1274126177u;h^=h>>16;h*=3266489917u;h^=h>>15;return float(h&0xffffffu)/16777216.;}
/* the height of the ground, over 0 being land; outside the field it is deep water */
float cellOf(ivec2 i){ivec2 n=textureSize(high,0);if(i.x<0||i.y<0||i.x>=n.x||i.y>=n.y)return -.5;return texelFetch(high,i,0).r;}
float height(vec2 p){vec2 q=(p-field.xy)/field.z;ivec2 i=ivec2(floor(q));vec2 f=q-vec2(i);return mix(mix(cellOf(i),cellOf(i+ivec2(1,0)),f.x),mix(cellOf(i+ivec2(0,1)),cellOf(i+ivec2(1,1)),f.x),f.y);}
/* on the ball, leaned back: screen x and y about the middle, and how much it faces the reader */
vec3 lean(vec3 n){return vec3(n.x,n.y*tilt.x-n.z*tilt.y,n.z*tilt.x+n.y*tilt.y);}
vec3 onBall(vec2 p){vec2 d=(p-eye.xy)/eye.w;float a=length(d);if(a>3.)return vec3(0.,0.,-1.);float s=a>1e-5?sin(a)/a:1.;return vec3(d*s,cos(a));}
vec4 put(vec3 l){vec2 s=mid+(l.xy+vec2(0.,tilt.y))*eye.w*eye.z;return vec4(s.x/room.x*2.-1.,1.-s.y/room.y*2.,-l.z*.5,1.);}
vec2 screen(vec3 l){return mid+(l.xy+vec2(0.,tilt.y))*eye.w*eye.z;}
/* the one light, behind and to the left: the edge of the ball catches all of it */
float rim(vec3 l){float e=pow(1.-clamp(l.z,0.,1.),3.),up=.5-.5*l.y;return e*(.1+.62*up*up)*(.5+.5*smoothstep(-.7,.6,-l.x));}
`;
/* what is by a stretch of ground: how far the places near it have come up, how much of its ink it has, and the colour on it */
const BY = `
vec4 colour;float inkBy;
float landUp(vec2 p,float r1,float r2){
  ivec2 n=textureSize(near,0);ivec2 i=ivec2((p-field.xy)/(field.z*2.)+vec2(r1,r2)-.5);colour=vec4(0.);inkBy=1.;if(i.x<0||i.y<0||i.x>=n.x||i.y>=n.y)return 0.;
  vec4 w=texelFetch(near,i,0);float up=0.;for(int k=0;k<4;k++){int j=int(w[k]);if(j<0)continue;vec4 a=texelFetch(places,ivec2(j,0),0),b=texelFetch(places,ivec2(j,1),0);vec2 d=(p-a.xy)/vec2(112.,80.);float r=length(d);
    if(k==0)inkBy=a.w;up=max(up,smoothstep(0.,1.,(a.z*1.6-r)/.62));vec2 q=(p-a.xy)/vec2(64.,56.);float g=b.a*exp(-dot(q,q));if(g>colour.a)colour=vec4(b.rgb,g);}
  return up;}
`;
const SRC = {
  /* the ball itself: its bright edge, the little light on it, and the thin air outside */
  air: [`void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);gl_Position=vec4(q*2.-1.,.9999,1.);}`,
    `out vec4 o;float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
    void main(){vec2 s=vec2(gl_FragCoord.x,room.y*dpr-gl_FragCoord.y)/dpr,v=(s-mid)/(eye.w*eye.z)-vec2(0.,tilt.y);float d=length(v),R=eye.w*eye.z;vec2 n=v/max(d,1e-4);
    float top=max(0.,dot(n,normalize(sun.xy))),lit=pow(top,2.4),px=(d-1.)*R;
    float line=exp(-px*px/.5)*(.05+mix(.6,.36,paper)*lit),body=d<1.?rim(vec3(v,sqrt(1.-d*d)))*mix(.09,.035,paper):0.,out_=d>1.?exp(-(d-1.)*17.)*lit*mix(.085,.02,paper):0.;
    float a=(line+body+out_)*come;a+=a>.002?(grain(s)-.5)/255.:0.;o=vec4(ink,1.)*clamp(a,0.,1.);}`],
  /* the ground as a surface, which hides what is behind it, with a little of the light on it */
  skin: [`uniform vec4 patch_;uniform ivec2 grid;out float lit;${BY}
    void main(){int q=gl_VertexID/6,c=gl_VertexID%6;ivec2 i=ivec2(q%grid.x,q/grid.x)+(c==0?ivec2(0):c==1||c==3?ivec2(1,0):c==4?ivec2(1):ivec2(0,1));
    vec2 p=patch_.xy+vec2(i)*patch_.zw;float up=landUp(p,.5,.5),e=height(p),h=mix(-.06,e,up);float gx=height(p+vec2(6.,0.))-e,gy=height(p+vec2(0.,6.))-e;
    vec3 n=onBall(p);vec3 l=lean(n*(1.+max(h,0.)*rise/eye.w));vec3 m=lean(normalize(n-vec3(gx,gy,0.)*up*rise/6.));gl_Position=l.z<-.05?vec4(2.,2.,2.,1.):put(l);
    lit=h>0.?(.2+.8*max(0.,dot(m,sun)))*inkBy:0.;}`,
    `uniform vec3 base;in float lit;out vec4 o;void main(){float a=lit*mix(.1,.05,paper);if(lit<=0.)discard;o=vec4(mix(base,ink,a),1.);}`],
  /* the points of one level: `cells` the first of them and how many across, `size` how far apart, `shown` how far this level has come in */
  dots: [`uniform ivec4 cells;uniform float size,shown,sea;uniform int level;uniform sampler2D words;out float a;out vec3 c;${BY}
    void main(){ivec2 i=cells.xy+ivec2(gl_VertexID%cells.z,gl_VertexID/cells.z);a=0.;c=ink;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;
    vec2 p=(vec2(i)+.04+.92*vec2(hash(ivec3(i,level*4+1)),hash(ivec3(i,level*4+2))))*size;float r=hash(ivec3(i,level*4+3)),q=hash(ivec3(i,level*4+4));
    vec3 n=onBall(p);vec3 flat_=lean(n);if(flat_.z<-.12)return;float e=height(p),up=landUp(p,r,q),h=mix(-.06,e,up);if(h<=0.&&sea<.5&&r>.3)return;
    float edge=rim(flat_),w;vec3 l=flat_;
    if(h<=0.){float by=exp(min(e,0.)*11.)*up;float line=(exp(-pow((e+.1)*34.,2.))+.7*exp(-pow((e+.23)*30.,2.))+.45*exp(-pow((e+.36)*28.,2.)))*up;if(q>.35+.65*max(by*step(e,0.),line)+edge)return;w=.02+.05*r+by*(.04+.12*r)*inkBy+line*(.05+.2*r)*inkBy+edge*(.5+.6*r);w*=smoothstep(-.01,.03,flat_.z);}
    else{float gx=height(p+vec2(5.,0.))-e,gy=height(p+vec2(0.,5.))-e;vec3 m=lean(normalize(n-vec3(gx,gy,0.)*up*rise/5.));l=lean(n*(1.+h*rise/eye.w));
      float day=max(0.,dot(m,sun)),shore=exp(-h*26.);w=(.035+.075*r+pow(day,1.7)*(.5+.75*r)+shore*(.1+.34*r))*inkBy+edge*.4*r;if(q>.8+shore)w*=.5;}
    vec2 s=screen(l);if(s.x<-4.||s.y<-4.||s.x>room.x+4.||s.y>room.y+4.)return;
    float g=colour.a*(h>0.?1.:.35);if(g>.02){float t=smoothstep(.02,.5,g);w+=g*(.12+.9*w);if(hash(ivec3(i,level*4+9))<t*1.15)c=colour.rgb;}
    float word=texture(words,s/room).r;w*=(1.-word)*come*shown*gain;if(w<.012)return;
    a=min(1.,w);l.z+=.004;gl_Position=put(l);gl_PointSize=(mix(1.15,1.05,paper)+.55*min(1.,w)+.35*edge)*fat+1.;}`,
    `in float a;in vec3 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(c,1.)*a*(1.-smoothstep(.5,1.,r));if(o.a<.004)discard;}`],
  /* lights with a place of their own: the ones crowded at a topic, and along the ways between. `at`: where, how bright, how high over the ground.
     `of`: the row and column their ink and colour are kept at */
  marks: [`layout(location=0)in vec4 at;layout(location=1)in vec2 of;uniform sampler2D words;uniform vec4 all;uniform vec2 part;uniform float close;out float a;out vec3 c;
    void main(){a=0.;c=ink;gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;vec2 p=at.xy;float w=at.z,up=1.;vec3 hue=ink;
    if(of.x>=0.){vec4 k=texelFetch(places,ivec2(int(of.x),0),0),b=texelFetch(places,ivec2(int(of.x),1),0),d=texelFetch(places,ivec2(int(of.x),2),0);p=k.xy+(at.xy)*close;up=k.z;w*=d.x*smoothstep(0.,.8,up);hue=mix(ink,b.rgb,d.y);}
    else{w*=all.a;hue=all.rgb;if(of.y<part.x||of.y>part.y||(all.a<1.&&fract(of.y*977.3)>eye.z*1.25-.1))return;w*=1.+1.6*exp(-(part.y-of.y)*18.)*step(part.y,.999);}
    vec3 n=onBall(p);float h=max(0.,height(p))*up*rise+at.w+.6;vec3 l=lean(n*(1.+h/eye.w));if(l.z<0.&&at.w<=0.)return;vec2 s=screen(l);if(l.z<-.02)return;
    float word=texture(words,s/room).r;w*=(1.-word)*come*smoothstep(-.02,.1,l.z);if(w<.012)return;a=min(1.,w);c=hue;l.z+=at.w>0.?.05:.008;gl_Position=put(l);gl_PointSize=(1.2+.7*min(1.,w))*fat+1.;}`,
    `in float a;in vec3 c;out vec4 o;void main(){float r=length(gl_PointCoord-.5)*2.;o=vec4(c,1.)*a*(1.-smoothstep(.45,1.,r));if(o.a<.004)discard;}`],
};
const UNIFORMS = ['eye', 'field', 'room', 'mid', 'tilt', 'ink', 'sun', 'dpr', 'fat', 'paper', 'come', 'gain', 'rise', 'high', 'near', 'places', 'words', 'patch_', 'grid', 'base', 'cells', 'size', 'shown', 'sea', 'level', 'all', 'part', 'close'];

/* a browser allows only so many of these at once, so one that is done with is used again */
/** @type {any[]} */ const SPARE = [];
export function takeLand() { while (SPARE.length) { const land = SPARE.pop(); if (!land.gl.isContextLost()) return land; } return make(); }
export const leaveLand = (/** @type {any} */ land) => { if (!land) return; land.canvas.remove(); land.back = null; if (SPARE.length < 3) SPARE.push(land); else land.gl.getExtension('WEBGL_lose_context')?.loseContext(); };

function make() {
  const canvas = document.createElement('canvas'); canvas.className = 'mp-land'; canvas.setAttribute('aria-hidden', 'true');
  const gl = /** @type {WebGL2RenderingContext | null} */ (canvas.getContext('webgl2', { alpha: true, antialias: false, depth: true, premultipliedAlpha: true, preserveDrawingBuffer: false })); if (!gl) return null;
  const ext = gl.getExtension('WEBGL_debug_renderer_info'), soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
  /** @type {any} */ let kit = null; /** @type {any} */ let world = null;
  const program = (/** @type {string[]} */ src) => {
    const p = /** @type {WebGLProgram} */ (gl.createProgram()); [gl.VERTEX_SHADER, gl.FRAGMENT_SHADER].forEach((type, i) => { const s = /** @type {WebGLShader} */ (gl.createShader(type)); gl.shaderSource(s, HEAD + src[i]); gl.compileShader(s); gl.attachShader(p, s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) console.warn('map', gl.getShaderInfoLog(s)); });
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null; return { p, u: Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(p, n)])) };
  };
  const texture = (/** @type {number} */ filter) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const build = () => {
    const air = program(SRC.air), skin = program(SRC.skin), dots = program(SRC.dots), marks = program(SRC.marks); if (!air || !skin || !dots || !marks) return;
    kit = { air, skin, dots, marks, high: texture(gl.NEAREST), near: texture(gl.NEAREST), places: texture(gl.NEAREST), words: texture(gl.LINEAR), homes: gl.createBuffer(), roads: gl.createBuffer(), lines: gl.createBuffer(), none: gl.createVertexArray(), marksOf: gl.createVertexArray() };
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); if (world) fill();
  };
  const fill = () => {
    gl.bindTexture(gl.TEXTURE_2D, kit.high); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, world.w, world.h, 0, gl.RED, gl.FLOAT, world.high);
    gl.bindTexture(gl.TEXTURE_2D, kit.near); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, world.nw, world.nh, 0, gl.RGBA, gl.FLOAT, world.near);
    gl.bindBuffer(gl.ARRAY_BUFFER, kit.homes); gl.bufferData(gl.ARRAY_BUFFER, world.homes, gl.STATIC_DRAW); gl.bindBuffer(gl.ARRAY_BUFFER, kit.roads); gl.bufferData(gl.ARRAY_BUFFER, world.roads.pts, gl.STATIC_DRAW);
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); kit = null; }); canvas.addEventListener('webglcontextrestored', () => { build(); land.back?.(); });
  build(); if (!kit) return null;
  const land = {
    canvas, gl, soft, /** @type {(() => void) | null} */ back: null, get ready() { return !!kit; },
    size(/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d) { canvas.width = Math.round(w * d); canvas.height = Math.round(h * d); },
    /** what it is a world of @param {any} data from landOf */
    world(data) { world = data; if (kit) fill(); },
    /** @param {any} o */
    draw(o) {
      if (!kit || !world) return; const { eye, w, h, dpr } = o; gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 0); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, kit.places); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, Math.max(1, o.places.length / 12), 3, 0, gl.RGBA, gl.FLOAT, o.places.length ? o.places : new Float32Array(12));
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, kit.words); gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, o.words.w, o.words.h, 0, gl.RED, gl.UNSIGNED_BYTE, o.words.at);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, kit.high); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, kit.near);
      const pen = (/** @type {any} */ g) => { const u = g.u; gl.useProgram(g.p); gl.uniform4f(u.eye, eye.x, eye.y, eye.k, eye.ball); gl.uniform4f(u.field, world.x0, world.y0, CELL, 0); gl.uniform2f(u.room, w, h); gl.uniform2f(u.mid, eye.cx, eye.cy); gl.uniform2f(u.tilt, Math.cos(eye.tilt), Math.sin(eye.tilt)); gl.uniform3fv(u.ink, o.ink); gl.uniform3fv(u.sun, o.sun); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.fat, dpr * o.fat); gl.uniform1f(u.paper, o.paper); gl.uniform1f(u.come, o.come); gl.uniform1f(u.gain, o.gain); gl.uniform1f(u.rise, eye.rise); gl.uniform1i(u.high, 0); gl.uniform1i(u.near, 1); gl.uniform1i(u.places, 2); gl.uniform1i(u.words, 3); return u; };
      gl.bindVertexArray(kit.none); gl.disable(gl.DEPTH_TEST); pen(kit.air); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      /* what of the map is in sight */
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i <= 12; i++) for (const [sx, sy] of [[w * i / 12, 0], [w * i / 12, h], [0, h * i / 12], [w, h * i / 12]]) { const [x, y] = unproject(eye, sx, sy); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
      y1 += eye.rise; const L = { x0: Math.max(x0, world.x0), y0: Math.max(y0, world.y0), x1: Math.min(x1, world.x0 + world.w * CELL), y1: Math.min(y1, world.y0 + world.h * CELL) }, landIn = L.x1 > L.x0 && L.y1 > L.y0;
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
      if (landIn && o.places.length) { const u = pen(kit.skin), step = Math.max(CELL * .8, 3.2 / eye.k) * (soft ? 3 : 1), gx = Math.min(420, Math.ceil((L.x1 - L.x0) / step)), gy = Math.min(320, Math.ceil((L.y1 - L.y0) / step)); gl.uniform4f(u.patch_, L.x0, L.y0, (L.x1 - L.x0) / gx, (L.y1 - L.y0) / gy); gl.uniform2i(u.grid, gx, gy); gl.uniform3fv(u.base, o.base); gl.drawArrays(gl.TRIANGLES, 0, gx * gy * 6); }
      gl.depthMask(false);
      { const u = pen(kit.dots), gap = o.gap / eye.k, level = Math.max(0, Math.log2(TOP / gap)), full = Math.floor(level), into = level - full;
        for (let l = Math.max(0, full - 4); l <= full + (soft ? 0 : 1); l++) {
          const shown = l <= full ? 1 : into; if (shown < .02) continue; const s = TOP / 2 ** l, sea = l <= full - 1, box = sea ? { x0, y0, x1, y1 } : L; if (!sea && !landIn) continue; const i0 = Math.floor(box.x0 / s), j0 = Math.floor(box.y0 / s), nx = Math.ceil(box.x1 / s) - i0, ny = Math.ceil(box.y1 / s) - j0; if (nx < 1 || ny < 1) continue;
          gl.uniform4i(u.cells, i0, j0, nx, ny); gl.uniform1f(u.size, s); gl.uniform1f(u.shown, shown); gl.uniform1f(u.sea, sea ? 1 : 0); gl.uniform1i(u.level, l); gl.drawArrays(gl.POINTS, 0, Math.min(nx * ny, 900000)); } }
      { const u = pen(kit.marks); gl.bindVertexArray(kit.marksOf); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
        const from = (/** @type {any} */ b) => { gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); };
        gl.uniform1f(u.close, o.close); if (o.places.length) { from(kit.homes); gl.drawArrays(gl.POINTS, 0, world.homes.length / 6); }
        /* the ways between, which stay where they are, then those being drawn now */
        from(kit.roads); gl.uniform2f(u.part, 0, 1); world.roads.at.forEach((/** @type {number[]} */ [at, n], /** @type {number} */ i) => { if (o.roads[i] < .01) return; gl.uniform4f(u.all, o.ink[0], o.ink[1], o.ink[2], o.roads[i]); gl.drawArrays(gl.POINTS, at, n); });
        for (const r of o.lines) { gl.bindBuffer(gl.ARRAY_BUFFER, kit.lines); gl.bufferData(gl.ARRAY_BUFFER, r.pts, gl.DYNAMIC_DRAW); from(kit.lines); gl.uniform4f(u.all, r.hue[0], r.hue[1], r.hue[2], r.a); gl.uniform2f(u.part, r.from, r.to); gl.drawArrays(gl.POINTS, 0, r.pts.length / 6); }
        gl.bindVertexArray(null); }
    },
  };
  return land;
}

/* ---------- what the card is given for one layout ---------- */
const at3 = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483647); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const bell = (/** @type {number} */ a, /** @type {number} */ b) => (at3(a, b, 1) + at3(a, b, 2) + at3(a, b, 3) - 1.5) * 1.4;
/** How high the ground is drawn. A page is a summit, the higher the more it is tied to, and the ties within a region are the
    ridges between; the rest is low hills, down to the coast. @param {any} atlas @param {any} g its ground @param {number} w @param {number} h */
function reliefOf({ places, ties }, g, w, h) {
  const top = new Float32Array(w * h), high = new Float32Array(w * h);
  const raise = (/** @type {number} */ ax, /** @type {number} */ ay, /** @type {number} */ bx, /** @type {number} */ by, /** @type {number} */ reach, /** @type {number} */ from, /** @type {number} */ to, /** @type {number} */ sharp) => {
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - reach - g.x0) / CELL)), i1 = Math.min(w - 1, Math.ceil((Math.max(ax, bx) + reach - g.x0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(ay, by) - reach - g.y0) / CELL)), j1 = Math.min(h - 1, Math.ceil((Math.max(ay, by) + reach - g.y0) / CELL)), lx = bx - ax, ly = by - ay, l2 = lx * lx + ly * ly;
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = g.x0 + i * CELL, y = g.y0 + j * CELL, s = l2 ? Math.max(0, Math.min(1, ((x - ax) * lx + (y - ay) * ly) / l2)) : 0, d = Math.hypot(x - ax - lx * s, y - ay - ly * s) / reach * (.72 + .56 * noise(x / 17 + 3, y / 17 + 60)); if (d >= 1) continue;
      const e = (from + (to - from) * (l2 ? 1 - 4 * s * (1 - s) * .55 : 1)) * (1 - d) ** sharp, o = j * w + i; if (e > top[o]) top[o] = e;
    }
  };
  places.forEach((/** @type {any} */ p) => raise(p.x, p.y, p.x, p.y, 66, 0, summitOf(p), 1.7));
  for (const t of ties) { const p = places[t.a], q = places[t.b]; if (p.region !== q.region && !p.pair && !q.pair || !t.link && !t.went) continue; raise(p.x, p.y, q.x, q.y, 34, 0, Math.min(summitOf(p), summitOf(q)) * .82, 1.5); }
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o++) {
    const x = g.x0 + i * CELL, y = g.y0 + j * CELL, e = heightAt(g, x, y); if (e <= 0) { high[o] = Math.max(-.5, e); continue; }
    const fold = 1 - Math.abs(noise(x / 30 + 11, y / 30 + 31) * 2 - 1), fine = 1 - Math.abs(noise(x / 13 + 51, y / 13 + 5) * 2 - 1), in_ = Math.min(1, e / .46), low = .012 + in_ * (.05 + .2 * fold * fold + .05 * fine);
    high[o] = low + top[o] * Math.min(1, in_ * 1.5) * (.86 + .28 * fine);
  }
  return high;
}
/** how high a page's summit is */
const summitOf = (/** @type {any} */ p) => (p.pair ? .3 : .36 + Math.min(p.deg, 10) * .034);
/** @param {any} atlas @param {any} g its ground */
export function landOf(atlas, g) {
  const w = Math.ceil(g.w * g.cell / CELL), h = Math.ceil(g.h * g.cell / CELL), high = reliefOf(atlas, g, w, h), nw = Math.ceil(w / 2), nh = Math.ceil(h / 2), near = new Float32Array(nw * nh * 4);
  for (let j = 0, o = 0; j < nh; j++) for (let i = 0; i < nw; i++, o += 4) { const n = (Math.min(g.h - 1, Math.round(j * 2 * CELL / g.cell)) * g.w + Math.min(g.w - 1, Math.round(i * 2 * CELL / g.cell))) * 4; for (let k = 0; k < 4; k++) near[o + k] = g.whose[n + k]; }
  /** @type {number[]} */ const homes = []; atlas.places.forEach((/** @type {any} */ p, /** @type {number} */ i) => { const n = HOME + Math.min(p.deg, 12) * 14; for (let k = 0; k < n; k++) { const s = 3 + 20 * at3(i, k, 9) ** 1.7; homes.push(bell(i, k * 2) * s, bell(i, k * 2 + 1) * s, (.3 + .7 * at3(i, k, 8) ** 2) * (1 - s / 32), 0, i, 0); } });
  /* the ways between pages: within a region along the ground, and from one land to another over the water, as a flight goes */
  /** @type {number[][]} */ const at = [], all = []; let sum = 0; atlas.ties.forEach((/** @type {any} */ t, /** @type {number} */ i) => { const p = atlas.places[t.a], q = atlas.places[t.b], pts = t.went || t.link ? wayOf(p, q, i + 1, p.region === q.region ? 0 : Math.hypot(p.x - q.x, p.y - q.y) * .17) : new Float32Array(0); at.push([sum, pts.length / 6]); sum += pts.length / 6; all.push(/** @type {any} */ (pts)); });
  const roads = new Float32Array(sum * 6); let o = 0; for (const a of all) { roads.set(a, o); o += a.length; }
  return { x0: g.x0, y0: g.y0, w, h, high, nw, nh, near, homes: new Float32Array(homes), roads: { pts: roads, at }, tops: atlas.places.map((/** @type {any} */ p) => { const u = (p.x - g.x0) / CELL, v = (p.y - g.y0) / CELL, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, o = j * w + i; return Math.max(0, (high[o] * (1 - a) + high[o + 1] * a) * (1 - b) + (high[o + w] * (1 - a) + high[o + w + 1] * a) * b); }) };
}
/** a way between two places, as points: along the ground, or `over` it, as a flight goes @param {{ x: number, y: number }} p @param {{ x: number, y: number }} q @param {number} seed @param {number} [over] */
export function wayOf(p, q, seed, over = 0) {
  const d = Math.hypot(q.x - p.x, q.y - p.y), n = Math.max(2, Math.round(d / (over ? 1.5 : 2.2))), out = new Float32Array(n * 6), bend = (at3(seed, 7, 5) - .5) * .3, nx = -(q.y - p.y) * bend, ny = (q.x - p.x) * bend;
  for (let k = 0; k < n; k++) { const s = (k + at3(seed, k, 4)) / n, b = 2 * s * (1 - s), off = at3(seed, k, 6) < .14 ? 3.2 : .6; out.set([p.x + (q.x - p.x) * s + nx * b + bell(seed, k) * off, p.y + (q.y - p.y) * s + ny * b + bell(k, seed) * off, .16 + .4 * at3(seed, k, 7) ** 2, over * 4 * s * (1 - s), -1, s], k * 6); }
  return out;
}
