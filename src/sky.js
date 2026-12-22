import * as T from '../lib/three.module.js'
import {V,rad,lerp,cos,sin,clamp,mix} from './math.js'
export const SKIES=[
  {name:'晴昼',time:'14:20',sun:[.841,.482,-.246],top:[.036,.265,.562],mid:[.207,.57,.823],rim:[.84,.902,.935],low:[.64,.72,.8],high:[1.23,1.18,1.115],light:[1.05,.94,.795],ambient:[.505,.595,.692],dusk:0,night:0},
  {name:'晚霞',time:'18:42',sun:[.624,.165,-.76],top:[.103,.129,.36],mid:[.54,.38,.56],rim:[1.05,.675,.497],low:[.445,.33,.5],high:[1.35,.811,.515],light:[1.26,.69,.37],ambient:[.4,.38,.526],dusk:1,night:.24},
  {name:'星夜',time:'21:36',sun:[-.346,.417,-.841],top:[.01,.018,.07],mid:[.058,.096,.21],rim:[.165,.285,.414],low:[.044,.07,.179],high:[.223,.32,.46],light:[.255,.359,.5],ambient:[.144,.193,.296],dusk:0,night:1}
]
const vectorKeys=['sun','top','mid','rim','low','high','light','ambient']
export const texFiles={
  weather:'assets/weather.jpg',
  moon:'assets/lroc.jpg',
  relief:'assets/relief.jpg'
}
export async function resources(){
  const loader=new T.TextureLoader()
  const uniforms={clock:{value:0},night:{value:0},dusk:{value:0},quality:{value:1},
    nearMoon:{value:V(-.342,.324,-.882).normalize()},disc:{value:sin(16.5*rad)}}
  for(const k of vectorKeys)uniforms[k]={value:V(...SKIES[0][k])}
  await Promise.all(Object.entries(texFiles).map(async ([k,path])=>{
    const tex=await loader.loadAsync(path)
    tex.wrapS=T.RepeatWrapping
    tex.wrapT=T.ClampToEdgeWrapping
    tex.colorSpace=T.NoColorSpace
    uniforms[k]={value:tex}
  }))
  uniforms.sun.value.normalize()
  return uniforms
}
export function skyTime(u,i,dt,instant){
  const preset=SKIES[i]
  const f=instant?1:1-Math.exp(-dt*3.8)
  for(const k of vectorKeys){
    const v=u[k].value,a=preset[k]
    v.set(lerp(v.x,a[0],f),lerp(v.y,a[1],f),lerp(v.z,a[2],f))
  }
  u.sun.value.normalize()
  for(const k of ['night','dusk'])u[k].value=lerp(u[k].value,preset[k],f)
}
export const skyHeader=`
uniform float clock,night,dusk,quality,disc;
uniform vec3 top,mid,rim,low,high,light,ambient,sun,nearMoon;
uniform sampler2D weather;
const float PI=3.14159265359;
const float TAU=6.283185307;
float sat(float a){return clamp(a,0.,1.);}
float sqr(float x){return x*x;}
float hash(vec2 p){
  vec3 p3=fract(p.xyx*vec3(0.1031,0.1030,0.0973));
  p3+=dot(p3,p3.yzx+33.33);
  return fract((p3.x+p3.y)*p3.z);
}
float noise(vec2 p){
  vec2 f=fract(p); p-=f; f=f*f*(3.-2.*f);
  return mix(mix(hash(p),hash(p+vec2(1,0)),f.x),mix(hash(p+vec2(0,1)),hash(p+vec2(1)),f.x),f.y);
}
vec2 sphereUV(vec3 d){
  return vec2(atan(d.x,-d.z)/TAU+.5+clock*.000056,asin(clamp(d.y,0.,1.))*.63661977);
}
vec3 air(vec3 d) {
  float alt=max(0.,d.y);
  float dotL=dot(sun,d);
  float f=pow(sat(dotL),4.);
  vec3 color=mix(rim,mid,1.-exp(-alt*5.9));
  color=mix(color,top,smoothstep(.06,.96,alt)*.94);
  color+=vec3(.13,.09,.05)*f*(1.-night)*(.82+dusk);
  return color;
}
vec3 atmosphere(vec3 col,vec3 eye,float dist){
  float height=1.-.38*smoothstep(120.,860.,cameraPosition.y);
  float haze=1.-exp(-dist*.000275*height*(1.+dusk*.5+night*.13));
  float horizon=smoothstep(3060.,5350.,dist);
  float m=pow(sat(dot(eye,sun)),6.);
  vec3 fogColor=mix(rim,mid,.20+night*.09);
  fogColor+=light*m*.135;
  return mix(col,fogColor,min(.995,haze+horizon*(1.-haze)));
}
vec3 cloudColor(vec3 c,vec3 d) {
  float mask=c.r;
  float diffuse=(c.g+.24*c.b)/(.01+c.r);
  float lightness=sat(diffuse*1.04+.055);
  vec3 cc=mix(low,high,lightness);
  cc+=max(0.,1.-mask)*.26*light;
  cc+=pow(sat(dot(sun,d)),9.)*(.33+c.g)*light;
  return cc;
}
`
export function createSky(u) {
  const mat=new T.ShaderMaterial({
    uniforms:u,side:T.BackSide,depthWrite:false,depthTest:false,
    vertexShader:`
      varying vec3 vDir;
      void main(){
        vDir=position;
        gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
        gl_Position.z=gl_Position.w;
      }`,
    fragmentShader:skyHeader+`
      uniform sampler2D moon,relief;
      varying vec3 vDir;
      vec3 lunar(vec2 q,float r2){
        // A disc reconstructed as a sphere. Orthogonal tangent vectors preserve
        // the scale of the geological normal map off the centre of the disc.
        vec3 n=vec3(q,sqrt(max(0.,1.-r2)));
        float a=atan(n.x,n.z),b=asin(n.y);
        vec2 uv=vec2(a/TAU+.505,b/PI+.5);
        vec3 soil=texture2D(moon,uv).rgb;
        vec2 g=(texture2D(relief,uv).rg-.5)*1.55;
        vec3 U=vec3(cos(a),0.,-sin(a));
        vec3 G=normalize(n+U*g.x+cross(n,U)*g.y);
        vec3 source=normalize(vec3(.88,.50,.40));
        float craters=dot(G,source);
        float e=smoothstep(-.125,.29,craters)*(.52+.52*sat(craters));
        float gray=dot(soil,vec3(.31,.55,.14));
        float maria=clamp((gray-.63)*2.06+.61,.05,1.34);
        vec3 c=mix(vec3(.125,.186,.294),vec3(.37,.47,.605),.32*maria);
        vec3 crust=mix(vec3(.487,.55,.654),vec3(1.007,.961,.893),maria);
        c+=e*(crust*.77+vec3(.119,.11,.094));
        c+=.23*pow(1.-n.z,3.)*vec3(.59,.83,1.);
        c*=mix(1.,.912,night);
        c*=mix(vec3(1.),vec3(1.15,.848,.85),dusk);
        return c;
      }
      float stars(vec3 d,float scale,float lim){
        vec2 grid=d.xz/(abs(d.y)+.8)*scale;
        vec2 key=floor(grid);
        vec2 sub=fract(grid)-.5;
        float k=hash(key+4.21);
        float lightness=smoothstep(lim,1.,k);
        return lightness*(.8+.2*cos(clock*1.62+k*9317.))*exp(-dot(sub,sub)*47.);
      }
      void main(){
        vec3 d=normalize(vDir);
        vec3 bg=air(d);
        vec2 uv=sphereUV(d);
        float ell=length(d-sun);
        float h=clamp(.9-d.y,0.,1.);
        vec3 glow=mix(vec3(1.,.86,.669),vec3(1.,.48,.18),dusk);
        bg+=glow*(1.-night)*(3.6*exp(-ell*86.)+.62*exp(-ell*9.));
        if(night>.01 && d.y>0.){
          float s=stars(d,210.,.971)+stars(d,433.,.942)*.56;
          bg+=night*smoothstep(0.,.19,d.y)*(vec3(.95,.97,1.17)*s+.026*noise(d.xz*32.));
        }
        vec3 N=nearMoon;
        vec3 R=normalize(cross(N,vec3(0.,1.,0.))),U=cross(R,N);
        vec2 q=vec2(dot(d,R),dot(d,U))/disc;
        float r2=dot(q,q);
        float edge=sqrt(r2);
        float wind=dot(d,N);
        if(wind>.75){
          float outer=max(0.,edge-1.);
          float halo=exp(-outer*5.)*.091+exp(-outer*56.)*.085;
          vec3 pale=mix(vec3(.757,.912,1.),vec3(1.,.717,.59),dusk);
          bg+=halo*pale*(.74+night);
          if(edge<1.005){
            vec3 rock=lunar(q,r2);
            float clear=mix(.71,.965,night)*smoothstep(-.18,.32,d.y);
            vec3 lunarLight=mix(air(d)*vec3(.913,.965,.987),rock,clear);
            lunarLight+=pale*.125*exp(-abs(edge-1.)*85.);
            bg=mix(bg,lunarLight,1.-smoothstep(.997,1.003,edge));
          }
        }
        vec3 c=texture2D(weather,uv).rgb;
        float veil=smoothstep(.016,.20,d.y);
        float part=1.-smoothstep(.34,1.27,edge);
        float opacity=c.r*veil*(1.-.77*part*smoothstep(.8,.95,wind));
        vec3 col=mix(bg,cloudColor(c,d),sat(opacity));
        col+=glow*(1.-night)*min(4.,.3*exp(-ell*21.)+.000087/(.000006+ell*ell));
        gl_FragColor=vec4(col,1.);
      }`
  })
  const sky=new T.Mesh(new T.BoxGeometry(2,2,2),mat)
  sky.name='苍穹 · 月海'
  sky.frustumCulled=false
  sky.renderOrder=-100
  sky.layers.set(2)
  return sky
}
