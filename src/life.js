import {trafficLights} from './lamps.js'
import {Fleet} from './fleet.js'
import {catamaran} from './marina.js'
// Commuter traffic operates independently of the user's chosen camera.
import * as T from '../lib/three.module.js'
import {V,UP,TAU,PI,cos,sin,mod,range,rng,lerp,abs,hypot,min,max,rad,smooth} from './math.js'
import {Batch,SKIN,GLASS,CANOPY,METAL,TRIM,LIGHT,LED,MARK,jet,pearl,milk,white,orange,gold,ice,night,steel} from './mesh.js'
import {crossings,deckHeight,loopR} from './bridges.js'
function taxi(col){
  const b=new Batch()
  b.hull([[-2.55,.762,.245,.596],[-2.043,1.048,.459,.655],[1.799,1.047,.504,.659],[2.39,.915,.381,.725]],col,METAL,8,.466)
  b.hull([[-1.611,.84,.116,1.083],[-.69,.867,.368,1.213],[.838,.84,.38,1.214],[1.803,.79,.147,1.034]],0x0e2333,GLASS,8,.528)
  b.box(0,1.565,.1,1.462,.065,1.847,col,METAL)
  for(const s of [-1,1]){
    b.box(s*.739,.789,-2.478,.539,.156,.254,0xeefbff,TRIM,0,1.01)
    b.box(s*.664,.782,2.356,.557,.171,.158,0xff3819,LIGHT,0,1.226)
    b.box(s*.877,.309,0,.287,.328,3.716,night,METAL)
  }
  return b.geometry()
}
function shuttle(col){
  const b=new Batch()
  b.hull([[-5.27,.13,.147,-.05],[-3.12,1.423,.886,0],[-.376,1.872,1.249,.16],[1.711,1.863,1.067,.171],[3.847,.796,.557,.108]],col,METAL,12,.7)
  b.hull([[-3.684,.57,.413,.46],[-1.113,1.426,.89,.773],[.909,1.41,.716,.823],[1.819,1.14,.441,.73]],0x0e263f,GLASS,10,.68)
  for(const s of [1,-1]){
    b.hull([[-2.498,.241,.286,0,2.358*s],[-1.072,.67,.641,.084,2.667*s],[1.846,.735,.759,.113,2.983*s],[3.27,.443,.474,.1,3.003*s]],col,METAL,10,.86)
    b.hull([[3.263,.406,.456,.1,s*3.003],[3.313,.294,.308,.1,s*3.003]],ice,LIGHT,8)
    b.face(V(1.12*s,0,-1.818),V(5.12*s,.916,1.927),V(5.27*s,.998,2.873),V(1.34*s,0,1.396),col,METAL)
    b.line(V(1.26*s,.13,-1.52),V(5.06*s,.962,2.11),.122,steel,METAL,4)
    b.line(V(4.67*s,.871,1.684),V(5.21*s,1.03,2.086),.155,s>0?ice:0xff4224,LED,5)
    b.tri(V(1.597*s,.299,1.193),V(1.598*s,.466,3.49),V(2.456*s,2.114,3.85),col,METAL)
  }
  // Rear actuators, cockpit frame, wing fences and intake lips.
  for(let s of [-1,1]){
    const X=s*3
    b.line(V(.679*s,.34,-3.39),V(1.391*s,.619,-.861),.073,pearl,SKIN,5)
    b.line(V(1.391*s,.619,-.861),V(1.26*s,.69,1.52),.062,jet,SKIN,5)
    b.line(V(s*1.32,.133,-1.155),V(s*1.37,.207,1.907),.194,white,SKIN,5)
    b.hull([[-2.071,.586,.53,.036,2.478*s],[-1.91,.626,.544,.063,s*2.55]],pearl,SKIN,10)
    b.hull([[-2.09,.477,.411,.031,2.477*s],[-2.04,.46,.402,.041,s*2.49]],jet,SKIN,10)
    b.line(V(X*.921,.796,.007),V(X*.978,.914,1.759),.078,jet,SKIN,6)
    b.hull([[2.73,.621,.653,.114,X],[3.292,.542,.559,.113,X]],night,SKIN,10)
    b.hull([[3.295,.507,.513,.113,X],[3.435,.426,.428,.113,X]],ice,LIGHT,10,1,1.326)
    b.hull([[3.44,.35,.348,.113,X],[3.68,.267,.272,.114,X]],0x1dbcf9,LIGHT,10,1,1.931)
    b.hull([[3.688,.232,.231,.114,X],[4.689,.043,.044,.114,X]],ice,LIGHT,9,1,1.773)
    b.beam(V(1.71*s,.709,2.981),V(2.387*s,2.058,3.766),.156,.265,0xfec573,TRIM)
  }
  b.box(0,-.308,-4.913,.82,.168,.459,0xffffcc,LIGHT)
  return b.geometry()
}
function boat(col,kind){
  const b=new Batch()
  const rows=[[-10.6,.32,.306,.87],[-7.347,2.694,1.06,.761],[-4.675,3.169,1.421,.55],[7.502,3.17,1.28,.542],[9.226,2.795,1.039,.547]]
  b.hull(rows,pearl,SKIN,12,.544)
  b.hull(rows.map(([z,r,h,y])=>[z,r*1.013,h*.133,y+h*.114]),col,METAL,12,.628)
  b.hull([[-7.87,.98,.384,1.699],[-4.14,2.479,1.128,2.071],[4.819,2.452,1.423,2.207],[7.972,1.797,.433,1.943]],0x18354b,GLASS,14,.469)
  b.hull([[-5.982,1.25,.15,3.06],[-3.865,2.474,.208,3.392],[5.721,2.496,.171,3.694]],pearl,METAL,10,.559)
  for(const s of [-1,1]){
    b.line(V(2.517*s,2.914,-4.112),V(2.522*s,3.208,5.69),.11,gold,TRIM,5)
    for(let i=-4;i<=5;i+=3)b.line(V(2.537*s,1.653,i),V(2.46*s,3.384,i),.081,pearl,METAL)
    b.line(V(-2.692*s,1.411,-6.121),V(-3.197*s,1.69,6.675),.079,ice,TRIM)
  }
  b.line(V(0,3.482,2.378),V(0,5.8,2.378),.149,white,METAL)
  b.ell(0,5.772,2.378,.343,.283,.341,0xff3822,LED,6,4)
  if(kind){
    b.box(0,3.93,1.247,2.734,.46,3.508,col,METAL)
  }
  return b.geometry()
}
const makePool=(w,geo,n,name)=>{
  const m=new T.InstancedMesh(geo,w.mat,n)
  m.frustumCulled=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.name=name
  m.layers.set(4);m.layers.enable(5)
  w.scene.add(m)
  return m
}
const tm=new T.Matrix4(),rot=new T.Quaternion(),euler=new T.Euler(),pos=V(),size=V()
function pose(m,j,x,y,z,yaw,scale,pitch=0,bank=0){
  euler.set(pitch,-yaw,bank,'YXZ')
  tm.compose(pos.set(x,y,z),rot.setFromEuler(euler),size.setScalar(scale))
  m.setMatrixAt(j,tm)
}
const awning=[0xe7eff4,0xe64722,0x12566e,0xf1a838,0xcdd9d3]
function wakePool(w,n){
  const b=new Batch()
  for(const s of [-1,1]){
    b.face(V(s*1.11,.124,-6.16),V(s*2.975,.137,-6.16),V(s*11.34,.116,33.124),V(.526*s,.132,33.124),white)
  }
  const mat=new T.ShaderMaterial({
    uniforms:w.u,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
    attribute vec4 spec;
    varying vec2 v;
    void main(){v=spec.xy;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 v;
    uniform float clock,night;
    void main(){
      float spray=sin(v.x*91.+v.y*25.-clock*15.);
      float d=smoothstep(0.,.094,v.y)*(1.-smoothstep(.27,1.,v.y));
      float edge=smoothstep(.02,.29,v.x)*(1.-smoothstep(.71,1.,v.x));
      gl_FragColor=vec4(mix(vec3(.87,1.,1.),vec3(.3,.481,.626),night),(.7+.27*spray)*edge*d);
    }`
  })
  const m=new T.InstancedMesh(b.geometry(),mat,n)
  m.frustumCulled=false
  m.layers.set(4);w.scene.add(m)
  return m
}
// Precompute minimum safe vertical profiles. A finite climb gradient propagates
// each obstacle outward, then a short convolution softens the breaks in slope.
function airway(w,spec){
  const {x,dir,flip,altitude}=spec
  const N=320,length=5310,step=length/N
  const path=range(N+1,i=>{
    const d=i*step-length/2
    const k=1-smooth((abs(d)-310)/748)
    const cross=x+Math.sign(x)*max(0,468-abs(x))*k
    const p=V(flip?d:cross,altitude,flip?cross:d)
    p.y=max(altitude,w.walls.overhead(p,17)+21.32)
    return p
  })
  for(let j=1;j<=N;j++){
    path[j].y=max(path[j].y,path[j-1].y-.376*step)
  }
  for(let j=N-1;j>=0;j--){
    path[j].y=max(path[j].y,path[j+1].y-.376*step)
  }
  const sample=path.map((p,i)=>{
    let f=0,c=0
    for(let j=-4;j<=4;j++){
      const q=path[max(0,min(N,i+j))],weight=5-abs(j)
      f+=weight*q.y;c+=weight
    }
    return V(p.x,f/c,p.z)
  })
  return {...spec,path:sample,n:N,step,length}
}
export class Transit{
  constructor(w){
    this.blocked=w.structures.blockedRoads
    this.fleet=new Fleet(w)
    const rnd=rng(4425)
    this.roads=[]
    this.cars=awning.map(c=>makePool(w,taxi(c),481,'地面交通'))
    this.updateLights=trafficLights(w,this.cars)
    this.air=awning.slice(0,4).map(c=>makePool(w,shuttle(c),53,'穿梭机'))
    this.ferries=awning.slice(1,3).map((c,i)=>makePool(w,i?boat(c,i):catamaran(gold,true),16,'水上巴士'))
    this.wake=wakePool(w,32)
    for(let flip=0;flip<2;flip++)for(let s of [-1,1])for(let xx of crossings.concat([139,451,607,919,1387])){
      for(let dir of [-1,1]){
        const full=crossings.includes(xx),n=full?19:12
        for(let j=0;j<n;j++){
          const side=j%3?1:2
          this.roads.push({flip,s,x:xx*s,dir,full,part:j%2,m:rnd.int(0,4),
            lane:side===1?1.992:5.239,base:j/n,speed:side===1?26.1:19.74})
        }
      }
    }
    this.skyRoutes=range(136,i=>{
      const x=rnd.pick([-1,1])*rnd.pick([31,61,139,295,451,607,1075,1387,1699])
      const high=i<29||i>58&&i%5===0
      return {x,dir:rnd.pick([-1,1]),flip:i%2,
        altitude:high?rnd(389,563):abs(x)<120?rnd(127,210):rnd(139,342),
        v:rnd(46,104),u:rnd(),scale:i<58?rnd(.92,1.682):rnd(1.33,2.31)}
    }).map(spec=>airway(w,spec))
    // Express shuttles run in the river canyons. Four separate levels cross
    // in the space beneath the tower, above the bridges and tram approaches.
    for(let k=0;k<4;k++){
      const dir=k%2?1:-1,flip=k>=2
      const level=[143,169,193,217][k],offset=[59,-63,-49,54][k]
      const length=5310,n=320,step=length/n
      const path=range(n+1,j=>{
        const d=j*step-length*.5
        const xx=offset+5.28*sin(d*.006+k)
        return V(flip?d:xx,level+6.39*sin(d*.0037+k),flip?xx:d)
      })
      const speed=[55.5,67,61,76.4][k]
      for(let i=0;i<10;i++){
        const u=mod((length*.5+[1470,1103,-980,760][k])/length+i*.1,1)
        this.skyRoutes.push({x:offset,flip,dir,v:speed,altitude:level,u,scale:1.688+((i+3*k)%6)*.158,path,n,step,length,local:true})
      }
    }
  }
  update(t,eye){
    this.fleet.update(t,eye)
    const counts=[0,0,0,0,0]
    for(const c of this.roads){
      const len=c.full?3992:c.x===139||c.x===-139?1291:1596
      const a=mod((c.base*len+c.dir*t*c.speed),len)
      const v=c.full?a-len*.5:(a+1964-len)*(c.part?1:-1)
      const x=c.flip?v:c.x-c.dir*c.lane,z=c.flip?c.x+c.dir*c.lane:v
      if((x-eye.x)**2+(z-eye.z)**2>1250**2)continue
      if(this.blocked.size&&Math.abs(v)<125&&this.blocked.has((c.flip?'x':'z')+c.x))continue
      const yaw=c.flip?c.dir*PI*.5:c.dir<0?0:PI
      const y=deckHeight(v)
      pose(this.cars[c.m],counts[c.m]++,x,y+.024,z,yaw,1,c.dir*(deckHeight(v+1)-y))
    }
    if(!this.blocked.has('circle'))for(let j=0;j<42;j++){
      const s=j%2?1:-1,a=j*TAU/42+s*t*.0978,r=loopR+s*4.973
      const m=j%5
      pose(this.cars[m],counts[m]++,cos(a)*r,28.653,sin(a)*r,a+(s>0?PI:0),1.05)
    }
    this.cars.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true})
    this.updateLights()
    counts.fill(0)
    this.skyRoutes.forEach(({dir,flip,v,u,scale,path,n,step,length},i)=>{
      const d=mod(u*length+dir*v*t,length)/step
      const j=Math.min(n-1,Math.floor(d)),f=d-j
      const a=path[j],b=path[j+1],pre=path[Math.max(0,j-1)],post=path[Math.min(j+2,n)]
      const xx=lerp(a.x,b.x,f),zz=lerp(a.z,b.z,f)
      const y=lerp(a.y,b.y,f)+sin(i+t*.367)*3.37
      const vx=lerp(b.x-pre.x,post.x-a.x,f)*dir
      const vz=lerp(b.z-pre.z,post.z-a.z,f)*dir
      const vy=lerp(b.y-pre.y,post.y-a.y,f)*dir
      const yaw=Math.atan2(vx,-vz)
      const pitch=Math.atan2(vy,hypot(vx,vz))
      const bank=sin(i+t*.407)*.081
      if((eye.x-xx)**2+(eye.z-zz)**2>2315**2)return
      const m=i%4
      pose(this.air[m],counts[m]++,xx,y,zz,yaw,scale,pitch,bank)
    })
    // The western skyport handles scheduled shuttle arrivals. The east pad
    // stays clear, giving the player a place to hover above the harbour.
    const a=mod(t,62)
    const transit=a<16?0:a<37?smooth((a-16)/21):a<49?1:1-smooth((a-49)/13)
    const side=-1
    const lift=a<16?0:a<37?smooth((a-16)/9):a<49?1:1-smooth((a-54)/8)
    const hover=sin(t*1.491)*.21
    const heading=a<37?-1.394:a<49?-1.394+PI*smooth((a-37)/12):1.747+PI*smooth((a-57)/5)
    pose(this.air[2],counts[2]++,-364-1222*transit,393.1+104*lift+89*transit+hover,18+side*217*transit,heading,1.519,(a<43?.109:-.104)*Math.sin(lift*PI))
    this.air.forEach((m,i)=>{m.count=counts[i];m.instanceMatrix.needsUpdate=true})
    for(let i=0;i<32;i++){
      const flip=i%4>=2,dir=i%2===0?1:-1
      const t0=Math.floor(i/4)
      const d=mod(t*dir*(i%2===0?11:13)+(t0+.44)*533+112*(i%4),4264)-2132
      const lane=dir*(36+5.09*sin(i*.51))
      const x=flip?d:lane,z=flip?-lane:d
      const yaw=flip?dir*PI*.5:dir<0?0:PI
      const k=i%2===0?(i%3===0?.842:1.034):(i%3===0?.873:1.173)
      pose(this.ferries[i%2],i>>1,x,.041+sin(t*1.1+i)*.097,z,yaw,k,.022*sin(t+i))
      pose(this.wake,i,x,.016,z,yaw,k*(i%2===0?1.387:1))
    }
    for(const m of [...this.ferries,this.wake])m.instanceMatrix.needsUpdate=true
  }
}
