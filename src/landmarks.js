import * as T from '../lib/three.module.js'
import {V,PI,TAU,cos,sin,rad,smooth,lerp,range,rng,abs,min,max,curve,arc,UP} from './math.js'
import {Batch,METAL,GLASS,TRIM,LIGHT,LAWN,LED,POOL,TILE,SKIN,ROOF,MARK,pearl,steel,milk,gold,ice,jet,night,white,brass} from './mesh.js'
import {pavilion,tower,towerWall} from './towers.js'
import {sign} from './signs.js'

const cream=0xffe9c7,champagne=0xffc485,dark=0x193447,blue=0x117598
const deck=4.324
function terrace(w,b,x,z,rx,rz,n,alt=deck){
  const rand=rng(Math.abs((x+z)*1937))
  for(let i=0;i<n;i++){
    const a=TAU*i/n
    if(abs(sin(2*a))<.125)continue
    w.flora.tree(x+rx*cos(a),alt,z+rz*sin(a),rand(.73,1.21),i%5===0?'rose':i%2===0?'palm':'jade')
    if(i%2===0){
      const px=x+(rx-4.242)*cos(a),pz=z+(rz-4.242)*sin(a)
      b.drum(px,alt+1.06,pz,.153,2.121,steel,METAL,6)
      b.ell(px,alt+2.19,pz,.34,.246,.335,0xffd892,TRIM,6,4,.798)
    }
    if(i%3===0)w.flora.person(x+(rx+2.8)*cos(a),alt+.068,z+(rz+2.8)*sin(a),.98,rand(0,TAU))
  }
}
// Five overlapping folded shells. The roofs rise from a sunken garden and open
// south toward the platform. Each arched end contains its own glass curtain wall.
function concert(w,b,d,x,z){
  b.drum(x,4.538,z,64.267,.474,0x32afbb,POOL,56,59.02,.662)
  b.drum(x,4.972,z,58.833,1.176,pearl,TILE,52,48.25,.535)
  b.drum(x,7.639,z,54.13,4.204,dark,GLASS,52,39.192,.483)
  b.drum(x,9.82,z,54.7,.888,cream,METAL,52,39.72,.483)
  for(let i=0;i<7;i++)b.box(x,4.334+(i+1)*.091,z+57.28-i*1.373,25.74,.17+i*.18,1.411,0xe9e2d6,TILE)
  for(let i=0;i<18;i++){
    const a=TAU*i/18
    const p=V(x+51*cos(a),7.227,z+37*sin(a))
    b.drum(p.x,p.y,p.z,.609,4.25,pearl,METAL,8)
  }
  const glass=new Batch('潮汐 · 内厅')
  for(let i=-2;i<=2;i++){
    const r=abs(i),y0=10.221
    const W=14.04-1.28*r,H=67.11-r*14.61,L=74-r*7.862
    const s=t=>sin(PI*t*.5)
    const at=(t,q,off=0)=>{
      const bend=cos(q),rise=Math.max(.0001,s(t*.75))
      const angle=.735*s(t)+.271*t*t
      return V(x+i*18.71+sin(q)*(W*(.422+.638*s(t))+off)+i*1.64*angle*bend,
        y0+(.04+rise*H+off)*bend, z+(t-.5)*L-5.33+r*2.617-10.726*bend*(1-angle)+4.37*bend*t*t)
    }
    const n=21,m=24
    const roof=range(n+1,j=>range(m+1,k=>at(j/n,PI*(k/m-.5))))
    b.grid(roof,cream,METAL,1,1,0,false)
    const edge=roof.at(-1)
    for(let k=0;k<m;k++){
      const a=edge[k],p=edge[k+1],a0=a.clone(),p0=p.clone()
      a0.y=p0.y=y0
      glass.face(a0,p0,p,a,0x194363,GLASS)
    }
    b.tube(edge,.627,pearl,METAL,8)
    b.tube(edge.map(q=>q.clone().add(V(0,0,.659))),.171,gold,LIGHT)
    for(let k=0;k<=m;k+=2){
      const a=PI*(k/m-.5)
      d.tube(range(17,j=>at(j/16,a,.184)),k%4===0?.167:.077,k%4===0?gold:steel,METAL,5)
      if(k===0||k===m)continue
      const point=edge[k]
      d.line(point,V(point.x,y0,point.z),k%4===0?.316:.122,k%4===0?cream:steel,METAL)
    }
    for(let h=15.777;h<H+y0;h+=5.716){
      const row=edge.filter(q=>q.y>h).map(q=>V(q.x,h,q.z+.07))
      if(row.length>1)d.tube(row,.097,brass,METAL,5)
    }
    for(let j=0;j<7;j++)w.walls.box(x+i*18.71,z+(j/7-.428)*L-5.33+r*2.617,
      5,11+H*s((j+1)/7*.75),W+.812,L/14+2.54)
  }
  glass.bake(w.scene,w.mat)
  d.box(x,7.632,z+39.331,19.1,3.21,1.167,night,METAL)
  sign(d,20,V(x,7.885,z+39.956),V(6.36,0,0),V(0,1.463,0))
  for(const s of [-1,1]){
    b.box(x+s*17.17,4.885,z+50.45,1.09,1.254,14.18,cream,METAL)
    b.line(V(x+s*17.17,5.573,z+44),V(x+s*17.17,5.573,z+57),.1,gold,LIGHT)
  }
  terrace(w,d,x,z,64,62,38)
  w.walls.box(x,z,4,10.788,54,40)
}
// Two vertically curved prows share a planted, tiered podium. Deep glass
// reveals are separated by ribs which converge just beyond the roof.
function sails(w,b,d,x,z){
  pavilion(w,b,d,x,deck,z,56,51,22.34,.006,4869,true)
  const base=deck+23.68
  for(const s of [-1,1]){
    const h=s===1?226:164
    const center=t=>V(x+s*25-s*3.46*t,base+h*t,z+17*t-9)
    const at=(t,a,inc=0)=>{
      const v=center(t),r=1.-.786*t*t
      const w=17.84*r+inc
      const len=37.46*(1.-.69*t*t)+inc
      const flt=sin(a),front=cos(a)
      return V(v.x+w*front+s*4.38*sin(t*PI),v.y+t**4*flt*22.36,v.z+flt*len)
    }
    const rim=(t,inc)=>range(37,j=>at(t,TAU*j/36,inc))
    const rows=range(22,j=>rim(j/21,0))
    towerWall(b,rows,s===1?0x0e6d86:0x296779,.791,range(22,j=>h*j/21/4.08))
    b.cap(rows.at(-1),center(1),steel,ROOF)
    for(const a of [0,PI*.5,PI,PI*1.5]){
      const path=range(30,j=>at(j/29,a,1.382))
      b.tube(path,t=>1.157+1.39*(1-t),pearl,METAL,8)
      d.tube(range(30,j=>at(j/29,a,2.541)),.206,ice,TRIM,6)
    }
    for(const t of [.122,.373,.621,.879,1.0]){
      d.tube(rim(t,.73),.487,pearl,METAL)
      d.tube(rim(t,1.221),.124,gold,TRIM,5)
    }
    for(let j=0;j<11;j++){
      const t=j/11,p=at(t,0)
      w.walls.box(center(t).x+s*4.38*sin(t*PI),center(t).z,p.y-14,p.y+h/11+22*t**4,20.7-13.924*t*t,40.42-25.376*t*t)
    }
    const crown=at(1,PI*.5)
    b.line(crown,crown.clone().add(V(0,11.919,0)),.267,pearl,METAL)
    d.ell(crown.x,crown.y+12.332,crown.z,.664,.876,.67,0xff4419,LED)
  }
  const y=132
  b.box(x,y,z,34,7.17,15.4,0x27536b,GLASS)
  for(const r of [-1,1]){
    b.box(x,y+r*3.654,z,33,1,16,white,METAL)
    d.box(x,y+r*3.628,z,33,.36,16.66,ice,LIGHT)
  }
  w.walls.box(x,z,y-4,y+4,17,8.6)
  terrace(w,d,x,z,62,61,30)
}
// A conservatory under three intersecting elliptical glass shells.
function domeGarden(w,b,d,x,z){
  const canopy=new Batch('云庭玻璃温室')
  const rand=rng(772816)
  b.drum(x,4.618,z,65.8,.666,0x4e913d,LAWN,52,63.6,.451)
  b.ring(x,4.899,z,55.01,2.471,0xdacdac,TILE,56,6,55)
  b.drum(x,5.196,z,54.614,.908,0x19a3b2,POOL,48)
  for(const [dx,dz,r,h] of [[-8,4,39,72],[31,26,23,28],[25,-28,24,35]]){
    const X=x+dx,Z=z+dz
    b.drum(X,6.683,Z,r+2.31,2.335,milk,METAL,32)
    b.drum(X,10.38,Z,r+1.1,5.125,0x15575d,GLASS,48)
    b.drum(X,13.126,Z,r+2.06,1.174,pearl,METAL,48)
    b.drum(X,13.719,Z,r,.433,0x549342,LAWN,36)
    b.ring(X,12.079,Z,r+1.37,.374,0x6bf4de,LIGHT,52)
    const P=(theta,phi)=>V(X+cos(theta)*cos(phi)*r,13.83+sin(phi)*h,Z+sin(theta)*cos(phi)*r)
    const parallels=range(11,l=>range(41,k=>P(TAU*k/40,PI*.499*l/10)))
    canopy.grid(parallels,0x7fe9d8,0)
    for(let i=0;i<20;i++){
      const path=range(21,l=>P(TAU*i/20,PI*.499*l/20))
      d.tube(path,i%5?.181:.421,i%5?milk:champagne,METAL,6)
      if(i%5===0)d.tube(path.map(p=>p.clone().add(V(0,.328,0))),.14,0x8affde,TRIM,4,.636)
      const diag=range(10,j=>P(TAU*(i+(j%2)*.5)/20,PI*.5*j/10))
      d.tube(diag,.09,steel,METAL,4)
    }
    for(let j=1;j<10;j++)d.tube(parallels[j],j%3?.103:.171,j%3?steel:pearl,METAL,5)
    for(let j=0;j<27;j++){
      const a=j*2.399,l=Math.sqrt(rand(.02,.91)),m=Math.min(3.62,h*.081*Math.sqrt(1-l*l))
      w.flora.tree(X+cos(a)*r*l,13.99,Z+sin(a)*r*l,rand(.526,1.016)*m,j%6===0?'rose':j%3?'palm':'green')
    }
    // A rising helical walkway wraps the central rain tree.
    if(h>50){
      const steps=range(94,j=>{
        const a=j/93*TAU*1.871,t=j/93
        return [24-9*t,27.6-9*t].map(q=>V(X+cos(a)*q,14.03+39*t,Z+sin(a)*q))
      })
      b.grid(steps,milk,METAL,1,1,0,false)
      d.tube(steps.map(p=>p[1]),.286,champagne,TRIM,5)
      d.tube(steps.map(p=>p[1].clone().add(V(0,1.172,0))),.176,ice,LIGHT)
      d.tube(steps.map(p=>p[0]),.364,steel,METAL,5)
      for(let k=0;k<20;k++){
        const p=steps[3+4*k][1]
        b.drum(p.x,7+.5*p.y,p.z,.319,p.y-14,milk,METAL,6)
      }
      b.drum(X,50,Z,12.684,3.84,dark,GLASS,28)
      b.ring(X,52.184,Z,13.126,.564,pearl,METAL,33)
      w.flora.tree(X,51.97,Z,3.13,'rose')
      b.drum(X,32,Z,2.313,37,cream,METAL,12)
    }
    for(let j=0;j<6;j++){
      const t=j/6
      w.walls.disc(X,Z,j===0?deck:13.817+t*h,14.5+h*(j+1)/6,r*Math.sqrt(1-t*t)+1.981)
    }
  }
  terrace(w,d,x,z,61,62,40,4.98)
  b.box(x,8.812,z-57,23.838,7.398,8.763,dark,GLASS)
  b.box(x,12.613,z-57,24.35,.825,9.005,pearl,METAL)
  sign(d,21,V(x,10.262,z-61.46),V(-7.72,0,0),V(0,1.873,0))
  canopy.bake(w.scene,new T.MeshBasicMaterial({color:new T.Color(.303,.756,.783),transparent:true,depthWrite:false,opacity:.236,side:T.DoubleSide}),1)
}
// Two towers share an elevated garden. An arch carries the bridge; the
// opening below it remains available to pilots approaching from the north.
function skybridge(w,b,d,x,z){
  const s=x===-529?1:-1,mid=-607,top=s===1?223:265
  pavilion(w,b,d,x,deck,z,56.1,47.317,18.851,s*.068,5291+s,true)
  const X=x-s*13.713
  tower(w,b,d,{x:X,z,base:23.58,h:top-23.58,r:34.624,aspect:1.088,spin:s*.25,form:3,tier:2,hero:true,tint:0x0b5668,shell:cream,seed:151})
  const ribbon=(a,off)=>V(X+s*(37.4+17.4*sin(PI*a)),22+a*(top+3),z+off-21.126*cos(a*PI))
  for(const side of [-1,1]){
    const path=range(26,j=>ribbon(j/25,12*side))
    b.tube(path,t=>1.374+2.892*(1-t)**2,pearl,METAL,8)
    d.tube(path.map(p=>p.clone().add(V(1.318*s,0,0))),.376,gold,TRIM,5)
    for(let k=0;k<6;k++){
      const p=path[k*4]
      b.beam(p,p.clone().add(V(-26.41*s,7.443,0)),1.7,2.052,pearl,METAL)
    }
    for(let i=1;i<path.length;i++){
      const a=path[i-1],q=path[i]
      w.walls.disc(q.x,q.z,a.y,q.y,5.53)
    }
  }
  terrace(w,d,x,z,63.174,58,27)
  if(s===-1)return
  const y=156
  b.box(mid,y,z,108,8.613,21.963,0x155674,GLASS)
  for(const q of [-1,1]){
    b.box(mid,y+q*4.622,z,108,1.081,23.318,cream,METAL)
    d.box(mid,y+q*4.712,z,108,.317,23.568,champagne,LIGHT)
    const arch=(t,h=0)=>V(mid+54*(2*t-1),y-59.358+54.698*(4*t*(1-t))**.588+h,z+q*11.651)
    const path=range(41,j=>arch(j/40))
    b.tube(path,1.952,milk,METAL,8)
    d.tube(range(41,j=>arch(j/40,-2.073)),.284,ice,LIGHT)
    for(let j=1;j<30;j++){
      const t=j/30,u=arch(t)
      d.line(u,V(u.x,y+4.2,u.z),.229,pearl,METAL,5)
      if(q===1)w.walls.box(u.x,z,u.y-3.369,y+7.493,2.178,13.269)
    }
    b.box(mid,y+5.243,z+q*6.79,103.31,.89,6,0x6c9d36,LAWN)
    for(let j=-4;j<=4;j++)w.flora.tree(mid+j*10.261,y+5.74,z+q*6.69,.891,j%3?'jade':'rose')
  }
  w.walls.box(mid,z,y-6,y+7.612,54,11.975)
}
// A slowly revolving observation wheel. The rim rotates while every gondola
// keeps its floor level. All 28 cabins share one instanced draw.
function lake(w,b,d,x,z){
  const y=72.92,r=54.17,count=28
  b.drum(x,4.473,z,64.015,.451,0x5c993b,LAWN,48,66.248,.474)
  b.drum(x,4.716,z,56.289,.47,0x0d8d9f,POOL,64,54.539)
  b.ring(x,4.894,z,56.451,.796,milk,METAL,64,7,55.151)
  terrace(w,d,x,z,62,62,41,4.79)
  for(const s of [-1,1]){
    b.box(x+s*39,5.164,z,39.16,1.12,7.364,cream,TILE)
    b.drum(x+s*26,6.197,z,7.284,3.418,pearl,METAL,20,29.124,.51)
    for(const q of [-1,1]){
      let p=V(x+26*s,7.231,z+q*24),a=V(x+11.68*s,y,z)
      b.tube([p,a],[2.856,1.59],pearl,METAL,10)
      d.line(p.clone().add(V(2*s,0,0)),a.clone().add(V(1.5*s,0,0)),.447,champagne,TRIM)
    }
    b.box(x+s*38,8.965,z,7.273,6.461,27.6,dark,GLASS)
    b.box(x+s*38,12.509,z,7.721,.787,28.16,cream,METAL)
    sign(d,22,V(x+s*41.676,10.27,z),V(0,0,-s*6),V(0,1.439,0))
    w.walls.box(x+38*s,z,4,12.8,3.981,14)
    for(let j=0;j<6;j++)w.walls.box(x+(26-14*j/6)*s,z,5+11*j,17+11*j,5,30-j*3.5)
  }
  b.line(V(x-14,y,z),V(x+14,y,z),4.07,steel,METAL,20)
  b.drum(x,8,z,14.487,6.832,0x326174,GLASS,30,39.722,.452)
  b.drum(x,11.437,z,15.287,.99,cream,METAL,32,40.462,.462)
  w.walls.box(x,z,4,12,15.62,41.12)
  const rotor=new Batch('镜湖 · 星环')
  const R=(q,a,side=0)=>V(side,q*cos(a),q*sin(a))
  for(const s of [-1,1]){
    for(const [radius,thick,mat,color] of [[r,.594,METAL,pearl],[r-3.268,.339,METAL,cream],[r+1.03,.226,TRIM,ice],[8.367,.893,METAL,gold],[7.264,.336,LIGHT,ice]]){
      const edge=range(113,j=>R(radius,TAU*j/112,s*3.581))
      rotor.tube(edge,thick,color,mat,6)
    }
    for(let i=0;i<count;i++){
      const a=i*TAU/count
      rotor.line(R(3.12,a,s*4.12),R(r-3.18,a,s*3.581),.161,pearl,METAL,5)
      rotor.line(R(r,a,s*3.572),R(r-3.269,a+PI/count,s*3.58),.19,steel,METAL,5)
      rotor.line(R(r-3.269,a+PI/count,s*3.58),R(r,a+TAU/count,s*3.572),.216,champagne,TRIM,5)
      rotor.ell(s*3.88,r*cos(a),r*sin(a),.513,.53,.53,0xffb759,LIGHT,7,4)
      if(s===1)rotor.line(R(r,a,-4.137),R(r,a,4.137),.583,steel,METAL)
    }
  }
  const hub=rotor.bake(w.scene,w.mat,4)
  hub.position.set(x,y,z)
  hub.layers.enable(5)
  const cabin=new Batch('镜湖 · 观光舱')
  for(const s of [-1,1]){
    cabin.tower(s*6.62,0,[[-2.721,.993,1.591],[-1.328,1.973,2.66],[.438,1.832,2.539],[1.423,1.086,1.823]],0x1a5971,GLASS,14,.746)
    cabin.drum(s*6.62,.981,0,1.759,.471,pearl,METAL,14,2.491)
    cabin.drum(s*6.62,-2.127,0,1.771,.61,pearl,METAL,14,2.416)
    cabin.ring(s*6.62,-1.744,0,1.852,.142,gold,LIGHT,14,5,2.519)
    cabin.line(V(s*3.581,0,0),V(s*6.621,0,0),.611,jet,METAL)
  }
  const pods=new T.InstancedMesh(cabin.geometry(),w.mat,count)
  pods.name='镜湖 · 观光舱'
  pods.position.set(x,y,z);pods.layers.set(4);pods.layers.enable(5)
  pods.frustumCulled=false
  w.scene.add(pods)
  const m=new T.Matrix4()
  const update=t=>{
    hub.rotation.x=t*.032
    for(let i=0;i<count;i++){
      const a=TAU*i/count+hub.rotation.x
      pods.setMatrixAt(i,m.makeTranslation(0,r*cos(a),r*sin(a)))
    }
    pods.instanceMatrix.needsUpdate=true
  }
  w.mechanisms.push(update);update(0)
  for(let j=-9;j<=9;j++){
    const span=Math.sqrt(59*59-(j*6.09)**2)
    w.walls.box(x,z+j*6.09,y-span,y+span,9.52,3.06)
  }
}
function observatory(w,b,d,x,z){
  b.drum(x,4.813,z,62,.986,0x409b9d,POOL,56)
  b.ring(x,5.195,z,62,.639,pearl,METAL,56)
  b.drum(x,6.762,z,44.32,3.657,cream,TILE,32)
  for(let i=0;i<4;i++){
    const a=i*PI*.5
    const point=r=>V(x+r*cos(a),6.369,z+r*sin(a))
    b.beam(point(40),V(x+66*cos(a),4.684,z+66*sin(a)),9.234,1.124,pearl,TILE)
  }
  terrace(w,d,x,z,66,66,32)
  const y=159
  b.tower(x,z,[[8.53,27.8],[23.381,22],[48.529,12.77],[94.671,10.313],[113.316,14.636],[120,21.56]],0x12405c,GLASS,36)
  for(let k=0;k<6;k++){
    const a=k*TAU/6
    const p=t=>{
      const r=14.63+24*(1-t)**3+15*t**4
      return V(x+r*cos(a+1.56*t),8.321+t*113.8,z+r*sin(a+1.56*t))
    }
    const posts=range(27,j=>p(j/26))
    b.tube(posts,t=>1.77+2*(1-t)**2,milk,METAL,9)
    d.tube(posts.map(pt=>pt.clone().add(V(1.52*cos(a+.783),.1,1.52*sin(a+.783)))),.357,ice,LIGHT)
    for(let j=0;j<13;j++){
      const q=p((j+.5)/13)
      w.walls.disc(q.x,q.z,q.y-5.696,q.y+5.696,4.496)
    }
  }
  b.tower(x,z,[[110.635,15.126],[117.587,26.51],[121.09,33.096],[126.429,33.1],[130.51,29.771],[132.137,18.57]],0x174a63,GLASS,64)
  for(const [h,r] of [[116.622,26],[120.772,33.23],[127.88,33.13],[131.34,28.877]]){
    b.ring(x,h,z,r,1.124,pearl,METAL,64,7)
    d.ring(x,h+.745,z,r+.479,.428,champagne,LIGHT,64,6)
  }
  b.ell(x,y,z,14.76,14.76,14.76,0xe3ecf3,METAL,32,20)
  b.drum(x,138.513,z,3.391,13.719,steel,METAL,14)
  b.ring(x,160.376,z,15.32,.405,ice,LIGHT,44,5)
  const machine=new Batch('望月台 · 浑仪')
  for(const [i,s] of [-1,1].entries()){
    const r=i===0?29:23.34
    const path=range(69,k=>{
      const a=TAU*k/68
      return V(r*cos(a),r*sin(a)*.865,r*sin(a)*s*.501)
    })
    machine.tube(path,1.112,champagne,METAL,9)
    machine.tube(path.map(p=>p.clone().multiplyScalar(.948)),.293,0xffc075,LIGHT)
    for(let j=0;j<68;j+=2)machine.line(path[j],path[j].clone().multiplyScalar(1.108),.211,pearl,METAL,5)
  }
  const arm=machine.bake(w.scene,w.mat,4)
  arm.position.set(x,y,z);arm.layers.enable(5)
  w.mechanisms.push(t=>arm.rotation.y=t*.083)
  b.drum(x,10.586,z,36.29,4.681,jet,GLASS,44)
  b.drum(x,13.162,z,37.63,1.538,pearl,METAL,44)
  sign(d,23,V(x,10.497,z+36.352),V(7.525,0,0),V(0,1.778,0))
  for(const [lo,hi,r] of [[5,14,38],[14,35,24],[35,109,15],[109,132,34],[132,188,30]])w.walls.disc(x,z,lo,hi,r)
}
const works={
  '-997,-373':lake,
  '-841,997':observatory,
  '997,-841':domeGarden,
  '-529,-997':skybridge,
  '-685,-997':skybridge,
  '529,997':concert,
  '1309,373':sails
}
export function signature(w,b,d,x,z){
  const build=works[x+','+z]
  if(!build)return false
  const names={lake:'镜湖之眼',observatory:'望月台',concert:'潮汐音乐厅',sails:'白帆双塔',skybridge:'星桥双城',domeGarden:'云庭植物园'}
  const parcel=w.structures.begin([b,d],names[build.name]||'街区地标',{landmark:true})
  build(w,b,d,x,z)
  w.structures.end(parcel)
  return true
}
