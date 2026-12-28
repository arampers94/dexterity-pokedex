// The crowd: ~1,000 small pictures over a dark lit floor, each written straight into one frame
#include <wasm_simd128.h>
typedef unsigned char u8; typedef unsigned short u16; typedef unsigned int u32; typedef float f;
#define X(n) __attribute__((export_name(#n))) n
extern u8 __heap_base; static u32 top=0;
u32 X(alloc)(u32 n){ if(!top) top=((u32)&__heap_base+63)&~63u; u32 p=top; top=(top+n+63)&~63u; u32 need=(top+65535)>>16, have=__builtin_wasm_memory_size(0); if(need>have&&__builtin_wasm_memory_grow(0,need-have)==(unsigned long)-1) return 0; return p; }
void X(pre)(u32*p,int n){for(int i=0;i<n;i++){u32 v=p[i],a=v>>24;if(a==255)continue;if(!a){p[i]=0;continue;}u32 r=(v&255)*a/255,g=((v>>8)&255)*a/255,b=((v>>16)&255)*a/255;p[i]=r|g<<8|b<<16|a<<24;}}
static u8 SP[3][1025+32][96][2];
// each picture is kept in one piece of memory, which is what makes drawing a thousand of them quick
void X(cells)(u32*o,u32*s,int c,int row){pre(s,33*c*c);for(int k=0;k<33;k++)for(int y=0;y<c;y++)__builtin_memcpy(o+k*c*c+y*c,s+y*33*c+k*c,c*4);
 for(int k=0;k<33&&row*33+k<1057;k++)for(int y=0;y<c;y++){u32*p=o+k*c*c+y*c;int l=0,r=c;while(l<c&&!(p[l]>>24))l++;while(r>l&&!(p[r-1]>>24))r--;u8*q=SP[c==96?0:c==48?1:2][row*33+k][y];q[0]=l;q[1]=r;}}
