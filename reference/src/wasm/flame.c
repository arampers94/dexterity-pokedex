// Dexterity's figure renderer: flat shapes, soft edges, no dependencies.
typedef unsigned char u8; typedef unsigned int u32; typedef unsigned long long u64; typedef float f;
#define X(n) __attribute__((export_name(#n))) n
#define GW 140
#define UW (2*GW-3)
extern u8 __heap_base; static u32 top=0;
u32 X(alloc)(u32 n){ if(!top) top=((u32)&__heap_base+63)&~63u; u32 p=top; top=(top+n+63)&~63u; u32 need=(top+65535)>>16, have=__builtin_wasm_memory_size(0); if(need>have&&__builtin_wasm_memory_grow(0,need-have)==(unsigned long)-1) return 0; return p; }
static inline f fl(f x){return __builtin_floorf(x);} static inline f ab(f x){return __builtin_fabsf(x);} static inline f sq(f x){return __builtin_sqrtf(x);}
static inline f mn(f a,f b){return a<b?a:b;} static inline f mxf(f a,f b){return a>b?a:b;} static inline f cl(f x){return mn(1,mxf(0,x));}
static f sn(f x){ x*=.15915494f; x-=fl(x+.5f); f y=x*(8-16*ab(x)); return y*(.775f+.225f*ab(y)); }
static f sx(f x){ x*=.15915494f; x-=fl(x+.5f); x*=6.2831853f; if(x>1.5707963f)x=3.1415927f-x; else if(x<-1.5707963f)x=-3.1415927f-x; f a=x*x; return x*(1-a*(.16666667f-a*(.0083333310f-a*(.00019840874f-a*2.7525562e-6f)))); }
static f cs(f x){return sx(x+1.5707963f);}
static f up(f a,f b,f x){f t=cl((x-a)/(b-a));return t*t*(3-2*t);} static f dn(f a,f b,f x){return 1-up(a,b,x);}
// ---- surface
#define NL 16
#define UN 4096
static int W,H,BW,cy0,cy1; static u32 *out; static short *A,*AA[NL]; static u64 *B,*BB[NL]; static int Y0[NL],Y1[NL],cl_;
u32 X(init)(int w,int h){ W=w;H=h;BW=(w+2+63)/64;out=(u32*)alloc(w*h*4);cy0=0;cy1=h;return (u32)out; }
void X(layer)(int k){ cl_=k; if(!AA[k]){AA[k]=(short*)alloc((W+3)*H*2);BB[k]=(u64*)alloc(BW*H*8);__builtin_memset(AA[k],0,(W+3)*H*2);__builtin_memset(BB[k],0,BW*H*8);Y0[k]=H;Y1[k]=-1;} A=AA[k];B=BB[k]; }
void X(clip)(int a,int b){cy0=a<0?0:a>H?H:a;cy1=b<0?0:b>H?H:b;}
static inline void put(short*a,u64*b,int i,int v){a[i]+=v;b[i>>6]|=1ull<<(i&63);}
static inline int rd(f x){return (int)__builtin_rintf(x*UN);}
static void line(f x0,f y0,f x1,f y1){
  if(y0==y1)return; f d=1; if(y0>y1){f t=x0;x0=x1;x1=t;t=y0;y0=y1;y1=t;d=-1;} if(y1<=cy0||y0>=cy1)return;
  f k=(x1-x0)/(y1-y0); if(y0<cy0){x0+=k*(cy0-y0);y0=cy0;} if(y1>cy1)y1=cy1; int a=(int)y0,b=(int)__builtin_ceilf(y1); if(a<Y0[cl_])Y0[cl_]=a; if(b-1>Y1[cl_])Y1[cl_]=b-1; f x=x0;
  for(int y=a;y<b;y++){ short*r=A+y*(W+3);u64*q=B+y*BW; f dy=mn(y+1,y1)-mxf(y,y0),xn=x+k*dy,v=dy*d,l=mn(x,xn),h=mxf(x,xn); x=xn; l=mn(mxf(l,0),W);h=mn(mxf(h,0),W); int i=(int)l,j=(int)__builtin_ceilf(h);
    int V=rd(v);
    if(j<=i+1){int m=rd(v*(.5f*(l+h)-i));put(r,q,i,V-m);put(r,q,i+1,m);}
    else{f s=1/(h-l),e=l-i,a0=.5f*s*(1-e)*(1-e),g=h-j+1,am=.5f*s*g*g;int z=rd(v*a0),u=rd(v*am),T;put(r,q,i,z);if(j==i+2){put(r,q,i+1,V-z-u);}else{f a1=s*(1.5f-e);T=rd(v*(a1-a0));put(r,q,i+1,T);z+=T;T=rd(v*s);for(int c=i+2;c<j-1;c++){put(r,q,c,T);z+=T;}put(r,q,j-1,V-z-u);}put(r,q,j,u);} } }
