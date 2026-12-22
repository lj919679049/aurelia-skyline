import * as T from '../lib/three.module.js'
import {V,rad,PI,UP,range,cos,sin,clamp,mod,lerp,smooth} from './math.js'
import {Batch,SKIN,METAL,CANOPY,WINDOW,MARK,TRIM,LIGHT,GLASS,carbon,night,pearl,milk,white,steel,gold,ice,jet} from './mesh.js'
import {sign} from './signs.js'
export const CAR=23.6,LANE=3.7
const profile=[
  [-11.69,.295,.216,1.326],[-11.52,.789,.41,1.331],[-10.85,1.226,.563,1.393],
  [-9.87,1.577,.771,1.462],[-8.71,1.818,1.047,1.587],[-6.71,1.947,1.394,1.81],
  [-4.55,2.022,1.709,2.126],[-2.13,2.049,1.911,2.278],[.01,2.066,2.009,2.342],
  [3.61,2.072,2.026,2.347],[10.91,2.074,2.03,2.343],[11.51,1.992,1.967,2.341]
]
const wagon=[[-11.57,1.987,1.958,2.343],[-11.18,2.068,2.026,2.343],[-9.65,2.076,2.031,2.343],[9.65,2.076,2.031,2.343],[11.18,2.068,2.026,2.343],[11.57,1.987,1.958,2.343]]
// A continuous monocoque. The radius of the cross section changes gradually
// from an elliptical nose to the flat sides of the saloon. UVs carry section
// angle and physical distance, so the glass and livery follow the same skin.
function bodyshell(b,shell,nose,back,low){
  const n=low?16:48,steps=low?1:4
  const rows=[],distances=[]
  const angles=range(n+1,i=>(i/n*2-1)*PI)
  for(let j=0;j<shell.length;j++){
    const a=shell[Math.max(0,j-1)],v=shell[j],w=shell[j+1]||v,end=shell[j+2]||w
    for(let s=0;s<(j===shell.length-1?1:steps);s++){
      const t=s/steps,z=lerp(v[0],w[0],t)
      const read=i=>{
        if(!s)return v[i]
        const d=w[0]-v[0]
        const m=(w[i]-a[i])*d/(w[0]-a[0]),l=(end[i]-v[i])*d/(end[0]-v[0])
        return lerp(v[i],w[i],t*t*(3-2*t))+t*(1-t)*(m*(1-t)-l*t)
      }
      const k=nose?2.18+2.52*smooth((z+11.6)/11.75):4.7
      const W=read(1),H=read(2),Y=read(3)
      rows.push(angles.map(a=>{
        const x=sin(a),y=cos(a),r=(Math.abs(x)**k+Math.abs(y)**k)**(-1/k)
        return V(W*x*r,Y+H*y*r,z)
      }))
      distances.push(z)
    }
  }
  const skin=0xf6f6f1
  b.grid(rows,skin,24,1,1,nose?back?-1:1:0,true,distances,angles)
  for(const idx of [0,rows.length-1]){
    const p=shell[idx===0?0:shell.length-1]
    b.cap(rows[idx],V(0,p[3],p[0]),skin,SKIN)
  }
  b.hull(shell.filter(p=>p[0]>-11.62).map(([z,r,h,y])=>[z,r*.891,h*.168,y-h*.885]),0x1c2b38,METAL,low?8:16,.41)
  if(nose&&!low){
    for(const s of [-1,1]){
      // Ball-jointed forward projectors inside a brushed titanium housing.
      const tip=V(s*.155,1.314,-11.695)
      b.ell(tip.x,tip.y,tip.z,.095,.088,.061,0x223042,METAL,10,5)
      b.ell(tip.x,tip.y,tip.z-.05,.064,.062,.025,back?0xff280e:0xffefb8,LIGHT,10,5,2.14)
    }
  }
}
function rollingStock(nose,back,low=false){
  const b=new Batch(nose?'高铁 · 车头':'高铁 · 车厢')
  bodyshell(b,nose?profile:wagon,nose,back,low)
  const first=nose?.42:-10.82,end=10.82,span=end-first
  for(const s of [-1,1]){
    const f=(x,y,z)=>V(s*x,y,z)
    const frame=0x182839
    b.face(f(2.086,1.883,first),f(2.086,1.883,end),f(2.014,3.604,end),f(2.014,3.604,first),frame,SKIN)
    b.face(f(2.114,1.989,first+.095),f(2.114,1.989,end-.095),f(2.07,3.448,end-.095),f(2.07,3.448,first+.095),0x25445c,WINDOW,nose?6:12,1,nose?2:4)
    b.box(s*2.071,3.492,(first+end)*.5,.066,.069,span,0x45f6ff,TRIM)
    if(!low){
      b.box(s*2.103,1.933,(first+end)*.5,.049,.084,span,jet,METAL)
      b.box(s*2.097,1.874,(first+end)*.5,.043,.046,span,steel,METAL)
      const windows=nose?6:12
      for(let j=0;j<=windows;j++){
        const z=first+.081+(span-.162)*j/windows
        b.line(f(2.121,1.992,z),f(2.078,3.469,z),.047,night,METAL,4)
      }
      for(const z of nose?[2.96]:[-9.003,9.003]){
        b.box(s*2.071,2.096,z,.137,3.041,1.414,navy,SKIN)
        b.box(s*2.15,2.636,z,.029,1.238,.941,0x1c3548,CANOPY)
        b.box(s*2.147,.758,z,.06,.066,1.389,gold,TRIM)
        b.box(s*2.15,1.342,z-.521,.034,.122,.078,ice,LIGHT)
        b.box(s*2.139,2.11,z+.635,.016,2.758,.045,steel,METAL)
      }
      sign(b,8,V(2.124*s,1.532,nose?7:0),V(0,0,-s*1.154),V(0,.36,0))
      b.line(f(1.903,3.821,first),f(1.903,3.821,end),.038,steel,METAL,5)
      b.line(f(1.699,4.141,first),f(1.699,4.141,end),.031,0x1e495c,METAL,5)
      for(const z of nose?[6.79,8.665]:[-8.611,-6.641,6.641,8.611]){
        b.box(s*1.21,.44,z,.81,.708,1.519,navy)
        b.line(f(.847,.378,z),f(1.608,.378,z),.392,carbon,METAL,12)
      }
    }
  }
  b.hull([[11.31,1.826,1.867,2.349],[12.06,1.828,1.861,2.349]],navy,METAL,low?8:18,.381)
  if(!low){
    for(const z of [11.61,11.76,11.91]){
      b.hull([[z,1.849,1.888,2.34],[z+.056,1.851,1.888,2.34]],steel,METAL,16,.405,0,false)
    }
    for(const z of nose?[6.6]:[-5.95,5.95]){
      b.box(0,4.349,z,2.164,.124,3.562,0x8a999f,METAL)
      b.box(0,4.429,z,1.906,.042,3.245,navy,SKIN)
      for(let i=0;i<11;i++)b.box(0,4.461,z-1.431+i*.289,1.756,.025,.084,steel,METAL)
    }
    b.box(0,4.379,nose?2.741:0,1.751,.058,2.279,0xe2e5e1,SKIN)
    sign(b,8,V(0,4.429,nose?2.719:0),V(.714,0,0),V(0,0,-.209))
  }
  return b.geometry()
}
const navy=0x0f1c28
const orient=new T.Matrix4()
export class RailTraffic {
  constructor(renderer,route){
    this.route=route
    this.mat=renderer.surface
    this.multiplier=1
    this.laps=0
    this.units=[]
    const types=[[true,false],[false,false],[true,true]]
    const geometries=types.map(t=>[rollingStock(...t,false),rollingStock(...t,true)])
    // Equal phase intervals in travel time prevent one consist overtaking another
    // at stations. This also synchronises both directions after a lap.
    this.timer=[0]
    for(let i=0;i<route.count;i++)this.timer.push(this.timer[i]+route.inc/route.rate((i+.5)*route.inc))
    this.period=this.timer.at(-1)
    this.t=0
    const n=4
    for(const sign of [1,-1]){
      for(let i=0;i<n;i++){
        const phase=sign>0?this.timeAt(241)+i*this.period/n:this.timeAt(812)+i*this.period/n
        const unit={phase,sign,d:0,cars:[],speed:0,lane:sign*LANE}
        for(let j=0;j<7;j++){
          const pair=geometries[j===0?0:j===6?2:1]
          const m=new T.Mesh(pair[1],this.mat)
          m.name=j===0?'弦月号 · 先头车':'弦月号 · '+(j+1)+' 车'
          m.layers.set(4);m.layers.enable(5)
          renderer.scene.add(m)
          unit.cars.push({m,pair})
        }
        this.units.push(unit)
      }
    }
    this.hero=this.units[0]
    this.update(0,V())
  }
  timeAt(d){
    const j=mod(d,this.route.length)/this.route.inc,i=Math.floor(j)
    return lerp(this.timer[i],this.timer[i+1],j-i)
  }
  positionAt(t){
    const l=this.timer
    t=mod(t,this.period)
    let lo=0,hi=l.length-1
    while(hi-lo>1){
      let mid=(hi+lo)>>1
      if(l[mid]<=t)lo=mid
      else hi=mid
    }
    return this.route.inc*(lo+(t-l[lo])/(l[hi]-l[lo]))
  }
  go(d){
    this.t=mod(this.timeAt(d)-this.hero.phase,this.period)
  }
  update(dt,eye){
    const last=this.hero.d
    this.t=mod(this.t+dt*this.multiplier,this.period)
    for(const u of this.units){
      u.d=this.positionAt(u.phase+u.sign*this.t)
      u.speed=this.route.rate(u.d)*this.multiplier
      for(let j=0;j<u.cars.length;j++){
        const {m,pair}=u.cars[j]
        const d=u.d-u.sign*j*CAR
        // Chord placement keeps both ends aligned with the shared couplers.
        const front=this.route.at(d+u.sign*CAR*.5,u.lane,.149),back=this.route.at(d-u.sign*CAR*.5,u.lane,.149)
        m.position.copy(front).lerp(back,.5)
        const ds=m.position.distanceToSquared(eye)
        m.visible=ds<3400*3400&&!(this.inside&&u===this.hero&&j===2)
        m.geometry=pair[ds<285*285?0:1]
        orient.lookAt(m.position,j===6?back:front,UP)
        m.quaternion.setFromRotationMatrix(orient)
      }
    }
    if(dt>0&&this.hero.d<last&&last>this.route.length-100)this.laps++
  }
}
