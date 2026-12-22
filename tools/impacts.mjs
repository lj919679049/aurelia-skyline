// Synthetic obstacle sweeps use real city geometry and the game projectile
// integration path. Intentionally place the requested aim point behind the
// obstacle to test the collision along the way, independent of aim assistance.
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {Pilot} from '../src/pilot.js'
import {FlightSystems} from '../src/actions.js'
import {V} from '../src/math.js'
import assert from 'node:assert/strict'

const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const p=new Pilot(w)
const f=p.systems=new FlightSystems(p)
const reg=w.structures
const report={protectedGroups:0,protectedTriangles:0,scenarios:[],sweeps:0,regularAim:0}
const dynamic=new Map()
for(const body of reg.list)for(const piece of body.parts){
  const mesh=piece.mesh
  if(!dynamic.has(mesh))dynamic.set(mesh,[])
  dynamic.get(mesh).push(piece)
}
for(const item of reg.surfaces){
  if(!item.fixed)continue
  report.protectedGroups++
  for(const {mesh,start,end} of item.parts){
    assert(end>start&&start%3===0&&end%3===0&&end<=mesh.geometry.index.count)
    for(const q of dynamic.get(mesh)||[])assert(q.end<=start||end<=q.start)
    report.protectedTriangles+=(end-start)/3
  }
}
let contact
const baseImpact=f.impact.bind(f),baseSight=f.sight.bind(f)
f.impact=q=>{
  contact=q.hit
  baseImpact(q)
}
function run(rate){
  contact=null
  const shot=f.active[0]
  for(let i=0;i<rate*5&&f.active.length;i++)f.advanceShots(1/rate)
  assert(contact&&!f.active.length)
  return shot.target.clone()
}
function test(label,origin,beyond,expected,fixed){
  for(const rate of [12,24,30,60,120]){
    f.reset()
    const pos=p.ship.root
    pos.quaternion.identity()
    pos.position.copy(origin).sub(V(4.416,-.019,-1.33))
    f.sight=()=>({point:beyond.clone(),distance:beyond.distanceTo(origin),body:null})
    assert(f.fire(true,true))
    const at=run(rate)
    const actual=contact.fixed||contact.body?.name
    assert.equal(actual,expected,label+' '+actual+' at '+at.toArray())
    assert.equal(w.structures.changed.size,fixed?0:1)
    assert(at.distanceTo(origin)<beyond.distanceTo(origin)-1)
    if(rate===30)report.scenarios.push({label,first:actual,contact:at.toArray().map(x=>+x.toFixed(2)),fixed})
    report.sweeps++
  }
  f.sight=baseSight
  f.reset()
}
for(const stop of w.route.stops){
  test(stop.label+'上方',w.route.at(stop.d+6,3.2,66),w.route.at(stop.d+6,3.2,-29),stop.label+'站',true)
}
for(const [side,z] of [[-1,1549],[1,1015],[1,-964],[-1,-1835]]){
  test('水岸 '+z,V(75*side,63,z+13),V(75*side,-18,z+13),'候船廊',true)
}
test('悬岛底部',V(15,175,25),V(15,584,25),'天空之城基座',true)
test('斜穿高层',V(0,151,1505),V(-324,121,1187),'曜金中心',false)
test('俯冲跨河桥',V(22,171,1230.8),V(22,-20,1230.8),'白浪桥',false)
const support=reg.list.find(s=>s.kind==='pier'&&s.center.z>1350&&Math.abs(s.center.x)<131)
if(support){
  const o=support.shells.find(item=>item.round)
  const from=V(o.x,22,o.z+39),to=V(o.x,22,o.z-48)
  test('横穿桥墩',from,to,'高架桥墩',false)
}
// Also verify the real default camera, wing offsets and target selection.
for(const aspect of [.365,.462,.75,1.33,1.78,2.17]){
  r.camera.aspect=aspect
  for(const rate of [12,24,30,60]){
    p.place(0)
    p.update(0)
    for(let side=0;side<2;side++){
      f.reset()
      f.fired=side
      assert(f.fire())
      run(rate)
      assert.equal(contact.body?.name,'白浪桥')
      report.regularAim++
    }
  }
}
f.reset()
assert.equal(reg.changed.size,0)
console.log(JSON.stringify(report,null,2))
