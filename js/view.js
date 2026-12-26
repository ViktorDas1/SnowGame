// Snow Shovel — the picture layer.
// SnowGL draws the ground and the snow with real per-pixel light (WebGL2).
// Art draws the pre-rendered 3D sprites, villagers, vehicles and glows on a 2D
// canvas stacked on top. Neither knows any game rules.

const TAU = Math.PI * 2;
export const PX = 50;           // CSS pixels per model unit for world sprites
export const PITCH = 42 * Math.PI / 180;
const MAX_L = 20, MAX_G = 24;

const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAG = `#version 300 es
precision highp float; precision highp sampler2D;
out vec4 o;
uniform sampler2D uH;
uniform vec2 uRes, uCam, uOrg, uGrid, uWorld; uniform float uPx, uCell, uT, uNight, uStorm, uMode, uDetail;
uniform vec3 uMoon, uAmb, uSnowTint; uniform vec4 uLan; uniform vec3 uLanC;
uniform vec4 uL[${MAX_L}]; uniform vec3 uLC[${MAX_L}]; uniform int uNL;
uniform vec4 uG[${MAX_G}]; uniform vec3 uGC[${MAX_G}]; uniform int uNG;
uniform vec4 uB[12]; uniform vec4 uBC[12]; uniform int uNB;
const float THICK = 17.;
float h1(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
vec2 h2(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.55+ns(p*2.1+7.)*.3+ns(p*4.3+3.)*.15; }
float raw(vec2 w){ return texture(uH,(w-uOrg)/(uGrid*uCell)).r*1.6; }
// smooth B-spline read, so 8 px cells become soft curves instead of steps
float bic(vec2 w){
  vec2 c=(w-uOrg)/uCell-.5, i=floor(c), f=c-i, f2=f*f, f3=f2*f;
  vec2 w0=(1.-f)*(1.-f)*(1.-f)/6., w1=(4.-6.*f2+3.*f3)/6., w2=(1.+3.*f+3.*f2-3.*f3)/6., w3=f3/6.;
  vec2 g0=w0+w1, g1=w2+w3, a=(i-.5+w1/g0)/uGrid, b=(i+1.5+w3/g1)/uGrid;
  return 1.6*(g0.y*(g0.x*texture(uH,a).r+g1.x*texture(uH,vec2(b.x,a.y)).r)+g1.y*(g0.x*texture(uH,vec2(a.x,b.y)).r+g1.x*texture(uH,b).r));
}
float H(vec2 w){ float d=bic(w); d+=(ns(w*.055)-.5)*.34*smoothstep(0.,.5,d)*smoothstep(1.25,.55,d); return smoothstep(.16,.8,d)*(.72+.28*clamp(d,0.,1.6)); }
vec3 biome(vec2 w, out float ice, out float cob){
  float t1=9.,t2=9.; int i1=0,i2=0;
  for(int i=0;i<uNB;i++){ vec2 q=(w-uB[i].xy)/uB[i].zw; float d=dot(q,q)+(ns(w*.0035+float(i))-.5)*.35; if(d<t1){t2=t1;i2=i1;t1=d;i1=i;} else if(d<t2){t2=d;i2=i;} }
  float k=smoothstep(.0,.22,t2-t1)*.5+.5; vec4 A=uBC[i1],B=uBC[i2]; float ka=mix(B.a,A.a,k);
  ice=(A.a>1.5?k:0.)+(B.a>1.5?1.-k:0.); cob=(A.a>.5&&A.a<1.5?k:0.)+(B.a>.5&&B.a<1.5?1.-k:0.);
  return mix(B.rgb,A.rgb,k);
}
void cobble(vec2 w, out vec3 col, out vec3 n, out float gl){
  vec2 g=w/21.; g.x+=.5*mod(floor(g.y),2.); vec2 i=floor(g),f=fract(g); float d1=9.,d2=9.; vec2 r1=vec2(0),id=vec2(0);
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 q=vec2(x,y),c=q+.5+(h2(i+q)-.5)*.42-f; float d=max(abs(c.x)*.92,abs(c.y)*1.12)*.6+length(c)*.4; if(d<d1){d2=d1;d1=d;r1=c;id=i+q;} else if(d<d2) d2=d; }
  float e=d2-d1, dome=smoothstep(.0,.3,e); n=normalize(vec3(-r1*-1.5*(1.-dome*.6),1.)); float t=h1(id);
  col=mix(vec3(.25,.27,.36),vec3(.5,.47,.48),t)*(.75+.35*fb(w*.12)); col=mix(vec3(.06,.07,.12),col,smoothstep(.0,.13,e)); gl=.35+.5*t;
}
void main(){
  vec2 s=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y)/uPx, w=s+uCam;
  // walk down the thickness of the snow: what faces the viewer is hit first
  float hit=-1.; vec2 q=w;
  for(int i=0;i<9;i++){ float k=THICK*(1.-float(i)/8.); vec2 a=w+vec2(0.,k); if(H(a)*THICK>=k-.6&&k>0.){ hit=k; q=a; break; } }
  if(hit>0.){ float lo=hit, up=min(THICK,hit+THICK/8.); for(int i=0;i<3;i++){ float m=(lo+up)*.5; if(H(w+vec2(0.,m))*THICK>=m) lo=m; else up=m; } hit=lo; q=w+vec2(0.,hit); }
  float h0=H(w); bool snow=hit>0.||h0>.03; if(!(hit>0.)) q=w;
  vec3 alb,n; float gloss=0., sss=0., ao=1.; float ice=0.,cob=1.; vec3 bt=vec3(.8,.88,1.);
  if(uMode>.5) bt=biome(q,ice,cob);
  if(snow){
    float e=3.; float hx=H(q+vec2(e,0))-H(q-vec2(e,0)), hy=H(q+vec2(0,e))-H(q-vec2(0,e));
    float rip=0.; vec2 rg=vec2(0);
    vec2 rw=q*vec2(.018,.034)+vec2(fb(q*.004)*1.1); float a0=fb(rw),ax=fb(rw+vec2(.12,0)),ay=fb(rw+vec2(0,.12)); rg=vec2(ax-a0,ay-a0)*1.25;
    float w0=fb(q*.0045+3.); vec2 dn0=vec2(fb(q*.0045+vec2(3.07,3.))-w0,fb(q*.0045+vec2(3.,3.07))-w0)*3.2;   // broad drifts
    vec2 gr=(vec2(ns(q*.9),ns(q*.9+31.))-.5)*.16*uDetail;
    n=normalize(vec3(-(vec2(hx,hy)*THICK/(2.*e)*.62+rg+gr+dn0),1.));
    float wall=smoothstep(.12,.5,abs(hy)*THICK/(2.*e))*step(hy,0.)*smoothstep(THICK*.98,THICK*.3,hit);
    alb=mix(vec3(.9,.94,1.),bt,.3)*uSnowTint; alb*=mix(1.,.9,smoothstep(.75,.2,h0)); 
    if(wall>0.){ float lay=.5+.5*sin(hit*1.5+ns(q*.05)*5.); alb=mix(alb,vec3(.62,.74,.98)*(.86+.14*lay),wall*.75); ao*=1.-.42*wall*smoothstep(THICK*.7,0.,hit); }
    sss=1.; gloss=.12;
  } else {
    float gl=.3; vec3 cc,cn; cobble(q,cc,cn,gl);
    float dv=fb(q*.028), fr=fb(q*.011+5.); vec3 dirt=mix(vec3(.30,.235,.21),vec3(.50,.41,.35),dv)*mix(vec3(1.),bt*1.25,.45); dirt=mix(dirt,vec3(.25,.36,.27),smoothstep(.5,.72,fb(q*.017+9.))*.6);
    vec2 pg=q/15., pi=floor(pg), pf=fract(pg)-.5-(h2(pi)-.5)*.5; float pr=.12+.2*h1(pi+4.), pd=length(pf*vec2(1.,1.25)), peb=step(.72,h1(pi+9.))*smoothstep(pr,pr-.07,pd); dirt=mix(dirt,mix(vec3(.42,.43,.5),vec3(.62,.6,.62),h1(pi)),peb);
    dirt=mix(dirt,vec3(.70,.77,.92),smoothstep(.55,.8,fr)*.55); vec2 dn=(vec2(fb(q*.05),fb(q*.05+9.))-.5)*.9-pf/pr*peb*.5;
    vec3 icec=mix(vec3(.18,.4,.58),vec3(.42,.68,.84),fb(q*.012)); vec2 iq=q/150.; vec2 ii=floor(iq),f=fract(iq); float d1=9.,d2=9.; if(ice>.01) for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 p=vec2(x,y); float d=length(p+h2(ii+p)-f+(ns(q*.03)-.5)*.2); if(d<d1){d2=d1;d1=d;} else if(d<d2) d2=d; }
    icec=mix(vec3(.86,.95,1.),icec,smoothstep(.0,.035,d2-d1));
    alb=mix(dirt,cc,cob); alb=mix(alb,icec,ice); n=normalize(mix(mix(vec3(dn*.7,1.),cn,cob),vec3(dn*.06,1.),ice)); gloss=mix(mix(.15,gl,cob),1.,ice);
    if(uMode<.5){ vec2 c=(q-uWorld*.5)/(uWorld*.5); float r=length(c), k=length(c*uWorld*.5)/max(r,.001); float l1=abs(r-.36)*k, l2=abs(r-.7)*k; float br=max(smoothstep(13.,10.,l1),smoothstep(13.,10.,l2)); float a=atan(c.y,c.x); br*=.75+.25*step(.5,fract(a*24.)); alb=mix(alb,vec3(.95,.62,.2),br); gloss=mix(gloss,1.,br); n=mix(n,vec3(0,0,1),br*.8); }
    float occ=0.; for(int i=0;i<3;i++){ float d=5.+float(i)*8.; occ+=H(q+vec2(-d*.75,-d)); } ao*=1.-.24*occ; ao*=1.-.35*smoothstep(0.,1.,H(q+vec2(0.,7.)));
    alb=mix(alb,vec3(.82,.88,1.),smoothstep(.62,.9,fb(q*.06))*.35*(1.-ice));
  }
  vec3 V=normalize(vec3(0.,.74,.67)), Lm=normalize(vec3(-.55,-.62,.62));
  float dm=dot(n,Lm), dif=mix(max(dm,0.),clamp(dm*.6+.4,0.,1.),sss*.65);
  vec3 lit=uAmb*(.75+.25*n.z)*ao+uMoon*dif*mix(.55,1.,ao);
  vec3 spec=uMoon*pow(max(dot(n,normalize(Lm+V)),0.),mix(18.,70.,gloss))*gloss*.9;
  for(int i=0;i<uNL;i++){ vec3 d=vec3(uL[i].xy-q,uL[i].z); float r=uL[i].w, l=length(d), at=max(1.-l/r,0.); if(at<=0.) continue; at*=at*(1.+.4*at); vec3 ld=d/l; float nd=dot(n,ld); lit+=uLC[i]*at*mix(max(nd,0.),clamp(nd*.6+.4,0.,1.),sss*.7)*1.15*ao; spec+=uLC[i]*at*pow(max(dot(n,normalize(ld+V)),0.),40.)*gloss*1.6; }
  { vec3 d=vec3(uLan.xy-q,60.); float l=length(d), at=max(1.-l/uLan.z,0.); at=at*at*(3.-2.*at); float nd=dot(n,d/l); lit+=uLanC*at*uLan.w*mix(max(nd,0.),clamp(nd*.55+.45,0.,1.),.6)*ao; }
  vec3 c=alb*lit+spec;
  // prizes glow from under the snow
  if(snow) for(int i=0;i<uNG;i++){ vec2 d=q-uG[i].xy; float a=dot(d,d)/(uG[i].z*uG[i].z); if(a<4.){ float v=exp(-a*2.2)*uG[i].w; c+=uGC[i]*v*(.55+.45*ns(q*.12+uT*.25)); } }
  if(snow){ vec2 sg=floor(q/3.2); float r=h1(sg); if(r>.986){ float tw=pow(.5+.5*sin(uT*(1.2+r*40.)+r*900.+dot(sg,vec2(.13,.17))+uCam.x*.02),18.); vec2 f=fract(q/3.2)-.5; c+=(uMoon*.8+lit*.7)*tw*smoothstep(.5,.0,length(f))*1.5; } }
  if(uStorm>.01){ float f=fb(w*.0035+vec2(uT*.55,uT*.12))*.7+fb(w*.012+vec2(uT*1.6,0.))*.3; c=mix(c,vec3(.72,.8,.95)*(uAmb+uMoon*.5+.12),uStorm*smoothstep(.36,.82,f)*.62); }
  vec2 ed=min(q,uWorld-q); float e=min(ed.x,ed.y); c=mix(vec3(.025,.045,.11),c,smoothstep(-60.,10.,e));
  vec2 v=s*uPx/uRes-.5; c*=1.-dot(v,v)*.5;
  float pk=max(c.r,max(c.g,c.b)); float tm=pk*(1.+pk*.2)/(1.+pk*.72); c=mix(c*(tm/max(pk,1e-3)),vec3(tm),smoothstep(.75,2.6,pk)*.3); c=pow(c,vec3(.84)); o=vec4(c+(h1(gl_FragCoord.xy)-.5)/255.,1.);
}`;

