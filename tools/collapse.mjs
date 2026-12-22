// Exercise every structure, every altered index interval, a second hit on the
// break face, rigid motion, partial road closure, and the recovery path.
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {V} from '../src/math.js'
import {Pilot} from '../src/pilot.js'
import {FlightSystems} from '../src/actions.js'
import assert from 'node:assert/strict'
const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const p=new Pilot(w),f=p.systems=new FlightSystems(p)
const reg=w.structures,scene=r.scene.children.length,summary={count:reg.list.length,categories:{},wallContacts:0,deckContacts:0,shots:0,double:0,triangles:0,totalBodies:0,blocked:0,bypass:0,plantChecks:0,restore:0}
const snapshots=new Map()
for(const s of reg.list){
  assert(s.parts.length)
  for(const part of s.parts){
    const g=part.mesh.geometry
    if(!snapshots.has(g))snapshots.set(g,Buffer.from(g.index.array.buffer.slice(0)))
    summary.triangles+=(part.end-part.start)/3
  }
  summary.categories[s.kind]=(summary.categories[s.kind]||0)+1
}
const finite=v=>v.toArray().every(Number.isFinite)
function checkBody(m){
  const g=m.geometry
  assert(finite(m.position)&&finite(m.quaternion))
  assert(Number.isFinite(g.boundingSphere.radius))
  const pos=g.attributes.position
  assert(pos.data.array.every(Number.isFinite))
  const idx=g.index.array
  assert(idx.every(v=>v<pos.count))
}
for(const s of reg.list){
  const pos=s.center.clone(),dir=V(.21,-.31,-1).normalize()
  assert(f.damage.hit(s,pos,dir))
  summary.shots++
  assert(reg.changed.has(s))
  if(s.stump){
    checkBody(s.stump)
    assert.equal(s.gone,false)
    assert(s.limit<s.bounds.max.y&&s.limit>s.base)
    for(const o of s.shells)assert(o.disabled||o.t<=s.limit)
    for(const plant of s.plants)assert.equal(plant.visible,plant.matrix.elements[13]<=s.limit+.02)
    pos.y=(s.base+s.limit)/2
    assert(f.damage.hit(s,pos,dir))
    summary.shots++;summary.double++
  }
  assert(!f.damage.hit(s,pos,dir))
  assert(s.gone&&s.hits>=1)
  if(s.bypass){checkBody(s.bypass);summary.bypass++}
  if(s.roadKey){assert(reg.blockedRoads.has(s.roadKey));summary.blocked++}
  for(const m of s.extra)assert(!m.visible)
  for(const o of s.shells)assert(o.disabled)
  for(const plant of s.plants){assert(!plant.visible);summary.plantChecks++}
  for(const {mesh,start,end} of s.parts)assert(mesh.geometry.index.array.subarray(start,end).every(v=>v===0))
  assert(f.damage.active.length>0&&f.damage.active.length<=159)
  summary.totalBodies+=f.damage.totalBodies
  for(const body of f.damage.active)checkBody(body.m)
  f.damage.update(.94)
  for(const body of f.damage.active){assert(finite(body.m.position)&&finite(body.m.quaternion))}
  f.damage.update(11)
  assert.equal(f.damage.active.length,0)
  summary.wallContacts+=f.damage.wallContacts
  summary.deckContacts+=f.damage.deckContacts
  f.damage.reset()
  for(const o of s.shells)assert(!o.disabled&&o.t===o.originalTop)
  for(const plant of s.plants)assert(plant.visible)
  for(const m of s.extra)assert(m.visible)
  for(const {mesh,start,end} of s.parts){
    const g=mesh.geometry,buf=g.index.array
    const from=start*buf.BYTES_PER_ELEMENT,to=end*buf.BYTES_PER_ELEMENT
    assert(snapshots.get(g).subarray(from,to).equals(Buffer.from(buf.buffer,from,to-from)))
    g.index.clearUpdateRanges()
  }
  assert.equal(reg.changed.size,0)
  assert.equal(reg.blockedRoads.size,0)
  assert.equal(r.scene.children.length,scene)
  summary.restore++
}
const selected=reg.list.filter((s,i)=>i%15===0)
for(const s of selected)f.damage.hit(s,s.center.clone(),V(0,0,-1))
assert(reg.changed.size===selected.length)
summary.burst={simultaneous:selected.length,maximumVisible:f.damage.active.length}
assert(f.damage.active.length<=159)
f.reset()
for(const [g,copy] of snapshots)assert(copy.equals(Buffer.from(g.index.array.buffer)))
assert.equal(reg.changed.size,0)
assert.equal(f.damage.active.length,0)
assert.equal(r.scene.children.length,scene)
assert(summary.wallContacts>0&&summary.deckContacts>0)
summary.batchCount=snapshots.size
console.log(JSON.stringify(summary,null,2))
