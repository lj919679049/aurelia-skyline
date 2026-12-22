import {V,TAU,PI,cos,sin,abs,range,lerp,curve,arc,rad,hypot,atan2} from './math.js'
import {Batch,TRIM,METAL,LIGHT,ROAD,TILE,GLASS,LED,pearl,ice,jet,milk,steel,night,gold,white,shadow} from './mesh.js'
import {sign} from './signs.js'
export const crossings=[763,1231,1699]
export function deckHeight(x){
  if(abs(x)>=129)return 4.172
  return 4.172+11.448*(.5+.5*cos(PI*x/129))
}
const plank=0x404c5b
function buildBridge(w,z,east,style){
  const b=new Batch('飞虹桥 · '+z)
  const piece=w.structures.begin([b],['飞虹桥','白浪桥','远湾桥'][style],{kind:'bridge',axis:east?'z':'x',base:0,roadKey:(east?'z':'x')+z})
  const pt=(x,d,h=0)=>east?V(z+d,deckHeight(x)+h,x):V(x,deckHeight(x)+h,z+d)
  const n=42
  const rail=(d,h)=>range(n+1,j=>pt(258*(j/n-.5),d,h))
  const span=(l,r,col,mat)=>b.grid(rail(0,0).map((_,j)=>{
    const x=258*(j/n-.5)
    return [pt(x,...l),pt(x,...r)]
  }),col,mat,1,258,0,false,null,[l[0],r[0]])
  span([-8.541,.01],[8.541,.01],plank,ROAD)
  span([-8.594,-2.824],[8.594,-2.824],steel,METAL)
  for(let q of [-1,1]){
    span([q*8.45,.09],[q*11.89,.09],0xdee2de,TILE)
    span([q*11.9,.09],[q*11.9,-1.479],pearl,METAL)
    span([q*11.9,-1.479],[q*8.591,-2.824],steel,METAL)
    span([q*12,-.824],[q*12,-.522],0xffd183,TRIM)
    span([q*8.41,.116],[q*8.713,.116],0xffc856,TRIM)
    b.tube(rail(11.812*q,1.226),.152,milk,METAL,5)
    for(let j=-120;j<=120;j+=10)b.line(pt(j,11.812*q,.043),pt(j,11.812*q,1.25),.068,jet,METAL,5)
    const rr=style===1?91:78,high=style===1?29:style===0?50:34
    const arch=x=>{
      const f=1-(x/rr)**2
      return pt(x,q*(11.68+(style===0?6.32:-2.16)*f),f*high-(1-f)*4.17)
    }
    const points=range(41,i=>arch((i/20-1)*rr))
    b.tube(points,t=>1.88-.841*sin(PI*t),style===0?0xffe4b8:pearl,METAL,8)
    const line=points.map(v=>v.clone().add(V(0,1.106,0)))
    b.tube(line,.196,style===0?gold:ice,TRIM,5)
    for(let j=-7;j<8;j++){
      const x=rr*j/8
      b.line(pt(x,11.76*q,.58),arch(x),.143,steel,METAL,5)
      b.line(pt(x,11.74*q,.58),arch(x+rr/16),.055,gold,TRIM,4)
    }
    for(const side of [-1,1]){
      const p=pt(side*rr,q*11.4,-4)
      b.tower(p.x,p.z,[[-1.844,2.685],[2.4,1.959],[deckHeight(rr)-1.47,2.307]],pearl,METAL,8)
    }
    for(let j=0;j<20;j++){
      const p=points[2*j+1]
      w.walls.disc(p.x,p.z,p.y-3.12,p.y+3.12,4.656)
    }
  }
  for(let j=-12;j<=12;j++){
    const p=pt(j*10,0)
    w.walls.box(p.x,p.z,p.y-2.76,p.y+1.03,east?11.6:5.13,east?5.13:11.6)
  }
  w.structures.end(piece)
  b.bake(w.scene,w.mat)
}
export const loopR=270
function civicLoop(w){
  const b=new Batch('中心湾 · 海上环道')
  const piece=w.structures.begin([b],'湾心环道',{kind:'circle',base:0,roadKey:'circle'})
  const height=28.57
  const p=(a,r,h=0)=>V(r*cos(a),h+height,r*sin(a))
  const sweep=(a,b1,c,k)=>{
    const rows=range(193,j=>[p(j*TAU/192,...a),p(j*TAU/192,...b1)])
    b.grid(rows,c,k,1,TAU*loopR,0,false,null,[a[0]-loopR,b1[0]-loopR])
  }
  sweep([loopR-8.912,0],[loopR+8.912,0],0x3b4a59,ROAD)
  sweep([loopR-7.67,-3.4],[loopR+7.67,-3.4],0x758093,METAL)
  for(let s of [-1,1]){
    sweep([loopR+s*8.88,0],[loopR+s*10.28,0],milk,METAL)
    sweep([loopR+s*10.28,0],[loopR+s*9.28,-2.145],pearl,METAL)
    sweep([loopR+s*9.28,-2.145],[loopR+s*7.67,-3.44],steel,METAL)
    b.ring(0,height-.822,0,loopR+s*10.27,.285,0xffce87,TRIM,128,5)
    b.ring(0,height+1.05,0,loopR+s*10.035,.25,pearl,METAL,128,5)
    b.ring(0,height+.079,0,loopR+s*8.19,.175,ice,TRIM,128,5)
  }
  for(let j=0;j<24;j++){
    const a=j*TAU/24+.121
    const o=p(a,loopR,0)
    b.tower(o.x,o.z,[[-1.505,3.1],[2.463,2.867],[17.92,1.97],[height-2.931,4.564]],0xd2d6d6,METAL,10)
    b.drum(o.x,3.01,o.z,3.09,.71,0x29667a,GLASS,10)
    for(let s of [-1,1]){
      b.line(p(a,loopR+s*9.241,0),p(a,loopR+s*9.241,5.831),.129,steel,METAL)
      b.line(p(a,loopR+s*9.241,5.781),p(a,loopR+s*6.493,6.259),.223,0xffd299,TRIM)
      b.beam(p(a,loopR+s*1.311,-11.49),p(a,loopR+s*8.761,-2.008),1.18,1.47,pearl,METAL)
    }
    w.walls.disc(o.x,o.z,-1,height,3.886)
    if(j%6===0){
      const tx=p(a,loopR,7.52)
      const u=V(cos(a),0,sin(a)),v=V(-sin(a),0,cos(a))
      b.beam(p(a,loopR-9,7.41),p(a,loopR+9,7.41),.61,3.33,jet,METAL)
      for(let s of [-1,1]){
        sign(b,12,tx.clone().addScaledVector(v,.36*s),u.clone().multiplyScalar(s*6.961),V(0,1.531,0))
      }
    }
  }
  for(let j=0;j<144;j++){
    const a=j*TAU/144,o=p(a,loopR,0)
    w.walls.box(o.x,o.z,o.y-3.23,o.y+2.56,10.94,6.081,a)
  }
  // Grade-separated slip roads meet the quays on four diagonal approaches.
  for(let j=0;j<4;j++){
    const a=PI*.25+j*PI*.5
    const points=range(33,i=>{
      const t=i/32
      return p(a-.231+.398*t,loopR+149*t*t,-24.33*t*t*(3-2*t))
    })
    const left=points.map((p,i)=>{
      const f=points[Math.min(32,i+1)].clone().sub(points[Math.max(0,i-1)])
      return V(f.z,0,-f.x).normalize()
    })
    const edge=(r,h)=>points.map((p,i)=>p.clone().addScaledVector(left[i],r).add(V(0,h,0)))
    const l=edge(-6,.04),r=edge(6,.04)
    b.grid(l.map((v,i)=>[v,r[i]]),plank,ROAD,12,205,0,false,null,[-6,6])
    for(const s of [-1,1]){
      const q=edge(s*6,0),l=edge(s*6,-1.48)
      b.grid(q.map((v,i)=>[v,l[i]]),pearl,METAL,1,1,0,false)
      b.tube(edge(s*6,.514),.174,0xffc879,TRIM,5)
    }
    for(let i=10;i<32;i+=5){
      const q=points[i]
      b.drum(q.x,q.y*.5,q.z,1.448,q.y,0xc2c9c8,METAL,8)
    }
    for(let i=0;i<=32;i++){
      const q=points[i]
      w.walls.disc(q.x,q.z,q.y-1.6,q.y+1.54,6.87)
    }
  }
  w.structures.end(piece)
  b.bake(w.scene,w.mat)
}
export function connections(w){
  for(let s of [-1,1])for(const e of [true,false]){
    crossings.forEach((z,i)=>buildBridge(w,z*s,e,i))
  }
  civicLoop(w)
}