static inline u32 mix(u32 d,u32 c,u32 a){ u32 rb=d&0xff00ff,g=(d>>8)&0xff00ff,cr=c&0xff00ff,cg=(c>>8)&0xff00ff; rb=(rb*(256-a)+cr*a+0x800080)>>8;g=(g*(256-a)+cg*a+0x800080); return (rb&0xff00ff)|(g&0xff00ff00); }
typedef struct{int a,m;u32 c;f al,g0,gx,gy;u32 lut[64];}Cmd; static Cmd C[24]; static int nc; static u32 lutI[64]; static int TR; void X(mode)(int m){TR=m;}
static u32 over(u32 d,u32 c,u32 a){ u32 da=d>>24; if(da==255)return mix(d,c,a); a=a>255?255:a; if(da==0)return (c&0xffffff)|(a<<24); u32 b=da*(255-a)/255,oa=a+b; if(!oa)return 0; u32 z=oa<<24; for(int s=0;s<24;s+=8)z|=((((c>>s)&255)*a+((d>>s)&255)*b)/oa)<<s; return z; } u32 X(lutp)(void){return (u32)lutI;}
// queue a shape: one layer, one paint
void X(fill)(int a,u32 c,f al,int m,f g0,f gx,f gy){ if(al<=0||nc>=24)return; Cmd*q=C+nc++;q->a=a;q->c=c;q->al=al;q->m=m;q->g0=g0;q->gx=gx;q->gy=gy;if(m)__builtin_memcpy(q->lut,lutI,256); }
static inline void span(u32*p,int n,u32 c,u32 a,int TR){ if(a>=255){int i=0;for(;i<n;i++)p[i]=c;} else if(TR)for(int i=0;i<n;i++)p[i]=over(p[i],c,a); else for(int i=0;i<n;i++)p[i]=mix(p[i],c,a); }
static inline void spanL(u32*p,int n,f u,f du,u32 a,u32*lut,int TR){for(int i=0;i<n;i++,u+=du){int k=(int)u;k=k<0?0:k>63?63:k;p[i]=a>=255?lut[k]:TR?over(p[i],lut[k],a):mix(p[i],lut[k],a);}}
static inline int abi(int x){return x<0?-x:x;}
static inline void bg(u32*o,u32*a,u32*b,int l,int h,int x,int e){ // behind: picture b inside [l,h), a outside
  if(!a){if(TR)__builtin_memset(o+x,0,(e-x)*4);return;} if(!b||h<=l){__builtin_memcpy(o+x,a+x,(e-x)*4);return;} int p=e<l?e:l; if(p>x){__builtin_memcpy(o+x,a+x,(p-x)*4);x=p;} p=e<h?e:h; if(p>x){__builtin_memcpy(o+x,b+x,(p-x)*4);x=p;} if(e>x)__builtin_memcpy(o+x,a+x,(e-x)*4); }
