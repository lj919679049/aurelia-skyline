// Keep incoming craft outside the liner's volume and within a useful range of
// screen space. Then exercise the mission as a whole, including its loss path.
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {FlightSystems} from '../src/actions.js'
import {Pilot} from '../src/pilot.js'
import {Activities} from '../src/activities.js'
import {steer} from './service.mjs'
import assert from 'node:assert/strict'
const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const p=new Pilot(w),sys=p.systems=new FlightSystems(p),a=sys.activities=new Activities(sys)
const n=r.scene.children.length,dt=1/24
const report={layout:[],samples:0,initialLocks:0,paths:[]}
const extent=new T.Vector3(23,20,64)
for(const ratio of [.35,.37,.462,.56,.79,1,1.12,1.46,1.78,2.17]){
  r.camera.aspect=ratio
  let clipped=0,maxx=0,maxy=0,blocked=0,samples=0
  a.start('convoy')
  for(let i=0;i<189;i++){
    p.clock=i*.9595
    p.update(0)
    a.update(dt)
    assert(sys.sight(.5,.494,true)?.drone,'Initial target at '+p.clock+' / '+ratio)
    report.initialLocks++
  }
  a.cancel()
  for(const offset of [0,14.42,72.2]){
    p.clock=offset
    a.start('convoy')
    for(let i=0;i<5;i++){
      if(i)a.convoy.startWave()
      for(let k=0;k<180;k++){
        a.elapsed+=dt
        p.update(dt)
        a.convoy.update(dt)
        const hull=a.convoy.hull
        for(const d of a.drones){
          if(!d.alive)continue
          samples++
          const ndc=d.mesh.position.clone().project(r.camera)
          maxx=Math.max(maxx,Math.abs(ndc.x))
          maxy=Math.max(maxy,Math.abs(ndc.y))
          if(Math.abs(ndc.x)>.955||Math.abs(ndc.y)>.77||ndc.z<0||ndc.z>1)clipped++
          const c=r.camera.position
          const z=point=>point.clone().sub(hull.position).applyQuaternion(hull.quaternion.clone().invert()).divide(extent)
          const origin=z(c),aim=z(d.mesh.position)
          const delta=aim.clone().sub(origin)
          const along=Math.min(1,Math.max(0,-delta.dot(origin)/delta.dot(delta)))
          if(origin.addScaledVector(delta,along).length()<=1)blocked++
        }
        if(!a.drones.some(d=>d.alive))break
      }
      a.convoy.shield=100
      a.results=null
    }
    a.cancel()
  }
  report.layout.push({ratio,samples,clipped,blocked,maxX:+maxx.toFixed(3),maxY:+maxy.toFixed(3)})
  report.samples+=samples
  assert.equal(blocked+clipped,0)
}
for(const mode of ['abandon','precision','auto','pulse']){
  for(const [ratio,fps] of [[1.78,60],[.46,24],[2.17,30],[.37,18],[1.12,42]]){
    r.camera.aspect=ratio
    a.start('convoy')
    const oldBest=a.records.convoy
    assert(p.escorting)
    const c=a.convoy
    for(let i=0;i<fps;i++){
      p.update(1/fps,{turn:1,drive:0,lift:0})
      sys.update(1/fps)
    }
    assert.equal(a.elapsed,0)
    assert(c.shield===100&&c.cool===0&&a.wave===1&&a.standby)
    assert(!c.activate())
    for(let i=0;i<fps*57&&!a.results;i++){
      if(mode==='precision')p.update(1/fps,steer(a))
      else{
        if(i===0||mode!=='abandon')sys.fire()
        if(mode==='pulse'&&a.drones.some(d=>d.alive&&d.eta<1.8)){
          if(c.activate())assert(!c.activate())
        }
        p.update(1/fps)
      }
      sys.update(1/fps)
      assert(p.escorting&&p.p.distanceTo(c.hull.position)<206)
      assert(c.shell.position.distanceTo(c.hull.position)<.001)
      assert(c.shield>=0&&c.shield<=100)
      assert(sys.ammo>=0&&sys.ammo<=6)
    }
    assert(a.results,'Unfinished '+mode+' '+ratio)
    report.paths.push({mode,ratio,fps,score:a.points,health:c.shield,removed:c.kills,pulses:c.pulses,elapsed:+a.elapsed.toFixed(2)})
    if(mode==='abandon'){
      assert(!a.results.unlock&&!a.results.record&&!a.results.value)
      assert.equal(c.shield,0)
      assert.equal(a.records.convoy,oldBest)
    }else if(mode==='precision'){
      assert.equal(a.points,500)
      assert.equal(c.shield,100)
      assert.equal(sys.confirmed,19)
    }else if(mode==='pulse'){
      assert(c.pulses>0)
      assert(a.points>=365)
    }
    a.cancel()
    assert(!a.job&&!a.drones.length&&!a.convoy&&!sys.active.length)
    assert.equal(r.scene.children.length,n)
  }
}
assert.equal(a.records.convoy,500)
console.log(JSON.stringify(report,null,2))
