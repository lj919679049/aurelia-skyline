import {roadside} from './streets.js'
import * as T from '../lib/three.module.js'
import {V,rad,TAU,PI,cos,sin,range,lerp,abs,min,max,atan2,rng,curve} from './math.js'
import {Batch,METAL,GLASS,TRIM,LIGHT,TRACK,MARK,TILE,SKIN,ROOF,steel,jet,pearl,milk,gold,brass,shadow,ice,night,white} from './mesh.js'
import {sign} from './signs.js'
import {LANE} from './train.js'
const bright=0xf8f7eb
const sleeper=0x4e5766
// Reusable swept sections. Surface UVs follow true rail mileage, including bends.
export function ribbon(b,route,from,to,n,section,col,kind=0,opt=0){
  const rows=range(n+1,i=>{
    const d=lerp(from,to,i/n)
    return section.map(([x,h])=>route.at(d,x,h))
  })
  const distance=range(n+1,i=>lerp(from,to,i/n))
  b.grid(rows,col,kind,1,1,opt,false,distance,section.map(([x])=>x-opt))
}
export function buildRail(w){
  const {route,scene,mat,walls}=w
  const tile=30
  for(let j=0;j<tile;j++){
    const from=j*route.length/tile,to=(j+1)*route.length/tile,n=Math.ceil((to-from)/6.05)
    const b=new Batch('双线 · '+j)
    const piece=w.structures.begin([b],'高铁高架桥',{kind:'rail',base:0,from,to})
    const sweep=(section,col,k=0,opt=0)=>ribbon(b,route,from,to,n,section,col,k,opt)
    sweep([[-7.8,-.28],[-7.8,-.91],[-6.75,-1.672],[-4.63,-2.63],[4.63,-2.63],[6.75,-1.672],[7.8,-.91],[7.8,-.28]],pearl,METAL)
    sweep([[-7.83,-.288],[7.83,-.288]],jet,METAL)
    for(const q of [-1,1]){
      const c=q*LANE
      sweep([[c-2.62,-.187],[c+2.62,-.187]],sleeper,TRACK,c)
      sweep([[q*7.76,-.76],[q*7.929,-.671],[q*7.969,.521],[q*7.632,.64],[q*7.56,-.26]],0x304253,METAL)
      sweep([[q*7.981,-.265],[q*7.981,-.027]],0xffc178,TRIM,.245)
      sweep([[q*6.827,-.115],[q*6.827,.246],[q*7.234,.246],[q*7.234,-.115]],steel,METAL)
      sweep([[q*6.86,.252],[q*7.154,.252]],0x60fcff,LIGHT)
      sweep([[q*7.533,.594],[q*7.876,.611]],pearl,METAL)
      sweep([[q*.221,-.223],[q*.221,.141],[q*.521,.141],[q*.521,-.223]],0x8999a7,METAL)
      for(const side of [-1,1]){
        const x=c+side*.937
        sweep([[x-.132,-.135],[x-.096,.04],[x+.096,.04],[x+.132,-.135]],0x9cabb3,METAL)
        sweep([[x-.103,.046],[x+.103,.046]],0xe1e2df,METAL)
      }
      for(let h=0;h<9;h++){
        const d=lerp(from,to,(h+.5)/9)
        b.beam(route.at(d-1,q*7.645,.688),route.at(d+1,q*7.645,.688),.28,.1,0xffb853,LIGHT)
      }
    }
    for(let i=0;i<21;i++){
      const d=lerp(from,to,(i+.5)/21),{p,f}=route.frame(d)
      walls.box(p.x,p.z,p.y-3.21,p.y+5.56,8.7,(to-from)/42+.44,atan2(f.x,-f.z))
    }
    w.structures.end(piece)
    const m=b.bake(scene,mat)
    m.renderOrder=1
  }
  const supports=Math.floor(route.length/63)
  const b=new Batch('悬臂墩')
  // Keep the two navigable channels and lane markings clear. An underslung
  // arch replaces piers whenever two ordinary spans must be combined.
  const piers=[]
  for(let i=0;i<supports;i++){
    const d0=route.length*(i+.485)/supports
    const off=[0,6,-6,10,-10,15,-15,20,-20,23,-23].find(e=>roadside(route.at(d0+e)))
    if(off!==undefined)piers.push(d0+off)
  }
  for(let i=0;i<piers.length;i++){
    const d=piers[i],next=piers[i+1]??piers[0]+route.length
    const piece=w.structures.begin([b],'高架桥墩',{kind:'pier',base:0,from:d,to:next})
    if(next-d>95){
      const n=24,drop=Math.min(29.8,(next-d)*.181)
      const base=t=>-3.615-drop*(2*t-1)**2
      const A=(t,q,h=0)=>route.at(lerp(d,next,t),q,h)
      for(const s of [-1,1]){
        const path=range(n+1,j=>{
          const t=j/n
          return A(t,s*(2.23+2.624*sin(PI*t)),base(t))
        })
        b.tube(path,t=>1.415-.432*sin(PI*t),pearl,METAL,8,0,1.192)
        b.tube(path.map(v=>v.clone().add(V(0,-1.243,0))),.115,gold,TRIM,6)
        for(let j=2;j<n;j+=2)b.beam(path[j],A(j/n,s*4.574,-2.231),.849,.727,steel,METAL)
      }
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,p=A(t,0),{f}=route.frame(lerp(d,next,t))
        walls.box(p.x,p.z,p.y+base(t)-1.214,p.y-2.61,5.82,(next-d)/(2*n)+.192,atan2(f.x,-f.z))
      }
    }
    const p=route.at(d),h=p.y
    const {x,z}=p
    b.tower(x,z,[[-3,4.61],[5,4.27],[7.63,3.185],[h-12,2.68],[h-5,3.196],[h-2.4,4.64]],0xdddcd9,0,12)
    b.drum(x,h-6.28,z,3.132,.816,jet,METAL,12)
    b.drum(x,h-6.12,z,3.18,.225,ice,TRIM,12)
    b.drum(x,5.21,z,4.397,.6,steel,METAL,12)
    if(p.y>35){
      for(const q of [-1,1]){
        b.beam(route.at(d,q*1.71,-13),route.at(d,q*6.612,-1.68),1.45,1.41,milk,METAL)
      }
    }
    walls.disc(x,z,-1,h,4.61)
    w.structures.end(piece)
  }
  b.bake(scene,mat)
  route.stops.forEach(stop=>station(w,stop))
}
function station(w,stop) {
  const {route,scene,mat,walls,flora}=w
  const rand=rng(3080+stop.id)
  const b=new Batch(stop.label+'站 · 大拱廊')
  const {d}=stop
  const A=(ds,r,h)=>route.at(d+ds,r,h)
  const sweep=(section,col,k=0,n=29)=>ribbon(b,route,d-102,d+102,n,section,col,k)
  const {f}=route.frame(d)
  for(const s of [-1,1]){
    ribbon(b,route,d-102,d+102,34,[[s*7.91,.84],[s*22.5,.84]],0xe7e3d7,28,d)
    sweep([[s*7.94,.833],[s*7.94,-1.55],[s*11.5,-3.22],[s*18.9,-3.22],[s*22.56,-1.26],[s*22.56,.84]],pearl,METAL)
    sweep([[s*22.637,-.891],[s*22.637,.015]],night,METAL)
    sweep([[s*22.657,-.35],[s*22.657,-.111]],ice,LIGHT)
    sweep([[s*22.5,1.76],[s*22.5,1.98],[s*22.73,1.98]],steel,METAL)
    for(let j=-8;j<=8;j++){
      b.line(A(j*12,22.5*s,.807),A(j*12,22.5*s,2),.094,jet,METAL,5)
      const edge=A(j*12,14.9*s,0)
      if(j%4===0&&roadside(edge)){
        b.tower(edge.x,edge.z,[[-2,3.236],[5,3.219],[7,2.09],[edge.y-12,1.95],[edge.y-2.4,3.444]],pearl,0,10)
        walls.disc(edge.x,edge.z,-1,edge.y,3.352)
      }
    }
    // Halls and lifts, individual platform seating, small groups of passengers.
    for(const dx of [-70,0,70]){
      const edge=A(dx,18.5*s,0)
      const tangent=route.frame(d+dx).f
      const a=atan2(tangent.x,-tangent.z)
      if(roadside(edge,3.34))b.box(edge.x,edge.y*.5,edge.z,5.81,edge.y,10.59,0x26435c,GLASS,a)
      b.box(edge.x,edge.y+3.29,edge.z,5.87,4.99,10.66,0x315368,GLASS,a)
      b.box(edge.x,edge.y+5.876,edge.z,6.22,.47,11.182,bright,METAL,a)
      for(const side of [-1,1])b.line(A(dx+5.54*side,15.59*s,1),A(dx+5.54*side,15.59*s,5.847),.12,gold,TRIM)
      walls.box(edge.x,edge.z,roadside(edge,3.34)?0:edge.y,edge.y+6,3,5.55,a)
    }
    for(let j=-4;j<=4;j++){
      const dx=j*20
      const point=(h,r,delta=0)=>A(dx+delta,r*s,h)
      const p=point(.844,14.18)
      const idx=(j+4)%3
      // Raised planter with seat-height perimeter, and a ribbed wood bench.
      b.tower(p.x,p.z,[[p.y,1.03],[p.y+.57,1.18],[p.y+.671,1.273]],pearl,METAL,18)
      b.ring(p.x,p.y+.189,p.z,1.106,.036,gold,TRIM,16,4)
      b.ring(p.x,p.y+.675,p.z,1.259,.068,steel,METAL,18,5)
      b.drum(p.x,p.y+.704,p.z,1.161,.076,0x396231,5,18)
      if(flora)flora.tree(p.x,p.y+.712,p.z,rand(.616,.821),idx===2?'rose':'green')
      for(const end of [-1.239,1.239]){
        b.beam(point(.85,11.96,end),point(1.303,11.96,end),.208,.487,steel,METAL)
        b.line(point(1.09,12.182,end),point(1.869,12.288,end),.043,jet,METAL)
      }
      for(let k=0;k<4;k++){
        const a=k*.134
        b.beam(point(1.339,11.727+a,-1.776),point(1.339,11.727+a,1.776),.124,.093,0xb46232)
        b.beam(point(1.423+a,12.154+a*.2,-1.776),point(1.423+a,12.154+a*.2,1.776),.091,.106,0xa8542a)
      }
      if(flora){
        const {f}=route.frame(d+dx)
        const toward=atan2(s*f.z,s*f.x)
        for(const ds of [-7.22,-4.54,-.51,4.74,7.97]){
          if(rand()<.106)continue
          const g=point(.872,rand(9.645,Math.abs(ds)<2?10.46:11.284),ds+rand(-.825,.841))
          flora.person(g.x,g.y,g.z,rand(.917,1.079),toward+rand(-1.672,1.607))
        }
      }
    }
    // Tactile paving and low power lights continue through every station.
    sweep([[s*8.324,.866],[s*8.943,.866]],0xffae17,26)
    sweep([[s*9.068,.862],[s*9.154,.862]],0xf6d396,TRIM)
    sweep([[s*7.982,.864],[s*8.076,.864]],pearl,LIGHT)
    sweep([[s*15.98,.859],[s*16.122,.859]],0x99826c,METAL)
    for(const dx of [-70,0,70]){
      const {f:dir,right:r}=route.frame(d+dx)
      for(const side of [-1,1]){
        b.beam(A(dx+side*1.7,15.417*s,.89),A(dx+side*1.7,15.417*s,4.276),.22,.276,steel,METAL)
        b.beam(A(dx+side*1.539,15.382*s,.89),A(dx+side*1.539,15.382*s,4.133),.057,.081,ice,TRIM)
      }
      b.beam(A(dx-1.54,15.333*s,2.461),A(dx+1.54,15.333*s,2.461),.148,3.202,0x152839,GLASS)
      b.line(A(dx,15.173*s,.85),A(dx,15.173*s,4.12),.041,steel,METAL)
      sign(b,16,A(dx,15.297*s,4.894),dir.clone().multiplyScalar(-2.273*s),V(0,.57,0))
      b.beam(A(dx-2.887,15.491*s,5.475),A(dx+2.887,15.491*s,5.475),.352,.083,gold,LIGHT)
    }
    for(const dx of [-88,-49,-29,14,49,88]){
      const frame=route.frame(d+dx)
      for(const side of [-1,1]){
        const r=s*(13.64+side*1.898)
        b.line(A(dx,r,.91),A(dx,r,5.481),.09,steel,METAL)
        b.line(A(dx,r,4.024),A(dx,r,5.496),.118,gold,TRIM)
      }
      const panel=(h,depth,y,c,k)=>b.beam(A(dx,11.652*s,h),A(dx,15.626*s,h),depth,y,c,k)
      panel(4.768,.288,1.477,jet,METAL)
      panel(4.059,.326,.061,ice,LIGHT)
      for(const side of [-1,1]){
        const center=A(dx,13.639*s,4.861)
        sign(b,s===1?17:19,center.addScaledVector(frame.f,side*.163),frame.right.clone().multiplyScalar(-1.881*side),V(0,.473,0))
      }
      if(dx===-29||dx===49){
        b.beam(A(dx-2.8,17.59*s,2.396),A(dx+2.8,17.59*s,2.396),.391,2.981,night,METAL)
        sign(b,18,A(dx,17.37*s,2.511),frame.f.clone().multiplyScalar(-2.589*s),V(0,.693,0))
        b.beam(A(dx-2.9,17.59*s,3.901),A(dx+2.9,17.59*s,3.901),.512,.084,gold,LIGHT)
      }
    }
  }
  // Glazed barrel roof with alternate open skylights.
  const cover=new Batch('透光拱顶')
  for(let i=0;i<=16;i++){
    const a=PI*i/16
    const q=cos(a)*21.91,h=1.129+sin(a)*15.1
    if(i%2===0){
      const path=range(21,j=>A(-96+9.6*j,q,h))
      b.tube(path,i===8?.36:.189,i===8?gold:pearl,METAL,5)
      if(i>1&&i<15&&i!==8){
        b.tube(path.map(p=>p.clone().add(V(0,-.136,0))),.084,0xffdf99,TRIM,5,.943)
      }
    }
    if(i>0&&i<16&&i%4!==2){
      const a1=PI*(i+1)/16,q1=cos(a1)*21.91,h1=1.129+sin(a1)*15.1
      ribbon(cover,route,d-96,d+96,28,[[q,h],[q1,h1]],0x87b6d2,GLASS)
    }
  }
  for(let i=-8;i<=8;i++){
    const path=range(25,j=>A(i*12,cos(PI*j/24)*22,1.11+sin(PI*j/24)*15.18))
    b.tube(path,i%4===0?.464:.257,i%4===0?0xedcb8c:milk,METAL,6)
    if(i%4===0)b.tube(path.map(p=>p.clone().add(V(0,-.46,0))),.124,0xffedbf,LIGHT,5)
    else{
      const band=range(25,j=>A(i*12+.067,cos(PI*j/24)*21.79,1.11+sin(PI*j/24)*14.735))
      b.tube(band,.077,0xffe2ac,TRIM,5,1.043)
    }
    if(i%4===0){
      const {right:r,f:forward}=route.frame(d+i*12)
      const p=A(i*12,0,10.86)
      b.beam(A(i*12,-7,10.86),A(i*12,7,10.86),.329,2.49,night,METAL)
      for(const s of [-1,1]){
        b.line(A(i*12,s*4.417,11.89),A(i*12,s*4.417,16.13),.075,steel,METAL)
        sign(b,i===0?9:stop.id,p.clone().addScaledVector(forward,s*.188),r.clone().multiplyScalar(-s*5.36),V(0,1.27,0))
      }
    }
  }
  for(let i=-99;i<=99;i+=11){
    const pos=A(i,0,0),{f:dir}=route.frame(d+i)
    // Give the express a clear unobstructed bore, and keep free flight above the roof.
    walls.box(pos.x,pos.z,pos.y-3.63,pos.y+16.08,23.05,5.95,atan2(dir.x,-dir.z))
  }
  w.structures.solid(stop.label+'站',b,b.bake(scene,mat))
  w.structures.solid(stop.label+'站',cover,cover.bake(scene,w.roof,1))
}