export class SnowGL {
  constructor(canvas) {
    this.canvas = canvas; this.ok = false; this.scale = 1; this._ms = 16; this.quality = 'high';
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
    if (!gl) return;
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ok = false; });
    canvas.addEventListener('webglcontextrestored', () => this._init());
    this._init();
  }
  _init() {
    const gl = this.gl, sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    try {
      const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FRAG)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
      gl.useProgram(p); this.u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i), k = a.name.replace('[0]', ''); this.u[k] = gl.getUniformLocation(p, a.name); }
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      this.ok = true;
    } catch (err) { console.warn('snow renderer unavailable:', err.message); this.ok = false; }
  }
  resize(w, h, dpr) { this.W = w; this.H = h; this.dpr = dpr; }
  /** Drops the internal resolution when frames are slow and raises it again when there is room. */
  pace(ms) {
    this._ms += (ms - this._ms) * 0.04; this._n = (this._n || 0) + 1;
    if (this._n % 45) return;
    if (this._ms > 24 && this.scale > 0.45) this.scale = Math.max(0.45, this.scale * 0.82); else if (this._ms < 17.6 && this.scale < 1 && this._n > 400) this.scale = Math.min(1, this.scale * 1.08);
  }
  /**
   * f: { camX, camY, world:{w,h}, grid:{snow,cols,rows,cell}, env, time, lantern:{x,y,r,k,color}, lights:[{x,y,z,r,c}], glows:[{x,y,r,a,c}], biomes }
   */
  draw(f) {
    if (!this.ok) return false;
    const gl = this.gl, u = this.u, px = Math.max(0.4, Math.min(this.dpr, this.quality === 'low' ? 0.75 : 1.5) * this.scale), W = Math.max(2, Math.round(this.W * px)), H = Math.max(2, Math.round(this.H * px));
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    gl.viewport(0, 0, W, H);
    const { snow, cols, rows, cell } = f.grid, pad = 5;
    const x0 = Math.floor(f.camX / cell) - pad, y0 = Math.floor(f.camY / cell) - pad, cw = Math.ceil(this.W / cell) + pad * 2 + 1, ch = Math.ceil(this.H / cell) + pad * 2 + 1;
    if (!this.buf || this.buf.length !== cw * ch) this.buf = new Uint8Array(cw * ch);
    const b = this.buf; let p = 0;
    for (let y = 0; y < ch; y++) {
      const gy = Math.min(rows - 1, Math.max(0, y0 + y)) * cols;
      for (let x = 0; x < cw; x++) { const v = snow[gy + Math.min(cols - 1, Math.max(0, x0 + x))] * 159.4; b[p++] = v > 255 ? 255 : v; }
    }
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, cw, ch, 0, gl.RED, gl.UNSIGNED_BYTE, b);
    const e = f.env;
    gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uPx, px); gl.uniform2f(u.uCam, f.camX, f.camY); gl.uniform2f(u.uOrg, x0 * cell, y0 * cell); gl.uniform2f(u.uGrid, cw, ch); gl.uniform1f(u.uCell, cell);
    gl.uniform2f(u.uWorld, f.world.w, f.world.h); gl.uniform1f(u.uT, f.time % 1000); gl.uniform1f(u.uStorm, e.storm || 0); gl.uniform1f(u.uMode, f.biomes ? 1 : 0); gl.uniform1f(u.uDetail, 1);
    gl.uniform3fv(u.uMoon, e.moon); gl.uniform3fv(u.uAmb, e.amb); gl.uniform3fv(u.uSnowTint, e.tint);
    const l = f.lantern; gl.uniform4f(u.uLan, l.x, l.y, l.r, l.k); gl.uniform3fv(u.uLanC, l.color);
    const cx = f.camX + this.W / 2, cy = f.camY + this.H / 2, near = (a, n, m) => { const out = []; for (const q of a) if (Math.abs(q.x - cx) < this.W / 2 + q.r * m && Math.abs(q.y - cy) < this.H / 2 + q.r * m) out.push(q); if (out.length > n) { out.sort((A, B) => Math.hypot(A.x - cx, A.y - cy) - Math.hypot(B.x - cx, B.y - cy)); out.length = n; } return out; };
    const L = near(f.lights, MAX_L, 1), G = near(f.glows, MAX_G, 2);
    const la = this._la || (this._la = new Float32Array(MAX_L * 4)), lc = this._lc || (this._lc = new Float32Array(MAX_L * 3)), ga = this._ga || (this._ga = new Float32Array(MAX_G * 4)), gc = this._gc || (this._gc = new Float32Array(MAX_G * 3));
    L.forEach((q, i) => { la.set([q.x, q.y, q.z || 40, q.r], i * 4); lc.set(q.c, i * 3); }); G.forEach((q, i) => { ga.set([q.x, q.y, q.r, q.a], i * 4); gc.set(q.c, i * 3); });
    gl.uniform4fv(u.uL, la); gl.uniform3fv(u.uLC, lc); gl.uniform1i(u.uNL, L.length); gl.uniform4fv(u.uG, ga); gl.uniform3fv(u.uGC, gc); gl.uniform1i(u.uNG, G.length);
    if (f.biomes) { gl.uniform4fv(u.uB, f.biomes.a); gl.uniform4fv(u.uBC, f.biomes.c); gl.uniform1i(u.uNB, f.biomes.n); }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return true;
  }
}

