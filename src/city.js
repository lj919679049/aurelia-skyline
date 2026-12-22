import {buildingStyle,buildAlternative} from './architecture.js'
import {signature} from './landmarks.js'
import {highlands} from './highlands.js'
import * as T from '../lib/three.module.js'
import {V,TAU,PI,cos,sin,abs,max,min,lerp,range,rng,hypot,arc,curve,smooth,pow} from './math.js'
import {Batch,place,instances,METAL,GLASS,LAWN,ROAD,TILE,ROOF,ROCK,FACADE,LIGHT,TRIM,MARK,
  milk,pearl,white,night,steel,ice,shadow,jet,gold,brass} from './mesh.js'
import {pavilion,tower} from './towers.js'
import {sign} from './signs.js'

import {S,AX,HALF,PLAZA,HEIGHT,QUAY,asphalt,apron} from './streets.js'
const trim=0xffc17b
const limestone=0xd9d7cb
const road=0x505562
export const Districts=[
  {name:'潮汐港',en:'TIDAL QUAY',x:595,z:1110},{name:'白帆湾',en:'SAIL BAY',x:1203,z:386},
  {name:'云庭',en:'CLOUD GARDEN',x:951,z:-874},{name:'星桥',en:'NOVA BRIDGE',x:-456,z:-972},
  {name:'镜湖',en:'MIRROR LAKE',x:-1132,z:-389},{name:'望月台',en:'LUNA POINT',x:-983,z:1040},
  {name:'弦月湾',en:'LUNA BAY',x:0,z:1530},{name:'中环',en:'CENTRAL',x:0,z:0}
]
export function districtAt(p){
  if(p.y>231&&hypot(p.x,p.z)<578)return {name:'天空之城',en:'SKY CITY'}
  let d=Infinity,area
  for(const a of Districts){
    const l=(p.x-a.x)**2+(p.z-a.z)**2
    if(l<d){area=a;d=l}
  }
  return area
}
function ground(w,sx,sz){
  const b=new Batch('滨水台地 · '+sx+' / '+sz)
  const rand=rng((sx+2)*1928+sz*812)
  const q=QUAY,mid=QUAY+538,dirs=range(33,j=>{
    const a=PI*.5*(j/32)
    return [mid-538*sin(a),mid-538*cos(a)]
  })
  const shoreline=[[HALF,q],[mid+440,q],...dirs,[q,mid+440],[q,HALF],[HALF,HALF],[HALF,q]]
  const edge=(h,margin=0)=>shoreline.map(([x,z])=>V((x+margin)*sx,h,(z+margin)*sz))
  const land=edge(HEIGHT)
  b.cap(land,V(964*sx,HEIGHT,967*sz),0xa0ac9b,TILE)
  b.grid([edge(-3),edge(.12),edge(1.16),edge(HEIGHT)],0xb2bdbe,METAL)
  b.grid([edge(.58,-.144),edge(1.56,-.144)],0x284457,METAL)
  b.grid([edge(3.26,-.123),edge(3.64,-.124)],0xebd6a6,TRIM)
  b.grid([edge(4.022,-.014),edge(4.022,44)],0xf0e7d8,TILE)
  b.grid([edge(4.13,.08),edge(4.13,2.01)],pearl,METAL)
  b.grid([edge(4.199,16),edge(4.199,29.4)],0x7ca53e,LAWN)
  b.grid([edge(4.194,18),edge(4.197,19)],0xb6de4d,LAWN)
  // Surface streets stop at the stop line. Every turn has a single surface
  // instead of two coplanar grids and intersecting kerbs.
  for(let j=0;j<=12;j++){
    const t=AX+j*S,offset=apron(t)
    const cross=range(13,k=>AX+k*S).filter(z=>z-8.5>offset&&t>=apron(z)+8.5)
    for(const flip of [false,true]){
      const point=(l,h,d)=>V(sx*(flip?l:t+d),h,sz*(flip?t+d:l))
      const rect=(from,to,h,a,b1,col,kind,opt=0)=>{
        b.face(point(from,h,a),point(from,h,b1),point(to,h,b1),point(to,h,a),col,kind,b1-a,to-from,opt,a,from)
      }
      let start=offset
      for(const node of [...cross,HALF+8.5]){
        const end=node-8.5
        if(end>start){
          rect(start,end,asphalt,-8.5,8.5,road,ROAD,1)
          if(j<11){
            for(const sign of [-1,1]){
              rect(start,end,asphalt+.063,8.5*sign,9.02*sign,j<3?0xe6dcc5:0xaabac4,TRIM)
              rect(start,end,asphalt+.043,9.02*sign,10.46*sign,0xc4c7c0,TILE)
            }
          }
        }
        if(node<HALF&&!flip){
          rect(end,node+8.5,asphalt,-8.5,8.5,road,29)
          if(t*t+node*node<1800*1800){
            for(const s of [-1,1]){
              const p=point(node+s*10.133,asphalt,10.189*s)
              const a=point(node+s*10.133,asphalt+5.942,10.189*s)
              const h=point(node+s*10.133,asphalt+5.944,4.547*s)
              b.line(p,a,.118,steel,METAL,4)
              b.line(a,h,.091,jet,METAL,4)
              b.box(h.x,h.y-.309,h.z,1.483,.681,.336,jet,METAL)
              b.box(h.x,h.y-.304,h.z+sz*s*.182,1.186,.251,.08,(j+Math.round(node/S))%3?0x60fdae:0xff4842,TRIM)
            }
          }
        }
        start=node+8.5
      }
    }
  }
  for(let j=0;j<64;j++){
    const t=630+23*j
    if([763,1231,1699].some(v=>abs(v-t)<17))continue
    for(const f of [-1,1]){
      const ax=QUAY+rand(19.4,28.4),x=(f<0?ax:t)*sx,z=(f<0?t:ax)*sz
      w.flora.tree(x,4.13,z,rand(.966,1.475),j%7===0?'rose':j%2?'palm':'green')
      if(j%2===0){
        w.flora.lamp((f<0?QUAY+37:t)*sx,4.19,(f<0?t:QUAY+36)*sz,f<0?-sx*PI*.5:sz>0?0:PI)
        const px=(f<0?QUAY+12:t)*sx,pz=(f<0?t:QUAY+12)*sz
        for(let i=0;i<3;i++)w.flora.person(px+rand(-2,2),4.063,pz+rand(-2,2),rand(.92,1.068),rand(0,TAU))
        b.box(px,4.51,pz+5,f<0?1:5,.712,f<0?5:1,0x9e613c,METAL)
      }
      const px=(f<0?QUAY+1:t)*sx,pz=(f<0?t:QUAY+1)*sz
      b.drum(px,4.536,pz,.196,1.188,steel,METAL,5)
      b.drum(px,5.143,pz,.25,.264,0xffdd91,TRIM,5)
    }
  }
  for(let i=0;i<30;i++){
    const a=i*PI/58
    const x=(mid-514*cos(a))*sx,z=(mid-514*sin(a))*sz
    w.flora.tree(x,4.155,z,rand(.981,1.23),i%3===0?'rose':'palm')
  }
  b.bake(w.scene,w.mat)
}
function park(w,b,D,x,z,h,rand,small){
  const r=rand(27.5,47.988),a=rand(-.5,.5)
  b.drum(x,h+.074,z,r,.14,rand.pick([0x588f49,0x82a942,0x7f9b46]),LAWN,16,r*.83,.41,a)
  if(!small){
    const rose=rand()<.34
    for(let j=0;j<10;j++){
      const t=j*TAU/10
      w.flora.tree(x+r*cos(t)*rand(.66,1.019),h+.161,z+r*.81*sin(t)*rand(.735,.97),rand(.814,1.68),rose?(j%3?'rose':'green'):'green')
    }
    D.drum(x,h+.293,z,r*.386,.48,0xb9d0c3,TILE,14)
    D.ring(x,h+.59,z,r*.385,.21,0xd5ddcd,METAL,16,4)
    if(r>35)D.drum(x,h+.553,z,r*.35,.022,0x3bb7bb,21,16)
  }
}
function plot(w,b,D,i,j,sx,sz,rand){
  const X=AX+S*(i+.5),Z=AX+S*(j+.5),dist=hypot(X,Z)
  if(i===0&&j===0||dist>2510)return
  const x=X*sx,z=Z*sz
  const route=w.route.near(x,z)
  const trackDist=route.dist
  const accessible=dist<2135
  const inner=dist<1650
  const seafront=(i===0||j===0)
  const landmark=dist<850
  const large=seafront||landmark||trackDist<236
  if(accessible){
    b.drum(x,4.176,z,67.33,.272,rand.pick([0xc1c6be,0xcdc9c2,0xbfcac8,0xbdbeb6]),TILE,12,67.33,.274)
    if(large||inner){
      for(const s of [-1,1]){
        w.flora.lamp(x+s*65.44,PLAZA,z+s*34.8,-PI/2*s)
        for(let e=0;e<2;e++){
          w.flora.tree(x+rand(-44,44),PLAZA,z+61*s,rand(.814,1.36),rand()<.17?'rose':'green')
        }
      }
    }
  }
  if(signature(w,b,D,x,z))return
  const base=accessible?PLAZA:4.07
  if(trackDist<47){
    // A linear park keeps the viaduct clear, with occasional corner pavilions.
    park(w,b,D,x,z,base,rand,false)
    for(const s of [-1,1]){
      const px=x+39*s,pz=z+39*s
      if(w.route.near(px,pz).dist>52&&rand()<.6)pavilion(w,b,D,px,base,pz,21,21,rand(12,25),0,rand.int(40,1000))
    }
    return
  }
  if(!accessible&&rand()<.45||!large&&rand()<.11||seafront&&rand()<.128){
    park(w,b,D,x,z,base,rand,!accessible)
    return
  }
  const facing=sx*sz
  const tier=large?2:inner?1:0
  const er=rand(0,1)
  let H=rand(75,203)
  if(landmark)H=rand(144,329)
  if(seafront)H=rand(94,271)
  if(!inner)H*=rand(.542,.986)
  if(!accessible)H=rand(31,127)
  if(rand()>.86)H*=1.258
  const homeLane=i===0&&sz===1
  // Frame the view down the southern inlet without enclosing it with a wall.
  if(homeLane){
    const heights=sx<0?[0,184,129,94,163,93,244,261,153,135,117,116,79]:
      [0,133,209,158,277,128,298,131,196,146,142,169,84]
    H=heights[j]
  }
  let r=min(49,rand(24,43)+H*.031)
  const seed=rand.int(11,991919)
  const service=trackDist<80
  if(trackDist<r+31){
    r=max(18,trackDist-29)
    H=min(H,154)
  }
  const hero=inner&&H>226&&(seafront||rand()<.37)
  const height=H
  let form=rand.pick([0,1,2,3,4,5,6])
  if(hero)form=rand.pick([0,1,2,3])
  if(homeLane&&j===6&&sx>0)form=1
  if(homeLane&&j===7&&sx<0)form=0
  const aspect=rand(.725,1.07)
  const spin=rand(-.43,.43)
  let px=x+rand(-11,11),pz=z+rand(-11,11)
  if(w.route.near(px,pz).dist<r+28){px=x;pz=z}
  const compact=height<76||service&&er<.528
  const parcel=w.structures.begin([b,D],compact?'滨湾低层':'滨湾大厦',{base})
  const type=buildingStyle(i,j,sx,sz,height,seed,accessible,compact)
  if(type>=0){
    const H=compact?min(height,66):height
    buildAlternative(w,b,D,{x:px,z:pz,r,h:H,base,spin,tier,seed},type)
  }else if(compact){
    pavilion(w,b,D,x,base,z,min(47,r*1.047),min(46,r*.94),min(47,height*.703),spin,seed,accessible)
  }else{
    const podium=trackDist>85&&accessible&&rand()<.67
    let start=base
    if(podium){
      const podiumHeight=rand(9,23)
      const rr=min(r+rand(6,16),54)
      pavilion(w,b,D,x,base,z,rr,rr*.938,podiumHeight,spin,seed*2,tier>=1)
      start+=podiumHeight
    }
    tower(w,b,D,{x:px,z:pz,r,h:height,aspect,base:start,spin,form,hero,tier,seed})
    if((seafront||trackDist<155)&&r<36&&trackDist>99){
      const a=seafront&&j===0?PI*.5:0
      const qx=x+cos(a)*(-51*sx),qz=z+sin(a)*(-51*sz)
      pavilion(w,b,D,qx,base,qz,11.8,27.8,rand(14,27.9),a,seed+18,true)
    }
  }
  w.structures.end(parcel)
  if(large){
    for(const s of [-1,1]){
      const qx=x+51*s,qz=z-49*s
      D.box(qx,4.526,qz,13.334,.476,21.68,0x71984b,LAWN)
      for(let n=-1;n<=1;n++)w.flora.tree(qx+rand(-2.41,2.23),4.83,qz+6.81*n,rand(.93,1.29),rand()<.23?'rose':'jade')
    }
  }
}
// Shared low-rise pieces break up the long sightlines across a plaza. A shop
// or planter is rejected whenever it would overlap a tower or a rail footing.
function boulevard(w,b,x,z,rand){
  if(hypot(x,z)>1795)return
  for(let i=0;i<4;i++){
    const a=PI*.5*i,dx=cos(a),dz=sin(a)
    const shop=rand()<.18
    const lo=shop?52.59:59.937,shift=rand(-32,32)
    const X=x+dx*lo-dz*shift,Z=z+dz*lo+dx*shift
    if(QUAY+60>min(abs(X),abs(Z)))continue
    const here=(u,v,h=7.52)=>V(X+v*dx-u*dz,h,Z+v*dz+u*dx)
    const wide=shop?7.3:4.8
    if([-10,0,10].some(l=>w.walls.inside(here(l,0),wide)))continue
    const face=a+PI*.5
    if(shop){
      w.flora.add('kiosk',X,PLAZA,Z,face,1)
      for(let j=0;j<5;j++){
        const p=here(rand(-9,9),rand(6.695,9.879))
        w.flora.person(p.x,PLAZA,p.z,rand(.914,1.127),rand(0,TAU))
      }
      w.walls.box(X,Z,4.3,10.313,10.39,4.46,face)
    }else{
      w.flora.add('verge',X,PLAZA,Z,face,1)
      for(const s of [-1,1]){
        const p=here(5.762*s,rand(-.744,.774))
        const type=rand.pick(['palm','jade','rose','green','green'])
        w.flora.tree(p.x,4.763,p.z,rand(.747,1.176),type)
      }
    }
  }
}
function skyline(w){
  const rand=rng(91821)
  const n=24
  for(let chunk=0;chunk<n;chunk++){
    const b=new Batch('远郊 · '+chunk)
    for(let i=0;i<19;i++){
      const a=TAU*(chunk+rand())/n
      const d=rand(2346,3456)
      const x=d*cos(a),z=d*sin(a)
      if(max(abs(x),abs(z))<2231||min(abs(x),abs(z))<168)continue
      const r=rand(22,57)
      const h=(.41+.63*rand())*(161+79*sin(5*a))
      tower(w,b,b,{x,z,r,base:-3,h,form:rand.pick([1,4,5,6]),tier:0,seed:rand.int(442,51691),aspect:rand(.586,1.91),spin:rand(-.7,.7)})
    }
    b.bake(w.scene,w.mat)
  }
  highlands(w)
  // Suburban green belt with open estuary channels.
  for(const a of [-1,1])for(const c of [-1,1]){
    const ground=new Batch('外滩')
    ground.face(V(88*a,1.04,900*c),V(4080*a,1.04,900*c),V(4080*a,1.04,4080*c),V(88*a,1.04,4080*c),0x517e53,LAWN)
    ground.face(V(900*a,1.04,88*c),V(4080*a,1.04,88*c),V(4080*a,1.04,900*c),V(900*a,1.04,900*c),0x417a52,LAWN)
    ground.bake(w.scene,w.mat)
  }
}
export function citySector(w,sx,sz){
  const quadrant=(sx+2)*3+(sz+1)/2
  ground(w,sx,sz)
  for(let u=0;u<13;u+=3)for(let v=0;v<13;v+=3){
    const b=new Batch('街区 · '+sx+' / '+sz+' — '+u+' / '+v),D=new Batch('近景 · 露台与结构')
    for(let i=u;i<min(u+3,13);i++)for(let j=v;j<min(v+3,13);j++){
      const rand=rng((quadrant+19)*98233+i*181018+j*581837)
      plot(w,b,D,i,j,sx,sz,rand)
      if((i||j)&&!(i===0&&j<2)&&!(j===0&&i<2)){
        boulevard(w,D,sx*(AX+S*(i+.5)),sz*(AX+S*(j+.5)),rand)
      }
    }
    b.bake(w.scene,w.mat)
    const details=D.bake(w.scene,w.mat,1)
    if(details){
      const sphere=details.geometry.boundingSphere
      w.details.push({mesh:details,center:sphere.center,r:sphere.radius})
    }
  }
}
export function outerCity(w){skyline(w)}
