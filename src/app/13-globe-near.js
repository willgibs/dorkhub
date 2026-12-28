/* ================= the globe from close to: its edge a horizon, and the sun about to come over it =================
   Drawn by 13-globe-body.js in place of its usual look, for the front pages that ask for it (13-fronts.js). So near, one point
   every thirty pixels is only dust: here the lights gather, thick at each topic, thinner along its roads, in webs over the land and
   hardly any at sea, and there are enough of them, small enough, to be a country seen at night. The air over the edge is lit
   from behind, white where the sun is and in the colour of whatever is lit further out. */
export const LAYERS = 22;
/** @param {number} n how many topics there are */
export const nearShaders = n => {
  /* where on the ball there is land, and how its lights are strung over it: a web of roads, and a finer one between them */
  const WEB = `float h31(vec3 q){q=fract(q*.1031);q+=dot(q,q.zyx+31.32);return fract((q.x+q.y)*q.z);}
    float vn(vec3 q){vec3 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h31(i),h31(i+e.yxx),f.x),mix(h31(i+e.xyx),h31(i+e.yyx),f.x),f.y),mix(mix(h31(i+e.xxy),h31(i+e.yxy),f.x),mix(h31(i+e.xyy),h31(i+e.yyy),f.x),f.y),f.z);}
    float ridge(float v,float k){return pow(1.-abs(2.*v-1.),k);}
    float landAt(vec3 o){return smoothstep(.41,.57,vn(o*3.1+4.)*.6+vn(o*8.3+9.)*.4);}`;
  const LANDS = `uniform vec3 homes[${n}];uniform mat3 also;uniform float part;${WEB}`;
  return {
    /* `dawn`: the light's colour and strength. `rise`: where along the edge the sun is, how wide its light lies, how far it is up */
    air: ['attribute vec2 at;varying vec2 p;void main(){p=at*room;gl_Position=put(p);}',
      `varying vec2 p;uniform vec4 dawn;uniform vec3 rise;${WEB}float grain(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 v=p-ball.xy;float d=length(v),h=d-ball.z,u=(atan(v.x,-v.y)*ball.z-rise.x)/rise.y,uu=u*u;
      float core=exp(-uu*2.2),mid=1./(1.+uu*1.5),far=1./(1.+uu*.22),s=dawn.w;
      float line,low,mist,sky;
      if(h>0.){line=exp(-h/.8);low=exp(-h/(3.+15.*core*s))*mid*s;mist=exp(-h/(16.+50.*mid*s))*mid*s;sky=exp(-h/(60.+135.*far*s))*far*s;}
      else{line=exp(h/.8);low=exp(h/(2.+5.*core))*mid*s;mist=exp(h/(12.+34.*core))*mid*s*.55;sky=exp(h/130.)*far*s*.42;}
      vec3 warm=mix(dawn.rgb,vec3(1.),mix(.82,.1,paper)),soft=mix(dawn.rgb,ink,.12);
      float edge=line*(.1+mix(.62,.34,paper)*mid*s);vec3 l=mix(ink,warm,.6)*edge+warm*low*mix(.62,.2,paper)+mix(soft,warm,.35*core)*mist*mix(.36,.15,paper)+soft*sky*mix(.2,.1,paper);
      float a=edge+low*mix(.62,.2,paper)+mist*mix(.36,.15,paper)+sky*mix(.2,.1,paper);
      vec2 g=v/ball.z-spark.xy;float pool=d<ball.z?spark.w*exp(-dot(g,g)*hue.w*2.2)*mix(.2,.14,paper)*smoothstep(0.,-14.,h)*smoothstep(.9,1.6,clear(p)):0.;
      /* the ground: its lights run together from here, brightest where the webs cross */
      if(h<-2.){vec3 n=vec3(v/ball.z,sqrt(max(0.,1.-d*d/(ball.z*ball.z)))),o=n*turn;float land=landAt(o),big=ridge(vn(o*14.+21.),9.),mid_=ridge(vn(o*31.+3.),7.),fine=ridge(vn(o*83.+5.),4.),dust=vn(o*240.);
        float g_=land*(.05+.5*big*(.35+.65*fine)+.34*mid_*fine+.1*fine*dust)*(.45+.55*dust)*smoothstep(0.,.3,n.z)*smoothstep(.86,1.5,clear(p))*hush(p)*come;l+=ink*g_*mix(.3,.2,paper);a+=g_*mix(.3,.2,paper);}
      float n=(grain(p)+grain(p+7.31)-1.)/255.;l=l*(1.-pool)+hue.rgb*pool;a=clamp(a*(1.-pool)+pool,0.,1.);
      gl_FragColor=vec4(clamp(l,0.,1.)+n*step(.002,a),a);}`],
    /* `part`: the land, drawn over and over, each time turned another way (`also`); past 90, a topic's own lights; past 190, its glow;
       past 290, the roads */
    points: [`attribute vec4 at;attribute vec3 way;varying float a;varying vec3 c;varying float soft;${LANDS}
      float same(float x,float y){return step(abs(x-y),.5);}
      void main(){a=0.;c=ink;soft=.45;gl_PointSize=1.;gl_Position=vec4(2.,2.,0.,1.);
      vec3 o=also*at.xyz,n=turn*o;vec2 p=ball.xy+n.xy*ball.z;if(n.z<-.02||p.y>room.y+80.||p.x<-80.||p.x>room.x+80.)return;
      float r=fract(sin(dot(at.xyz,vec3(127.1,311.7,74.7))+part*17.13)*43758.5453),r2=fract(r*917.37),w=at.w,box=clear(p),size=1.;
      float away=distance(n,spark.xyz),ring=(away-wave.x)*24.,glow=spark.w*exp(-away*away*hue.w*2.)+wave.y*exp(-ring*ring),lit=0.;
      if(part<90.){float near=0.;for(int k=0;k<${n};k++)near=max(near,dot(homes[k],o));float ang=acos(min(1.,near));
        float land=max(landAt(o),.8*exp(-ang/.07)),web=ridge(vn(o*14.+21.),9.),fine=ridge(vn(o*31.+3.),7.);
        float town=land*(.06+.62*web+.5*fine*web+.16*fine)+.8*exp(-ang/.05)*(.3+.7*web+.4*fine);
        if(r2>town*.8+.006){return;}w=.16+.62*pow(r,5.)+.26*exp(-ang/.06)+.12*web*land;size=.5+.95*pow(r,9.);}
      else if(part<190.){w=at.w*(.6+.6*r);size=.6+1.05*at.w*at.w;}
      else if(part<290.){w=.13;size=min(ball.z*.12,250.);soft=0.;}
      else{float any=step(road.y,-.5),out_=same(way.x,road.x)*max(any,same(way.y,road.y)),back=same(way.y,road.x)*max(any,same(way.x,road.y));
        float past=road.z-mix(1.-way.z,way.z,out_);lit=max(out_,back)*road.w*smoothstep(0.,.015,past)*(.25+.75*exp(-max(0.,past)*tail));w=.1+w*1.5;size=.62+.4*r2;}
      gl_Position=put(p);
      /* the furthest are lost in the lit air; the nearest are as clear as they get */
      float seen=smoothstep(0.,.16,n.z)*(.42+.58*smoothstep(.1,.55,n.z));
      a=(w*mix(1.25,.85,paper)*seen*smoothstep(.86,1.5,box)+(glow*(.12+1.1*w)*step(part,189.)+glow*.16*step(190.,part)*step(part,289.)+lit*1.15)*smoothstep(1.02,1.4,box))*hush(p)*risen(n.xy/max(length(n.xy),.0001),.3*r);
      c=mix(ink,hue.rgb,min(1.,glow*1.8+lit*1.4));gl_PointSize=part>189.&&part<290.?size*dpr:(size*1.25+.35*min(1.,glow)+.6*lit)*dpr+.8;}`,
    'varying float a;varying vec3 c;varying float soft;void main(){float r=length(gl_PointCoord-.5)*2.;float k=soft>0.?1.-smoothstep(soft,1.,r):exp(-r*r*5.)*(1.-r);gl_FragColor=vec4(c,1.)*clamp(a*max(k,0.),0.,1.);}'],
  };
};
/* each time round the land is turned another way, so its points never fall on themselves */
export const ALSO = Array.from({ length: LAYERS }, (_, i) => {
  if (!i) return [1, 0, 0, 0, 1, 0, 0, 0, 1]; const a = i * 1.93, b = i * 2.71 + .6, s = Math.sin(a), c = Math.cos(a), t = Math.sin(b), u = Math.cos(b);
  return [c, s * t, s * u, 0, u, -t, -s, c * t, c * u];
});
const bell = () => (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
/** each topic's own lights: thick at its middle, thinning out, and strung out along the roads that leave it
    @param {number[][]} homes @param {{ a: number, b: number, arc: number[][] }[]} ways */
export function towns(homes, ways) {
  const out = []; homes.forEach((c, i) => {
    const mine = ways.filter(e => e.a === i || e.b === i), n = 260 + 90 * Math.min(6, mine.length);
    for (let k = 0; k < n; k++) {
      const far = Math.random(); let x, y, z, w;
      if (k % 5 < 2 && mine.length) { const e = mine[k % mine.length], f = far * far * .3 * (e.arc.length - 1), j = e.a === i ? f : e.arc.length - 1 - f, p = e.arc[Math.min(e.arc.length - 1, Math.round(j))], s = .0014 + .0065 * (1 - far); [x, y, z] = [p[0] + bell() * s, p[1] + bell() * s, p[2] + bell() * s]; w = .12 + .4 * (1 - far) * Math.random(); }
      else { const s = .0035 + .042 * far ** 2.4; [x, y, z] = [c[0] + bell() * s, c[1] + bell() * s, c[2] + bell() * s]; w = (.16 + .84 * Math.random() ** 2.2) * (1 - far * .55); }
      const l = 1 / Math.hypot(x, y, z); out.push(x * l, y * l, z * l, w);
    }
  });
  return new Float32Array(out);
}