/** Pack village biomes for the shader. The last value picks the ground: 0 earth, 1 cobbles, 2 ice. */
export function packBiomes(list) {
  const a = new Float32Array(48), c = new Float32Array(48), rgb = (h) => [1, 3, 5].map((i) => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 1.6));
  const kind = { village: 1, railyard: 1, carnaval: 1, lake: 2, docks: 2 };
  list.forEach((b, i) => { a.set([b.cx, b.cy, b.rx, b.ry], i * 4); c.set([...rgb(b.palette.ground), kind[b.id] || 0], i * 4); });
  return { a, c, n: list.length };
}

/** Light for each moment of the evening. Everything stays between blue hour and deep night. */
export const ENV = {
  day:      { moon: [0.46, 0.60, 1.02], amb: [0.15, 0.22, 0.52], tint: [1, 1, 1], dark: 0.16, k: 0.75, wash: null },
  dusk:     { moon: [0.78, 0.46, 0.74], amb: [0.24, 0.19, 0.52], tint: [1, 0.96, 1], dark: 0.16, k: 0.85, wash: 'rgba(214,84,140,0.09)' },
  night:    { moon: [0.17, 0.26, 0.56], amb: [0.06, 0.09, 0.26], tint: [0.95, 0.98, 1], dark: 0.6, k: 1.15, wash: null },
  whiteout: { moon: [0.50, 0.62, 0.92], amb: [0.28, 0.37, 0.64], tint: [1, 1, 1], dark: 0.06, k: 0.6, storm: 1, wash: null },
  lastcall: { moon: [0.95, 0.56, 0.36], amb: [0.28, 0.18, 0.46], tint: [1, 0.97, 0.94], dark: 0.12, k: 0.85, wash: 'rgba(255,150,40,0.07)' },
  dawn:     { moon: [0.92, 0.56, 0.62], amb: [0.28, 0.24, 0.54], tint: [1, 0.97, 0.98], dark: 0.12, k: 0.7, wash: 'rgba(255,140,110,0.06)' },
};
/** Eases the current light toward a target so phase changes glide. */
export function easeEnv(cur, id, dt, night = null) {
  const t = ENV[id] || ENV.day, k = dt > 0 ? 1 - Math.exp(-dt * 0.9) : 1, mix = (a, b) => a + (b - a) * k;
  if (!cur) return { moon: [...t.moon], amb: [...t.amb], tint: [...t.tint], dark: t.dark, k: t.k, storm: t.storm || 0, wash: t.wash };
  for (const q of ['moon', 'amb', 'tint']) for (let i = 0; i < 3; i++) cur[q][i] = mix(cur[q][i], t[q][i]);
  cur.dark = mix(cur.dark, night === null ? t.dark : t.dark * night); cur.k = mix(cur.k, t.k); cur.storm = mix(cur.storm, t.storm || 0); cur.wash = t.wash;
  return cur;
}

