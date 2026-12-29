import { hooks } from '#lib/hooks.ts';
import { still } from '#lib/util/dom.ts';

export const FOG = (() => {
	let f;
	return () =>
		(f ??= (() => {
			const N = 256,
				r = new Float32Array(4096),
				e = (x: number) => x * x * (3 - 2 * x);
			let s = 7;
			for (let i = 0; i < 4096; i++) {
				s = (s * 16807) % 2147483647;
				r[i] = s / 2147483647;
			}
			const n = (x: number, y: number, p: number, o: number) => {
					const i = Math.floor(x),
						j = Math.floor(y),
						a = e(x - i),
						b = e(y - j),
						v = (u: number, w: number) => r[((((u % p) + p) % p) + (((w % p) + p) % p) * p + o) & 4095],
						m = (p: number, q: number, t: number) => p + (q - p) * t;
					return m(m(v(i, j), v(i + 1, j), a), m(v(i, j + 1), v(i + 1, j + 1), a), b);
				},
				A = new Uint8Array(N * N * 2);
			for (let y = 0; y < N; y++)
				for (let x = 0; x < N; x++) {
					const u = x / N,
						v = y / N,
						k = (y * N + x) * 2;
					A[k] = n(u * 8, v * 8, 8, 0) * 255;
					A[k + 1] = (n(u * 16, v * 16, 16, 100) * 0.7 + n(u * 32, v * 32, 32, 900) * 0.3) * 255;
				}
			return A;
		})());
})();

export const airOK = () => {
	try {
		if (sessionStorage.dexLite === '1') return false;
	} catch {}
	return (
		!still.matches &&
		(navigator.hardwareConcurrency || 8) >= 4 &&
		(navigator.deviceMemory || 8) >= 4 &&
		!navigator.connection?.saveData
	);
};

export const AIRS: any = {
	normal: [0, 60, 0.018, 0.05, 3.2, 1],
	fire: [1, 120, 0.085, 0.05, 4.6, 0.45],
	water: [3, 46, 0.045, 0.03, 8, 1],
	grass: [2, 44, -0.045, 0.16, 8.5, 0.25],
	electric: [6, 34, 0.02, 0.04, 17, 1],
	ice: [4, 110, -0.05, 0.1, 3.6, 1],
	fighting: [1, 80, 0.07, 0.05, 4.2, 0.2],
	poison: [3, 52, 0.04, 0.05, 8, 0.3],
	ground: [0, 95, 0.012, 0.34, 2.6, 0.6],
	flying: [8, 26, 0.004, 0.5, 46, 1],
	psychic: [5, 56, 0.028, 0.05, 11, 0.8],
	bug: [9, 46, 0.012, 0.1, 4.2, 0.5],
	rock: [0, 80, -0.022, 0.1, 2.6, 0.7],
	ghost: [7, 30, 0.034, 0.12, 27, 0.35],
	dragon: [1, 84, 0.06, 0.06, 4.4, 0.6],
	dark: [9, 34, 0.01, 0.07, 3.4, 0.6],
	steel: [5, 34, -0.02, 0.05, 7, 1],
	fairy: [5, 74, 0.022, 0.09, 10.5, 0.7]
};

