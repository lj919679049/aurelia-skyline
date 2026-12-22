// Sky duel. The attack marker is a prediction. Once the cannon releases,
// the bolt has a fixed line of flight, independent of the moving camera.
import {V,PI,TAU,UP,clamp,sin,cos,abs,min,max,atan2,hypot,lerp,mix,smooth} from './math.js'
import {aqua,red,cyan,gold,violet} from './suit-fx.js'
const south=V(0,0,1),Y=446,Z=1110
const waves=[
  // Station in the formation, height, depth, life, class
  [[-.91,44,199,5],[.014,25,238,5],[.92,9,193,5]],
  [[-.94,35,214,6],[-.28,55,233,5],[.41,8,181,5],[1,44,248,6]],
  [[-.99,44,182,8,'link'],[1,21,185,8,'link'],[0,35,234,42,'boss']]
]
export class SuitArena{
  constructor(a){
    this.a=a
    this.p=a.p
    this.s=a.s
    this.skill=this.s.arm()
    this.fx=this.skill.fx
    this.bolts=[]
    this.health=100
    this.kills=this.returns=this.damageGlow=this.deflect=this.evaded=this.alarm=0
    this.p.p.set(0,Y,Z)
    this.p.camTilt=this.p.lookAtHeight=.004
    this.p.yaw=this.p.camDir=this.p.aimTilt=this.p.aimGoal=0
    this.p.stop()
    this.p.update(0)
    this.spawn()
  }
  spawn(){
    const a=this.a
    a.release()
    a.nextWave=0
    this.start=a.elapsed
    this.bolts.length=0
    this.boss=null
    a.wave++
    for(const [i,[x,y,z,hp,kind='scout']] of waves[a.wave-1].entries()){
      const boss=kind==='boss',link=kind==='link'
      const mesh=a.make(boss?'eclipse':'drone',V(),boss?1:link?1.97:1.61)
      const d={i,x,y,z,hp,total:hp,mesh,alive:true,boss,link,warded:boss,eta:50,stung:0,
        name:boss?'蚀星':link?'护盾节点':'截击机'}
      if(boss)this.boss=d
      a.drones.push(d)
    }
    this.nextShot=a.elapsed+(a.wave===1?1.02:.69)
    this.turn=a.wave===3?2:0
    this.fly()
    if(a.wave>1)a.signal(this.boss?'蚀星出现    先摧毁两侧节点':'第二波    交叉火力',true,1.64)
  }
  // Strafing keeps the formation framed even at phone aspect ratios.
  move(dt,{turn,drive,lift,boost,stop}){
    const p=this.p,m=p.motion,b=p.p
    if(this.a.results)stop=true
    if((drive||turn||lift||boost||stop)&&!p.orbit.dragging)p.orbit.returning=1
    const sprint=boost&&!stop
    if(sprint&&!turn&&!drive&&!lift)turn=b.x<0?1:-1
    const nx=(stop?0:turn)*(sprint?67:29)
    const ny=(stop?0:lift)*(sprint?53:23)
    const nz=(stop?0:-drive)*(sprint?55:27)
    for(const [k,v,center,r] of [['x',nx,0,42],['y',ny,Y,32],['z',nz,Z,39]]){
      m[k]=mix(m[k],v,stop?16:v?8.73:10.64,dt)
      if(!v&&abs(m[k])<.07)m[k]=0
      const next=b[k]+m[k]*dt
      b[k]=clamp(next,center-r,center+r)
      if(b[k]!==next)m[k]=0
    }
    p.yaw=p.camDir=atan2(-b.x,b.z-Z+212)
    p.lookAtHeight=p.camTilt=atan2(Y-b.y,b.z-Z+212)+.004
    p.roll=mix(p.roll,-m.x*.0056,8.61,dt)
    p.spin=-p.roll*2
    p.pitch=mix(p.pitch,m.y*.003,7.95,dt)
    p.speedBlend=mix(p.speedBlend,p.speed/138,5.37,dt)
    p.clearance=b.y
    this.skill.move(dt,sprint&&p.speed>2,false)
  }
  fly(){
    const t=this.a.elapsed-this.start
    const aspect=this.p.r.camera.aspect
    const width=clamp(aspect*.758,.28,1)
    const tall=clamp((1.24-aspect)/.801,0,1)
    const extent=lerp(47,88,width)*width**.55+tall*5.7
    for(const d of this.a.drones){
      if(!d.alive)continue
      const u=d.i*3.16+t*(d.boss?.51:.867)
      const solo=d.boss&&!d.warded?t-d.breakTime:0
      const sweep=smooth(solo/1.366),arc=sin(solo*1.079)
      const approach=sweep*(.5+.5*sin(solo*1.344-.73))
      // A single exposed core banks across the bay and dives toward the
      // player. Compress the approach in portrait to keep the wings in view.
      const x=d.x*extent+width*(d.boss?9:15)*sin(u+1.07*d.i)+sweep*extent*.728*arc
      const y=d.y+(d.boss?6:8)*cos(1.43*u+.33*d.i)+tall*(d.x>.66?19:27)+(d.x<-.62?5:0)+sweep*(sin(solo*1.27)*13-approach*12)
      const z=d.z+12*sin(.811*u+.46*d.i)-approach*(86-39*tall)
      d.mesh.position.set(x,Y+y,Z-z)
      const aim=this.p.p.clone().sub(d.mesh.position)
      d.mesh.rotation.set((d.boss?.106:.32)*sin(.92*u)-atan2(aim.y,hypot(aim.z,aim.x)),
        PI+atan2(aim.x,aim.z),sin(u)*(d.boss?.097:.44)+d.stung*.261+sweep*.368*cos(solo*1.079),'YXZ')
    }
  }
  reserved(d){
    let n=0
    for(const q of this.s.active)if(q.hit.drone===d)n+=q.suit==='micro'?2:1
    for(const q of this.skill.pending)if(q.hit.drone===d)n+=q.type==='micro'?2:1
    for(const b of this.bolts)if(b.back&&b.owner===d)n+=7
    return n
  }
  down(d,kind){
    if(d.warded){
      this.fx.halo(d.mesh.position,south,29,violet,.54,.09)
      this.s.feedback={action:'护盾吸收',name:'先击破两侧节点',time:1.09}
      return false
    }
    const damage=kind==='return'?7:kind==='beam'?3:kind==='micro'?2:kind==='pulse'?4:1
    d.hp=max(0,d.hp-damage)
    d.stung=1
    if(d.hp>0){
      this.s.feedback={action:kind==='return'?'反射命中':'命中',name:d.name+'  '+d.hp+' / '+d.total,time:.68}
      return true
    }
    d.mesh.visible=d.alive=false
    this.kills++
    if(d.link&&this.boss&&!this.a.drones.some(v=>v.alive&&v.link)){
      this.boss.warded=false
      this.boss.breakTime=this.a.elapsed-this.start
      this.fx.halo(this.boss.mesh.position,south,47,violet,.48,.063)
      this.a.signal('护盾瓦解   集火蚀星',true,1.32)
      this.nextShot=min(this.nextShot,this.a.elapsed+.621)
    }
    this.s.feedback={action:kind==='return'?'反击':'击落',name:d.name+'   +40',time:1.27}
    this.a.points=40*this.kills
    if(!this.a.drones.some(q=>q.alive)){
      this.bolts.length=0
      this.a.chips.push(1)
      this.a.count++
      this.alarm=0
      if(!d.boss)this.a.nextWave=1.982
      else{
        this.fx.flash(d.mesh.position,21,gold,71,.97)
        this.fx.halo(d.mesh.position,UP,78,gold,1.13,.05)
        this.s.effects.shake=.389
        this.a.points+=this.health
        this.a.finish()
      }
    }
    return true
  }
  attack(d){
    const t=this.a.elapsed,boss=d.boss,life=boss?(d.warded?.99:.827):1.13
    const origin=d.mesh.position.clone(),aim=this.p.p.clone()
    // Lead is capped. Reversing thrust still avoids the predicted line.
    aim.addScaledVector(this.p.motion,.291)
    const bolt={owner:d,aim,origin,at:origin.clone(),age:0,warm:life,flight:boss?1.079:1.26,
      power:boss?18:13,wide:boss?4.8:3.1,back:false}
    this.bolts.push(bolt)
    this.s.audio?.arm?.('incoming',d.x)
    this.nextShot=t+(this.a.wave===1?2.143:this.a.wave===2?1.671:d.warded?1.55:1.483)
  }
  // Closest point on a swept segment makes hits independent of frame rate.
  trace(b,dt){
    const d=b.owner,p=this.p.p
    b.age+=dt
    if(b.back){
      if(!d.alive)return false
      b.at.lerpVectors(b.origin,d.mesh.position,min(1,b.age/.464))
      if(b.age<.464)return true
      const q={suit:'return',hit:{drone:d,point:d.mesh.position.clone()},target:d.mesh.position.clone(),
        dir:d.mesh.position.clone().sub(p).normalize()}
      this.skill.hit(q)
      return false
    }
    if(b.age<b.warm){
      if(!d.alive)return false
      b.origin.copy(d.mesh.position);b.at.copy(b.origin)
      d.eta=b.warm-b.age+b.flight
      return true
    }
    if(b.age-dt<b.warm){
      if(!d.alive)return false
      this.fx.flash(b.origin,5,red,8,.19)
      this.s.audio?.arm?.('hostile',d.x)
    }
    const f=(b.age-b.warm)/b.flight
    const from=b.at.clone()
    b.at.lerpVectors(b.origin,b.aim,f)
    const line=b.at.clone().sub(from)
    const ratio=clamp(p.clone().sub(from).dot(line)/max(.00001,line.lengthSq()),0,1)
    const gap=from.addScaledVector(line,ratio).distanceTo(p)
    if(d.alive)d.eta=min(d.eta,(1-f)*b.flight)
    const shield=this.skill.guardTime>0
    if(gap<(shield?9:b.wide)){
      if(shield){
        this.returns++
        this.deflect=1
        this.skill.bounce=1
        this.skill.energy=min(100,this.skill.energy+12)
        const next=d.alive&&!d.warded?d:this.a.nearestDrone()
        const impact=from.sub(p).normalize().multiplyScalar(1.49).add(p)
        this.fx.flash(impact,1.1,aqua,12,.29)
        this.fx.halo(impact,south,3.87,cyan,.443,.06)
        this.s.audio?.arm?.('return',d.x)
        this.s.feedback={action:'反弹 ×'+this.returns,name:'能量 +12',time:.921}
        if(!next)return false
        b.origin.copy(impact);b.at.copy(impact);b.age=0;b.back=true;b.owner=next
        return true
      }
      this.damageGlow=1
      this.health=max(0,this.health-b.power)
      this.s.effects.shake=.431
      this.fx.flash(p,1.78,red,19,.278)
      this.s.audio?.arm?.('hurt',d.x)
      this.s.feedback={action:'装甲受损',name:'−'+b.power,time:1.02}
      if(!this.health){
        this.a.points=0
        this.a.finish()
      }
      return false
    }
    if(f>1.09){this.evaded++;return false}
    return true
  }
  update(dt){
    const a=this.a
    this.damageGlow=max(0,this.damageGlow-dt*2.668)
    this.deflect=max(0,this.deflect-dt*2.11)
    this.fly()
    if(!dt||a.standby)return
    if(a.nextWave>0){
      if((a.nextWave-=dt)<=0)this.spawn()
      return
    }
    if(a.elapsed>=this.nextShot){
      const list=a.drones.filter(d=>d.alive)
      if(list.length)this.attack(list[this.turn++%list.length])
    }
    this.alarm=0
    for(const d of a.drones){d.eta=50;d.stung=max(0,d.stung-dt*5.1)}
    for(let i=this.bolts.length-1;i>=0;i--){
      const b=this.bolts[i]
      if(!this.trace(b,dt))this.bolts.splice(i,1)
      else if(!b.back&&b.aim.distanceTo(this.p.p)<9){
        const left=b.warm+b.flight-b.age
        this.alarm=max(this.alarm,clamp(1-left/2.47,0,1))
      }
      if(a.results||a.nextWave>0)return
    }
  }
  draw({line,put,ring}){
    const a=this.a,t=a.elapsed,boss=this.boss,helmet=this.p.view===2
    if(a.results)return
    if(boss?.alive&&boss.warded){
      const p=boss.mesh.position
      for(const d of a.drones){
        if(!d.link||!d.alive)continue
        const q=d.mesh.position
        line(p,q,1.2,.82,violet,.78)
        line(p,q,.27,.21,cyan,.85)
        for(let i=0;i<4;i++)put(q.clone().lerp(p,(i*.25+t*.57)%1),1.886,violet,1,3)
        ring(q,south,10,.68,violet,.83,48,TAU*.821,t*2.3)
      }
      for(let j=0;j<3;j++){
        ring(p,south,27,.44,violet,.88,26,1.92,t*.94+TAU*j/3)
        ring(p,south,28.5,.77,violet,.84,16,.68,t*-.75+TAU*j/3)
      }
    }
    if(boss?.alive&&!boss.warded){
      const m=boss.mesh
      m.updateMatrixWorld(true)
      for(const s of [-1,1]){
        const age=t-this.start-boss.breakTime
        const nozzle=V(s*14,.97,10.91).applyMatrix4(m.matrixWorld)
        const trail=V(s*14,.97,24+4*sin(t*21)+smooth(age)*6).applyMatrix4(m.matrixWorld)
        line(nozzle,trail,2.38,.33,red,.96)
        put(nozzle,4.346,gold,.743,3)
      }
    }
    for(const b of this.bolts){
      const toward=b.back?b.owner.mesh.position:b.aim
      const axis=toward.clone().sub(b.origin).normalize()
      const rot=t*1.981
      if(!b.back&&b.age<b.warm){
        const f=b.age/b.warm
        put(b.origin,4+f*13,red,1,3)
        ring(b.origin,axis,17-10*f,.54,red,1,32,TAU*.925,rot)
        const aim=b.aim.clone().addScaledVector(axis,helmet?-4.2:-1.24)
        line(b.origin,aim,.798,.012,red,.416+.233*sin(t*31))
        for(let j=0;j<3;j++)ring(aim,axis,(helmet?1.98:1.49)*(1.237-.298*f),.037,red,.8,8,1.35,j*TAU/3+rot)
      }else{
        const at=b.at,h=b.back?aqua:red,dist=at.distanceTo(this.p.p)
        const width=clamp(dist*.021,.245,3.6)*(b.owner.boss?1.32:1)
        const tail=at.clone().addScaledVector(axis,-min(b.origin.distanceTo(at),b.back?52:24))
        put(at,width*3.77,h,1,3)
        line(tail,at,width*.09,width*1.16,h,1.27)
        line(tail,at,width*.048,width*.372,b.back?cyan:gold,1.166)
        if(b.back)line(b.origin,at,.028,width*.247,aqua,.867)
      }
    }
  }
}
