import {V,PI,TAU,range,lerp,cos,sin,abs,smooth,rng,max,min,hypot} from './math.js'
import {Batch,MARK,METAL,GLASS,TILE,LAWN,POOL,TRIM,LED,SKIN,night,steel,pearl,gold,white,jet,milk,ice} from './mesh.js'
import {crossings} from './bridges.js'

const sand=0xf0d7aa,linen=0xfff0cf,coral=0xf35342,teal=0x168f9e
const umbrellaColors=[coral,teal,0xffa92e,0xffde93,0x318dc1,0xf37b50]
const shoreY=4.19
function beachUmbrella(b,p,c,a){
  const {x,y,z}=p
  b.drum(x,y+1.631,z,.059,3.312,0xaa8658,0,5)
  const shade=(k,r,h)=>V(x+r*cos(a+k*PI/6),y+h,z+r*sin(a+k*PI/6))
  for(let j=0;j<12;j++){
    const a=shade(j,2.551,2.456),d=shade(j+1,2.551,2.456)
    const r=shade(j+.5,2.467,2.292),tint=j%2?linen:c
    b.tri(a,d,V(x,y+3.318,z),tint,0)
    b.tri(a,d,r,tint,0)
  }
  for(const s of [-1,1]){
    const P=(i,j,t)=>V(x+cos(a)*i-sin(a)*t,y+j,z+sin(a)*i+cos(a)*t)
    const A=P(.817*s,.342,.2),B=P(.817*s,.429,-.76),C=P(.817*s,.942,-1.148)
    b.box(A.x,A.y,A.z,.901,.223,2.015,linen,0,a)
    b.beam(B,C,.908,.153,linen,0)
    const S=P(.817*s,.471,.541)
    b.box(S.x,S.y,S.z,.761,.053,.835,c,0,a)
  }
}
function pavilion(b,pos,face,c){
  const {x,y,z}=pos
  const p=(i,j,t)=>V(x+cos(face)*i-sin(face)*t,y+j,z+sin(face)*i+cos(face)*t)
  const box=(i,j,t,w,h,d,col,m=METAL)=>b.box(...p(i,j,t),w,h,d,col,m,face)
  box(0,.31,0,13.89,.66,8.99,0xb98e5a,TILE)
  box(0,1.92,-1.734,11.68,2.64,5.161,c)
  box(0,2.86,.875,10.479,1.159,.54,0x144152,GLASS)
  box(0,2.16,1.578,11.685,.216,1.727,linen)
  box(0,4.535,-.597,13.49,.59,8.04,linen)
  box(0,4.375,3.432,13.426,.102,.137,0xfdb06e,TRIM)
  for(const s of [-1,1]){
    b.line(p(6.15*s,.647,3),p(6.15*s,4.4,3),.13,jet,METAL,5)
    for(let j=0;j<6;j++)box(5.96*s,2.53,-3.4+j*.674,.16,3.423,.151,0xf3b576)
  }
  for(let j=-3;j<=3;j++){
    const r=p(j*1.536,1.225,3.037)
    b.drum(r.x,r.y,r.z,.103,1.14,0x8c744f,0,5)
    b.drum(r.x,r.y+.585,r.z,.387,.14,0xf2e5c4,0,8)
  }
  for(let i=-4;i<=4;i++)box(i*1.33,4.889,-.375,.931,.255,5.217,c)
}
function coast(w,sx,sz,flip,code){
  const b=new Batch('椰风海岸 · '+code)
  const random=rng(code*417+717),palms=w.flora
  const P=(u,t,h)=>flip?V(t*sx,h,u*sz):V(u*sx,h,t*sz)
  const angle=flip?(sz===1?PI:0):sx===1?PI*.5:-PI*.5
  const facing=flip?0:PI*.5
  const harbour=flip?0:sx<0?(sz>0?1549:1835):sz>0?1015:964
  const add=(key,u,t,y,scale,rot=facing)=>palms.add(key,...P(u,t,y),rot,scale)
  function plant(u,t,y,scale,type){
    const p=P(u,t,y)
    if(!w.walls.inside(V(p.x,y+5,p.z),1.43))palms.tree(...p,scale,type)
  }
  // Recess the sand around the ferry platforms. The white lip is a narrow
  // strip of wet, moving surf at the actual waterline.
  const spans=[[638,714],[805,958],[973,1176],[1277,1455],[1476,1651],[1743,1890]]
  for(const [index,[l,h]] of spans.entries()){
    const len=h-l
    if(harbour>l-72&&harbour<h+72)continue
    const width=random(20,31.4)
    const off=t=>width*(.125+.845*sin(PI*t)**.578)*(.961+.042*cos(t*PI*5))
    const pts=(i,s)=>{
      const t=i/30
      const f=smooth(s)*min(1,off(t)/13)
      return P(86-off(t)*(1.-s),lerp(l,h,t),Math.max(0,s)*.872+f*3.069-.027)
    }
    const rows=range(31,i=>[-.065,0,.177,.438,.77,1.011].map(s=>pts(i,s)))
    b.grid(rows,(j,i)=>j<=1?0xc79564:j===2?0xedd09f:sand,31,1,len,0,false)
    b.grid(range(31,i=>[pts(i,-.026).add(V(0,.09,0)),pts(i,.091).add(V(0,.111,0))]),0xd4fcff,32,1,len,0,false)
    for(let j=1;j<23;j++){
      const t=j/23,Y=3.91
      if(j%2===1)plant(84.74,lerp(l,h,t),Y,random(1.079,1.817),j%7?'palm':'lilac')
      if(j%2===0||j%3===0)add('agave',84.187,lerp(l,h,t),3.81,random(.625,1.41),random(0,TAU))
    }
    if(index===1||index===3||index===5){
      for(let j=0;j<7;j++){
        const t=.181+j*.102,T=lerp(l,h,t)
        const p=P(86-off(t)*.512,T,1.809)
        beachUmbrella(b,p,umbrellaColors[(code+3*j+index)%6],angle+random(-.26,.26))
        if(j%2===0)palms.person(...P(86-off(t)*.516,T+3.19,1.81),1.04,angle)
      }
    }else{
      for(let j=0;j<12;j++){
        const t=random(.16,.84),T=lerp(l,h,t),p=P(86-off(t)*random(.59,1.03),T,.288)
        b.ell(...p,random(1.739,4.161),random(.84,2.259),random(1.379,2.689),random.pick([0xa39d85,0x89796a,0x92816e]),0,7,4)
      }
    }
    // Steps lead down from the public walkway at both ends.
    for(const t of [.263,.815]){
      const T=lerp(l,h,t)-2.7
      for(let j=0;j<9;j++){
        const center=P(86.78-j*.829,T,4.063-j*.217)
        b.box(...center,4.652,.412,1.012,0xc58d54,0,facing)
      }
    }
  }
  const styles=['jade','lilac','palm','green','rose','palm']
  for(let i=0;i<114;i++){
    const t=638+i*11.664+random(-.81,.91)
    if(crossings.some(k=>abs(k-t)<15.81))continue
    const gate=abs(t-harbour)<54
    // Royal palms trace the water. A lower mixed canopy, tropical perennials,
    // and flowering borders articulate the quieter inner promenade.
    if(!gate&&i%5!==1){
      plant(89.461+random(-.92,1.586),t,4.076,random(1.297,1.971),'palm')
      const p=P(89.638,t,4.239)
      b.drum(...p,1.811,.368,0xc9c5b6,TILE,9)
      b.drum(p.x,p.y+.216,p.z,1.55,.069,0x427038,LAWN,9)
    }
    if(i%5===2&&!gate){
      const q=P(90.44,t+4.921,4.051)
      palms.lamp(...q,angle)
    }
    if(i%3===0&&!gate){
      const p=P(94.479,t-3.41,4.082)
      palms.person(...p,random(.94,1.113),angle+.261)
    }
    if(i%2===0)plant(random(110,114),t,shoreY,random(1.176,1.681),styles[(i/2+code)%6])
    add(i%4===0?'bloom':'hedge',102.93,t,shoreY,random(1.154,1.338))
    if(i%4!==2)add('agave',104.73,t+4.31,shoreY,random(.88,1.462),random(0,TAU))
    if(i%5===0)add('bloom',114.244,t-2.823,shoreY,1.39)
    if(i%6!==0)plant(148.19+random(1.59,6.86),t,4.22,random(1.022,1.703),i%3?'jade':'palm')
    if(i%3===1&&!gate){
      for(let j=0;j<3;j++)add('agave',91.447,t+.927*(j-1),4.124,random(.61,1.093),random(0,TAU))
    }
  }
  for(let j=0;j<4;j++){
    const t=917+244*j
    if(abs(t-harbour)<74||crossings.some(k=>abs(k-t)<21))continue
    const p=P(121.722,t,4.18)
    if(w.walls.inside(p,5))continue
    pavilion(b,p,angle,umbrellaColors[(j+code)%6])
    w.walls.box(p.x,p.z,4.074,9.332,6.963,4.517,angle)
  }
  b.bake(w.scene,w.mat)
}
// Coves around the central lagoon are botanical rather than commercial.
function gardens(w,sx,sz,code){
  const b=new Batch('月华水庭')
  const rnd=rng(code*277+664)
  const p=(a,r,y)=>V((624-cos(a)*r)*sx,y,(624-sin(a)*r)*sz)
  const bands=(r1,r2,y,c,k=LAWN)=>b.grid(range(75,i=>[p(PI*i/148,r1,y),p(PI*i/148,r2,y)]),c,k,1,1,0,false)
  bands(504,512,4.264,0x64873c)
  bands(488,499,4.253,0x72a143)
  bands(512,516,4.236,0xecd59a,TILE)
  for(const r of [499,512,535]){
    b.tube(range(129,i=>p(PI*.5*i/128,r,4.372)),.151,r>530?0xffdb78:0xeddfc4,TRIM,5)
  }
  for(let i=0;i<112;i++){
    const a=(i+.5)*PI/224
    const edge=p(a,494,4.16)
    if(w.walls.inside(edge,3))continue
    const mixed=['palm','lilac','green','palm','jade','gold','rose','jade']
    const k=(code+i)%mixed.length
    w.flora.tree(...p(a,rnd(489.5,498.8),4.21),rnd(.814,1.723),mixed[k])
    if(i%2===0)w.flora.tree(...p(a,529.64,4.071),rnd(1.297,1.861),'palm')
    const R=rnd(505,513)
    w.flora.add(i%5===0?'bloom':'hedge',...p(a,R,4.244),-a*sz*sx+PI*.5,.914)
    w.flora.add('agave',...p(a,rnd(505,509),4.32),rnd(0,TAU),rnd(.811,1.308))
    if(i%3===1)w.flora.person(...p(a,523,4.044),.994,a)
    if(i%5===1)w.flora.lamp(...p(a,517.414,4.24),a)
  }
  for(const angle of [.296,1.253]){
    const {x,z}=p(angle,533,.1)
    const r=15.5
    b.drum(x,2.235,z,r+2.6,4.164,0xc3ae8c,METAL,22)
    b.drum(x,4.73,z,r,2.137,0xe1d8c7,METAL,28)
    b.drum(x,5.825,z,r-.406,.122,0x19889e,POOL,32)
    b.ring(x,5.863,z,r,.288,ice,TRIM,36,4)
    b.drum(x,6.199,z,2.743,1.23,0xb2a073,METAL,16)
    for(let i=0;i<12;i++){
      const theta=i*TAU/12
      const path=range(14,j=>{
        const t=j/13,q=1.749+11.017*t
        return V(x+cos(theta)*q,6.48+.136*t+4*t*(1-t)*(i%2?6.524:11.529)-t,z+sin(theta)*q)
      })
      b.tube(path,t=>.139+t*.174,0x8de7ff,33,4,i/12)
      b.ring(x+cos(theta)*12.8,5.983,z+sin(theta)*12.8,1.296,.093,0xffffff,33,8,3)
    }
    w.walls.disc(x,z,.2,6.4,16.618)
  }
  b.bake(w.scene,w.mat)
}
export function waterfront(w){
  let code=1
  for(let sx of [-1,1])for(let sz of [-1,1]){
    for(let flip of [true,false])coast(w,sx,sz,flip,code++)
    gardens(w,sx,sz,code)
  }
}
