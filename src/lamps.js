// A pooled footprint follows each vehicle's actual world transform, including
// its banking on arch bridges. Reuse the instance buffer instead of animating
// unrelated light streaks or allocating individual point lights.
import * as T from '../lib/three.module.js'
const vertexShader=`
  varying vec2 road;
  varying float range;
  void main(){
    road=vec2(position.x*9.6,position.y*25.6-5.2);
    vec4 p=modelViewMatrix*instanceMatrix*vec4(road.x,.091,road.y,1.);
    range=length(p.xyz);
    gl_Position=projectionMatrix*p;
  }
`
const fragmentShader=`
  uniform float night;
  varying vec2 road;
  varying float range;
  void main(){
    float x=abs(road.x),z=-road.y;
    float d=clamp((range-81.)/491.,0.,1.);
    float f=max(0.,z-2.23);
    float k=(x-.762)/(.314+f*.211+.215*d);
    float beam=exp(-.865*k*k-f*.177)*(1.-smoothstep(11.,15.9,f))*smoothstep(2.14,2.78,z);
    float red=max(0.,-z-2.14);
    float b=(x-.684)/(.486+red*.165+.274*d);
    float tail=exp(-b*b*.75-red*.582)*smoothstep(2.,2.58,-z)*(1.-smoothstep(3.86,5.36,red));
    vec3 col=vec3(.766,1.023,1.21)*beam+vec3(1.33,.074,.011)*tail;
    float alpha=smoothstep(.25,.966,night)*(.51+d*1.09)*(1.-smoothstep(999.,1250.,range));
    gl_FragColor=vec4(col,alpha);
  }
`
export function trafficLights(w,vehicles){
  const plane=new T.PlaneGeometry(1,1)
  const mat=new T.ShaderMaterial({uniforms:w.u,vertexShader,fragmentShader,transparent:true,
    side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  mat.forceSinglePass=true
  const decals=vehicles.map(m=>{
    const q=new T.InstancedMesh(plane,mat,1)
    q.instanceMatrix=m.instanceMatrix
    q.name='夜间灯束'
    q.layers.set(4)
    q.frustumCulled=false
    q.renderOrder=1
    w.scene.add(q)
    return q
  })
  return ()=>{
    decals.forEach((m,i)=>{
      m.count=vehicles[i].count
      m.visible=w.u.night?.value>.25
    })
  }
}
