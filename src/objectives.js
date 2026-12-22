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
  const geom=store[key]??=(key==='gate'?gate(false):key==='next'?gate(true):key==='pad'?drop():key==='eclipse'?eclipse():drone())
  const m=new T.Mesh(geom,w.mat)
  m.name=key
  m.position.copy(pos);m.scale.setScalar(scale)
  m.layers.set(4);m.layers.enable(5)
  w.scene.add(m)
  return m
}
// Eclipse is seen head-on. Faceted swept wings, outboard drives and offset
// arcs keep the silhouette legible at 180–280 metres.
function eclipse(){
  const b=new Batch('蚀星 · 重型核心')
  const dark=0x131426,armor=0x382648,crimson=0xbd1f28,molten=0xff470d,brass=0xcf7e55
  b.hull([[-8,3.2,3.1],[-5.2,6.8,5.4],[.7,8.6,6.45],[4.4,6.3,4.97],[11,3.1,2.26]],dark,SKIN,24,.738)
  b.hull([[-8.2,3.44,3.36],[-7,4.43,4.197],[-5.4,4.24,4.4]],armor,METAL,20,.8)
  b.ell(0,0,-7.13,2.84,2.64,2.74,molten,LIGHT,24,12,1.93)
  b.ell(0,0,-9.23,1.44,1.44,.84,0xfff287,LIGHT,24,12,2.83)
  const arc=(r,z,a0,a1,size,color,k)=>b.tube(range(31,i=>{
    const a=a0+(a1-a0)*i/30
    return V(r*cos(a),r*sin(a),z)
  }),size,color,k,8,k===LIGHT?1.71:0)
  arc(3.046,-8.86,0,TAU,.269,brass,METAL)
  for(let j=0;j<8;j++){
    const a=j*TAU/8
    arc(3.75,-7.959,a,a+.63,.241,crimson,SKIN)
    arc(3.746,-8.206,a,a+.56,.128,molten,LIGHT)
  }
  for(const s of [-1,1]){
    const pt=(x,y,z)=>V(s*x,y,z)
    const offset=s<0?PI:0
    arc(10.71,3.2,offset+.16,offset+PI-.16,.83,dark,SKIN)
    arc(10.65,2.53,offset+.32,offset+PI-.15,.243,molten,LIGHT)
    for(let k=0;k<3;k++){
      const a=offset+.345+k*.821
      arc(11.27,3.1,a,a+.22,.88,crimson,METAL)
    }
    b.hull([[-6.38,1.21,1.86,.764,s*5.6,-.36*s],[-1.2,2.47,3.44,1.16,s*6.3,-.21*s],
      [4.1,2.76,3.34,.99,s*7.08,-.29*s],[8.84,.92,1.35,.09,s*6.37]],crimson,SKIN,10,.71)
    const fin=(base,shoulder,tip,keel,hue)=>{
      const scale=shoulder.clone().sub(base).length()*.108
      const ridge=base.clone().lerp(tip,.451)
      ridge.z-=2.74
      const back=ridge.clone();back.z+=scale*2.86+2.86
      for(const [p,q,c] of [[base,shoulder,hue],[shoulder,tip,hue],[tip,keel,armor],[keel,base,dark]]){
        b.tri(p,q,ridge,c,SKIN)
        b.tri(q,p,back,armor,SKIN)
      }
      b.line(keel,tip,.18,brass,TRIM,5)
      b.line(ridge,tip,.157,molten,LIGHT,5,1.84)
    }
    fin(pt(5,1,-1),pt(16,5,.5),pt(30,10,5),pt(19,-1,1),crimson)
    fin(pt(8,-1,-.4),pt(19,-1.1,1),pt(28,-5,8),pt(17,-4,3),dark)
    fin(pt(5,-1,0),pt(13,-.5,1),pt(18,-12,-4),pt(9,-5,1),crimson)
    fin(pt(7,3,3),pt(12,9,4),pt(24,15,9),pt(17,5,7),armor)
    b.hull([[-5,1.71,1.66,-.4,s*14],[-2,2.56,2.6,-.37,s*14],[5,2.43,2.23,.6,s*14],
      [11,1.71,1.47,.97,s*14]],dark,METAL,12,.724)
    b.ell(s*14,-.4,-4.79,1.24,1.25,1,molten,LIGHT,16,8,1.91)
    for(let i=0;i<4;i++){
      b.beam(pt(8.6+i*1.06,1.16+i*.18,-3.17),pt(9.7+i*.92,3.35+i*.45,-2.48),.42,.56,brass,METAL)
      b.line(pt(9+i*.947,-.4,-3.19),pt(8+i*.947,-2.74,-3.21),.155,molten,LIGHT,6,1.98)
    }
  }
  return b.geometry()
}
