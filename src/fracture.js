// Fractures operate on triangles from the original building batches. At the
// cut plane positions, normals and facade UVs are interpolated together. The
// player can then fly through the gap left by the upper storeys.
import * as T from '../lib/three.module.js'
import {V,PI,TAU,sin,cos,abs,min,max,rng,range,lerp,clamp,hypot,UP} from './math.js'
import {Batch,METAL,TRIM,GLASS,MARK,ROOF,jet,steel,night,ice,pearl} from './mesh.js'
import {ribbon} from './infrastructure.js'
import {LANE} from './train.js'

const v=V(),n=V(),spin=new T.Quaternion()
const levels=p=>[Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))]
// Sutherland-Hodgman for a pair of adjacent horizontal storeys.
function clip(poly,y){
  const below=[],above=[]
  let last=poly.at(-1)
  for(const vertex of poly){
    if((last[1]<y)!==(vertex[1]<y)){
      const t=(y-last[1])/(vertex[1]-last[1])
      const q=last.map((l,i)=>lerp(l,vertex[i],t))
      q[1]=y
      above.push(q)
      below.push(q)
    }
    if(vertex[1]<y)below.push(vertex)
    else above.push(vertex)
    last=vertex
  }
  return [below,above]
}
function write(batch,poly){
  if(poly.length<3)return
  // Every interpolated vertex is local to just this piece of debris.
  const start=batch.n
  for(const q of poly){
    const col=(Math.round(q[10])<<16)|(Math.round(q[11])<<8)|Math.round(q[12])
    batch.push(v.fromArray(q),n.fromArray(q,3),col,q[8],q[6],q[7],q[9])
  }
  for(let j=2;j<poly.length;j++){
    if(batch.i+3>batch.t.length){
      const t=new Uint32Array(batch.t.length*2)
      t.set(batch.t)
      batch.t=t
    }
    batch.t[batch.i++]=start
    batch.t[batch.i++]=start+j-1
    batch.t[batch.i++]=start+j
  }
}
function hull(points){
  points.sort((p,q)=>p.x-q.x||p.z-q.z)
  const edge=arr=>{
    const h=[]
    for(const p of arr){
      while(h.length>1){
        const a=h.at(-2),b=h.at(-1)
        if((b.x-a.x)*(p.z-a.z)-(b.z-a.z)*(p.x-a.x)>.001)break
        h.pop()
      }
      h.push(p)
    }
    h.pop()
    return h
  }
  return [...edge(points),...edge(points.reverse())]
}
function cap(b,border,top,random){
  const rim=hull(border)
  if(rim.length<3)return
  const c=V()
  for(const p of rim)c.add(p)
  c.divideScalar(rim.length)
  rim.push(rim[0])
  b.cap(rim,c,0x3c3735,ROOF)
  const ring=rim.map(p=>p.clone().lerp(c,random(.097,.246)).add(V(0,random(.16,2.63),0)))
  b.grid([rim,ring],0x545350,METAL)
  b.cap(ring,c.clone().add(V(0,.376,0)),0x302e2c,ROOF)
  for(let i=0;i<20;i++){
    const p=rim[random.int(0,rim.length-1)].clone().lerp(c,random(.022,.61))
    const q=p.clone().add(V(random(-1.9,1.8),random(1.58,6.45),random(-1.78,1.57)))
    b.beam(p,q,random(.164,.616),random(.18,.615),i%3?0x463f37:0x777873,METAL)
    if(i%4===0)b.beam(q,q.clone().add(V(2.64,random(-1,1),.389)),.3,.265,0x62493b,METAL)
  }
}
function divide(s,top,random){
  const building=s.kind==='building'
  const highest=min(s.limit,s.bounds.max.y)
  const base=max(s.base,top)
  const step=max(18,(highest-base)/7.24)
  const stump=new Batch(s.name+' · 残层'),parts=new Map(),border=[]
  const span=s.kind==='rail'?s.bounds.getSize(V()):null
  const axis=span?(span.x>span.z?0:2):s.axis==='x'?0:2
  function push(poly,level){
    let x=0,y=0,z=0
    for(const p of poly){x+=p[0];y+=p[1];z+=p[2]}
    x/=poly.length;y/=poly.length;z/=poly.length
    let region
    if(building){
      // Split on alternate diagonals on adjacent floors. Some pieces carry
      // both a balcony and part of the curtain wall as they tumble.
      const t=Math.atan2(z-s.center.z,x-s.center.x)+PI+level*.938
      region=level*5+(Math.floor(t/(PI*.5))%4)
    }else if(s.kind==='circle'){
      region=Math.floor((Math.atan2(z,x)+PI)*24/TAU)+(hypot(x,z)>295?32:0)
    }else if(s.kind==='pier'){
      region=Math.floor(y/15)*8+(y>18&&Math.hypot(x-s.center.x,z-s.center.z)>17?1:0)
    }else{
      region=Math.floor(((axis===0?x:z)+9)/18.49)*3+(s.kind==='bridge'&&y>17.81?1:0)
    }
    if(!parts.has(region))parts.set(region,new Batch('断面 · '+s.name))
    write(parts.get(region),poly)
  }
  for(const part of s.parts){
    const g=part.mesh.geometry,indices=part.original||g.index.array
    const f=g.attributes.position.data.array,c=g.attributes.pigment.array
    let start=part.original?0:part.start,end=part.original?part.original.length:part.end
    const verts=new Map()
    const fetch=i=>{
      if(verts.has(i))return verts.get(i)
      const q=Array.from(f.subarray(i*10,i*10+10))
      q.push(c[i*4],c[i*4+1],c[i*4+2])
      verts.set(i,q)
      return q
    }
    for(let i=start;i<end;i+=3){
      let poly=[fetch(indices[i]),fetch(indices[i+1]),fetch(indices[i+2])]
      if(!building){push(poly,0);continue}
      if(s.limit<Infinity){
        poly=clip(poly,s.limit)[0]
        if(poly.length<3)continue
      }
      if(top>s.base){
        const [remain,drop]=clip(poly,top)
        if(remain.length>=3){
          write(stump,remain)
          for(const p of remain)if(abs(p[1]-top)<.002)border.push(V(...p.slice(0,3)))
        }
        poly=drop
        if(poly.length<3)continue
      }
      const [lo,hi]=levels(poly)
      let j=Math.floor((lo-base+.0001)/step)
      while(poly.length>=3&&(j+1)*step+base<hi-.001){
        const [low,high]=clip(poly,(j+1)*step+base)
        if(low.length>=3)push(low,j)
        poly=high
        j++
      }
      if(poly.length>=3)push(poly,j)
    }
  }
  if(border.length>2)cap(stump,border,top,random)
  return {stump,fragments:[...parts.values()]}
}
function emergency(w,s){
  const b=new Batch('应急磁浮轨')
  for(const sign of [-1,1]){
    const u=sign*LANE
    for(const j of [-1,1]){
      const x=u+j*1.766
      ribbon(b,w.route,s.from,s.to,52,[[x-.149,-.19],[x-.105,.05],[x+.163,.05],[x+.141,-.17]],0x73fdff,TRIM,.51)
    }
    for(let i=0;i<54;i++){
      const d=lerp(s.from,s.to,(i+.5)/54)
      b.beam(w.route.at(d,u-1.74,-.13),w.route.at(d,u+1.74,-.13),.381,.119,i%5===0?0xffbd46:0x0795a9,TRIM)
    }
  }
  return b.bake(w.scene,w.mat,0)
}
function rubble(w,s,random){
  const g=new Batch(s.name+' · 遗迹')
  const radius=clamp(min(s.bounds.max.x-s.bounds.min.x,s.bounds.max.z-s.bounds.min.z)*.356,4.227,36)
  const {x,z}=s.center,y=s.base+.039
  g.drum(x,y,z,radius*1.16,.239,0x514a46,ROOF,15,radius,.778)
  const hues=[0x454548,0x55504e,0x746d60,0x99927f,0x214258,0x4d6972]
  for(let j=0;j<42;j++){
    const t=random()*TAU,r=radius*Math.sqrt(random()),p=V(x+r*cos(t),y+.156,z+r*sin(t))
    const v=p.clone().add(V(random(-.21,.21)*radius,random(.233,3.884),random(-.21,.21)*radius))
    g.beam(p,v,random(.218,3.543),random(.283,2.949),random.pick(hues),j%4?0:METAL)
    if(j%5===0)g.line(p.clone().lerp(v,.49),v.clone().add(V(.627,1.23,.116)),.075,jet,METAL,4)
  }
  return g.bake(w.scene,w.mat,0)
}
export function seaAt(p){
  const x=abs(p.x),z=abs(p.z)
  return min(x,z)<79||(x<624&&z<624&&hypot(624-x,624-z)>538)
}
// Rigid pieces use original geometry about a local centre of mass. Project the
// oriented box onto the ground normal at every sub-step to find the contact.
// At the first high-energy contact, a heavy section sheds a cloud of fragments.
export class Fractures{
  constructor(w,effects){
    this.w=w
    this.fx=effects
    this.active=[]
    this.impactCount=0
    this.crumbles=0
    this.totalBodies=0
    this.wallContacts=this.deckContacts=0
    this.lastHit=null
  }
  hit(target,point,dir){
    const s=target
    if(!s||s.gone)return false
    const random=rng((s.id+3164)*1987+s.hits*331)
    const tall=s.kind==='building'&&!s.landmark&&s.height>54&&!s.hits
    const keep=tall?min(s.height*.639,(point.y-s.base)*.858-6):0
    let top=s.base+(keep>12?keep:0)
    const {stump,fragments}=divide(s,top,random)
    if(!stump.n)top=s.base
    this.w.structures.detach(s,top)
    if(!s.gone)s.stump=stump.bake(this.w.scene,this.w.mat)
    s.hits++
    this.impactCount++
    if(s.gone)this.crumbles++
    this.lastHit={id:s.id,name:s.name,top,pieces:fragments.length,kind:s.kind,gone:s.gone}
    if(s.kind==='rail')s.bypass=emergency(this.w,s)
    if(s.gone&&s.kind==='building')s.rubble=rubble(this.w,s,random)
    for(const g of fragments)this.release(g,s,point,dir,random)
    return true
  }
  release(batch,s,hit,dir,random){
    if(batch.i<3)return
    const geo=batch.geometry()
    geo.computeBoundingBox()
    const pivot=geo.boundingBox.getCenter(V())
    const half=geo.boundingBox.getSize(V()).multiplyScalar(.5)
    // Vertices are interleaved. Translate in place once before the first draw.
    const data=geo.attributes.position.data.array
    for(let j=0;j<data.length;j+=10){
      data[j]-=pivot.x
      data[j+1]-=pivot.y
      data[j+2]-=pivot.z
    }
    geo.boundingSphere.center.sub(pivot)
    geo.boundingBox.translate(pivot.clone().negate())
    const m=new T.Mesh(geo,this.w.mat)
    m.name=batch.name
    m.position.copy(pivot)
    m.layers.set(4);m.layers.enable(5)
    const impulse=pivot.clone().sub(hit)
    const distance=impulse.length()
    const strength=1/(1+distance*.047)
    const spreading=pivot.clone().sub(s.center)
    spreading.y=0
    if(spreading.length()<.2)spreading.set(random(-1,1),0,random(-1,1))
    const velocity=spreading.normalize().multiplyScalar(random(3.2,9.96))
    velocity.addScaledVector(impulse.normalize(),strength*22)
    velocity.addScaledVector(dir,random(2.3,7.19))
    velocity.y+=random(1.56,4.79)*(.48+strength*1.9)
    const omega=V(random(-.75,.75),random(-.48,.48),random(-.75,.75))
    omega.add(V(-velocity.z,0,velocity.x).multiplyScalar(.057))
    const speed=clamp(omega.length(),.236,1.319)
    this.active.push({m,half,s,velocity,axis:omega.normalize(),spin:speed,
      age:0,wait:min(.746,distance*.0046),bounces:0,life:random(10.2,14.7),strength})
    this.w.scene.add(m)
    this.totalBodies++
    if(this.active.length>159)this.free(0)
  }
  free(i){
    const {m}=this.active[i]
    this.w.scene.remove(m)
    m.geometry.dispose()
    this.active.splice(i,1)
  }
  update(dt){
    if(!dt)return
    // Time is accelerated locally to keep a 300 m collapse readable at play speed.
    const n=Math.ceil(dt*1.45/.02)
    for(let i=0;i<n;i++)this.advance(dt*1.45/n)
  }
  // Contact with adjacent buildings, station roofs and elevated roadways.
  // Use the rotated vertical extent for deck landings and a compact core
  // for side impacts, so an open curtain wall doesn't snag on distant cables.
  neighborhood(body,dt,reach,floor){
    const {m,velocity,s,half}=body,p=m.position
    const local=this.w.walls.near(p)
    if(!local)return floor
    const width=clamp(min(half.x,half.z)*.34,.16,5.56)
    const low=p.y-reach,prevLow=low-dt*velocity.y
    const radius=width+hypot(velocity.x,velocity.z)*dt+.02
    for(const o of local){
      if(o.disabled||o.structure===s||low>o.t||p.y+reach<o.b)continue
      const x=p.x-o.x,z=p.z-o.z
      const u=x*o.c+z*o.s,v=-x*o.s+z*o.c
      if(abs(u)>o.rx+width||abs(v)>o.rz+width)continue
      let nx,nz,push
      if(o.round){
        const d=hypot(x,z)
        if(d>o.rx+width)continue
        push=o.rx+width-d
        nx=x/max(.001,d);nz=z/max(.001,d)
      }else{
        const ax=o.rx+width-abs(u),az=o.rz+width-abs(v)
        push=min(ax,az)
        if(ax<az){nx=u>0?o.c:-o.c;nz=u>0?o.s:-o.s}
        else {nx=v>0?-o.s:o.s;nz=v>0?o.c:-o.c}
      }
      if(prevLow>=o.t-.388&&velocity.y<0){
        floor=max(floor,o.t)
        continue
      }
      if(push>radius||p.y<o.b||p.y>o.t)continue
      const approach=-nx*velocity.x-nz*velocity.z
      if(approach<.31)continue
      p.x+=(push+.018)*nx;p.z+=(push+.018)*nz
      velocity.x+=approach*nx*1.36;velocity.z+=approach*nz*1.36
      body.spin*=-.689
      this.wallContacts++
      if(approach>5.1&&!(body.touch>body.age)){
        body.touch=body.age+.24
        this.fx?.impact(p,false,min(8,reach))
        this.contact?.(p,approach,reach,false)
      }
    }
    return floor
  }
  advance(dt){
    for(let i=this.active.length-1;i>=0;i--){
      const body=this.active[i],{m,half,s,velocity}=body,p=m.position
      body.age+=dt
      if(body.age<body.wait)continue
      if(body.age>body.life||p.y<-71){this.free(i);continue}
      if(body.sunk){
        p.y-=dt*6.28
        m.quaternion.premultiply(spin.setFromAxisAngle(body.axis,dt*body.spin*.236))
        continue
      }
      if(body.resting)continue
      velocity.y-=9.81*dt
      velocity.multiplyScalar(Math.exp(-dt*.045))
      p.addScaledVector(velocity,dt)
      m.quaternion.premultiply(spin.setFromAxisAngle(body.axis,dt*body.spin))
      // In local body coordinates the support distance is |R^-1 n| dot h.
      n.set(0,1,0).applyQuaternion(spin.copy(m.quaternion).invert())
      const reach=abs(n.x)*half.x+abs(n.y)*half.y+abs(n.z)*half.z
      const floating=s.base>320&&p.y>333&&hypot(p.x,p.z)<304
      let wet=!floating&&seaAt(p)
      let floor=floating?382.25:wet?.18:4.16
      const top=s.limit
      const onStump=!s.gone&&p.x>s.bounds.min.x&&p.x<s.bounds.max.x&&p.z>s.bounds.min.z&&p.z<s.bounds.max.z
      if(onStump&&p.y>top-1)floor=max(top,floor)
      const support=this.neighborhood(body,dt,reach,floor)
      if(support>floor){floor=support;this.deckContacts++}
      wet=wet&&floor<1
      if(p.y-reach>floor||velocity.y>=0)continue
      const landing=p.clone();landing.y=floor+.27
      const speed=-velocity.y
      if(!body.bounces&&speed>6.7&&reach>2.1)this.contact?.(landing,speed,reach,wet)
      if(wet){
        this.fx?.impact(landing,true,min(15,reach))
        body.sunk=true
        body.life=min(body.life,body.age+3.37)
        continue
      }
      if(speed>4.3)this.fx?.impact(landing,false,min(19,reach))
      if(onStump&&body.bounces===0){
        const out=V(p.x-s.center.x,0,p.z-s.center.z).normalize()
        velocity.addScaledVector(out,7.44)
      }
      p.y=floor+reach+.03
      body.bounces++
      if((speed>19||body.bounces>1)&&reach>4.8){
        this.fx?.chip(landing,Math.min(13,reach),10)
        this.free(i)
        continue
      }
      velocity.y=speed*.251
      velocity.x*=.652;velocity.z*=.652;body.spin*=.629
      if(body.bounces>3||speed<1.31)body.resting=true
    }
  }
  reset(){
    while(this.active.length)this.free(this.active.length-1)
    for(const s of [...this.w.structures.changed]){
      for(const name of ['bypass','rubble'])if(s[name]){
        this.w.scene.remove(s[name])
        s[name].geometry.dispose()
        s[name]=null
      }
      this.w.structures.restore(s)
    }
    this.wallContacts=this.deckContacts=this.impactCount=this.crumbles=this.totalBodies=0
    this.lastHit=null
    this.w.flora.dirty=true
  }
}
