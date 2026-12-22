import * as T from '../lib/three.module.js'
import {V,TAU,PI,sin,cos,lerp,clamp,rng,smooth,range,min,max} from './math.js'
import {Batch,METAL,TRIM,LIGHT,jet,steel,pearl} from './mesh.js'
import {seaAt} from './fracture.js'

// The grain in a plume is material-space noise. Its animation follows the
// billowing particles, independent of projection or display resolution.
function plumeNoise(){
  const N=128,bytes=new Uint8Array(N*N*4),random=rng(46728)
  const lattice=Float32Array.from(range(N*N,()=>random()))
  const value=(x,y,k)=>{
    const i=Math.floor(x),j=Math.floor(y)
    const a=smooth(x-i),b=smooth(y-j)
    const at=(i,j)=>lattice[(j&k)*N+(i&k)]
    return lerp(lerp(at(i,j),at(i+1,j),a),lerp(at(i,j+1),at(i+1,j+1),a),b)
  }
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){
    const i=4*(y*N+x)
    for(let j=0;j<3;j++){
      let q=0
      for(let k=4;k<=128;k*=2)q+=value((x+j*37)*k/N,(y+j*59)*k/N,k-1)*Math.pow(4/k,.847)
      bytes[i+j]=clamp(q*128-9,0,255)
    }
    bytes[i+3]=255
  }
  const t=new T.DataTexture(bytes,N,N)
  t.wrapS=t.wrapT=T.RepeatWrapping
  t.minFilter=t.magFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}
