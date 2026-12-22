import {V,min,max,cos,sin,clamp,hypot,abs} from './math.js'
// Conservative horizontal sections of buildings, suspended decks and transit
// corridors share one broad phase. Two passes resolve glancing corner contacts.
export class Barriers {
  constructor(){this.cells=new Map();this.items=[]}
  insert(x,z,b,t,rx,rz,a,round){
    const o={region:this.region,x,z,b,t,rx,rz,c:cos(a),s:sin(a),round}
    this.items.push(o)
    const r=hypot(rx,rz)+12
    for(let i=Math.floor((x-r)/96);i<=Math.floor((x+r)/96);i++){
      for(let j=Math.floor((z-r)/96);j<=Math.floor((z+r)/96);j++){
        const id=i*1024+j
        if(!this.cells.has(id))this.cells.set(id,[])
        this.cells.get(id).push(o)
      }
    }
  }
  disc(x,z,b,t,r){this.insert(x,z,b,t,r,r,0,true)}
  box(x,z,b,t,rx,rz,a=0){this.insert(x,z,b,t,rx,rz,a,false)}
  near(p){
    const key=Math.floor(p.x/96)*1024+Math.floor(p.z/96)
    return this.cells.get(key)
  }
  inside(p,r=.5,skip=null){
    const c=this.near(p)
    if(!c)return false
    for(const o of c){
      if(o.disabled||skip===o.region||p.y<o.b-r||p.y>o.t+r)continue
      const x=p.x-o.x,z=p.z-o.z
      if(o.round?x*x+z*z<(o.rx+r)**2:abs(o.c*x+o.s*z)<o.rx+r&&abs(-o.s*x+o.c*z)<o.rz+r)return true
    }
    return false
  }
  overhead(p,r=0){
    const items=this.near(p)
    let h=0
    if(items)for(const o of items){
      if(o.disabled)continue
      const x=p.x-o.x,z=p.z-o.z
      if(o.round?x*x+z*z<(o.rx+r)**2:abs(o.c*x+o.s*z)<o.rx+r&&abs(-o.s*x+o.c*z)<o.rz+r)h=max(h,o.t)
    }
    return h
  }
  resolve(p,r=5.8,ry=3.15){
    let touched=0
    for(let pass=0;pass<3;pass++){
      const c=this.near(p)
      if(!c)break
      let hit=false
      for(const o of c){
        if(o.disabled||p.y<=o.b-ry||p.y>=o.t+ry)continue
        const x=p.x-o.x,z=p.z-o.z
        const u=x*o.c+z*o.s,v=-x*o.s+z*o.c
        let nx,nz,push
        if(o.round){
          const d=hypot(x,z)
          push=o.rx+r-d
          if(push<=0)continue
          nx=d>0?x/d:1
          nz=d>0?z/d:0
        }else{
          const w=o.rx+r-abs(u),h=o.rz+r-abs(v)
          if(w<=0||h<=0)continue
          push=min(w,h)
          if(w<h){nx=(u>0?1:-1)*o.c;nz=(u>0?1:-1)*o.s}
          else{nx=(v>0?-1:1)*o.s;nz=(v>0?1:-1)*o.c}
        }
        hit=true
        const top=o.t+ry-p.y,base=p.y-o.b+ry
        if(top<=push&&top<=base){
          p.y+=top+.002
          touched|=2
        }else if(base<push){
          p.y-=base+.002
          touched|=2
        }else{
          p.x+=nx*(push+.002);p.z+=nz*(push+.002)
          touched|=1
        }
      }
      if(!hit)break
    }
    return touched
  }
  // Short line of sight for the chase camera. Return the first occlusion.
  ray(origin,dir,length,r=.4){
    const p=origin.clone()
    for(let d=.9;d<length;d+=1.3){
      p.copy(origin).addScaledVector(dir,d)
      if(p.y<1.15||this.inside(p,r))return max(.5,d-.84)
    }
    return length
  }
}