// paint everything queued. One sweep per row, and every pixel is written once: hidden layers are never drawn
void X(flush)(u32*A0,u32*B0,f bx,f by,f br){
  for(int y=0;y<H;y++){ u32*o=out+y*W,*ra=A0?A0+y*W:0,*rb=B0?B0+y*W:0;int l=0,h=0;
    if(rb&&br>0){f d=y+.5f-by,q=br*br-d*d;if(q>0){q=sq(q);l=(int)mn(W,mxf(0,bx-q));h=(int)mxf(0,mn(W,bx+q));if(h<l)h=l;}}
    Cmd*c[24];short*r[24];u64*q[24];int acc[24],n=0;for(int k=0;k<nc;k++){Cmd*z=C+k;int a=z->a;if(y<Y0[a]||y>Y1[a])continue;c[n]=z;r[n]=AA[a]+y*(W+3);q[n]=BB[a]+y*BW;acc[n]=0;n++;}
    int px=0,base=-1,top=0;static int cov[24];
    for(int w=0;n&&w<BW;w++){u64 bits=0;for(int k=0;k<n;k++)bits|=q[k][w];while(bits){int i=(w<<6)+__builtin_ctzll(bits);bits&=bits-1;
      if(i>px){int e=i>W?W:i;if(e>px){int b=-1,any=0;for(int k=n-1;k>=0;k--){int v=abi(acc[k]);if(v>UN)v=UN;cov[k]=v;if(v>UN-160&&c[k]->al>=.999f){b=k;break;}if(v>24)any=1;}
          if(b<0)bg(o,ra,rb,l,h,px,e);else if(c[b]->m)spanL(o+px,e-px,c[b]->g0+c[b]->gy*y+c[b]->gx*px,c[b]->gx,256,c[b]->lut,0);else span(o+px,e-px,c[b]->c,256,0);
          if(any)for(int k=b+1;k<n;k++)if(cov[k]>24){u32 a=(u32)(cov[k]*c[k]->al*(256.f/UN));if(c[k]->m)spanL(o+px,e-px,c[k]->g0+c[k]->gy*y+c[k]->gx*px,c[k]->gx,a,c[k]->lut,TR&&b<0);else span(o+px,e-px,c[k]->c,a,TR&&b<0);}}}
      if(i<W){u32 z=ra?(rb&&i>=l&&i<h?rb[i]:ra[i]):TR?0:o[i];int b=-1;for(int k=0;k<n;k++){acc[k]+=r[k][i];}
        for(int k=n-1;k>=0;k--){int v=abi(acc[k]);if(v>UN)v=UN;cov[k]=v;if(v>UN-60&&c[k]->al>=.999f){b=k;break;}}
        for(int k=b<0?0:b;k<n;k++){int v=k==b?UN:cov[k];if(v<9)continue;u32 t=c[k]->c;if(c[k]->m){int j=(int)(c[k]->g0+c[k]->gy*y+c[k]->gx*i);t=c[k]->lut[j<0?0:j>63?63:j];}u32 a=(u32)(v*c[k]->al*(256.f/UN)+.5f);z=a>=255?t:TR?over(z,t,a):mix(z,t,a);}
        o[i]=z;}
      px=i+1;}}
    if(px<W)bg(o,ra,rb,l,h,px,W);
    for(int k=0;k<n;k++)for(int w=0;w<BW;w++){u64 b=q[k][w];if(!b)continue;q[k][w]=0;do{r[k][(w<<6)+__builtin_ctzll(b)]=0;b&=b-1;}while(b);}
  }
  for(int k=0;k<NL;k++){Y0[k]=H;Y1[k]=-1;} nc=0; }
// ---- the way a body moves
#define LS 10
#define LX 86
#define LY 71
static f lx[LX*LY],ly[LX*LY]; static f oxp,oyp,sc,zm; static int rest;
static struct{f t,pk,br,hd,flo,rg[4],dx,dy;int on;}Q;
static void bend(f x,f y,f*rx,f*ry){ f X0=x,Y0=y,t=Q.t,pk=Q.pk,br=Q.br,hd=Q.hd;
  if(pk>0){f ha=dn(80,215,x)*dn(150,178,y)*pk,hb=up(328,382,x)*dn(150,175,y)*up(60,85,y)*pk,ta=dn(95,185,x)*up(192,220,y)*dn(330,362,y)*pk;
   if(ha+hb+ta>0){y+=ha*(sx(t*2.1f+x*.034f)*8+sx(t*3.7f+x*.07f)*2.5f)+hb*sx(t*2.4f+x*.05f)*4+ta*(sx(t*1.5f+x*.026f)*9+sx(t*3.1f+y*.05f)*2);x+=ha*cs(t*1.8f+y*.05f)*3.5f+ta*cs(t*1.7f+y*.03f)*4;}}
  f ax=ab(x-256),ex=up(95,250,ax)*dn(400,470,y)*(1-pk); if(ex>0)y+=ex*(sx(t*1.9f-ax*.022f)*10+sx(t*3.3f-ax*.05f)*2);
  f hi=cl((492-y)/492),bo=dn(235,455,y),he=dn(135,190,y),ch=up(120,185,y)*dn(225,315,y),sh=up(130,165,y)*dn(190,235,y),kn=up(300,365,y)*dn(395,470,y),dx=x-(262+43*pk);
  f h2=sq(hi); x+=sx(t*.61f)*6.5f*hi*(.62f*h2+.38f*hi)-dx*(ch*.062f*br+sh*.02f*br-kn*.03f*(1-br)); y+=bo*9.5f*br+sh*4*br*up(20,95,ab(dx))+he*4.5f*hd; x+=he*(4*hd-2); y+=Q.flo*(1+.5f*sx(t*1.1f));
  *rx=2*X0-x;*ry=2*Y0-y; }