/** Sprites are rendered from 16 sides; 0 faces the viewer, then turns toward the right. */
export const DIRS = 16;
export const angleOf = (dx, dy) => Math.atan2(dx, dy);
export const dirOf = (ang) => ((Math.round(ang / (TAU / DIRS)) % DIRS) + DIRS) % DIRS;
/** Turns `from` toward `to` along the short way round. */
export function turnTo(from, to, k) { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return from + d * k; }
const WALK = [0, 1, 2, 1, 0, 3, 4, 3];   // rows of the sheet that make one stride

/** Eased pose of one villager: turning, starting, stopping and digging all blend. */
export class Mover {
  constructor() { this.ang = 0; this.to = 0; this.go = 0; this.step = 0; this.digA = 0; }
  update(vx, vy, digging, dt, grip = 11) {
    const sp = Math.hypot(vx, vy), e = (r) => 1 - Math.exp(-dt * r);
    if (sp > 22) this.to = angleOf(vx, vy);
    this.ang = turnTo(this.ang, this.to, e(grip)); this.go += ((sp > 26 ? 1 : 0) - this.go) * e(12); this.digA += ((digging ? 1 : 0) - this.digA) * e(16);
    this.step = (this.step + Math.min(sp, 330) * dt / 62) % 2;   // stride follows ground speed, so feet do not slide
    return this;
  }
}

