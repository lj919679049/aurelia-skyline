// Node checks of controls, activity gates, scoring, air traffic and destruction.
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {Pilot} from '../src/pilot.js'
import {V} from '../src/math.js'
import {FlightSystems} from '../src/actions.js'
import {Activities, challenges} from '../src/activities.js'
import {lanes,hullPosition} from '../src/fleet.js'
import {steer} from './service.mjs'
import assert from 'node:assert/strict'
const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const p=new Pilot(w)
const sys=p.systems=new FlightSystems(p)
const a=sys.activities=new Activities(sys)
const dt=1/30
const log={aspects:[],blimps:[],trials:[],debris:{}}
const spill=(...v)=>{if(process.env.DEBUG)console.error(...v)}
for(const aspect of [1.78,1.674,2.164,1.2,1.11,.46,.371,.714]){
  r.camera.aspect=aspect
  for(let j=0;j<16;j++){
    p.clock=j/4;p.update(0)
    const h=sys.sight(.5,.494,true)
    assert.equal(h?.body?.name,'白浪桥')
  }
  log.aspects.push(aspect)
}
for(const [i,sp] of lanes.entries()){
  const [radius,yaw,init,v,k]=sp,err=[]
  for(let j=0;j<720;j++){
    const t=j/720*(2*Math.PI*radius/Math.abs(v)),P=hullPosition(sp,t),u=init+t*v/radius
    const down=P.clone()
    down.y-=29*k
    for(const h of [0,-19*k,19*k]){
      const l=down.clone().add(V(Math.sin(u)*h,0,Math.cos(u)*h))
      if(w.walls.inside(l,6))err.push(l.toArray().map(Math.round))
    }
  }
  assert.equal(err.length,0)
  log.blimps.push({id:i,samples:2160,blocked:err.length})
}
for(const [aspect,auto] of [[1.78,false],[.46,true]]){
  r.camera.aspect=aspect
  p.switch('air')
  for(const job of challenges){
    a.start(job.id)
    let finished=0,blocked=0
    const course=[]
    for(let i=0;i<3500&&!a.results;i++){
      if(auto&&!a.arena&&(a.defending||job.id==='clear')){
        sys.fire()
        if(a.convoy&&a.drones.some(d=>d.alive&&d.eta<1.8))a.convoy.activate()
        p.update(dt)
      }else p.update(dt,steer(a))
      sys.update(dt)
      if(p.airborne&&w.walls.inside(r.camera.position,.36))blocked++
      if(finished!==a.count){
        finished=a.count
        const spot=p.position.clone().round().toArray()
        course.push([+a.elapsed.toFixed(2),...spot])
        spill(job.id,finished,spot)
      }
      if(process.env.DEBUG&&i%300===299)spill('tick',p.p.toArray(),a.count,a.message?.text)
    }
    assert(a.results,'Unfinished '+job.id+' '+a.count+' '+[...p.position])
    assert.equal(blocked,0,'Camera obstruction in '+job.id)
    assert.equal(a.count,job.total)
    assert(a.results.value>0)
    if(a.arena){assert.equal(a.arena.kills,10);assert(a.arena.health>0);assert.equal(a.points,400+a.arena.health)}
    if(a.convoy){assert(a.convoy.shield>0);assert.equal(a.points,a.convoy.kills*25+a.convoy.shield)}
    if(!auto)assert.equal(a.results.rank,'S',job.id)
    const z={id:job.id,aspect,auto,course,rank:a.results.rank,score:a.results.value,shots:sys.fired,confirmed:sys.confirmed}
    spill(z.rank,z.score,z.shots,z.confirmed)
    log.trials.push(z)
    a.cancel()
  }
}
assert.equal(Object.keys(a.records).length,challenges.length)
const paints=w.ship.body.geometry.getAttribute('pigment').array.slice()
for(let i=1;i<=challenges.length;i++){
  assert(a.canPaint(i));a.paint(i)
  assert(!Buffer.from(paints).equals(Buffer.from(w.ship.body.geometry.getAttribute('pigment').array)))
}
a.paint(0)
assert(Buffer.from(paints).equals(Buffer.from(w.ship.body.geometry.getAttribute('pigment').array)))
p.switch('air')
p.place(0)
for(let i=0;i<180;i++)p.step(dt,{turn:0,drive:0,lift:-1})
assert.equal(p.p.y,2.37)
log.minimumAltitude=p.p.y
a.start('race')
for(let i=0;i<600&&!a.message?.text.includes('错过');i++){
  p.update(dt,{drive:1,lift:1,turn:0});sys.update(dt)
}
assert(a.message?.text.includes('错过'))
log.gateRecovery=a.message.text
a.cancel()
sys.reset()
console.log(JSON.stringify(log,null,2))