void X(pose)(f t,f pk,f br,f hd,f flo,int on,f a,f b,f c,f d,f px,f py,int still){ Q.t=t;Q.pk=pk;Q.br=br;Q.hd=hd;Q.flo=flo;Q.on=on;rest=still;Q.rg[0]=a;Q.rg[1]=b;Q.rg[2]=c;Q.rg[3]=d;f hx=0,hy=0;if(on){bend(px,py,&hx,&hy);hx-=px;hy-=py;}
  for(int j=0;j<LY;j++)for(int i=0;i<LX;i++){f x=-170+i*LS,y=-170+j*LS,rx=x,ry=y;if(!still){bend(x,y,&rx,&ry);if(on){f qx=x-a,qy=y-b,e=dn(c,d,sq(qx*qx+qy*qy));rx+=(x+hx-rx)*e;ry+=(y+hy-ry)*e;}}lx[j*LX+i]=rx-x;ly[j*LX+i]=ry-y;} }
void X(view)(f x,f y,f s,f z){oxp=x;oyp=y;sc=s;zm=z;}
static inline void warp(f x,f y,f*px,f*py){ f a=(x+170)*(1.f/LS),b=(y+170)*(1.f/LS);a=mn(mxf(a,0),LX-1.01f);b=mn(mxf(b,0),LY-1.01f);int i=(int)a,j=(int)b;a-=i;b-=j;int k=j*LX+i;f A0=(1-a)*(1-b),A1=a*(1-b),A2=(1-a)*b,A3=a*b;
  x+=lx[k]*A0+lx[k+1]*A1+lx[k+LX]*A2+lx[k+LX+1]*A3;y+=ly[k]*A0+ly[k+1]*A1+ly[k+LX]*A2+ly[k+LX+1]*A3;*px=oxp+(x-256)*sc*zm;*py=oyp+(y-256)*sc*zm; }
