import {SuitSystems} from './suit.js'
import * as T from '../lib/three.module.js'
import {V,TAU,PI,sin,cos,min,max,clamp,smooth,lerp,forward,rad,hypot} from './math.js'
import {Batch,METAL,TRIM,LED,LIGHT,SKIN,white,pearl,jet,steel,ice} from './mesh.js'
import {Effects} from './effects.js'
import {Fractures,seaAt} from './fracture.js'

function roundModel(){
  const b=new Batch('流萤')
  b.hull([[-2.586,.026,.026],[-1.756,.244,.244],[-1.45,.291,.291],[1.23,.291,.291],[1.67,.375,.375]],pearl,SKIN,10)
  b.hull([[-1.698,.265,.265],[-1.389,.311,.311]],0xff4926,SKIN,10)
  b.hull([[1.191,.32,.32],[1.726,.37,.37],[1.786,.305,.305]],jet,METAL,10)
  for(let i=0;i<4;i++){
    const a=PI*i*.5
    const q=(r,z)=>V(r*cos(a),r*sin(a),z)
    b.face(q(.249,.262),q(.731,1.111),q(.72,1.428),q(.25,1.544),0xd93419,SKIN)
  }
  b.hull([[1.79,.34,.34],[2.48,.529,.529],[5.352,.001,.001]],0xff7824,LIGHT,8,1,1.69)
  b.hull([[1.878,.353,.353],[2.501,.563,.563],[3.892,.092,.092]],0xffeb88,LIGHT,8,1,2.146)
  return b.geometry()
}
const minusZ=V(0,0,-1),screenPos=V(),look=V()
export class FlightSystems{
  constructor(p){
    this.p=p
    this.w=p.w
    this.effects=new Effects(p.w)
    this.damage=new Fractures(p.w,this.effects)
    this.damage.contact=(point,speed,size,wet)=>{
      if(!this.audio?.enabled)return
      const {distance,pan}=this.relative(point)
      this.audio.land(distance,pan,speed,size,wet)
    }
    this.cooldown=0
    this.capacity=this.ammo=6
    this.reload=0
    this.active=[]
    this.aim={x:.5,y:.494,manual:false,age:0}
    this.tracked=null
    this.lockTimer=0
    this.elapsed=0
    this.fired=0
    this.confirmed=0
    this.hitTime=0
    this.wakeDelay=0
    this.geometry=roundModel()
    this.fireHeld=false
    this.repeating=false
    this.notify=()=>{}
  }
  arm(){
    if(!this.suit)this.suit=new SuitSystems(this)
    return this.suit
  }
  pointAt(x,y){
    this.aim={x:clamp(x,.014,.986),y:clamp(y,.023,.968),manual:true,age:0}
    this.lockTimer=0
  }
  center(){
    this.aim={x:.5,y:.494,manual:false,age:0}
    this.lockTimer=0
  }
  reset(){
    this.damage.reset()
    this.clear()
    const p=this.p
    if(this.w.walls.inside(p.p,2.77)){
      p.p.y=min(1060,this.w.walls.overhead(p.p,5.85)+9.44)
      p.stop()
    }
    this.w.walls.resolve(p.p,p.armored?1.506:6.225,p.armored?1.267:3.257)
    this.w.detailAt(p.r.camera.position)
    p.update(0)
    this.notify('城市已重建')
  }
  clear(){
    this.suit?.reset()
    for(const s of this.active)this.w.scene.remove(s.mesh)
    this.active.length=0
    this.ammo=this.capacity
    this.cooldown=this.reload=this.hitTime=0
    this.effects.reset()
    this.fired=0;this.confirmed=0
    this.feedback=null
    this.p.aimTilt=this.p.aimGoal=this.p.aimHold=0
    this.fireHeld=false
    this.tracked=null
    this.center()
  }
  // Aim at a precise part of the rendered structure, even when the camera is
  // orbiting the craft. Assisted shots can also use a nearby visible surface.
  sight(x,y,help=false){
    const c=this.p.r.camera,origin=c.position
    const reach=2040
    const direction=(u,v)=>V(2*u-1,1-2*v,.5).unproject(c).sub(origin).normalize()
    const ray=direction(x,y)
    const first=this.w.structures.trace(origin,ray,reach)
    const drone=this.activities?.selectDrone?.(x,y,help,first?.distance||reach)
    if(drone)return drone
    if(first&&(!help||first.distance<892))return first
    if(help){
      // The waterway has a clear horizon. Prefer a nearby arch or tower when
      // the forward ray would otherwise pass between the two banks.
      const samples=[[0,.167],[-.149,.072],[.149,.072],[0,-.119],[-.199,.008],[.199,.008],[0,.23]]
      let choice=first,value=first?first.distance*.00048:1e6
      const scale=Math.tan(PI/6)/Math.tan(c.fov*rad*.5)
      for(const [u,v] of samples){
        const px=x+u*scale*1.78/c.aspect,py=y+v*scale
        if(px<0||px>1||py<0||py>1)continue
        const q=this.w.structures.trace(origin,direction(px,py),reach)
        if(!q||q.distance<13)continue
        const cost=hypot(u,v)+q.distance*.000224
        if(cost<value){choice=q;value=cost}
        if(value<.241)break
      }
      if(choice)return choice
    }
    if(first)return first
    let distance=ray.y<-.001?min(reach,max(4,origin.y/-ray.y)):reach
    const point=origin.clone().addScaledVector(ray,distance)
    if(point.y<5&&!seaAt(point)){
      distance=max(4,(origin.y-4.146)/-ray.y)
      point.copy(origin).addScaledVector(ray,distance)
    }
    return {point,distance,body:null}
  }
  fire(mouse=false,precise=false){
    const p=this.p
    if(p.armored)return this.arm().fire(precise)
    if(!p.airborne||this.cooldown>0||!this.ammo||this.activities?.results)return false
    p.wasActive=true
    const aim=mouse?this.aim:{x:.5,y:.494}
    const objective=!precise?this.activities?.selectBuilding():null
    if(objective===false)return false
    const hit=objective||this.sight(aim.x,aim.y,!precise)
    if(!precise&&this.activities?.convoy&&!hit.drone)return false
    if(!precise&&this.activities?.id==='intercept'&&!hit.drone&&(this.activities.nextWave>0||this.active.some(s=>s.hit.drone)))return false
    if(!precise&&p.view<2&&(hit.body||hit.drone)){
      const ndc=screenPos.copy(hit.point).project(p.r.camera)
      if(Math.abs(ndc.x)<.47&&ndc.y<-.204){
        p.aimGoal=clamp(p.aimTilt+(-ndc.y-.177)*.514,0,.291)
        p.aimHold=1.629+hit.distance/660
      }
    }
    const turn=this.fired%2?-1:1
    const start=V(turn*4.416,-.019,-1.33).applyQuaternion(p.ship.root.quaternion).add(p.ship.root.position)
    const mesh=new T.Mesh(this.geometry,this.w.mat)
    mesh.name='AX-07 · 流萤'
    mesh.layers.set(4);mesh.layers.enable(5)
    mesh.position.copy(start)
    this.w.scene.add(mesh)
    const target=hit.point.clone()
    const line=target.clone().sub(start)
    const dist=max(.01,line.length())
    const f=line.normalize()
    mesh.quaternion.setFromUnitVectors(minusZ,f)
    const right=V(f.z,0,-f.x).normalize().multiplyScalar(turn)
    this.active.push({start,target,hit,mesh,range:dist,dir:f,age:0,dist:0,side:right,trail:0})
    this.fired++
    this.ammo--
    // Auto-acquisition has a longer cycle in target trials. Direct aim is
    // always available at the standard rate, including touch on a target.
    this.cooldown=!precise&&hit.drone?(this.activities?.convoy?1.04:1.23):objective?1.614:.392
    this.lockDelay=this.cooldown
    if(this.ammo===0)this.reload=2.19
    this.effects.particle(5,start,V(),2.17,.133,1,1.125)
    this.audio?.launch(turn)
    return true
  }
  relative(pt){
    const camera=this.p.r.camera
    look.copy(pt).sub(this.p.position)
    const d=look.length()
    const m=camera.matrixWorld.elements
    const side=(m[0]*look.x+m[1]*look.y+m[2]*look.z)/max(d,1)
    return {distance:d,pan:clamp(side,-1,1)}
  }
  impact(q){
    const {hit,target,dir}=q
    const drone=hit.drone
    const surface=hit.body
    const good=drone?this.activities?.strikeDrone(drone,q.suit):surface&&!surface.gone&&target.y<=surface.limit+.01
    if(!good&&!surface&&!hit.fixed&&target.y>7&&!drone)return
    const wet=target.y<2.71&&seaAt(target)
    const graze=drone?.alive&&this.activities?.arena
    if(wet)this.effects.impact(target,true,14.7)
    if(hit.fixed){
      this.effects.burst(target,.576)
      this.feedback={action:'防护区域',name:hit.fixed,time:1.24}
    }else if(graze)this.effects.chip(target,1.19,6,true)
    else if(good||!surface){
      const blast=drone?.boss?2.35:this.activities?.convoy?(drone?.alive?.215:.476):.718
      this.effects.burst(target,drone?blast:q.suit==='bash'?.316:wet?.68:1)
    }
    else this.effects.impact(target,false,4.6)
    if(good){
      this.hitTime=.424
      this.confirmed++
      if(!drone){
        this.damage.hit(surface,target,dir)
        const n=this.damage.lastHit?.pieces||0
        this.activities?.structureHit?.(surface)
        this.feedback={name:surface.name,action:surface.gone?'摧毁':'击穿',pieces:n,time:1.72}
      }
    }
    if(this.audio?.enabled){
      const {distance,pan}=this.relative(target)
      if(graze)this.audio.arm?.('chip',pan)
      else this.audio.boom(distance,pan,wet?'splash':drone?'drone':surface?.kind||'ground')
    }
    this.lockTimer=0
  }
  advanceShots(dt){
    for(let j=this.active.length-1;j>=0;j--){
      const q=this.active[j],mesh=q.mesh
      if(q.suit){
        if(this.suit.advance(q,dt)){
          if(mesh.parent)mesh.removeFromParent()
          this.active.splice(j,1)
        }
        continue
      }
      q.age+=dt
      q.dist+=dt*(326+287*smooth(q.age/.351))
      if(q.hit.drone?.alive)q.target.copy(q.hit.drone.mesh.position)
      const u=min(1,q.dist/q.range)
      const prev=mesh.position.clone()
      const t=sin(PI*u)
      mesh.position.copy(q.start).lerp(q.target,u).addScaledVector(q.side,t*min(2.123,q.range*.016))
      mesh.position.y+=t*min(q.range*.018,4.522)
      const delta=mesh.position.clone().sub(prev)
      let length=delta.length()
      const forward=delta.normalize()
      // The camera and wing hardpoint are offset. Sweep every real segment
      // in flight so even at a low frame rate a narrow column, parapet or
      // curved station canopy can catch a round aimed past it.
      const contact=length>.04?this.w.structures.trace(prev,forward,length+.002):null
      if(contact){
        q.hit=contact
        q.target.copy(contact.point)
        q.dir.copy(forward)
        mesh.position.copy(contact.point)
        length=contact.distance
      }
      if(length>.01){
        mesh.quaternion.setFromUnitVectors(minusZ,forward)
        mesh.rotateZ(q.age*7.33)
      }
      for(let i=q.trail;i<length;i+=3.38)this.effects.trail(prev.clone().addScaledVector(forward,i),forward,i+3.38>=length)
      q.trail=(q.trail-length)%3.38
      if(q.trail<0)q.trail+=3.38
      if(contact||u>=1){
        this.w.scene.remove(mesh)
        this.active.splice(j,1)
        this.impact(q)
      }
    }
  }
  update(dt){
    const p=this.p,c=p.r.camera
    if(dt<=0){
      if(p.armored)this.arm().post(0)
      return
    }
    this.elapsed+=dt
    this.aim.age+=dt
    this.cooldown=max(0,this.cooldown-dt)
    this.hitTime=max(0,this.hitTime-dt)
    this.lockTimer-=dt
    if(this.feedback){this.feedback.time-=dt;if(this.feedback.time<=0)this.feedback=null}
    if(this.reload>0){
      this.reload-=dt
      if(this.reload<=0){
        this.ammo=this.capacity
        this.reload=0
        this.audio?.chime([872,1174])
      }
    }
    if(this.fireHeld)this.fire(this.repeating,this.repeating)
    if(this.aim.age>2.51&&this.aim.manual&&!this.fireHeld)this.center()
    this.activities?.update(dt)
    if(p.armored)this.arm().pre(dt)
    if(p.airborne&&this.lockTimer<=0&&(this.aim.manual||this.activities?.drones?.length)){
      this.lockTimer=.074
      const {x,y}=this.aim
      this.tracked=this.sight(x,y,!this.aim.manual)
    }else if(!this.aim.manual&&!this.activities?.drones?.length)this.tracked=null
    this.advanceShots(dt)
    this.damage.update(dt)
    if(p.armored)this.suit.post(dt)
    // Turbine downwash follows the vehicle over the water and tarmac.
    this.wakeDelay-=dt
    if(p.airborne&&p.p.y<12.5&&this.wakeDelay<0&&(!p.armored||this.suit.ground<.343)){
      const wet=seaAt(p.p),distance=p.p.y-(wet?0:4.25)
      if(distance<9){
        const rand=this.effects.rng
        for(let side of [-1,1]){
          const pt=V(side*(p.armored?.44:2.88),-distance+.356,p.armored?.36:2.63).applyAxisAngle(up,-p.yaw).add(p.p)
          const vel=V(side*rand(3.4,6.33),rand(.84,2.64),rand(3.1,6.2)).applyAxisAngle(up,-p.yaw)
          this.effects.particle(wet?3:2,pt,vel,rand(.81,1.733)*(p.armored?.52:1),.512,(1-distance/9)*.47,2.61)
        }
      }
      this.wakeDelay=.071
    }
    this.effects.update(dt,c)
    const shake=this.effects.shake
    if(shake>.025){
      c.rotateX(shake*.013*sin(this.elapsed*79.6))
      c.rotateY(shake*.013*cos(this.elapsed*56.4))
      c.rotateZ(shake*.015*sin(this.elapsed*63.9))
      c.updateMatrixWorld(true)
    }
  }
}
const up=V(0,1,0)