export class Art {
  constructor(base = 'assets/sprites/') { this.base = base; this.meta = null; this.img = new Map(); this.tints = new Map(); this.ready = this._load(); }
  async _load() { for (let n = 0; n < 5 && !this.meta; n++) { try { const r = await fetch(this.base + 'sprites.json'); if (r.ok) this.meta = await r.json(); } catch (_) {} if (!this.meta) await new Promise((r) => setTimeout(r, 800 * (n + 1))); } if (!this.meta) this.meta = {}; }
  /** Lazy image getter; returns null until it is decoded. */
  get(name) {
    let i = this.img.get(name);
    if (!i) { i = new Image(); i.decoding = 'async'; i.src = this.base + name + '.webp'; this.img.set(name, i);
      i.addEventListener('error', () => setTimeout(() => { if (this.img.get(name) === i) this.img.delete(name); }, 1500), { once: true }); }   // try again soon after a dropped download
    return i.complete && i.naturalWidth ? i : null;
  }
  preload(names) { return Promise.all(names.map((n) => { this.get(n); const i = this.img.get(n); return i.complete ? null : new Promise((r) => { i.addEventListener('load', r, { once: true }); i.addEventListener('error', r, { once: true }); }); })); }
  url(name) { return this.base + name + '.webp'; }
  /** Draws a world sprite with its ground origin at (x, y). `s` is relative to the shared world scale. */
  sprite(g, name, x, y, s = 1, o = {}) {
    const m = this.meta && this.meta[name], im = m && this.get(name); if (!im) return false;
    const k = (PX / m.u) * s, a = g.globalAlpha; if (o.alpha !== undefined) g.globalAlpha = a * o.alpha;
    if (o.rot || o.sx || o.sy) { g.save(); g.translate(x, y); g.rotate(o.rot || 0); g.scale(o.sx || 1, o.sy || 1); g.drawImage(im, -m.ax * k, -m.ay * k, m.w * k, m.h * k); g.restore(); }
    else g.drawImage(im, x - m.ax * k, y - m.ay * k, m.w * k, m.h * k);
    g.globalAlpha = a; return true;
  }
  /** A centred word picture (256 px square). */
  word(g, id, x, y, size) { const im = this.get('w_' + id); if (im) g.drawImage(im, x - size / 2, y - size / 2, size, size); return !!im; }
  frame(g, im, m, i, x, y, k) { g.drawImage(im, (i % m.cols) * m.f, Math.floor(i / m.cols) * m.f, m.f, m.f, x - m.ax * k, y - m.ay * k, m.f * k, m.f * k); }
  coat(color) {
    let c = this.tints.get(color); if (c) return c;
    const a = this.get('c_villager'), b = this.get('c_villager_mask'); if (!a || !b) return null;
    c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const g = c.getContext('2d');
    g.drawImage(b, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'multiply'; g.drawImage(a, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(b, 0, 0);
    const d = document.createElement('canvas'); d.width = a.width; d.height = a.height; const h = d.getContext('2d'); h.drawImage(a, 0, 0); h.drawImage(c, 0, 0);
    // a second soft pass keeps the cloth bright after the multiply
    h.globalCompositeOperation = 'lighter'; h.globalAlpha = 0.16; h.drawImage(c, 0, 0);
    this.tints.set(color, d); return d;
  }
  /**
   * One villager with their shovel (and ride). (x, y) is the centre of the dig circle.
   * p: { ang, go, step, digA, time, color, skin, mode, vehicle, big }; see Mover for the eased values
   */
  villager(g, x, y, p) {
    const M = this.meta || {}, cm = M.c_villager, body = cm && this.coat(p.color), S = 1.0, skin = M['s_' + p.skin] ? p.skin : 'classic';
    const ang = p.ang || 0, dir = dirOf(ang), fx = Math.sin(ang), fy = Math.cos(ang), big = p.big || 1, reach = 1.25 * PX * S * big, go = p.go || 0;
    // the body dips twice a stride; the shovel pushes with it. `go` (0..1) blends in and out of walking
    const bob = go * Math.abs(Math.sin(p.step * Math.PI)) * 3 + (1 - go) * Math.sin(p.time * 2) * 0.6;
    const jab = (p.digA || 0) * Math.sin(p.time * 13) * 3, X = x - fx * reach, Y = y - fy * reach * Math.sin(PITCH);
    const ride = p.mode && p.mode !== 'boots' ? (p.mode === 'snowmobile' ? 'v_old_snowmobile' : p.mode === 'skis' ? 'v_skis' : 'v_' + (p.vehicle || 'wooden_sled')) : null;
    const lift = ride ? (p.mode === 'skis' ? 2 : p.mode === 'snowmobile' ? 17 : 11) : 0;
    const drawRide = () => { const m = ride && M[ride], im = m && this.get(ride); if (im) this.frame(g, im, m, dir, X, Y, PX / m.u * S); };
    const drawShovel = () => { const m = M['s_' + skin], im = m && this.get('s_' + skin); if (im) this.frame(g, im, m, dir, X + fx * jab, Y + fy * jab * 0.67 - lift * 0.4 - bob * 0.3, PX / m.u * S * big); };
    drawRide();
    const away = dir >= 5 && dir <= 11; if (away) drawShovel();
    if (body) { const row = go > 0.35 && !ride ? WALK[Math.floor(((p.step % 2) + 2) % 2 * 4) % 8] : 0; this.frame(g, body, cm, row * DIRS + dir, X, Y - bob - lift, PX / cm.u * S); }
    if (!away) drawShovel();
    return { x: X, y: Y - 92 * S - lift };
  }
  /** Soft additive halo. */
  glow(g, x, y, r, rgb, a) {
    const key = rgb.map((v) => Math.round(v * 12)).join(); let c = this.tints.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = c.height = 96; const h = c.getContext('2d'), q = h.createRadialGradient(48, 48, 0, 48, 48, 48), k = rgb.map((v) => Math.min(255, Math.round(v * 255))).join(); for (const [t, v] of [[0, 1], [0.2, 0.55], [0.5, 0.16], [1, 0]]) q.addColorStop(t, `rgba(${k},${v})`); h.fillStyle = q; h.fillRect(0, 0, 96, 96); this.tints.set(key, c); }
    const A = g.globalAlpha, O = g.globalCompositeOperation; g.globalAlpha = Math.min(1, a); g.globalCompositeOperation = 'lighter'; g.drawImage(c, x - r, y - r, r * 2, r * 2); g.globalAlpha = A; g.globalCompositeOperation = O;
  }
  /** World-space warm lights of a placed sprite. */
  lightsOf(name, x, y, s = 1) { const m = this.meta && this.meta[name]; return ((m && m.l) || []).map(([lx, ly, lz, r, c]) => ({ x: x + lx * PX * s, y: y + ly * PX * s * 0.8, z: lz * PX * s * 0.8 + 14, r: r * PX * s * 1.25, c })); }
}
