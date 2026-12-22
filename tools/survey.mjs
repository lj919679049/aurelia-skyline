import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {CityTour} from '../src/tour.js'
import {Pilot,SPOTS} from '../src/pilot.js'
import {V,TAU,PI,lerp,hypot,rad} from '../src/math.js'
import assert from 'node:assert/strict'
const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const {route,walls,rail}=w,p=new Pilot(w)
const report={length:+route.length.toFixed(3),seconds:+rail.period.toFixed(3),stops:route.stops.map(a=>a.label),clearance:[],viewClearance:{},flightChecks:[]}
for(const lane of [-3.7,3.7]){
  for(let d=0;d<route.length;d+=2){
    const pt=route.at(d,lane,2.65)
    if(walls.inside(pt,2.5,'rail'))report.clearance.push({lane,d,p:[...pt]})
  }
}
p.switch('rail')
for(const aspect of [1.78,.462,2.17]){
  r.camera.aspect=aspect
  const errors=report.viewClearance[aspect]=[]
  for(const view of [0,1,2,3,4]){
    p.changeView(view)
    for(let d=0;d<route.length;d+=3){
      rail.hero.d=d
      p.camera(0)
      const eye=r.camera.position.clone()
      const forward=r.camera.getWorldDirection(V())
      const sample=view===0?20:view===1?35:view===2?33:view===4?7:40
      for(let i=0;i<sample;i+=2.5){
        const pt=eye.clone().addScaledVector(forward,i)
        if(walls.inside(pt,.7,'rail')){
          errors.push({d,view,i,p:[...pt].map(Math.round)})
          break
        }
      }
    }
  }
}
p.switch('air')
for(let i=0;i<SPOTS.length;i++){
  p.place(i)
  p.camera(0)
  let hit=walls.inside(p.p,2.76)
  let drift=p.p.distanceTo(V(...SPOTS[i].p))
  let camHit=walls.inside(r.camera.position,.61)
  report.flightChecks.push({spot:SPOTS[i].name,hit,drift,camHit})
}
p.place(0)
const t0=rail.timeAt(241)
let previous=rail.positionAt(t0),laps=0,metres=0
const stations=new Set()
for(let i=1;i<=Math.ceil(rail.period*60);i++){
  const d=rail.positionAt(t0+i/60)
  if(d<previous)laps++
  const delta=d-previous+(d<previous?route.length:0)
  assert(delta>.53&&delta<1.35,delta.toString())
  metres+=delta
  previous=d
  for(const st of route.stops)if(Math.abs(d-st.d)<3)stations.add(st.id)
}
assert.equal(laps,1)
assert.equal(stations.size,6)
assert(Math.abs(metres-route.length)<1.3)
report.loops={laps,metres,stationCount:stations.size}
const empty={drive:0,lift:0,turn:0,boost:false,stop:false}
// Actually pilot a ship between the twin towers, including the normal
// chase camera. Also skim the shipping channel under the rail viaduct.
const voyages=[
  {name:'星桥双城',spot:11,target:q=>q.z>-879},
  {name:'弦月湾桥下',spot:0,y:27,target:q=>q.z<1282}
]
report.voyages=[]
for(const test of voyages){
  p.place(test.spot)
  if(test.y)p.p.y=test.y
  let blocked=0,camBlocked=0,steps=0
  for(;steps<435&&!test.target(p.p);steps++){
    p.update(1/60,{...empty,drive:1})
    if(walls.inside(p.p,2.9))blocked++
    if(walls.inside(r.camera.position,.45))camBlocked++
  }
  report.voyages.push({name:test.name,steps,blocked,camBlocked,position:[...p.p]})
  if(process.env.STRICT||process.argv.includes('--strict'))assert(test.target(p.p)&&!blocked&&!camBlocked)
}
p.place(0)
for(let j=0;j<4000;j++)p.step(.011,{...empty,drive:1,boost:true})
assert(hypot(p.p.x,p.p.z)<=2050.01)
report.axisTest=[...p.p]
p.place(0)
for(let j=0;j<2599;j++)p.step(.011,{...empty,lift:1,boost:true})
assert(Math.abs(p.p.y-1060)<.001)
report.maxAltitude=p.p.y
// Inspect the lower envelope of the overhead and waterfront shuttle routes every 4.15 m.
const contact=[],minClear=5
let samples=0
for(let id=0;id<w.life.skyRoutes.length;id++){
  const {path}=w.life.skyRoutes[id]
  for(let j=0;j<path.length-1;j++)for(let k=0;k<4;k++){
    const pt=path[j].clone().lerp(path[j+1],k/4)
    pt.y-=3.37
    samples++
    if(walls.inside(pt,minClear))contact.push({id,j,pt:pt.toArray()})
  }
}
report.shuttles={routes:w.life.skyRoutes.length,samples,clearance:minClear,obstructions:contact.length}
if(process.env.STRICT||process.argv.includes('--strict'))assert.equal(contact.length,0)
// All tour shots advance at 30 Hz. Test both returning to the suspended
// timeline and transferring control at every camera change.
r.timeIndex=2
r.time=index=>r.timeIndex=index
report.tours=[]
for(const portrait of [false,true]){
  r.camera.aspect=portrait?.462:1.778
  p.place(12)
  p.changeView(3)
  p.rotate(.211,.31)
  rail.multiplier=2
  p.update(.364,{...empty,drive:1,lift:1})
  const pose=()=>[...p.p,...p.motion,p.yaw,p.clock,p.view,p.orbit.yaw,p.orbit.tilt,rail.t,rail.multiplier,r.timeIndex]
  const before=pose()
  const tour=new CityTour(p,portrait)
  const seconds=tour.shots.reduce((n,q)=>n+q.seconds,0)
  let ticks=0,blocked=0,takeovers=0
  const seen=new Set()
  tour.seek(0)
  do{
    ticks++
    seen.add(tour.index)
    const c=r.camera
    assert([...p.p,...c.position,c.fov].every(Number.isFinite))
    if(walls.inside(c.position,.31,p.airborne?null:'rail'))blocked++
    if(p.airborne&&walls.inside(p.p,2.64))blocked++
  }while(tour.tick(1/30)&&ticks<seconds*30+3)
  tour.close(false)
  assert.equal(seen.size,tour.shots.length)
  assert(Math.abs(ticks-30*seconds)<=1)
  assert.deepEqual(before,pose())
  if(process.env.STRICT||process.argv.includes('--strict'))assert.equal(blocked,0,'Tour occlusion '+blocked)
  for(let i=0;i<tour.shots.length;i++){
    const restore=new CityTour(p,portrait)
    restore.seek(i,restore.shots[i].seconds*.52)
    const mode=p.mode,spot=p.spot,view=p.view
    restore.close(true)
    assert.equal(p.mode,mode)
    assert.equal(p.view,view)
    assert(!p.landscape&&!p.orbit.dragging)
    p.update(1/60,{...empty,drive:1})
    if(p.airborne)assert.equal(walls.inside(p.p,2.61),false,'Invalid takeover '+i+' / '+spot)
    takeovers++
  }
  report.tours.push({portrait,seconds,ticks,shots:seen.size,blocked,restored:true,takeovers})
}
const trip=JSON.parse(JSON.stringify(report))
for(const [key,v] of Object.entries(trip.viewClearance))trip.viewClearance[key]={count:v.length,first:v.slice(0,6)}
trip.clearance={count:report.clearance.length,first:report.clearance.slice(0,6)}
console.log(JSON.stringify(trip,null,2))
if(process.env.STRICT||process.argv.includes('--strict')){
 assert.equal(report.clearance.length,0)
 for(const v of Object.values(report.viewClearance))assert.equal(v.length,0)
 for(const j of report.flightChecks)assert(!(j.hit||j.drift||j.camHit))
}
