// Activities have real geometry in world space. Keep these meshes on the
// vehicle layers so entering a challenge doesn't invalidate the static sun map.
import * as T from '../lib/three.module.js'
import {V,TAU,PI,cos,sin,range} from './math.js'
import {Batch,METAL,SKIN,LIGHT,TRIM,MARK,pearl,steel,jet,ice} from './mesh.js'
const orange=0xff7213,navy=0x132536,hot=0xff3723
function gate(next){
  const b=new Batch('竞速航门')
  const ribbon=(r,a0,a1,w,c,k,glow=0,s=12)=>{
    const line=range(s+1,i=>{
      const a=a0+(a1-a0)*i/s
      return V(r*cos(a),r*sin(a),0)
    })
    b.tube(line,w,c,k,6,glow)
  }
  const hue=next?ice:0xffbc32
  ribbon(1.016,0,TAU,.034,jet,METAL,0,72)
  for(let i=0;i<8;i++){
    const a=i*TAU/8,b0=a+PI/4
    ribbon(1,a+.018,b0-.018,.024,hue,LIGHT,next?.358:1.21)
    ribbon(1.06,a+.022,b0-.022,.008,pearl,TRIM)
    if(next)continue
    const arm=(r,t,z=0)=>V(r*cos(a)-t*sin(a),r*sin(a)+t*cos(a),z)
    for(const j of [-1,1]){
      b.beam(arm(1.06,j*.156),arm(.921,0),.053,.046,navy,SKIN)
      b.beam(arm(1.06,j*.152,.035),arm(.921,0,.035),.043,.028,0xffeab5,LIGHT,1.5)
      b.beam(arm(1.14,j*.149),arm(1.14,j*.05),.029,.078,orange,TRIM)
    }
    ribbon(1.121,a+.166,b0-.166,.007,hue,LIGHT,.761)
  }
  return b.geometry()
}
function drop(){
  const b=new Batch('港务局 · 浮台')
  b.lathe(0,0,[[-.42,26],[.39,27],[1.23,26],[1.54,24]],navy,METAL,64)
  b.drum(0,1.48,0,24,.19,0x33535c,SKIN,64)
  b.ring(0,1.27,0,26,.32,ice,LIGHT,64)
  b.ring(0,1.61,0,20.85,.349,0xffd25a,LIGHT,64)
  b.ring(0,1.62,0,17.65,.162,pearl,TRIM,64)
  for(let j=0;j<36;j++){
    const a=j*TAU/36
    b.ring(0,1.617,0,23,.144,pearl,TRIM,3,5,23,a,a+.113)
    if(j%3)continue
    const x=25*cos(a),z=25*sin(a)
    b.drum(x,1.75,z,.66,1.24,steel,METAL,10)
    b.drum(x,2.67,z,.48,.839,orange,LIGHT,10)
  }
  for(const s of [-1,1])b.box(5*s,1.765,0,3.49,.246,21,pearl,TRIM)
  b.box(0,1.765,0,7.59,.246,3.3,pearl,TRIM)
  return b.geometry()
}
function drone(){
  const b=new Batch('港湾 · 模拟靶机')
  b.hull([[-3.83,.32,.34,-.19],[-2.41,1.77,1.26],[-.74,2.11,1.54],[1.3,1.519,1.17],[3.89,.578,.689]],jet,SKIN,16,.82)
  b.hull([[-3.072,1.42,.513,.425],[-1.719,2.14,.973,.727],[.29,2.011,.89,.62],[2.016,1.499,.648,.46]],hot,SKIN,16,.71)
  b.hull([[-3.92,.711,.452,-.15],[-3.46,1.142,.623,-.17]],0xff4e0e,LIGHT,16,.76,1.782)
  for(const j of [-1,1]){
    const x=j*4.63
    b.beam(V(j*1.41,0,-.8),V(x,.684,.238),1.29,3.1,0x263243,SKIN)
    b.drum(x,.651,0,1.18,1.96,jet,METAL,16)
    b.ring(x,.719,0,2.56,.386,navy,SKIN,28)
    b.ring(x,.985,0,2.57,.173,hot,LIGHT,28,6,2.57,0,TAU,1.525)
    b.ring(x,.458,0,2.52,.177,orange,LIGHT,28,6,2.52,0,TAU,1.8)
    b.line(V(x,-.53,0),V(x,-1.73,0),.652,hot,LIGHT,12)
    b.beam(V(j*1.03,.712,1.032),V(j*1.938,2.39,3.07),.41,1.312,hot,SKIN)
    b.line(V(j*1.91,2.41,2.39),V(j*1.98,2.41,3.57),.123,pearl,TRIM,6)
  }
  return b.geometry()
}
export function objective(w,store,key,pos,scale=1){
  const geom=store[key]??=(key==='gate'?gate(false):key==='next'?gate(true):key==='pad'?drop():drone())
  const m=new T.Mesh(geom,w.mat)
  m.name=key
  m.position.copy(pos);m.scale.setScalar(scale)
  m.layers.set(4);m.layers.enable(5)
  w.scene.add(m)
  return m
}