export function air(box: HTMLElement) {
	const probe = (c: HTMLCanvasElement) =>
			c.getContext('webgl2', {
				alpha: c.className === 'mot',
				antialias: false,
				depth: false,
				stencil: false,
				premultipliedAlpha: true,
				powerPreference: 'high-performance',
				failIfMajorPerformanceCaveat: !hooks.__forceGL
			}),
		mk = (n: string) => {
			const c = document.createElement('canvas');
			c.className = n;
			c.setAttribute('aria-hidden', 'true');
			return c;
		},
		cb = mk('airc'),
		cf = mk('mot'),
		gl = probe(cb),
		g2 = gl && probe(cf);
	if (!gl || !g2) return null;
	const di = gl.getExtension('WEBGL_debug_renderer_info'),
		nm = di ? gl.getParameter(di.UNMASKED_RENDERER_WEBGL) : '';
	if (
		(!hooks.__forceGL && /swiftshader|llvmpipe|softpipe|basic render|software/i.test(nm)) ||
		gl.getParameter(gl.MAX_TEXTURE_SIZE) < 8192
	)
		return null;
	const HD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n',
		UN = `uniform vec2 R,F,ln;uniform float U,t,wy,am,dp;uniform int md,wi;uniform vec4 wp;uniform vec2 pk[4],pc[4];uniform float pl[4],ft[96],ga;uniform vec3 mo[2],cn[2],cs[2],cm[2];uniform vec4 mr[2];uniform float rf[2],zm[2],zc[2],gw;uniform int ww;
vec2 near(int i,vec2 f){vec2 a=vec2(F.x,wy);return a+(f-a)/zm[i];}
float up(float a,float b,float x){return smoothstep(a,b,x);}float dn(float a,float b,float x){return 1.-smoothstep(a,b,x);}float h1(float n){return fract(sin(n*127.1+31.7)*43758.5453);}
// how far inside the new world a point is: a ring from the Pokémon, or a slanted edge crossing the screen
float side(vec2 f){if(md==1)return wp.z-distance(f,wp.xy);if(md==2)return(f.x-mix(wp.x,wp.y,f.y/R.y))*wp.z*.96;return 1e6;}
// shocks: fronts that race outward, up to four at once so a new one adds to what the last is still doing. ft holds when each reaches each distance
float gone(int j,float d){float q=min(d,3.49)/3.5*23.;int i=int(q);return max(0.,pk[j].y-mix(ft[j*24+i],ft[j*24+min(i+1,23)],fract(q)));}
`,
		VQ = HD + `void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0.,1.);}`,
		FQ =
			HD +
			UN +
			`uniform sampler2D A,B,N,H,H2,M,M2,V,HV;uniform vec2 hh;out vec4 o;
vec4 pic(int i,vec2 p){return i==0?texture(A,p):texture(B,p);}vec4 refl(int i,vec2 p){return i==0?texture(M,p):texture(M2,p);}float rim(int i,float x){if(i==ww&&(x<0.||x>R.x))return F.y+(texture(HV,vec2((F.x+(x-F.x)*gw)/R.x,.5)).r-F.y)/gw;return i==0?texture(H,vec2(x/R.x,.5)).r:texture(H2,vec2(x/R.x,.5)).r;}
// a world seen from further back than it was painted for: its own picture inside, the wider one beyond
vec3 scene(int i,vec2 p){vec2 z=vec2(R.x,i==0?hh.x:hh.y);vec3 c=pic(i,p/z).rgb;if(i==ww){vec2 b=max(-p,p-z);float fe=max(1.,U*.06*clamp((1.-zm[i])*8.,0.,1.)),m=smoothstep(-fe,0.,max(b.x,b.y));if(m>0.){float a=p.y>wy?wy:F.y;c=mix(c,texture(V,vec2(F.x+(p.x-F.x)*gw,a+(p.y-a)*gw)/z).rgb,m);}}return c;}
vec3 world(int i,vec2 f){vec2 e=(f-F)/U,q=f;float dep=(f.y-wy)/U,g=0.,wl=0.,sw=0.,tu=0.,th=1.,mi=1.;vec2 ps=vec2(0.);vec3 lt=vec3(0.);vec3 n=cn[i],s2=cs[i],m0=cm[i];
 vec2 rv=vec2(e.x,dep*3.4);float rg=length(rv);
 for(int j=0;j<4;j++){float ag=pk[j].y;if(ag<0.)continue;vec2 w0=e+vec2(0.,.34)-pc[j];float d=length(w0),x=d-pk[j].x,hit=step(d,pk[j].x),tl=gone(j,d);vec2 dir=w0/max(d,1e-3);q-=dir*exp(-x*x*700.)*exp(-ag*4.)*.035*U;
  if(dep>0.){float z=rg-pk[j].x*.80;wl+=sin(z*58.)*(z<0.?exp(z*3.2):exp(-z*26.))*exp(-ag*1.25)*up(0.,.06,pk[j].x);}
  else{sw+=hit*exp(-tl*2.3)*(sin(tl*31.+e.x*23.)*.0085-dir.x*exp(-tl*5.)*.020);float a=hit*exp(-tl*.85)*(1.-exp(-tl*11.))*dn(1.1,2.2,d);ps+=dir*a;tu+=a;th*=1.-.85*hit*exp(-tl*.75)*(1.-exp(-tl*16.))*dn(.35,1.35,d);mi*=1.-.7*hit*exp(-tl*1.2);}
  lt+=pl[j]*(s2*exp(-x*x*2600.)*exp(-ag*4.5)*.5+n*(x<0.?exp(x*9.):0.)*exp(-ag*6.)*.22+s2*exp(-d*d*2.2)*exp(-ag*9.)*.30);}
 // drawn in: before a Pokémon appears its world leans toward it and gives up some of its light
 vec2 hw=e+vec2(0.,.34);float hd=length(hw);if(ga>0.){vec2 dir=hw/max(hd,1e-3);if(dep>0.)wl+=sin(rg*50.+t*24.)*exp(-rg*2.)*ga*.5;else{sw+=dir.x*ga*(.013+.004*sin(t*37.+e.x*31.));ps-=dir*ga*.42*exp(-hd*.7);tu+=ga*.25;th*=1.-.30*ga;}lt+=n*exp(-hd*hd*4.5)*ga*.20;}
 if(dep>0.){float per=dep/(.05+dep*1.4);vec2 a=texture(N,vec2(e.x*.9+t*.030,per*3.2-t*.085)).rg,b=texture(N,vec2(e.x*2.4-t*.040,per*8.7-t*.19)).rg;float w=up(0.,.03,dep)*am;float wv=sin(rg*46.-t*3.2)*exp(-rg*3.4)*.0035;
  vec2 rd=rv/max(rg,1e-3);q.x+=((a.r-.5)*.046+(b.r-.5)*.020+wv*2.)*(.30+dep*5.)*U*w+rd.x*wl*(.012+dep*.06)*U;q.y+=((b.g-.5)*.055+wv)*(.30+dep*2.5)*U*w+wl*(.010+dep*.05)*U;q.y=max(q.y,wy+.002*U);g=up(.56,.74,b.r)*up(.42,.62,a.r)*w;}
 else if(sw!=0.){ // trees and grass bend away, then whip back and settle
  float hg=-e.y,gr=up(0.,.07,hg)*dn(.13,.30,hg)*dn(-.012*U,.035*U,rim(i,near(i,f).x)-near(i,f).y);q.x+=U*gr*clamp(sw,-.04,.04);}
 vec3 c=scene(i,near(i,q));
 if(dep>0.){vec4 mq=mr[i],m=refl(i,(q-mq.xy)/mq.zw);if(all(greaterThan(q,mq.xy))&&all(lessThan(q,mq.xy+mq.zw)))c=mix(c,c*(1.-m.a)+m.rgb,rf[i]);c+=mix(n,s2,.5)*g*exp(-e.x*e.x*1.3)*exp(-dep*5.)*.55;c+=n*exp(-e.x*e.x*9.)*exp(-dep*7.)*(.05+.03*sin(t*1.5))*am;c+=mix(n,s2,.6)*max(0.,wl)*exp(-dep*3.)*.42;c*=1.-max(0.,-wl)*.35;}
 else{vec2 fz=near(i,f);e/=zc[i];float Y=e.y+.478,m=clamp(.5+rim(i,fz.x)-fz.y,0.,1.);
  float ml=(distance(fz,mo[i].xy)-mo[i].z)*zm[i];c+=n*exp(-max(ml,0.)/(U*.16))*step(0.,ml)*(.035+.035*sin(t*.8))*am*m;
  if(m>0.){vec2 p=vec2(e.x*1.25+t*.085,Y*7.5+3.)/8.-vec2(1.25,3.2)/8.*ps*.55;p+=(texture(N,e*1.7+t*.05).rg-.5)*tu*.075;float v=texture(N,p).r*.6+texture(N,p+vec2(t*.0055,t*.0016)).g*.4,a=up(.42,.64,v)*up(-.52,-.14,Y)*dn(.2,.42,Y)*.62*th,b=up(.43,.52,v)*dn(.52,.64,v)*up(-.47,-.10,Y)*dn(.2,.4,Y)*.30*th;c=mix(c,mix(m0,n,.30),a*m*am);c=mix(c,mix(n,s2,.45),b*m*am);}
  float s=texture(N,vec2(e.x*.34-t*.026,Y*.9+t*.004)).r*.65+texture(N,vec2(e.x*.8-t*.042,Y*1.9)).r*.35;c=mix(c,mix(m0,n,.55),up(.46,.78,s)*up(.18,.40,Y)*dn(.45,.478,Y)*exp(-e.x*e.x*.35)*.46*am*mi);}
 c=c*(1.-ga*(.40-.22*exp(-hd*hd*3.)))+lt;
 return c;}
void main(){vec2 f=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);float q=side(f);vec3 c=world(q>=0.?0:1,f);if(md>0&&q>=0.)c+=cs[0]*exp(-q/(U*(md==1?.012:.006)))*.9+cn[0]*exp(-q/(U*.07))*.5;
 o=vec4(c+(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.,1.);}`,
		VS =
			HD +
			UN +
			`layout(location=0) in vec3 s;out vec2 v;out float w,x;void main(){float q=h1(s.x*.13+s.y),r=(s.z>.8?24.:10.)*dp;w=pow(.5+.5*sin(t*(.9+fract(q*13.)*2.3)+q*90.),2.6)*(.35+s.z)*am;x=s.z>.8?1.:0.;v=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec2 c=(vec2(F.x,wy)+(s.xy-vec2(F.x,wy))*zm[wi]+v*r)/R*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);v*=r/dp;}`,
		FS =
			HD +
			UN +
			`in vec2 v;in float w,x;out vec4 o;void main(){vec2 g_=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);if((side(g_)>=0.)!=(wi==0))discard;float l=length(v),g=exp(-l*l*.55)+x*(exp(-abs(v.x)*1.3)*exp(-abs(v.y)*.28)+exp(-abs(v.y)*1.3)*exp(-abs(v.x)*.28))*.55;o=vec4(mix(cs[wi],vec3(1.),.6)*g*w,0.);}`,
		// weather. every particle's path is worked out from its number and the time, so nothing is kept or updated
		VP =
			HD +
			UN +
			`uniform vec4 pa;uniform float kd,fr,tn,nb;out vec2 v;out float al,rn;out vec3 co;void main(){float i=float(gl_InstanceID)+fr*500.,a=h1(i),b=h1(i+.37),c=h1(i+.71),d=h1(i+.13),z=fr>.5?1.7+c*1.3:.35+c*c*1.1;
 float ph=fract(b+t*pa.x*(.6+.8*d)),life=pa.x>0.?1.-ph:ph;if(pa.x<0.)life=fract(b-t*pa.x*(.6+.8*d));float y=mix(-.04,1.02,life)*wy,x=fract(a+t*pa.y*.10*(.5+d)*(kd==8.?2.2:1.)+sin(t*(.3+d*.7)+i)*.012*(1.+pa.y*3.))*(R.x*1.12)-R.x*.06;
 if(kd==1.||kd==7.)x=mix(F.x,x,.35+.65*(1.-life*.5))+sin(t*1.3*(.6+d)+i*3.)*U*.012;
 al=sin(3.14159*ph)*(fr>.5?.42:.9)*am;float sz=pa.z*z*dp*(U/dp/880.);vec2 r=vec2(sz*2.2),n=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float an=0.;
 if(kd==1.){al*=.65+.35*sin(t*9.+i*7.);r*=vec2(.8,1.5);}if(kd==2.)an=sin(t*(.8+d)+i)*1.4+i;if(kd==5.){an=0.;al*=pow(.5+.5*sin(t*(1.+d*1.6)+i*4.),2.);}if(kd==6.){al*=step(.86,fract(t*(.35+.3*d)+b*9.));an=i;}if(kd==8.){r*=vec2(1.6,.035);al*=.5;}if(kd==9.)al*=pow(.5+.5*sin(t*(1.+d)+i*5.),3.);if(kd==7.)al*=.55;
 if(R.x>R.y*1.1)al*=mix(.28,1.,smoothstep(.28,.44,x/R.x));
 v=n;rn=d;co=mix(cn[wi],cs[wi],clamp(tn+(c-.5)*.8,0.,1.));float s=sin(an),k=cos(an);vec2 q=n*r;q=vec2(q.x*k-q.y*s,q.x*s+q.y*k);vec2 e0=vec2(x,y);if(float(gl_InstanceID)>=nb)al*=smoothstep(0.,.3,ga)*.9;
 if(ga>0.){float m=smoothstep(d*.42,d*.42+.58,ga);vec2 h=F-vec2(0.,.34*U),w=e0-h;float an2=m*m*(1.4+c);w=vec2(w.x*cos(an2)-w.y*sin(an2),w.x*sin(an2)+w.y*cos(an2))*(1.-m*.97);e0=h+w;al=mix(al,min(1.,al*1.8+.25*m),m);q*=1.-.45*m;}
 for(int j=0;j<4;j++)if(pk[j].y>=0.){vec2 w0=(e0-F)/U+vec2(0.,.34)-pc[j];float d0=length(w0),tl=gone(j,d0);e0+=w0/max(d0,1e-3)*U*.17*step(d0,pk[j].x)*exp(-tl*1.7)*(1.-exp(-tl*13.));}vec2 e=(e0+ln*z*1.6+q)/R*2.-1.;gl_Position=vec4(e.x,-e.y,0.,1.);}`,
		FP =
			HD +
			UN +
			`uniform float kd,fr;in vec2 v;in float al,rn;in vec3 co;out vec4 o;void main(){vec2 g_=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y);if((side(g_)>=0.)!=(wi==0))discard;float l=length(v),a;vec3 c=co;float sf=fr>.5?1.:0.;
 if(kd==2.){float w=(1.-v.x*v.x)*.42,e=mix(.03,.35,sf);a=dn(w-e,w+e*.3,abs(v.y))*step(abs(v.x),1.);c=mix(c*.75,c,step(v.y,0.));a*=1.-.35*dn(0.,.07,abs(v.y))*(1.-sf);o=vec4(c*a*al,a*al);return;}
 if(kd==3.){a=(up(.60,.82,l)*dn(.86,1.,l)*.75+exp(-dot(v-vec2(-.38,-.42),v-vec2(-.38,-.42))*26.)*.9+.07*dn(.8,1.,l));}
 else if(kd==5.){vec2 q=abs(v);a=dn(0.,1.,pow(q.x,.5)+pow(q.y,.5))*1.8+exp(-l*l*9.)*.35;}
 else if(kd==6.){float zz=abs(v.x-(abs(fract(v.y*.8+.25)*2.-1.)-.5)*.55);a=(exp(-zz*16.)+exp(-zz*4.)*.35)*dn(.55,1.,abs(v.y));c=mix(c,vec3(1.),.5*exp(-zz*16.));}
 else if(kd==7.){float q=length(vec2(v.x*(1.2+max(0.,v.y)*1.4),v.y));a=exp(-q*q*5.)*.55+exp(-q*q*26.)*.6;}
 else if(kd==8.)a=(1.-v.x*v.x)*dn(.2,1.,abs(v.y))*.5;
 else a=exp(-l*l*mix(5.,2.6,sf))*dn(.8,1.,l)+(kd==4.?dn(.25,.5,l)*.4:0.);
 a*=al;o=vec4(c*a,a*(fr>.5?.25:0.));}`,
		VL =
			HD +
			UN +
			`uniform vec4 l;out vec2 v;void main(){vec2 d=normalize(l.zw-l.xy),n=vec2(-d.y,d.x);v=vec2(gl_VertexID&1,(gl_VertexID>>1)*2-1);vec2 c=(mix(l.xy,l.zw,v.x)+n*v.y*3.*dp)/R*2.-1.;gl_Position=vec4(c.x,-c.y,0.,1.);}`,
		FL =
			HD +
			UN +
			`uniform float la;in vec2 v;out vec4 o;void main(){o=vec4(mix(cs[0],vec3(1.),.6)*pow(v.x,2.2)*exp(-v.y*v.y*5.)*la,0.);}`;
	const PS: any[] = [],
		px = gl.getExtension('KHR_parallel_shader_compile'),
		prog = (G: any, a: string, b: string) => {
			const p = G.createProgram(),
				hs = [
					[G.VERTEX_SHADER, a],
					[G.FRAGMENT_SHADER, b]
				].map(([y, x]) => {
					const q = G.createShader(y);
					G.shaderSource(q, x);
					G.compileShader(q);
					G.attachShader(p, q);
					return q;
				});
			G.linkProgram(p);
			const o = { p, u: {}, G, hs };
			PS.push(o);
			return o;
		},
		warm = () => !px || PS.every((o) => o.G !== gl || gl.getProgramParameter(o.p, px.COMPLETION_STATUS_KHR)),
		boot = () => {
			for (const { p, u, G, hs } of PS) {
				if (!G.getProgramParameter(p, G.LINK_STATUS))
					throw Error(hs.map((h: any) => G.getShaderInfoLog(h)).join() || G.getProgramInfoLog(p));
				for (let i = 0; i < G.getProgramParameter(p, G.ACTIVE_UNIFORMS); i++) {
					const n = G.getActiveUniform(p, i).name;
					u[n] = G.getUniformLocation(p, n);
				}
			}
		};
	const pq = prog(gl, VQ, FQ),
		ps = prog(gl, VS, FS),
		pp = prog(gl, VP, FP),
		pl = prog(gl, VL, FL),
		p2 = prog(g2, VP, FP);
	const T = (i: number) => gl.activeTexture(gl.TEXTURE0 + i),
		par = (m: any, r: any) => {
			for (const [k, v] of [
				[gl.TEXTURE_MIN_FILTER, m],
				[gl.TEXTURE_MAG_FILTER, m],
				[gl.TEXTURE_WRAP_S, r],
				[gl.TEXTURE_WRAP_T, r]
			])
				gl.texParameteri(gl.TEXTURE_2D, k, v);
		},
		tex = () => {
			const x = gl.createTexture();
			T(7);
			gl.bindTexture(gl.TEXTURE_2D, x);
			par(gl.LINEAR, gl.CLAMP_TO_EDGE);
			return x;
		},
		put = (x: any, c: any) => {
			T(7);
			gl.bindTexture(gl.TEXTURE_2D, x);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
		};
	gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
	const N = gl.createTexture();
	T(7);
	gl.bindTexture(gl.TEXTURE_2D, N);
	gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG8, 256, 256, 0, gl.RG, gl.UNSIGNED_BYTE, FOG());
	par(gl.LINEAR, gl.REPEAT);
	const v0 = gl.createVertexArray(),
		w0 = g2.createVertexArray(),
		slot = () => {
			const o = {
				A: tex(),
				M: tex(),
				H: tex(),
				va: gl.createVertexArray(),
				sb: gl.createBuffer(),
				ns: 0,
				q: null,
				mr: null,
				rf: 0,
				z: 1
			};
			T(7);
			gl.bindTexture(gl.TEXTURE_2D, o.M);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
			gl.bindVertexArray(o.va);
			gl.bindBuffer(gl.ARRAY_BUFFER, o.sb);
			gl.enableVertexAttribArray(0);
			gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
			gl.vertexAttribDivisor(0, 1);
			gl.bindVertexArray(null);
			return o;
		};
	// two worlds are held at once, both alive, so one can take over from the other anywhere on screen
	const WA = tex(),
		WH = tex();
	let wo: any = null,
		wsrc: any = null,
		gz_ = 1,
		S0: any = slot(),
		S1: any = slot(),
		Q: any = null,
		md = 0,
		wp = [0, 0, 0, 0],
		Z = Array.from({ length: 4 }, () => ({
			ag: -1,
			pr: 0,
			cry: false,
			arr: Array(24).fill(0),
			pc: [0, 0],
			pl: 0,
			drv: false
		})),
		zi = 0,
		ga = 0,
		held = false,
		t = Math.random() * 200,
		am = 0,
		lx = 0,
		ly = 0,
		tx = 0,
		ty = 0,
		sky = 5,
		line: any = null,
		bad = 0,
		n = 0,
		ev = 1,
		lost = false,
		home = box;
	const mv = (e: any) => {
		if (e.pointerType === 'touch') return;
		const r = home.getBoundingClientRect();
		tx = -((e.clientX - r.left) / r.width - 0.5);
		ty = -((e.clientY - r.top) / r.height - 0.5);
	};
	box.addEventListener('pointermove', mv);
	cb.addEventListener('webglcontextlost', (e) => {
		e.preventDefault();
		lost = true;
	});
	cf.addEventListener('webglcontextlost', (e) => {
		e.preventDefault();
		lost = true;
	});
	const next_ = () => Z[(zi = (zi + 1) % 4)];
	return {
		cb,
		cf,
		nm,
		warm,
		boot,
		attach(b: any) {
			home.removeEventListener('pointermove', mv);
			home = b;
			b.addEventListener('pointermove', mv);
		},
		zoom(v: number, v1: number) {
			S0.z = v;
			if (v1) S1.z = v1;
		},
		wide(q: any, ahead: any) {
			if (!q) {
				wo = null;
				return;
			}
			if (wsrc !== q) {
				wsrc = q;
				put(WA, q.plate);
				T(7);
				gl.bindTexture(gl.TEXTURE_2D, WH);
				gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, q.rim.length, 1, 0, gl.RED, gl.FLOAT, q.rim);
				par(gl.NEAREST, gl.CLAMP_TO_EDGE);
				gz_ = q.gz;
			}
			if (!ahead) wo = S0;
		},
		load(q: any) {
			const o: any = S1;
			if (wo === o) wo = null;
			o.z = 1;
			if (o.src === q) return;
			o.src = q;
			put(o.A, q.plate);
			o.q = { ...q, w: q.plate.width, h: q.plate.height, plate: null };
			T(7);
			gl.bindTexture(gl.TEXTURE_2D, o.H);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, q.rim.length, 1, 0, gl.RED, gl.FLOAT, q.rim);
			par(gl.NEAREST, gl.CLAMP_TO_EDGE);
			o.ns = q.stars.length / 3;
			gl.bindBuffer(gl.ARRAY_BUFFER, o.sb);
			gl.bufferData(gl.ARRAY_BUFFER, q.stars, gl.STATIC_DRAW);
			o.mr = null;
			o.rf = 0;
		},
		flip(both: boolean) {
			[S0, S1] = [S1, S0];
			const had = Q;
			Q = S0.q;
			if (cb.width !== Q.w || cb.height !== Q.h) {
				cb.width = Q.w;
				cb.height = Q.h;
				cb.style.height = Q.h / Q.k + 'px';
				const s = Math.min(1, 1500 / Q.w);
				cf.width = Math.round(Q.w * s);
				cf.height = Math.round(Q.wy * s);
				cf.style.height = Q.wy / Q.k + 'px';
			}
			md = both && had && had.w === Q.w ? 1 : 0;
			wp = [-1e6, -1e6, 1, 0];
			if (had) this.frame(0);
		},
		wave(a: any, light: any) {
			Object.assign(next_(), { arr: a, cry: false, ag: 0, pr: 0, pl: light ? 1 : 0, drv: true });
		},
		ring(x: number, y: number, r_: number, s: number, world: any) {
			const z = Z[zi];
			z.pr = r_ / Q.u;
			z.ag = s;
			z.drv = true;
			z.pc = [(x - Q.x) / Q.u, (y - Q.sy) / Q.u + 0.34];
			if (world && S1.q && S1.q.w === Q.w) {
				md = 1;
				wp = [x, y, r_, 0];
			}
		},
		gather(v: number) {
			ga = v;
			held = true;
		},
		diag(a: number, b: number, dir: number) {
			if (S1.q && S1.q.w === Q.w) {
				md = 2;
				wp = [a, b, dir, 0];
			}
		},
		done() {
			md = 0;
			wo = null;
		},
		mirror(c: any, x: any, y: any) {
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
			put(S0.M, c);
			gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
			const first = !S0.mr;
			S0.mr = [x, y, c.width, c.height];
			if (first) S0.rf = md || S1.rf > 0.5 ? 1 : 0;
		},
		pulse() {
			Object.assign(next_(), {
				ag: 0,
				pr: 0,
				cry: true,
				pl: 0.7,
				pc: [0, 0],
				arr: Array.from({ length: 24 }, (_, i) => -Math.log(1 - Math.min(0.986, i / 23)) / 4.3)
			});
		},
		lean: () => [lx, ly],
		// returns false when this computer would be better off with the still picture
		frame(d: number) {
			if (lost) return false;
			if (!Q) return true;
			const dc = Math.min(d, 60);
			t += dc / 1000;
			am = Math.min(1, am + dc / 800);
			let stir = ga > 0;
			for (const z of Z) {
				if (z.ag < 0) continue;
				stir = true;
				if (z.drv) z.drv = false;
				else {
					z.ag += dc / 1000;
					if (!z.cry) z.pr = Math.min(3.6, z.pr + dc / 400);
				}
				if (z.ag > 7) z.ag = -1;
				if (z.cry) z.pr = z.ag < 0 ? 0 : 3.5 * (1 - Math.exp(-z.ag * 4.3));
			}
			if (held) held = false;
			else if (ga > 0) {
				ga *= Math.exp(-dc / 150);
				if (ga < 0.004) ga = 0;
			}
			for (const o of [S0, S1]) if (o.mr) o.rf = Math.min(1, o.rf + dc / 500);
			lx += (tx - lx) * Math.min(1, dc / 160);
			ly += (ty - ly) * Math.min(1, dc / 160);
			bad = d > 26 ? bad + 1 : Math.max(0, bad - 0.34);
			if (hooks.__forceGL === 1) bad = 0;
			if (bad > 45) {
				bad = 0;
				if (ev === 1) ev = 2;
				else {
					try {
						sessionStorage.dexLite = '1';
					} catch {}
					return false;
				}
			}
			if (d && ++n % ev && !md && !stir) return true;
			const O = md ? S1.q : Q,
				set = (G: any, P: any, S = 1) => {
					G.useProgram(P.p);
					const u = P.u,
						f = (k: string, s: string, ...v: number[]) => u[k] && G['uniform' + s](u[k], ...v),
						a2 = (k: string, s: string, v: any[]) => u[k + '[0]'] && G['uniform' + s + 'v'](u[k + '[0]'], v);
					f('R', '2f', Q.w * S, (G === g2 ? Q.wy : Q.h) * S);
					f('F', '2f', Q.x * S, Q.sy * S);
					f('U', '1f', Q.u * S);
					f('t', '1f', t);
					f('wy', '1f', Q.wy * S);
					f('am', '1f', am * am * (3 - 2 * am));
					f('dp', '1f', Q.k * S);
					a2(
						'pk',
						'2f',
						Z.flatMap((z) => [z.pr, z.ag])
					);
					a2(
						'pc',
						'2f',
						Z.flatMap((z) => z.pc)
					);
					a2(
						'pl',
						'1f',
						Z.map((z) => z.pl)
					);
					if (stir)
						a2(
							'ft',
							'1f',
							Z.flatMap((z) => z.arr)
						);
					f('ga', '1f', ga);
					f('ln', '2f', lx * 18 * Q.k * S, ly * 10 * Q.k * S);
					f('md', '1i', md);
					const H = G === g2 ? Q.wy / Q.h : 1;
					md === 2
						? f('wp', '4f', wp[0] * S, (wp[0] + (wp[1] - wp[0]) * H) * S, wp[2], 0)
						: f('wp', '4f', wp[0] * S, wp[1] * S, wp[2] * S, 0);
					f('hh', '2f', Q.h, O.h);
					a2('mo', '3f', [...Q.moon, ...O.moon]);
					a2('cn', '3f', [...Q.c[0], ...O.c[0]]);
					a2('cs', '3f', [...Q.c[1], ...O.c[1]]);
					a2('cm', '3f', [...Q.c[2], ...O.c[2]]);
					a2('mr', '4f', [...(S0.mr || [-9, -9, 1, 1]), ...(S1.mr || [-9, -9, 1, 1])]);
					a2('rf', '1f', [S0.rf, S1.rf]);
					a2('zm', '1f', [S0.z, S1.z]);
					a2('zc', '1f', [S0.z * (S0.q!.gz || 1), S1.z * (S1.q?.gz || 1)]);
					[
						['A', 0],
						['B', 1],
						['N', 2],
						['H', 3],
						['M', 4],
						['H2', 5],
						['M2', 6],
						['V', 8],
						['HV', 9],
						['ww', !wo ? -1 : wo === S0 ? 0 : md ? 1 : -1]
					].forEach(([k, i]: any) => f(k, '1i', i));
					f('gw', '1f', gz_);
					return f;
				};
			[S0.A, (md ? S1 : S0).A, N, S0.H, S0.M, (md ? S1 : S0).H, (md ? S1 : S0).M, null, WA, WH].forEach(
				(x, i) => {
					if (!x) return;
					T(i);
					gl.bindTexture(gl.TEXTURE_2D, x);
				}
			);
			gl.viewport(0, 0, Q.w, Q.h);
			gl.disable(gl.BLEND);
			gl.bindVertexArray(v0);
			set(gl, pq);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
			gl.enable(gl.BLEND);
			const both = md
				? [
						[0, S0],
						[1, S1]
					]
				: [[0, S0]];
			gl.blendFunc(gl.ONE, gl.ONE);
			for (const [i, o] of both) {
				const f = set(gl, ps);
				f('wi', '1i', i);
				gl.bindVertexArray(o.va);
				gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, o.ns);
			}
			const part = (G: any, P: any, fr: number, S: any) => {
				for (const [i, o] of both) {
					const a = AIRS[o.q.type] || AIRS.normal,
						f = set(G, P, S);
					f('wi', '1i', i);
					f('pa', '4f', a[2], a[3], a[4], 0);
					f('kd', '1f', a[0]);
					f('fr', '1f', fr);
					f('tn', '1f', a[5]);
					G.enable(G.BLEND);
					G.blendFunc(G.ONE, G.ONE_MINUS_SRC_ALPHA);
					{
						const m = fr ? Math.ceil(a[1] * 0.16) : a[1];
						f('nb', '1f', m);
						G.drawArraysInstanced(G.TRIANGLE_STRIP, 0, 4, ga > 0 ? Math.round(m * (fr ? 2.2 : 3)) : m);
					}
				}
			};
			gl.bindVertexArray(v0);
			part(gl, pp, 0, 1);
			g2.viewport(0, 0, cf.width, cf.height);
			g2.clearColor(0, 0, 0, 0);
			g2.clear(g2.COLOR_BUFFER_BIT);
			g2.bindVertexArray(w0);
			part(g2, p2, 1, cf.width / Q.w);
			sky -= d / 1000;
			if (sky < 0 && !line && !md) {
				const x = (0.06 + Math.random() * 0.86) * Q.w,
					s = Math.random() < 0.5 ? -1 : 1;
				line = { x, y: (0.03 + Math.random() * 0.12) * Q.sy, s, a: 0, l: (0.16 + Math.random() * 0.1) * Q.h };
			}
			if (line) {
				line.a += d / 820;
				const q = line.a,
					e = 1 - (1 - Math.min(1, q)) ** 2,
					X = line.x + line.s * e * line.l * 1.9,
					Y = line.y + e * line.l * 0.62,
					z = Math.min(1, e * 2) * line.l * 0.55 * (1 - 0.6 * Math.max(0, q - 0.5));
				if (q >= 1) {
					line = null;
					sky = 6 + Math.random() * 8;
				} else {
					const f = set(gl, pl);
					gl.blendFunc(gl.ONE, gl.ONE);
					f('l', '4f', X - line.s * z * 1.9, Y - z * 0.62, X, Y);
					f('la', '1f', Math.sin(Math.PI * Math.min(1, q)) * 0.9);
					gl.bindVertexArray(v0);
					gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
				}
			}
			return true;
		},
		end() {
			home.removeEventListener('pointermove', mv);
			[gl, g2].forEach((g) => g.getExtension('WEBGL_lose_context')?.loseContext());
			cb.remove();
			cf.remove();
		}
	};
}
