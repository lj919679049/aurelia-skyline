// Bake the optical properties of a cloud layer. R = opacity, G = direct light,
// B = height-dependent bounce. The game relights the volume for each time of day.
#include <cstdio>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <cstdlib>
#include <vector>
#include <thread>
#include <atomic>
#include <random>
using namespace std;
using F = float;
F sat(F a){ return clamp(a,0.f,1.f); }
F smooth(F x){ return x*x*(3-2*x); }
F sstep(F a,F b,F x){ return smooth(sat((x-a)/(b-a))); }
F mixs(F a,F b,F t){ return a + t*(b-a); }
struct V {
  F x,y,z;
  V operator*(F k)const{return {x*k,y*k,z*k};}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
};
uint8_t lattice[128*128*128];
inline F n(int i,int j,int k){
  return lattice[(i&127)+((j&127)<<7)+((k&127)<<14)]/255.f;
}
F noise(V p){
  int i=floorf(p.x),j=floorf(p.y),k=floorf(p.z);
  F u=smooth(p.x-i),v=smooth(p.y-j),w=smooth(p.z-k);
  F a=mixs(mixs(n(i,j,k),n(i+1,j,k),u),mixs(n(i,j+1,k),n(i+1,j+1,k),u),v);
  F b=mixs(mixs(n(i,j,k+1),n(i+1,j,k+1),u),mixs(n(i,j+1,k+1),n(i+1,j+1,k+1),u),v);
  return mixs(a,b,w);
}
F density(V p,int lod){
  if(p.y<.7f || p.y>2.49f) return 0;
  V q=p*1.19f+V{1.45f,3.87f,92.7f};
  q.y*=1.12f;
  F base=1.06f+.136f*(noise(q*2.34f)-.54f)+.344f*(noise(q*.866f)-.53f);
  F h=(p.y-base)/1.27f;
  if(h<0 || h>1) return 0;
  F shape=sstep(-.07f,.22f,h)*sstep(1.f,.33f,h);
  F field=noise(q*.44f)*.299f + noise(q)*.321f;
  F threshold=.502f+(1-shape)*.271f;
  if(field+.38f<threshold)return 0;
  F w=noise(q*2.85f)*.088f+noise(q*6.11f)*.033f;
  q=q+V{w,-w*.7f,w*.59f};
  q=q*2.085f+V{3.f,9.f,7.f};
  F d=field+noise(q)*.146f-threshold;
  if(d<-.24f)return 0;
  q=q*2.1f;
  d+=noise(q)*.093f;
  if(d<-.15f)return 0;
  q=q*2.05f;
  d+=noise(q)*.054f;
  d+=(lod<2?noise(q*2.13f):.5f)*.037f;
  d+=(lod<1?noise(q*4.35f):.5f)*.025f;
  d+=(lod<1?noise(q*8.25f):.5f)*.015f;
  d+=(lod<1?noise(q*16.71f):.5f)*.01f;
  return sstep(.008f,.152f,d);
}
V light={.841f,.482f,-.246f};
V bake(V d,F jitter){
  // Low clouds converge into the blue of the atmosphere at long distances.
  F t=.852f/(d.y+.025f), far=2.52f/max(.01f,d.y);
  F step=clamp(.005f*t,.006f,.065f);
  t+=jitter*step;
  F tau=1.f,L=0.f,B=0.f;
  for(;t<far && tau>.004f && t<36.f;t+=step){
    V p=d*t;
    p.y+=t*t*.0021f;
    if(p.y>2.49f) break;
    F rho=density(p,t<6?0:1);
    if(rho<=0) continue;
    F a=1-expf(-rho*step*22.8f), ds=.026f, shadow=0, len=0;
    for(int j=0;j<8;j++){
      len+=ds;
      shadow+=ds*density(p+light*len,2);
      ds*=1.51f;
    }
    F bounce=sat((p.y-1.04f)*1.32f);
    F energy=(.77f*expf(-shadow*9.27f)+.23f*expf(-shadow*1.52f))*(1-.42f*expf(-rho*6));
    L+=tau*a*energy;
    B+=tau*a*bounce;
    tau*=1-a;
  }
  return {1-tau,L,B};
}
int main(int argc,char**argv){
  mt19937 rnd(312);
  for(auto &c:lattice)c=rnd()&255;
  int w=argc>1?atoi(argv[1]):4096,h=w/4;
  vector<unsigned char> out(w*h*3);
  atomic_int next{0};
  auto job=[&](){
    while(1){
      int j=next++;
      if(j>=h) break;
      F a=(1.f-(j+.5f)/h)*M_PI*.5f;
      for(int i=0;i<w;i++){
        F b=((i+.5f)/w-.5f)*2*M_PI;
        V d={sinf(b)*cosf(a),sinf(a),-cosf(b)*cosf(a)};
        F jitter=fmodf(.75487766f*i+.56984029f*j,1);
        V c=bake(d,jitter);
        int k=(i+j*w)*3;
        out[k]=sat(c.x)*255+.5f;
        out[k+1]=sat(c.y)*255+.5f;
        out[k+2]=sat(c.z)*255+.5f;
      }
    }
  };
  vector<thread> th;
  for(int k=0;k<6;k++)th.emplace_back(job);
  for(auto&t:th)t.join();
  printf("P6\n%d %d\n255\n",w,h);
  fwrite(out.data(),1,out.size(),stdout);
}
