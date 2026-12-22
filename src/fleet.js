import * as T from '../lib/three.module.js'
import {V,PI,TAU,cos,sin,range,lerp,mod,clamp,heading,rng} from './math.js'
import {Batch,METAL,TRIM,LED,GLASS,SKIN,CANOPY,MARK,LIGHT,ice,jet,milk,night,pearl,gold,steel,white,brass} from './mesh.js'
import {sign} from './signs.js'

const pigments=[0xd14927,0x0d6585,0xf4a12e,0x1b6874]
const profile=[[-73,.49],[-71.5,7.2],[-68.6,12.81],[-62.3,17.89],[-52,21.52],[-34,23.716],[-6,24.673],[19,23.886],[41,20.446],[56,16.22],[67,11.01],[74,5.984],[76,1.14]]
function cruiser(id,far){
  const b=new Batch('巡空级 · 远航飞艇')
  const accent=pigments[id%4]
  const shell=id%3===0?0xf2e5c7:pearl
  const envelope=(j,a,e=0)=>{
    const [z,r]=profile[j]
    return V((r+e)*cos(a),(r+e)*.837*sin(a),z)
  }
  const skin=(a1,a2,c,m=SKIN,k=5,first=0,last=profile.length-1,e=0)=>{
    const rows=range(last-first+1,j=>range(k+1,i=>envelope(j+first,lerp(a1,a2,i/k),e)))
    b.grid(rows,c,m,1,1,0,false)
  }
  skin(.25,PI-.25,shell,SKIN,far?10:20)
  skin(PI+.25,TAU-.25,id%2?0x285372:0xf6dbc1,METAL,far?10:20)
  for(let s of [-1,1]){
    const a=s>0?0:PI
    skin(a-.25,a+.25,accent,SKIN,far?2:5)
    for(const n of [-1,1]){
      skin(a+n*.245,a+n*.263,0xffd085,TRIM,1,1,11,.11)
      if(!far)skin(a+n*.272,a+n*.293,0x294259,SKIN,1,2,10,.083)
    }
    const y=s>0?1:-1
    sign(b,6,V(s*24.754,0,-5.85),V(0,0,-y*18.27),V(0,4.58,0))
    // Opposing elevators and swept vertical rudders.
    for(let u of [0,1]){
      const p=(z,x,h)=>u?V(.54*h,s*x,z):V(s*x,h,z)
      const row0=[p(33,15,.78),p(61,33,.68),p(72,32,.49),p(68,9,.39)]
      const row1=[p(33,15,-.78),p(61,33,-.68),p(72,32,-.49),p(68,9,-.39)]
      const [a,c,d,e]=row0
      b.face(a,c,d,e,u?accent:shell,SKIN)
      b.face(...row1,u?accent:shell,SKIN)
      b.grid([row0,row1],jet,METAL,1,1,0,false)
      b.line(c,d,.388,u?gold:s>0?ice:0xff8268,TRIM,4)
      b.line(p(51,26,.81),p(69,24,.82),.811,u?white:accent,SKIN,5)
    }
    for(const z0 of [-28,24]){
      b.beam(V(s*11,-15,z0),V(s*20.543,-21,z0),1.308,4.073,jet,SKIN)
      b.hull([[-6.7,2.366],[-4.3,3.36],[2.111,3.292],[6.847,2.676]].map(([z,r])=>[z0+z,r,r,-20.373,s*21]),accent,SKIN,far?7:14)
      b.hull([[z0+6.967,2.41,2.41,-20.373,s*21],[z0+7.168,1.867,1.867,-20.373,s*21]],ice,LIGHT,10)
      if(!far){
        const ring=range(25,i=>V(s*21+4.075*cos(i*TAU/24),-20.373+4.075*sin(i*TAU/24),z0-7.22))
        b.tube(ring,.359,shell,SKIN,6)
        for(let i=0;i<3;i++)b.line(ring[i*8],V(s*21,-20.373,z0-6.719),.16,jet,SKIN,4)
      }
    }
  }
  // Two-deck observation gondola hangs below the main envelope.
  const keel=[[-50,.512,1.42,-17.248],[-44,4.6,4.131,-19.728],[-29,7.318,5.48,-21.487],[21,7.883,5.48,-21.279],[36,6.1,3.63,-19.511],[42,.41,1.21,-17.493]]
  b.hull(keel,0x18334a,CANOPY,far?8:16,.554)
  b.hull(keel.slice(1,5).map(([z,w,h,y])=>[z,w*1.034,h*.209,y-.359]),shell,SKIN,12,.511)
  for(const s of [-1,1]){
    b.beam(V(s*6.82,-22.618,-36),V(s*7.81,-22.392,24),.161,.23,0xffd997,LIGHT)
    if(!far)for(let q=0;q<18;q++){
      const z=-32+q*3.267
      b.box(s*(7.31+.59*q/18),-23.31,z,.41,6.03,.314,0xdedacf,SKIN)
      b.box(s*(7.36+.58*q/18),-24.703,z,.256,.822,1.624,q%2?gold:0xfbe0a2,TRIM)
    }
  }
  if(!far){
    for(let i=1;i<=9;i++)if(i!==5&&i!==6){
      b.tube(range(37,j=>envelope(i,j*TAU/36,.06)),i===4||i===8?.237:.095,i===4||i===8?brass:steel,METAL,4)
    }
    for(let j=1;j<11;j++){
      const a=j*TAU/12
      if(j===6)continue
      b.tube(range(profile.length-2,i=>envelope(i+1,a,.025)),.057,steel,METAL,3)
    }
    b.box(0,20.769,1.277,4.336,1.094,19.443,0x172a45,SKIN)
    b.line(V(0,21,-1),V(0,25,-1),.163,jet,METAL,5)
  }
  b.ell(0,25.36,-1,.432,.519,.432,0xff4332,LED,6,4)
  b.box(0,-27.091,-15,1.647,.358,3.449,ice,LIGHT)
  return b.geometry()
}
function rotor(){
  const b=new Batch('巡空级 · 涡扇')
  for(let j=0;j<5;j++){
    const a=TAU*j/5
    b.beam(V(.376*cos(a),.376*sin(a),0),V(3.845*cos(a+.19),3.845*sin(a+.19),.18),.673,.18,jet,METAL)
  }
  b.ell(0,0,0,.772,.772,1.241,pearl,SKIN,8,4)
  return b.geometry()
}
export const lanes=[
  // Radius, altitude, azimuth at launch, signed speed, model scale, livery.
  [1020,357,.341,14.3,1.134,0],[742,495,-.843,-16.4,.764,1],
  [1356,378,1.967,21.4,1.024,2],[1737,435,3.176,-17.9,1.27,3],
  [1667,361,-2.132,17.1,1.06,2],[1854,421,-.661,-23.4,1.123,1],
  [684,746,2.846,24.6,.874,2],[1246,634,4.842,22.9,1.12,0]
]
export function hullPosition(spec,t){
  const [r,h,a,v]=spec,q=a+t*v/r
  return V(sin(q)*r,h+3.785*sin(.215*t+a*2),cos(q)*r)
}
export class Fleet{
  constructor(w){
    this.vessels=[]
    const models=pigments.map((_,i)=>[cruiser(i,true),cruiser(i,false)])
    const blade=rotor()
    for(const spec of lanes){
      const [r,h,a,v,size,livery]=spec
      const pair=models[livery],m=new T.Mesh(pair[0],w.mat)
      m.name='巡空级 · '+(this.vessels.length+1).toString().padStart(2,'0')
      m.layers.set(4)
      m.layers.enable(5)
      m.scale.setScalar(size)
      const fans=[]
      for(const s of [-1,1])for(const z of [-28,24]){
        const f=new T.Mesh(blade,w.mat)
        m.add(f)
        f.layers.set(4)
        f.position.set(s*21,-20.373,z-7.23)
        fans.push(f)
      }
      w.scene.add(m)
      this.vessels.push({m,pair,spec,fans})
    }
  }
  update(t,eye){
    for(const {m,pair,spec,fans} of this.vessels){
      const [r,h,a,v]=spec,q=a+t*v/r
      m.position.copy(hullPosition(spec,t))
      m.rotation.set(.019*sin(t*.22+a),q-(v>0?1:-1)*PI*.5,.025*cos(t*.154+a),'YXZ')
      const d=m.position.distanceTo(eye)
      const close=d<765
      m.visible=d<3500
      m.geometry=pair[close?1:0]
      for(const f of fans){
        f.visible=close
        f.rotation.z=t*(f.position.x>0?12.816:-12.83)
      }
    }
  }
}
