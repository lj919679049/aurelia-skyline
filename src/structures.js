// A single static draw call may contain several towers. Remember the original
// ranges during modelling so they can later be detached independently, including
// both levels of detail, their collision volumes and balcony vegetation.
import * as T from '../lib/three.module.js'
import {V} from './math.js'

const a=V(),b=V(),c=V(),point=V()
export class Structures{
  constructor(world){
    this.w=world
    this.list=[]
    this.surfaces=[]
    this.active=null
    this.changed=new Set()
    this.blockedRoads=new Set()
    this.ray=new T.Ray()
    this.pending=[]
  }
  begin(batches,name,info={}){
    if(this.active)return null
    const {scene,flora,walls}=this.w
    const s={name,id:this.list.length,parts:[],extra:[],plants:[],bounds:new T.Box3(),kind:'building',
      gone:false,hits:0,limit:Infinity,base:4.25,...info}
    this.active=s
    flora.owner=s
    return {s,batches:Array.from(new Set(batches),v=>[v,v.i,v.n]),at:scene.children.length,start:walls.items.length}
  }
  end(token){
    if(!token)return
    const {s,batches,at,start}=token
    const {scene,flora,walls}=this.w
    this.active=flora.owner=null
    for(const [batch,from,vertex] of batches){
      if(batch.i<=from)continue
      const part={start:from,end:batch.i,mesh:null,original:null}
      s.parts.push(part)
      ;(batch.ranges??=[]).push(part)
      const f=batch.f
      for(let i=vertex;i<batch.n;i++)s.bounds.expandByPoint(point.fromArray(f,i*10))
    }
    s.extra=scene.children.slice(at)
    if(!s.parts.length)return
    s.shells=walls.items.slice(start)
    for(const o of s.shells){
      o.structure=s
      o.originalTop=o.t
    }
    s.center=s.bounds.getCenter(V())
    s.height=s.bounds.max.y-s.base
    s.bounds.expandByScalar(.06)
    this.list.push(s)
    this.surfaces.push(s)
  }
  // Preserve open sight lines between platform ribs and through apertures
  // in the flying island. Group only the triangles that remain permanently
  // in a batch, never a registered tower that may already have fallen.
  solid(name,batch,mesh){
    if(!mesh)return
    const parts=batch.ranges||[]
    const g=mesh.geometry,index=g.index.array,vertices=g.attributes.position.data.array
    const add=(first,last)=>{
      for(let start=first;start<last;start+=1536){
        const end=Math.min(start+1536,last)
        const bounds=new T.Box3()
        for(let i=start;i<end;i++)bounds.expandByPoint(a.fromArray(vertices,index[i]*10))
        bounds.expandByScalar(.018)
        this.surfaces.push({name,fixed:true,bounds,parts:[{mesh,start,end}]})
      }
    }
    let start=0
    for(const part of parts){
      add(start,part.start)
      start=part.end
    }
    add(start,index.length)
  }
  // The broad phase uses world-space boxes. The narrow phase tests the actual
  // visible triangle, including the gaps between the cables of a bridge.
  trace(origin,direction,range=1900){
    const ray=this.ray.set(origin,direction),q=this.pending
    q.length=0
    for(const s of this.surfaces){
      if(s.gone||!ray.intersectBox(s.bounds,a))continue
      const d=s.bounds.containsPoint(origin)?0:a.distanceTo(origin)
      if(d>range)continue
      s.depth=d
      q.push(s)
    }
    q.sort((x,y)=>x.depth-y.depth)
    let best=range,result=null
    for(const s of q){
      if(s.depth>best)break
      const mats=s.stump?[{mesh:s.stump,start:0,end:s.stump.geometry.index.count}]:s.parts
      for(const {mesh,start,end} of mats){
        if(!mesh)continue
        const g=mesh.geometry,t=g.index.array,f=g.attributes.position.data.array
        for(let i=start;i<end;i+=3){
          a.fromArray(f,10*t[i])
          b.fromArray(f,10*t[i+1])
          c.fromArray(f,10*t[i+2])
          if(!ray.intersectTriangle(a,b,c,false,point))continue
          const d=point.distanceTo(origin)
          if(d>.04&&d<best){
            best=d
            result={body:s.fixed?null:s,fixed:s.fixed?s.name:null,point:point.clone(),distance:d}
          }
        }
      }
    }
    return result
  }
  detach(s,top){
    this.changed.add(s)
    if(s.stump){
      this.w.scene.remove(s.stump)
      s.stump.geometry.dispose()
      s.stump=null
    }
    for(const part of s.parts){
      if(part.original)continue
      const {mesh,start,end}=part,idx=mesh.geometry.index
      part.original=idx.array.slice(start,end)
      idx.array.fill(0,start,end)
      idx.addUpdateRange(start,end-start)
      idx.needsUpdate=true
    }
    for(const obj of s.extra)obj.visible=false
    this.limit(s,top)
    if(s.roadKey)this.blockedRoads.add(s.roadKey)
    this.refresh()
  }
  limit(s,top){
    s.limit=top
    s.gone=top<=s.base+.01
    for(const o of s.shells){
      o.disabled=s.gone||o.b>=top
      o.t=Math.min(top,o.originalTop)
    }
    for(const plant of s.plants)plant.visible=!s.gone&&plant.matrix.elements[13]<=top+.02
    this.w.flora.dirty=true
  }
  restore(s){
    if(!this.changed.has(s))return
    if(s.stump){
      this.w.scene.remove(s.stump)
      s.stump.geometry.dispose()
      s.stump=null
    }
    for(const part of s.parts){
      const {mesh,original,start,end}=part
      if(!original)continue
      const idx=mesh.geometry.index
      idx.array.set(original,start)
      idx.addUpdateRange(start,end-start)
      idx.needsUpdate=true
      part.original=null
    }
    s.hits=0
    this.limit(s,Infinity)
    for(const obj of s.extra)obj.visible=true
    if(s.roadKey)this.blockedRoads.delete(s.roadKey)
    this.changed.delete(s)
    this.refresh()
  }
  refresh(){
    this.w.r.force=true
    this.w.r.bakedSun=null
  }
}

