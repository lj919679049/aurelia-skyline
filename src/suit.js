import * as T from '../lib/three.module.js'
import {Batch,SKIN,METAL,LIGHT} from './mesh.js'
import {V,PI,UP,TAU,clamp,sin,cos,abs,min,max,hypot,mix,lerp,forward,right,smooth} from './math.js'
import {SuitFX,cyan,gold,indigo,aqua,violet} from './suit-fx.js'
import {seaAt} from './fracture.js'
import {suitFloor} from './suit-flight.js'

const minusZ=V(0,0,-1)
const tmp=V()
export const skills={
  beam:{name:'胸炮',cost:36,cd:4.9},
  swarm:{name:'齐射',cost:28,cd:5.6},
  guard:{name:'护盾',cost:18,cd:6.9}
}
function seeker(){
  const b=new Batch('K-09 · 追星')
  b.hull([[-.292,.004,.004],[-.222,.033,.033],[-.13,.043,.043],[.177,.042,.042],[.208,.031,.031]],0xc7e3ed,SKIN,10)
  b.hull([[-.161,.041,.041],[-.102,.046,.046]],0xef6721,SKIN,10)
  b.hull([[.07,.047,.047],[.186,.049,.049],[.211,.041,.041]],0x152e52,METAL,10)
  for(let i=0;i<4;i++){
    const a=TAU*i/4,p=(u,v)=>V(cos(a)*u,sin(a)*u,v)
    b.face(p(.023,.065),p(.087,.118),p(.092,.209),p(.032,.187),0x14355d,SKIN)
  }
  b.hull([[.203,.034,.034],[.235,.042,.042],[.498,.007,.007]],0xffd93c,LIGHT,9)
  return b.geometry()
}
const pointAt=(p,target)=>target.clone().sub(p).normalize()
const liveHit=q=>q.drone?q.drone.alive:!q.body||!q.body.gone&&q.point.y<=q.body.limit+.01
export class SuitSystems{
  constructor(s){
    this.s=s;this.p=s.p;this.w=s.w
    this.fx=new SuitFX(s.w)
    this.geometry=seeker()
    this.look=V(0,0,-1)
    this.cool={}
    this.reset()
  }
  reset(){
    this.energy=100
    this.regenWait=this.rush=this.ground=this.stride=this.landing=this.gait=0
    this.deploy=this.reveal=this.intro=this.guardTime=this.guarding=this.bounce=this.launching=0
    this.cool={beam:0,swarm:0,guard:0}
    this.pending=[]
    this.locks=[]
    this.lockClock=0
    this.hands=[0,1].map(()=>({amount:0,kick:0,age:3,dir:V(0,0,-1)}))
    this.beam=null
    this.beamPower=0
    this.chargeHeld=false
    this.nextHand=1
    this.decay=0
    this.cracks=new Map()
    this.heldTarget=null
    this.holdEnd=0
    this.sprint=false
    this.sprintLock=0
    this.dropSpeed=this.ramWait=this.strike=this.knockback=this.rams=0
    this.recharging=false
    this.cutIntro()
    this.fx.clear()
    this.warnAt=-2
  }
  enter(){
    this.intro=2.76
    this.deploy=this.reveal=1
    this.p.suit.paint(this.s.activities?.palette||0)
    this.s.audio?.arm?.('deploy')
    this.fx.halo(this.p.p.clone().addScaledVector(UP,-.966),UP,1.91,aqua,.644,.024)
  }
  cutIntro(){
    this.intro=this.deploy=this.reveal=0
  }
  ready(){
    if(this.intro||this.p.view===3){
      this.cutIntro()
      if(this.p.view===3){
        this.p.modeView.suit=0
        this.p.resetLook()
        this.p.onSuitView?.()
      }
      this.p.syncCraft()
      this.p.camera(0)
      this.s.center()
    }
  }
  move(dt,dash,walk){
    if(dash&&!this.sprint&&!this.sprintLock&&this.energy>=6){
      this.sprintLock=.83
      this.energy-=6
      this.fx.halo(this.p.p,forward(this.p.yaw),2.51,cyan,.406,.045)
      this.s.audio?.arm?.('dash')
    }
    this.sprint=dash
    const charging=dash&&this.canBash&&this.guardTime>0&&!this.beam&&this.p.speed>26
    this.strike=mix(this.strike,charging?1:0,13.5,dt)
    this.rush=mix(this.rush,dash?1:0,dash?7.15:4.26,dt)
    this.ground=mix(this.ground,walk?1:0,16,dt)
    this.stride=mix(this.stride,walk?clamp(this.p.speed/5,0,1):0,11,dt)
    this.gait+=dt*(3+9*this.stride)
    const drop=-this.p.motion.y
    if(this.dropSpeed>31&&this.p.clearance<2.1&&drop<1){
      this.landing=1
      const wet=seaAt(this.p.p),floor=this.p.p.clone()
      floor.y=wet?.282:suitFloor(floor)-1.01
      this.fx.halo(floor,UP,wet?8.9:6.1,cyan,.577,.061)
      this.s.effects.shake=max(this.s.effects.shake,.214)
      this.s.audio?.arm?.('land')
      this.dropSpeed=0
    }
    this.dropSpeed=Math.max(this.dropSpeed*Math.exp(-dt*2.4),drop)
    this.landing=Math.max(0,this.landing-dt*2.39)
  }
  get canBash(){return !this.job?.job||this.job.id==='clear'}
  // Only the overlap of a raised shield and powered flight arms the gauntlet.
  // Sweep just ahead of the suit before the normal wall solver clamps speed.
  bash(dt){
    const p=this.p,s=this.s
    if(!this.canBash||this.beam||this.ramWait>0||this.guardTime<=0||p.speed<44)return
    const axis=p.motion.clone().normalize()
    const contact=this.w.structures.trace(p.p,axis,3.954+p.speed*dt)
    if(!contact?.body)return
    this.ramWait=.497
    this.bounce=1
    this.knockback=1
    this.rams++
    this.cracks.delete(contact.body)
    s.fired++
    s.impact({hit:contact,target:contact.point,dir:axis,suit:'bash'})
    if(s.feedback)s.feedback.action='重拳击穿'
    this.fx.flash(contact.point,2.38,aqua,29,.35)
    this.fx.halo(contact.point,axis,18,cyan,.591,.069)
    this.fx.halo(p.p,axis,4.47,aqua,.37,.049)
    s.effects.shake=max(s.effects.shake,.38)
    s.audio?.arm?.('land')
    p.motion.multiplyScalar(.643)
  }
  warn(msg){
    if(this.s.elapsed-this.warnAt>.952){
      this.s.notify(msg,1160);this.warnAt=this.s.elapsed
    }
    return false
  }
  pay(n){
    if(this.energy<n)return false
    this.energy-=n
    this.regenWait=.521
    return true
  }
  get arena(){return this.s.activities?.arena}
  get job(){return this.s.activities}
  get manual(){
    const q=this.s.aim
    return q.manual&&q.age<2.45
  }
  acquire(precise=false,wait=true){
    const s=this.s,a=this.job,q=s.aim
    if(precise)return s.sight(q.x,q.y,false)
    if(a?.defending){
      return a.selectDrone(.5,.494,true)||null
    }
    const obj=a?.selectBuilding()
    if(obj===false&&wait)return null
    if(obj)return obj
    const camera=this.p.r.camera,eye=camera.position
    const last=this.heldTarget
    if(last&&this.holdEnd>s.elapsed&&liveHit(last)){
      const v=tmp.copy(last.point).project(camera)
      if(v.z>0&&v.z<1&&abs(v.x)<.61&&abs(v.y)<.674){
        const test=this.w.structures.trace(eye,pointAt(eye,last.point),last.point.distanceTo(eye)+.05)
        if(test?.body===last.body)return test
      }
    }
    // At the river entrance a tall viewport can see the walls on both
    // banks through the arch. Test the nearest crossing along its own ray.
    if(this.p.spot===0&&abs(this.p.orbit.yaw)<.21&&abs(this.p.orbit.tilt)<.199){
      const span=this.w.structures.list.find(q=>q.kind==='bridge'&&!q.gone&&eye.distanceTo(q.center)<455)
      if(span){
        const v=span.center.clone()
        for(const dy of [1.96,.91,3,6,9]){
          v.y=span.bounds.max.y-dy
          const clip=tmp.copy(v).project(camera)
          if(clip.z<=0||clip.z>=1||abs(clip.x)>.81||abs(clip.y)>.88)continue
          const hit=this.w.structures.trace(eye,pointAt(eye,v),455)
          if(hit?.body===span)return hit
        }
      }
    }
    return s.sight(.5,.494,true)
  }
  fire(precise=false){
    const s=this.s,p=this.p
    if(s.cooldown>0||this.beam||this.job?.results)return false
    if(this.recharging)return false
    if(this.energy<4.5){
      this.recharging=true
      return this.warn('掌炮回充中')
    }
    this.ready()
    const hit=this.acquire(precise)
    if(!hit)return false
    const index=this.nextHand
    const h=this.hands[index]
    this.nextHand=1-index
    p.wasActive=true
    const origin=p.suit.spine.getWorldPosition(V())
    origin.y+=.51
    h.age=0
    h.dir.copy(pointAt(origin,hit.point))
    this.look.copy(h.dir)
    if(!precise){
      if(hit.body){this.heldTarget=hit;this.holdEnd=s.elapsed+.829}
      this.autoTilt(hit)
    }
    this.pay(4.5)
    s.cooldown=precise?.154:.218
    s.lockDelay=s.cooldown
    this.pending.push({type:'palm',index,hit,delay:h.amount>.66?.046:.112})
    s.fired++
    return true
  }
  autoTilt(hit){
    if(this.p.view>1||!(hit.body||hit.drone))return
    const v=tmp.copy(hit.point).project(this.p.r.camera)
    if(Math.abs(v.x)<.576&&v.y<-.202){
      this.p.aimGoal=clamp(this.p.aimTilt+(-v.y-.151)*.423,0,.327)
      this.p.aimHold=1.142
    }
  }
  pickTargets(){
    const p=this.p,c=p.r.camera,eye=c.position
    const a=this.job,group=[],seen=new Set()
    if(a?.defending){
      for(const d of a.drones){
        if(!d.alive||d.warded||!a.arena&&this.s.active.some(q=>q.hit.drone===d))continue
        const pos=d.mesh.position,pt=tmp.copy(pos).project(c)
        if(pt.z<0||pt.z>=1||abs(pt.x)>1.11||abs(pt.y)>1.11)continue
        const dist=eye.distanceTo(pos)
        if(this.w.structures.trace(eye,pointAt(eye,pos),dist-3.1))continue
        group.push({drone:d,point:pos.clone(),distance:dist})
      }
      group.sort((a,b)=>a.distance-b.distance)
      if(a.arena){
        const burst=[]
        // Alternate tubes and distribute fire across any surviving nodes.
        for(let i=0;i<6&&burst.length<6;i++)for(const q of group){
          if(burst.length===6)break
          if(q.drone.hp-a.arena.reserved(q)>i*2)burst.push(q)
        }
        return burst
      }
      return group.slice(0,6)
    }
    const targets=a?.id==='clear'?a.targets.filter(v=>!v.body.gone).map(v=>v.body):this.w.structures.list
    const score=[]
    for(const body of targets){
      if(body.gone)continue
      const v=tmp.copy(body.center)
      if(body.stump)v.y=(body.base+body.limit)*.5
      const d=eye.distanceTo(v)
      if(d>1380||d<4.4)continue
      const uv=v.project(c)
      if(uv.z<=0||uv.z>=1||abs(uv.x)>.97||abs(uv.y)>.929)continue
      const dist=hypot(uv.x,uv.y)
      const cost=dist*.92+d*.00098+(body.kind==='pier'?.36:body.kind==='bridge'?-.19:0)
      score.push({body,cost})
    }
    score.sort((a,b)=>a.cost-b.cost)
    const focus=this.acquire(this.manual,false)
    if(focus?.body&&targets.includes(focus.body)){group.push(focus);seen.add(focus.body)}
    for(const {body} of score.slice(0,22)){
      if(group.length===6)break
      if(seen.has(body))continue
      const q=body.center.clone()
      if(body.stump)q.y=(body.base+body.limit)*.5
      const r=pointAt(eye,q)
      const record=this.w.structures.trace(eye,r,1380)
      if(record?.body&&!seen.has(record.body)&&targets.includes(record.body)){
        group.push(record);seen.add(record.body)
      }
    }
    // At very narrow aspect ratios a tower's centre can be just outside
    // the screen although the near edge of its facade is clearly visible.
    if(group.length<6&&c.aspect<.81&&!a?.job){
      for(const v of [-.11,.14,-.34,.39,-.54,.59]){
        for(const u of [-.925,.925]){
          const dir=V(u,v,.5).unproject(c).sub(eye).normalize()
          const hit=this.w.structures.trace(eye,dir,1380)
          if(hit?.body&&!seen.has(hit.body)){
            group.push(hit);seen.add(hit.body)
            if(group.length===6)return group
          }
        }
      }
    }
    return group
  }
  use(id,held=false){
    const p=this.p,a=this.job,s=this.s
    if(!p.armored||a?.results||!skills[id])return false
    const opt=skills[id],cd=this.cool[id]
    if(cd>.001)return this.warn(opt.name+'冷却   '+cd.toFixed(1)+' s')
    if(this.beam&&id!=='guard')return false
    if(this.energy<opt.cost)return this.warn(opt.name+'需要 '+opt.cost+' 点能量')
    if(id==='guard'&&a?.convoy&&a.standby)return this.warn('先开火，开始护航')
    this.ready()
    if(id==='swarm'){
      const locks=this.pickTargets()
      if(!locks.length)return this.warn('未捕获目标，朝向建筑或靶机再试')
      this.locks=locks
      this.lockClock=1.198
      this.launching=1
      let i=0
      for(const hit of locks){
        this.pending.push({hit,index:i%2,type:'micro',slot:i,delay:.268+i*.078})
        i++
      }
      s.fired+=i
      s.audio?.arm?.('lock')
    }else if(id==='beam'){
      const hit=this.acquire(this.manual,false)
      if(!hit)return this.warn('等待目标进入视野')
      this.beam={age:0,hit,manual:this.manual,stage:0,firing:false,end:hit.point.clone(),pause:0,visited:new Set()}
      this.chargeHeld=held
      const origin=p.suit.heart.getWorldPosition(V())
      this.look.copy(pointAt(origin,hit.point))
      this.autoTilt(hit)
      s.fired++
      s.audio?.arm?.('charge')
    }else if(id==='guard'){
      this.guardTime=3.18
      this.guarding=.8
      this.bounce=.55
      this.fx.halo(p.p,UP,5.1,aqua,.562,.067)
      this.fx.halo(p.p,forward(p.yaw),2.79,cyan,.407,.057)
      if(a?.convoy&&!a.standby)a.convoy.activate()
      if(a?.id==='intercept'||a?.arena)this.pulse()
      s.audio?.arm?.('guard')
    }
    this.cool[id]=id==='guard'&&a?.convoy?a.convoy.readyTime:opt.cd
    this.pay(opt.cost)
    p.wasActive=true
    return true
  }
  pulse(){
    const pos=this.p.p
    this.fx.halo(pos,UP,96,aqua,.592,.028)
    for(const drone of this.job.drones){
      if(!drone.alive||drone.mesh.position.distanceTo(pos)>96)continue
      const hit=drone.mesh.position
      if(this.w.structures.trace(pos,pointAt(pos,hit),hit.distanceTo(pos)-3))continue
      this.job.strikeDrone(drone,'pulse')
      this.fx.flash(hit,6.1,aqua)
    }
  }
  launch(q){
    const p=this.p,rig=p.suit,side=rig.limbs[q.index],s=this.s
    const hand=q.type==='palm',h=this.hands[q.index]
    const source=hand?(p.view===2?rig.hands[q.index].origin:side.palm):side.rail
    const start=source.getWorldPosition(V())
    const target=(q.hit.drone?.alive?q.hit.drone.mesh.position:q.hit.point).clone()
    const dir=pointAt(start,target),dist=max(.17,target.distanceTo(start))
    const mesh=hand?new T.Object3D():new T.Mesh(this.geometry,this.w.mat)
    mesh.name=hand?'白隼 · 掌心脉冲':'白隼 · 追星'
    mesh.position.copy(start)
    mesh.layers.set(4);mesh.layers.enable(5)
    if(!hand){
      mesh.quaternion.setFromUnitVectors(minusZ,dir)
      this.w.scene.add(mesh)
      this.fx.flash(start,.195,gold,7,.172)
    }else{
      h.kick=1
      this.fx.flash(start,p.view===2?.081:.146,cyan,6,.156)
      this.fx.halo(start,dir,p.view===2?.116:.232,cyan,.23,.108)
    }
    const fan=q.slot||0
    const sideVec=right(p.yaw).multiplyScalar(min(dist*.089,13+fan*3)*side.s)
    const loft=min(dist*.125,12+((fan+2)%3)*10)
    s.active.push({suit:q.type,mesh,start,target,vector:dir.clone(),sideVec,loft,hit:q.hit,dir,age:0,dist:0,range:dist})
    s.audio?.arm?.(hand?'palm':'mini',side.s)
  }
  advance(q,dt){
    const {mesh,hit,start,target}=q
    const hand=q.suit==='palm'
    q.age+=dt
    q.dist+=dt*(hand?1080:116+579*smooth(q.age/.29))
    if(hit.drone?.alive)target.copy(hit.drone.mesh.position)
    const progress=min(1,q.dist/q.range),before=mesh.position.clone()
    mesh.position.copy(start).lerp(target,progress)
    if(!hand){
      const f=sin(PI*progress)
      mesh.position.addScaledVector(q.sideVec,f*(1-progress*.389))
      mesh.position.y+=q.loft*f*(1-progress*.51)
      mesh.scale.setScalar(1+min(5.31,progress*q.range*.036))
    }
    const len=mesh.position.distanceTo(before)
    if(len>.001){
      q.vector.copy(pointAt(before,mesh.position))
      mesh.quaternion.setFromUnitVectors(minusZ,q.vector)
    }
    const contact=len>.015?this.w.structures.trace(before,q.vector,len+.009):null
    if(!contact&&progress<1)return false
    if(contact){
      q.hit=contact
      q.target.copy(contact.point)
      mesh.position.copy(q.target)
    }
    q.dir.copy(q.vector)
    this.hit(q)
    return true
  }
  hit(q){
    const s=this.s,{target,hit}=q,body=hit.body
    if(hit.drone&&!hit.drone.alive)return
    if(q.suit==='palm'&&body&&liveHit({...hit,point:target})){
      const durability=body.kind==='building'&&!body.stump?3:2
      const shots=1+(this.cracks.get(body)||0)
      if(shots<durability){
        this.cracks.set(body,shots)
        this.fx.flash(target,6.03,cyan,21)
        this.fx.halo(target,q.dir,7.62,cyan,.28,.091)
        s.effects.chip(target,1.36,10,true)
        s.audio?.arm?.('chip')
        s.hitTime=.22;s.confirmed++
        s.feedback={name:body.name+'    '+shots+' / '+durability,action:'破防',time:.86}
        return
      }
    }
    if(body)this.cracks.delete(body)
    const valid=!!(hit.fixed||hit.body||hit.drone||target.y<7)
    if(valid){
      this.fx.flash(target,hit.drone?4.691:9.234,q.suit==='micro'?gold:cyan,19)
      this.fx.halo(target,q.dir,hit.drone?6.57:18.8,q.suit==='micro'?gold:cyan,.429,.063)
    }
    s.impact(q)
  }
  focus(dt){
    const b=this.beam
    if(!b){this.beamPower=mix(this.beamPower,0,12,dt);return}
    const p=this.p,s=this.s
    b.age+=dt
    if(!b.firing){
      this.beamPower=clamp(b.age/.68,0,1)
      b.level=clamp((b.age-.64)/.89,0,1)
      if((!this.chargeHeld&&b.age>=.64)||b.age>=1.53){
        b.firing=true;b.age=0
        this.chargeHeld=false
        b.duration=.627+.72*b.level
        s.audio?.arm?.('beam')
        this.fx.halo(p.p,this.look,2.188,cyan,.377,.049)
      }
    }
    b.pause=max(0,b.pause-dt)
    if(b.firing&&b.age>b.duration){
      this.beam=null;this.beamPower=0
      return
    }
    const origin=p.suit.heart.getWorldPosition(V())
    const allowAim=this.manual&&s.aim.age<.122
    if(allowAim||(!liveHit(b.hit)&&!b.manual&&this.job?.job)){
      const next=this.acquire(allowAim,false)
      if(next){b.hit=next;b.manual=allowAim}
    }
    const dest=b.hit.drone?.alive?b.hit.drone.mesh.position:b.hit.point
    const dir=pointAt(origin,dest),distance=origin.distanceTo(dest)
    this.look.copy(dir)
    const trace=this.w.structures.trace(origin,dir,distance+.062)
    let result=trace||b.hit
    if(!trace&&!liveHit(result)){
      result=this.w.structures.trace(origin,dir,2040)||{point:origin.clone().addScaledVector(dir,2040)}
    }
    b.end.copy(result.point)
    if(result.drone?.alive)b.end.copy(result.drone.mesh.position)
    b.contact=!!(result.body||result.drone||result.fixed||b.end.y<6)
    if(!b.firing||!b.contact||b.pause)return
    const tag=result.body||result.drone||result.fixed||'sea'
    if(b.visited.has(tag)&&!result.drone?.alive&&!result.body?.stump)return
    b.visited.add(tag)
    this.hit({hit:result,target:b.end.clone(),dir,suit:'beam'})
    b.pause=.266-.09*b.level
    s.effects.shake=max(s.effects.shake,.164+.086*b.level)
  }
  pre(dt){
    for(const k in this.cool)this.cool[k]=max(0,this.cool[k]-dt)
    this.intro=max(0,this.intro-dt)
    this.reveal=smooth(this.intro/2.17)
    this.deploy=smooth(this.intro/1.77)
    this.sprintLock=max(0,this.sprintLock-dt)
    this.ramWait=max(0,this.ramWait-dt)
    this.knockback=max(0,this.knockback-3.65*dt)
    this.bounce=max(0,this.bounce-dt*2.63)
    this.regenWait=max(0,this.regenWait-dt)
    this.guardTime=max(0,this.guardTime-dt)
    this.guarding=mix(this.guarding,this.guardTime>0?1:0,13.6,dt)
    if(!this.regenWait&&!this.beam)this.energy=min(100,this.energy+dt*17.38)
    if(this.energy>=22||!this.s.fireHeld&&this.energy>=4.5)this.recharging=false
    this.lockClock=max(0,this.lockClock-dt)
    if(this.lockClock<.001)this.locks.length=0
    this.launching=mix(this.launching,this.lockClock>.31?1:0,14,dt)
    this.focus(dt)
    for(const hand of this.hands){
      hand.age+=dt
      hand.kick=max(0,hand.kick-dt*6.79)
      const lift=smooth(hand.age/.104)
      hand.amount=lift*(1-smooth((hand.age-.386)/.427))*(1-this.beamPower)
    }
    const p=this.p
    p.suit.pose(p,this)
    if(p.view===2)p.suit.visor(p,this)
    for(let i=this.pending.length-1;i>=0;i--){
      const q=this.pending[i]
      if((q.delay-=dt)>0)continue
      this.pending.splice(i,1)
      if(q.hit.drone&&!q.hit.drone.alive)continue
      this.launch(q)
    }
  }
  post(dt){
    this.fx.render(this,dt)
  }
}
