// Reproducible simulation checks for the third playable travel mode. These run
// the same world mesh, controllers, collision tests and outgoing rounds as play.
import assert from 'node:assert/strict'
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {Pilot} from '../src/pilot.js'
import {FlightSystems} from '../src/actions.js'
import {Activities} from '../src/activities.js'
import {steer} from './service.mjs'

const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r),p=new Pilot(w)
const s=p.systems=new FlightSystems(p),a=s.activities=new Activities(s)
const report={rig:{},free:[],impact:[],duels:[],legacy:[]}
let dt=1/30
const controls={drive:0,turn:0,lift:0,boost:false,stop:false}
const tick=(input={})=>{p.update(dt,{...controls,...input});s.update(dt)}
const run=(sec,input)=>{for(let j=0;j<Math.round(sec/dt);j++)tick(input)}
const reset=()=>{
  a.cancel()
  p.switch('suit')
  p.place(0);s.reset();p.update(0)
}
const check=()=>{
  assert(p.p.toArray().every(Number.isFinite))
  assert(r.camera.matrixWorld.elements.every(Number.isFinite))
  assert(p.suit.root.matrixWorld.elements.every(Number.isFinite))
  assert(f.energy>=0&&f.energy<=100)
  assert(f.fx.puffs.length<360&&f.fx.rings.length<18)
}
reset()
const f=s.suit,rig=p.suit
let triangles=0,parts=0
rig.root.traverse(m=>{
  if(!m.geometry)return
  parts++
  triangles+=m.geometry.index.count/3
  assert(m.geometry.attributes.position.array.every(Number.isFinite))
})
assert(triangles>20000&&parts>40)
assert.equal(rig.limbs.reduce((n,v)=>n+v.digits.length,0),10)
assert.equal(rig.nozzles.length,6)
report.rig={parts,triangles,thrusters:rig.nozzles.length,views:4}
for(const [fps,aspect] of [[12,.37],[24,.462],[30,1.78],[60,2.17],[90,1]]){
  dt=1/fps;r.camera.aspect=aspect
  reset()
  f.enter();tick()
  assert(f.intro>0&&rig.root.visible&&!w.ship.root.visible)
  run(2.97)
  assert(!f.intro)
  for(const view of [1,2,3,0]){
    p.changeView();tick()
    assert.equal(p.view,view)
    assert.equal(rig.root.visible,view!==2)
    check()
  }
  const opening=f.acquire()
  assert.equal(opening?.body?.name,'白浪桥')
  assert(s.fire());assert(!s.fire())
  assert.equal(f.pending[0].index,1)
  run(.6);assert.equal(s.confirmed,1)
  assert.equal(s.damage.impactCount,0)
  assert(s.fire());assert.equal(f.pending[0].index,0)
  run(.64)
  assert.equal(s.damage.impactCount,1)
  assert.equal(s.damage.lastHit.name,'白浪桥')
  reset()
  assert(f.use('beam'))
  assert(!f.use('beam'))
  run(.39);assert(!f.beam.firing)
  run(.4);assert(f.beam.firing)
  const tapDuration=f.beam.duration
  run(1.67)
  assert(s.damage.impactCount>0&&!f.beam)
  reset()
  assert(f.use('beam',true))
  run(1.2);assert(!f.beam.firing)
  run(.48);assert(f.beam.firing)
  assert(f.beam.duration>tapDuration+.65)
  const heldDuration=f.beam.duration
  reset()
  assert(f.use('swarm'))
  assert.equal(f.pending.length,6)
  assert.equal(new Set(f.locks.map(q=>q.body)).size,6)
  run(.48)
  assert(s.active.length>0&&f.launching>.5)
  run(3.3)
  const salvo=s.damage.impactCount
  assert(!s.active.length&&salvo>=3&&!f.locks.length)
  reset()
  assert(f.use('guard'));assert(!f.use('guard'))
  assert.equal(f.energy,82)
  tick();assert(f.fx.dome.visible)
  run(4.06);assert(!f.fx.dome.visible&&!f.guardTime&&f.cool.guard>0)
  run(3.11);assert.equal(f.energy,100)
  assert(f.use('guard'))
  reset()
  run(1.1,{boost:true})
  const top=p.speed
  assert(top>137&&f.rush>.9)
  run(1,{stop:true});assert(p.speed<1)
  reset();run(3.4,{lift:-1})
  const water=p.p.y
  assert(water>=1.66&&water<1.67)
  run(.64,{lift:1});assert(p.p.y>20)
  reset()
  p.p.set(112,26,1532);p.update(0)
  run(1.89,{lift:-1})
  assert(f.ground>.9&&!rig.limbs[1].bootJet.visible,'walking surface')
  const grounded=p.p.y
  run(.82,{drive:1});assert(p.p.z<1530&&p.speed<6.36)
  run(.86,{boost:true});assert(p.p.y>grounded+.3)
  check()
  report.free.push({fps,aspect,tapDuration,heldDuration,salvo,metresPerSecond:+top.toFixed(1),water,grounded})
}
for(const [label,x,y,z,yaw,lift,name] of [
  ['dive',22,171,1230.8,0,-1,'白浪桥'],
  ['dash',0,151,1505,-.798,0,'曜金中心'],
  ['protected',15,175,25,0,1,null]
]){
  for(const fps of [12,30,60]){
    dt=1/fps
    for(const shield of [false,true]){
      reset()
      p.p.set(x,y,z);p.yaw=p.camDir=yaw;p.update(0)
      if(shield)assert(f.use('guard'))
      run(2.69,{lift,boost:true})
      const strike=shield&&name
      assert.equal(f.rams,strike?1:0,label+' '+fps+' shield='+shield)
      assert.equal(w.structures.changed.size,strike?1:0)
      if(strike)assert.equal(s.damage.lastHit.name,name)
      check()
      report.impact.push({fps,label,shield,hits:f.rams})
    }
  }
}
reset()
const sceneCount=r.scene.children.length
for(const [fps,aspect] of [[12,.37],[24,.462],[30,1.78],[60,2.17],[90,1]]){
  dt=1/fps;r.camera.aspect=aspect
  p.switch(fps===24?'rail':'air');a.start('arena')
  assert.equal(p.mode,'suit')
  assert.equal(a.arena.health,100)
  run(4)
  assert(a.standby&&a.elapsed===0&&a.arena.bolts.length===0)
  s.fire()
  run(3.61)
  assert(a.arena.health<100)
  run(17)
  assert(a.results&&a.results.value===0&&!a.results.record&&!a.results.unlock)
  a.cancel()
  a.start('arena')
  const k=a.arena
  let protectedHits=0,maxX=0,maxY=0
  for(let i=0;i<fps*79&&!a.results;i++){
    tick(steer(a));check()
    for(const d of a.drones){
      if(!d.alive)continue
      const pt=d.mesh.position.clone().project(r.camera)
      assert(pt.z>0&&pt.z<1)
      maxX=Math.max(maxX,Math.abs(pt.x));maxY=Math.max(maxY,Math.abs(pt.y))
      if(d.warded){
        assert.equal(d.hp,d.total)
        if(!protectedHits++)assert.equal(a.strikeDrone(d,'beam'),false)
      }
    }
  }
  assert(protectedHits>0)
  assert(a.results?.value>0&&k.kills===10&&a.count===3)
  assert.equal(a.results.value,400+k.health)
  assert(k.returns>0&&k.evaded>0)
  assert(maxX<1&&maxY<1)
  assert(a.canPaint(7));a.paint(7);assert.equal(a.palette,7)
  report.duels.push({fps,aspect,seconds:+a.elapsed.toFixed(2),health:k.health,evaded:k.evaded,reflections:k.returns,
    kills:k.kills,points:a.points,rank:a.results.rank,maxX:+maxX.toFixed(3),maxY:+maxY.toFixed(3)})
  a.paint(0);a.cancel()
  assert(!a.arena&&r.scene.children.length===sceneCount&&!s.active.length&&!f.fx.dome.visible)
}
dt=1/30
r.camera.aspect=1.78
for(const job of ['intercept','clear','convoy','race','carry']){
  reset();a.start(job)
  assert(p.armored)
  for(let i=0;i<3500&&!a.results;i++){
    if(['intercept','clear','convoy'].includes(job)){
      if(!a.standby&&a.convoy&&a.drones.some(d=>d.alive&&d.eta<1.1))f.use('guard')
      if(!f.cool.swarm&&f.energy>44)f.use('swarm')
      if(job==='clear'&&f.energy>=41&&!f.cool.beam&&!f.lockClock)f.use('beam',true)
      s.fire()
      tick()
    }else tick(steer(a))
  }
  assert(a.results?.value>0,'Unfinished '+job+' '+a.count+'/'+a.job.total)
  report.legacy.push({id:job,rank:a.results.rank,value:a.results.value})
}
reset()
for(let i=0;i<50;i++){
  f.use('swarm');f.use('guard')
  run(.4)
  p.switch(i%2?'rail':'air')
  assert(!rig.root.visible&&!s.active.length&&!f.fx.dome.visible&&!f.pending.length&&!f.fx.tracks.size)
  assert.equal(s.ammo,s.capacity)
  p.switch('suit')
  assert.equal(p.suit,rig)
  assert.equal(f.energy,100)
  assert.equal(r.scene.children.length,sceneCount)
}
report.switches=100
console.log(JSON.stringify(report,null,2))