// distance to the light, dither baked in, so a new colour is only a new table
void X(room)(u16*m,int W,int H){for(int y=0;y<H;y++){f v=((y+.5f)/H-1.14f)/.86f;for(int x=0;x<W;x++){f u=((x+.5f)/W-.5f)/.78f,a=1-__builtin_sqrtf(u*u+v*v);f e=0;if(a>0)e=a*a*(3-2*a);f q=x*.06711056f+y*.00583715f;q-=__builtin_floorf(q);q*=52.9829189f;q-=__builtin_floorf(q);int k=(int)(e*1023+(q-.5f)*10+.5f);m[y*W+x]=k<0?0:k>1023?1023:k;}}}
void X(lit)(u32*o,u16*m,u32*lut,int n){for(int i=0;i<n;i++)o[i]=lut[m[i]];}
void X(copy)(u8*o,u8*s,int n){__builtin_memcpy(o,s,n);}
void X(crowd)(u32*out,int W,int H,f*q,int n,u32*t0,u32*t1,u32*t2,int fast){static u16 ix[4096];
  for(int k=0;k<n;k++,q+=5){ f z=q[2];if(z<1)continue;int lv=z<=(fast?30:26)?2:z<=(fast?66:54)?1:0,c=lv==2?24:lv==1?48:96,id=(int)q[4],al=(int)(q[3]*256+.5f),fl=q[3]<0;if(fl)al=(int)(-q[3]*256+.5f);if(al<2)continue;if(al>256)al=256;
    int S=c;u32*src=(lv==2?t2:lv==1?t1:t0)+id*c*c;
    f x0=q[0]-z/2,y0=q[1]-z/2;int ax=(int)__builtin_ceilf(x0-.5f),bx=(int)__builtin_ceilf(x0+z-.5f),ay=(int)__builtin_ceilf(y0-.5f),by=(int)__builtin_ceilf(y0+z-.5f);if(ax<0)ax=0;if(ay<0)ay=0;if(bx>W)bx=W;if(by>H)by=H;if(ax>=bx||ay>=by)continue;
    f st=c/z;int d=(int)(st*65536),u0=(int)(((ax+.5f-x0)*st-.5f)*65536);if(fl){u0=(int)((c-(ax+.5f-x0)*st-.5f)*65536);d=-d;}
    if(fast){for(int x=ax,u=u0+32768;x<bx;x++,u+=d){int i=u>>16;ix[x]=i<0?0:i>c-1?c-1:i;}
      for(int y=ay;y<by;y++){int r=(int)((y+.5f-y0)*st);if(r<0)r=0;if(r>c-1)r=c-1;u8*sp=SP[lv][id][r];if(sp[1]<=sp[0])continue;u32*a=src+r*S,*o=out+y*W;int l=(int)(sp[0]/st),e=(int)(sp[1]/st)+2;if(fl){int t=(int)(z-e);e=(int)(z-l)+2;l=t;}int xa=(int)x0+l-1,xb=(int)x0+e+1;if(xa<ax)xa=ax;if(xb>bx)xb=bx;
        int x=xa;v128_t K=wasm_i16x8_splat(al),T=wasm_i16x8_splat(256),AM=wasm_i8x16_make(3,-1,3,-1,3,-1,3,-1,7,-1,7,-1,7,-1,7,-1),AN=wasm_i8x16_make(11,-1,11,-1,11,-1,11,-1,15,-1,15,-1,15,-1,15,-1),OP=wasm_i32x4_splat(0xff000000),TH=wasm_i32x4_splat(0xfa000000);
        if(al<256)for(;x+4<=xb;x+=4){u32 p0=a[ix[x]],p1=a[ix[x+1]],p2=a[ix[x+2]],p3=a[ix[x+3]];if(!(p0|p1|p2|p3))continue;v128_t P=wasm_i32x4_make(p0,p1,p2,p3);
          if(al==256&&wasm_i32x4_all_true(wasm_u32x4_gt(P,TH))){wasm_v128_store(o+x,wasm_v128_or(P,OP));continue;}
          v128_t V=wasm_v128_load(o+x),L=wasm_u16x8_extend_low_u8x16(P),Hh=wasm_u16x8_extend_high_u8x16(P),al0=wasm_i8x16_swizzle(P,AM),al1=wasm_i8x16_swizzle(P,AN);
          if(al<256){L=wasm_u16x8_shr(wasm_i16x8_mul(L,K),8);Hh=wasm_u16x8_shr(wasm_i16x8_mul(Hh,K),8);al0=wasm_u16x8_shr(wasm_i16x8_mul(al0,K),8);al1=wasm_u16x8_shr(wasm_i16x8_mul(al1,K),8);}
          L=wasm_i16x8_add(L,wasm_u16x8_shr(wasm_i16x8_mul(wasm_u16x8_extend_low_u8x16(V),wasm_i16x8_sub(T,al0)),8));Hh=wasm_i16x8_add(Hh,wasm_u16x8_shr(wasm_i16x8_mul(wasm_u16x8_extend_high_u8x16(V),wasm_i16x8_sub(T,al1)),8));
          wasm_v128_store(o+x,wasm_v128_or(wasm_u8x16_narrow_i16x8(L,Hh),OP));}
        for(;x<xb;x++){u32 p=a[ix[x]],sa=p>>24;if(!sa)continue;if(al==256&&sa>250){o[x]=p|0xff000000u;continue;}u32 m=256-((sa*al)>>8),v=o[x];if(al<256)p=((((p&0xff00ff)*al)>>8)&0xff00ff)|((((p>>8)&0xff00ff)*al)&0xff00ff00);
          o[x]=(p+((((v&0xff00ff)*m>>8)&0xff00ff)|((((v>>8)&0xff00ff)*m)&0xff00ff00)))|0xff000000u;}}continue;}
    v128_t A=wasm_i16x8_splat(al),R=wasm_i16x8_splat(128),F=wasm_i16x8_splat(256);
    for(int y=ay;y<by;y++){int v=(int)(((y+.5f-y0)*st-.5f)*65536);if(v<0)v=0;int r=v>>16,w=(v>>8)&255;if(r>c-2){r=c-2;w=255;}u32*a=src+r*S,*b=a+S,*o=out+y*W;int u=u0;v128_t wy=wasm_i16x8_splat(w),wn=wasm_i16x8_splat(256-w);
      for(int x=ax;x<bx;x++,u+=d){int uu=u<0?0:u,i=uu>>16;if(i>c-2){i=c-2;uu=((c-2)<<16)|65535;}
        unsigned long long p=*(unsigned long long*)(a+i),s=*(unsigned long long*)(b+i);if(!(p|s))continue;int h=(uu>>8)&255;
        v128_t P=wasm_u16x8_load8x8(a+i),Q=wasm_u16x8_load8x8(b+i),M=wasm_u16x8_shr(wasm_i16x8_add(wasm_i16x8_mul(P,wn),wasm_i16x8_mul(Q,wy)),8);
        v128_t wx=wasm_i16x8_make(256-h,256-h,256-h,256-h,h,h,h,h);M=wasm_i16x8_mul(M,wx);M=wasm_i16x8_add(wasm_u16x8_shr(M,8),wasm_u16x8_shr(wasm_i64x2_shuffle(M,M,1,0),8));
        if(al<256)M=wasm_u16x8_shr(wasm_i16x8_mul(M,A),8);int sa=wasm_u16x8_extract_lane(M,3);if(sa<2)continue;
        if(sa<250){v128_t D=wasm_u16x8_extend_low_u8x16(wasm_v128_load32_zero(o+x));M=wasm_i16x8_add(M,wasm_u16x8_shr(wasm_i16x8_mul(D,wasm_i16x8_splat(256-sa)),8));}
        o[x]=wasm_u32x4_extract_lane(wasm_u8x16_narrow_i16x8(M,M),0)|0xff000000u;} } } }
