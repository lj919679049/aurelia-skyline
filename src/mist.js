import * as T from '../lib/three.module.js'
import {rng,clamp,smooth,lerp,range} from './math.js'

// Toroidally tileable 3D density and self-shadow fields. Generated locally and
// used as a real volume; the same cloud can be seen from underneath and above.
export function cloudVolume(){
  const W=128,D=40,W2=W*W
  const bytes=new Uint8Array(W2*D*2)
  const rand=rng(39121)
  const lattice=Float32Array.from(range(64**3,()=>rand()))
  const mix=(a,b,t)=>a+t*(b-a)
  function noise(x,y,z,r){
    x=x*r;y=y*r;z=z*r
    const m=r-1
    const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z)
    const X0=X&m,X1=(X+1)&m,Y0=(Y&m)<<6,Y1=((Y+1)&m)<<6,Z0=(Z&m)<<12,Z1=((Z+1)&m)<<12
    let a=x-X,b=y-Y,c=z-Z
    a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c)
    const dot=(u,v)=>mix(lattice[X0+u+v],lattice[X1+u+v],a)
    return mix(mix(dot(Y0,Z0),dot(Y1,Z0),b),mix(dot(Y0,Z1),dot(Y1,Z1),b),c)
  }
  for(let z=0;z<D;z++){
    for(let j=0;j<W;j++){
      for(let i=0;i<W;i++){
        const x=i/W,y=j/W,h=z/(D-1),v=.256*h+.38
        const a=noise(x,y,v,4),b=noise(x,y,v,8)
        const shape=(a*.539+b*.246+noise(x,y,v,16)*.124+noise(x,y,v,32)*.061+noise(x,y,v,64)*.03)
        const body=1-smooth(Math.abs(h-.43)*1.76)
        const d=smooth((shape+.29*body-.628)/.184)
        const offset=(z*W2+j*W+i)*2
        bytes[offset]=Math.round(clamp(d*smooth(h*8)*smooth((1-h)*9),0,1)*255)
      }
    }
  }
  // A diagonal integration from the sunward side approximates multiple
  // scattering once, avoiding a secondary ray for each view sample.
  for(let z=D-1;z>=0;z--)for(let j=0;j<W;j++)for(let i=0;i<W;i++){
    const s=(z*W2+j*W+i)*2
    let shadow=0
    for(let step=1;step<=13&&z+step<D;step+=2){
      const x=(i+Math.round(step*.768))&(W-1),y=(j-Math.round(step*.287))&(W-1)
      shadow+=bytes[2*((z+step)*W2+y*W+x)]/255
    }
    bytes[s+1]=Math.round(255*(.881*Math.exp(-shadow*.558)+.119*Math.exp(-shadow*.11)))
  }
  const t=new T.Data3DTexture(bytes,W,W,D)
  t.format=T.RGFormat
  t.wrapS=t.wrapT=T.RepeatWrapping;t.wrapR=T.ClampToEdgeWrapping
  t.magFilter=t.minFilter=T.LinearFilter
  t.unpackAlignment=1
  t.needsUpdate=true
  return t
}
export const mistPass=`
varying vec2 v;
uniform sampler2D zBuffer;
uniform highp sampler3D volume;
uniform mat4 observer;
uniform vec2 focal;
uniform float zNear,zFar,clock,dusk,night,quality;
uniform vec3 low,high,sun,rim;
float hash(vec2 p){
  return fract(52.982*fract(dot(p,vec2(.06711,.005837))));
}
void main(){
  vec3 eye=observer[3].xyz;
  vec3 cam=normalize(vec3((v*2.-1.)*focal,-1.));
  vec3 ray=mat3(observer)*cam;
  float raw=texture2D(zBuffer,v).r;
  float z=zNear*zFar/(zFar-raw*(zFar-zNear));
  float distanceToObject=-z/cam.z;
  float a=(208.-eye.y)/ray.y;
  float b=(443.-eye.y)/ray.y;
  float first=max(min(a,b),6.);
  float last=min(max(a,b),min(4580.,distanceToObject));
  if(first>=last){gl_FragColor=vec4(0.);return;}
  float views=smoothstep(141.,463.,eye.y);
  float angular=pow(max(0.,dot(sun,ray)),5.);
  float dt=max(3.76,(last-first)/(quality>.5?34.:21.));
  float start=first+dt*hash(gl_FragCoord.xy);
  float transmission=1.;
  vec3 L=vec3(0.);
  vec2 wind=clock*vec2(1.77,-.613);
  for(int j=0;j<35;j++){
    float t=start+float(j)*dt;
    if(t>last || transmission<.012)break;
    vec3 p=eye+t*ray;
    float r=length(p.xz);
    float outer=smoothstep(1750.,3230.,r);
    float lane=smoothstep(140.,603.,min(abs(p.x),abs(p.z)));
    float opening=mix(.576,1.,max(lane,smoothstep(1107.,1880.,r)));
    float strength=mix(.89*outer,smoothstep(450.,1120.,r)*opening,views);
    strength*=.074+.926*smoothstep(53.,238.,t);
    if(strength<=.007)continue;
    float h=(p.y-208.)/235.;
    vec2 uv=(p.xz+wind)/1615.;
    vec2 fog=texture(volume,vec3(uv,h)).rg;
    float density=fog.x;
    if(density<.01)continue;
    vec2 w=texture(volume,vec3(uv*3.73+vec2(.0014*clock,.619),h*.7+.118)).rg;
    float granular=texture(volume,vec3(uv.yx*10.12+.0012*clock,.412+h*.44)).x;
    float shape=smoothstep(.367,.904,density*.652+w.x*.37+granular*.201);
    float rho=(.092*density+.908*shape)*strength;
    float alpha=1.-exp(-rho*dt*.0213);
    float brush=clamp(.64*fog.y+.162*w.y+.195*h+.077*granular,0.,1.);
    float silver=smoothstep(.275,.887,brush+.125*(w.y-.5)+.096*(granular-.5));
    vec3 lit=mix(low*.79,high*.966,silver);
    // Raking moonlight and reflected amber light on the lower cloud deck.
    lit+=night*(vec3(.111,.157,.221)*silver*silver+vec3(.102,.042,.02)*(1.-h)*w.x);
    lit+=.057*(w.y-.5);
    lit+=angular*vec3(.194,.145,.117)*(.48+brush)*(1.-night);
    lit=mix(lit,rim,.541*smoothstep(1175.,4353.,t));
    L+=transmission*alpha*lit;
    transmission*=1.-alpha;
  }
  gl_FragColor=vec4(L,1.-transmission);
}`