void X(at)(f x,f y,f*o){warp(x,y,o,o+1);}
// closed outlines: v = x,y pairs, n = point count per loop
void X(loops)(f*v,int*n,int k,f dir){ for(int l=0;l<k;l++){int c=n[l];f ax,ay,bx,by,sx0,sy0;warp(v[0],v[1],&ax,&ay);sx0=ax;sy0=ay;for(int i=1;i<=c;i++){if(i<c)warp(v[i*2],v[i*2+1],&bx,&by);else{bx=sx0;by=sy0;}if(dir>0)line(ax,ay,bx,by);else line(bx,by,ax,ay);ax=bx;ay=by;}v+=c*2;} }
// ---- fire: 36 looping sheets, blended in time, smoothed in space, traced and filled
static f g0[GW*GW],h0[GW*UW],g1[UW*UW];
void X(fire)(short*d,int have,int l,f u,f scale){ int n=(int)u;f q=u-n,w[4]={(1-q)*(1-q)*(1-q)/6,(3*q*q*q-6*q*q+4)/6,(-3*q*q*q+3*q*q+3*q+1)/6,q*q*q/6};short*p[4];for(int j=0;j<4;j++){int k=(n+j+35)%36;if(k>=have)k=have-1;p[j]=d+(k*3+l)*GW*GW;w[j]*=scale;}
  for(int i=0;i<GW*GW;i++)g0[i]=p[0][i]*w[0]+p[1][i]*w[1]+p[2][i]*w[2]+p[3][i]*w[3];
  // cubic B-spline at twice the density
  for(int y=0;y<GW;y++){f*s=g0+y*GW,*o=h0+y*UW;for(int x=0;x<GW-2;x++)o[2*x]=(s[x]+4*s[x+1]+s[x+2])*(1.f/6);for(int x=0;x<GW-3;x++)o[2*x+1]=(s[x]+23*s[x+1]+23*s[x+2]+s[x+3])*(1.f/48);o[UW-1]=99;}
  for(int y=0;y<UW;y++){f*o=g1+y*UW;int k=y>>1;f*a=h0+k*UW;if(k+3>=GW+(y&1?0:1)){for(int x=0;x<UW;x++)o[x]=99;continue;}if(y&1)for(int x=0;x<UW;x++)o[x]=(a[x]+23*a[x+UW]+23*a[x+2*UW]+a[x+3*UW])*(1.f/48);else for(int x=0;x<UW;x++)o[x]=(a[x]+4*a[x+UW]+a[x+2*UW])*(1.f/6);}
  for(int y=0;y<UW-1;y++){f*a=g1+y*UW,*b=a+UW;for(int x=0;x<UW-1;x++){int m=(a[x]<0)|(a[x+1]<0)<<1|(b[x+1]<0)<<2|(b[x]<0)<<3;if(m==0||m==15)continue;
    f T[2],R[2],D[2],L[2];f gx=-89+x*2.5f,gy=-119+y*2.5f;
    #define V(o,cx,cy,dx,dy,p,q) {f t=p/(p-q);warp(gx+(cx+dx*t)*2.5f,gy+(cy+dy*t)*2.5f,o,o+1);}
    if((m&1)!=((m>>1)&1))V(T,0,0,1,0,a[x],a[x+1]) if(((m>>1)&1)!=((m>>2)&1))V(R,1,0,0,1,a[x+1],b[x+1]) if(((m>>3)&1)!=((m>>2)&1))V(D,0,1,1,0,b[x],b[x+1]) if((m&1)!=((m>>3)&1))V(L,0,0,0,1,a[x],b[x])
    #define S(p,q) line(p[0],p[1],q[0],q[1]);
    switch(m){case 1:S(L,T)break;case 2:S(T,R)break;case 3:S(L,R)break;case 4:S(R,D)break;case 5:S(L,T)S(R,D)break;case 6:S(T,D)break;case 7:S(L,D)break;case 8:S(D,L)break;case 9:S(D,T)break;case 10:S(T,R)S(D,L)break;case 11:S(D,R)break;case 12:S(R,L)break;case 13:S(R,T)break;case 14:S(T,L)break;} }} }
static f fr(f x){return x-fl(x);} 
void X(sparks)(f*h,f t){ for(int i=0;i<44;i++,h+=5){f l=fr(h[0]+t*(.07f+h[1]*.12f)),x=256+(h[2]-.5f)*440*(1-l*.25f)+sx(t*(1+h[3])+i)*14,y=490-l*600,r=(1.2f+h[4]*2.6f)*sx(3.14159f*l);x=oxp+(x-256)*sc;y=oyp+(y-256)*sc;r*=sc;f k=r*1.8f;line(x,y-k,x+r,y);line(x+r,y,x,y+k);line(x,y+k,x-r,y);line(x-r,y,x,y-k);} }
void X(ring)(f x,f y,f r,f dir){ int n=180;f px=x+r,py=y;for(int i=1;i<=n;i++){f a=i*6.2831853f/n,qx=i==n?x+r:x+cs(a)*r,qy=i==n?y:y+sx(a)*r;if(dir>0)line(px,py,qx,qy);else line(qx,qy,px,py);px=qx;py=qy;} }
void X(fade)(u32*b,f a){u32 k=(u32)(a*256);if(k)for(int i=0;i<W*H;i++)out[i]=mix(out[i],b[i],k);}