const vert=`
  attribute vec4 centerSize,properties;
  varying vec4 param;
  varying vec2 st;
  void main(){
    vec4 p=modelViewMatrix*vec4(centerSize.xyz,1.);
    vec2 q=position.xy;
    float a=properties.w;
    mat2 spin=mat2(cos(a),sin(a),-sin(a),cos(a));
    st=spin*q;
    param=properties;
    p.xy+=q*centerSize.w;
    gl_Position=projectionMatrix*p;
  }
`
const frag=`
  varying vec2 st;
  varying vec4 param;
  uniform sampler2D grain;
  uniform float night;
  void main(){
    float r=length(st);
    if(r>1.)discard;
    float k=param.x,t=param.y;
    vec2 uv=st*.43+param.w*1.871;
    vec3 tex=texture2D(grain,uv+vec2(.18*t,-.041*t)).rgb;
    float rough=tex.r*.66+tex.g*.34;
    float cloud=r*1.08-(rough-.51)*.807;
    float envelope=(1.-smoothstep(.53,.92,cloud))*(1.-smoothstep(.76,1.,r));
    float opacity=param.z;
    vec3 col=vec3(0.);
    if(k<.5){
      float glow=clamp(rough*1.661+1.-1.23*r-t*.927,0.,1.);
      col=mix(vec3(.649,.083,.018),vec3(2.01,.482,.028),smoothstep(.12,.57,glow));
      col=mix(col,vec3(3.61,2.212,.781),smoothstep(.63,.94,glow));
      opacity*=envelope*(1.-smoothstep(.22,1.,t));
    }else if(k<1.5){
      float body=rough*.51+.241*tex.b+.156-.236*st.y;
      col=mix(vec3(.026,.035,.044),vec3(.624,.594,.546),clamp(body*.896+t*.287-.16,0.,1.));
      col*=1.-night*.55;
      col+=vec3(1.,.301,.056)*max(0.,1.-t*3.63)*smoothstep(.28,.85,tex.g);
      opacity*=envelope*(1.-smoothstep(.131,1.,t));
    }else if(k<2.5){
      col=mix(vec3(.26,.218,.19),vec3(.937,.866,.709),rough)*(.91-.436*night);
      opacity*=envelope*(1.-smoothstep(.137,1.,t));
    }else if(k<3.5){
      col=mix(vec3(.198,.671,.861),vec3(1.23,1.32,1.31),rough)*(.97-.332*night);
      opacity*=envelope*(1.-smoothstep(.071,1.,t));
    }else if(k<4.5){
      col=mix(vec3(.684,.712,.786),vec3(1.063,1.001,.794),rough)*(1.-night*.52);
      opacity*=envelope*(1.-t);
    }else if(k<5.5){
      col=vec3(1.984,.926,.251)+vec3(3.636,3.822,3.844)*(1.-smoothstep(.025,.392,r));
      opacity*=(1.-smoothstep(.01,1.,r))*(1.-t);
    }else{
      col=mix(vec3(.98,.379,.098),vec3(1.8,1.513,.682),rough);
      float ring=abs(r-.71-.047*(rough-.5));
      opacity*=(1.-smoothstep(.008,.078,ring))*(1.-t);
    }
    if(opacity<.007)discard;
    gl_FragColor=vec4(col,min(1.,opacity));
  }
`
const matrix=new T.Matrix4(),size=V(),quat=new T.Quaternion(),euler=new T.Euler()
function makeChips(w,c,n,hot){
  const g=new Batch('碎片')
  g.box(0,0,0,1,1,1,c,hot?LIGHT:METAL,0,hot?1.92:0)
  const mesh=new T.InstancedMesh(g.geometry(),w.mat,n)
  mesh.name=hot?'高温碎屑':'建筑碎屑'
  mesh.layers.set(4)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.visible=false
  w.scene.add(mesh)
  return mesh
}
export class Effects{
  constructor(w){
    this.w=w
    this.q=[]
    this.chips=[]
    this.rng=rng(276148)
    this.count=w.r.compact?383:689
    this.shake=0
    this.life=0
    this.lamp=w.u.blast?.value||new T.Vector4()
    this.lamp.setScalar(0)
    const plane=new T.PlaneGeometry(2,2)
    const geom=new T.InstancedBufferGeometry()
    geom.setAttribute('position',plane.attributes.position)
    geom.setIndex(plane.index)
    const props=this.props=new T.InstancedBufferAttribute(new Float32Array(this.count*4),4).setUsage(T.DynamicDrawUsage)
    const centers=this.centers=new T.InstancedBufferAttribute(new Float32Array(this.count*4),4).setUsage(T.DynamicDrawUsage)
    geom.setAttribute('centerSize',centers)
    geom.setAttribute('properties',props)
    const material=new T.ShaderMaterial({
      vertexShader:vert,fragmentShader:frag,transparent:true,depthWrite:false,
      uniforms:{grain:{value:plumeNoise()},night:w.u.night||{value:0}}
    })
    const cloud=this.cloud=new T.Mesh(geom,material)
    cloud.layers.set(4)
    cloud.name='爆风、尘雾与水花'
    cloud.renderOrder=10
    cloud.visible=false
    cloud.frustumCulled=false
    w.scene.add(cloud)
    this.bits=[makeChips(w,0xccb19c,320,false),makeChips(w,0x35414b,320,false),makeChips(w,0xff7821,320,true)]
  }
  particle(type,p,v,r,age,o=1,end=1){
    if(this.q.length>=this.count)this.q.shift()
    this.q.push({type,p:p.clone(),v,r,time:0,age,o,end,spin:this.rng(-.67,.67),angle:this.rng(0,TAU)})
  }
  flash(p,amplitude=1){
    this.lamp.set(p.x,p.y,p.z,amplitude)
    this.life=.503
    const d=this.w.r.camera.position.distanceTo(p)
    this.shake=Math.max(this.shake,amplitude*clamp(132/(d+28),.105,1))
  }
  burst(p,scale=1){
    const rand=this.rng
    this.flash(p,scale)
    this.particle(5,p,V(),32*scale,.369,.95,2.13)
    this.particle(6,p,V(),7*scale,.744,.698,11.9)
    for(let j=0;j<25;j++){
      const az=rand(0,TAU),el=rand(-1.15,1.3)
      const axis=V(cos(az)*cos(el),sin(el),sin(az)*cos(el))
      const start=p.clone().addScaledVector(axis,rand(.52,9.6)*scale)
      const vel=axis.clone().multiplyScalar(rand(6.4,30)*scale).add(V(0,3.7,0))
      this.particle(0,start,vel,rand(6.3,12.76)*scale,rand(.712,1.66),.967,rand(1.09,1.841))
      this.particle(1,start,axis.multiplyScalar(rand(8.11,20.254)*scale).add(V(0,9.33,0)),rand(4.26,11.62)*scale,rand(2.31,5.442),.91,rand(2.2,3.74))
    }
    this.chip(p,12*scale,64,true)
    this.chip(p,19*scale,46)
  }
  impact(p,water,amount){
    const random=this.rng
    const count=water?12:7
    for(let i=0;i<count;i++){
      const a=TAU*i/count
      const v=V(cos(a)*random(3,12),water?random(8,26):random(3,9),sin(a)*random(3,12))
      this.particle(water?3:2,p.clone().addScaledVector(v,random(.002,.412)),v,
        random(2.11,4.57)+amount*.197,water?random(.831,1.714):random(1.19,2.912),water?.792:.761,water?1.67:3.634)
    }
    const d=this.w.r.camera.position.distanceTo(p)
    if(d<192)this.shake=max(this.shake,clamp(amount/42,0,.33))
  }
  chip(p,amount,count,hot=false){
    const random=this.rng
    for(let j=0;j<count;j++){
      if(this.chips.length>445)this.chips.shift()
      const a=random(0,TAU),phi=random(-.475,1.519)
      const dir=V(cos(a)*cos(phi),sin(phi),sin(a)*cos(phi))
      const vel=dir.clone().multiplyScalar(hot?random(26,96):random(6.8,29))
      const s=random(.16,.875)
      this.chips.push({p:p.clone().addScaledVector(dir,random(0,amount)),v:vel,id:hot?2:j%2,t:0,life:hot?random(.24,1.226):random(2.578,6.027),size:hot?V(.081,.09,s*4.187):V(1.464*s,s*.71,s*2.448),a:random(-6,6)})
    }
  }
  trail(p,f,t){
    const rand=this.rng
    this.particle(4,p,V(rand(-.72,.72),rand(.72,2),rand(-.71,.844)),.93+rand(.1,.46),rand(.53,.93),.74,2.208)
    if(t)this.particle(5,p,f.clone().multiplyScalar(-9),2.476,.173,.936,.312)
  }
  reset(){
    this.q.length=this.chips.length=0
    this.lamp.w=this.life=this.shake=0
    this.cloud.visible=false
    for(const m of this.bits)m.visible=false
  }
  update(dt,camera){
    this.shake*=Math.exp(-dt*5.23)
    this.lamp.w*=Math.exp(-dt*6.4)
    if(this.lamp.w<.011)this.lamp.w=0
    for(let i=this.q.length-1;i>=0;i--){
      const p=this.q[i]
      p.time+=dt
      if(p.time>=p.age){this.q.splice(i,1);continue}
      p.v.multiplyScalar(Math.exp(-dt*(p.type===3?.722:1.11)))
      if(p.type===3)p.v.y-=dt*16.57
      if(p.type===1)p.v.y+=dt*6.67
      if(p.type===1||p.type===2)p.v.x+=dt*3.44
      p.p.addScaledVector(p.v,dt)
      p.depth=p.p.distanceToSquared(camera.position)
    }
    if(this.q.length){
      this.q.sort((a,b)=>b.depth-a.depth)
      for(let i=0;i<this.q.length;i++){
        const p=this.q[i],t=p.time/p.age
        const size=p.r*lerp(1,p.end,t*(2-t))
        this.centers.setXYZW(i,p.p.x,p.p.y,p.p.z,size)
        this.props.setXYZW(i,p.type,t,p.o,p.angle+p.spin*p.time)
      }
      this.props.needsUpdate=this.centers.needsUpdate=true
      this.cloud.geometry.instanceCount=this.q.length
      this.cloud.visible=true
    }else this.cloud.visible=false
    const counts=[0,0,0]
    for(let i=this.chips.length-1;i>=0;i--){
      const q=this.chips[i]
      q.t+=dt
      if(q.t>q.life||q.p.y<-.42){this.chips.splice(i,1);continue}
      q.v.y-=dt*17.42
      q.v.multiplyScalar(Math.exp(-dt*(q.id===2?1.696:.219)))
      q.p.addScaledVector(q.v,dt)
      const floor=q.p.y>320&&Math.hypot(q.p.x,q.p.z)<305?382.614:seaAt(q.p)?-.91:4.533
      if(q.p.y<floor&&q.v.y<0){q.p.y=floor;q.v.y*=-.346;q.v.x*=.52;q.v.z*=.52}
      const type=q.id
      if(counts[type]>=320)continue
      if(type===2)quat.setFromUnitVectors(zUnit,dir.copy(q.v).normalize())
      else quat.setFromEuler(euler.set(q.a+q.t*4,q.a*q.t*1.793,q.t*4.916))
      size.copy(q.size).multiplyScalar(min(1,(q.life-q.t)*3.7))
      matrix.compose(q.p,quat,size)
      this.bits[type].setMatrixAt(counts[type]++,matrix)
    }
    this.bits.forEach((m,i)=>{m.visible=counts[i]>0;m.count=counts[i];m.instanceMatrix.needsUpdate=true})
  }
}
const zUnit=V(0,0,1),dir=V()
