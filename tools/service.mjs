// Deterministic input for the QA flights and captured game sequences. These
// issue the same flight controls and screen-space commands as a player.
export function steer(a){
  const p=a.p,s=a.s
  const controls={drive:0,turn:0,lift:0,boost:false,stop:false}
  if(a.results)return controls
  const dz=a.next?.point?p.p.z-a.next.point.z:0
  const lift=y=>{
    const afterCoast=p.p.y+p.motion.y/4.6
    controls.lift=afterCoast<y-3?1:afterCoast>y+3?-1:0
  }
  if(a.arena){
    const f=s.suit
    if(a.arena.alarm>.59&&!f.guardTime){
      if(!f.cool.guard&&f.energy>=18)f.use('guard')
      else {
        const threat=a.arena.bolts.find(b=>!b.back&&b.aim.distanceTo(p.p)<9)
        controls.turn=threat?.aim.x>0?-1:1
      }
    }
    if(!a.nextWave){
      if(!f.cool.swarm&&f.energy>=43)f.use('swarm')
      if(!f.cool.beam&&f.energy>=62&&!f.lockClock)f.use('beam',true)
      if(f.energy>=21)s.fire()
    }
    return controls
  }
  if(a.id==='race'){
    controls.drive=1
    controls.boost=true
    lift(a.next.point.y)
  }
  if(a.id==='carry'){
    let cruise=dz>166&&a.count!==0
    const climb=cruise&&p.p.y<74
    if(cruise)lift(87)
    else lift(3)
    controls.drive=dz>16&&!climb?1:0
    if(climb&&controls.lift>0)controls.boost=true
    if(dz>237&&controls.drive)controls.boost=true
    controls.stop=dz<20&&p.motion.z< -6
  }
  if(a.id==='stamps'&&Math.abs(a.gap)<2)a.stamp()
  if((a.id==='clear'||a.defending)&&!s.cooldown&&s.ammo>0){
    const point=a.defending?a.drones.find(d=>d.alive&&!s.active.some(k=>k.hit.drone===d))?.mesh.position:a.selectBuilding()?.point
    if(point){
      const v=point.clone().project(p.r.camera)
      s.pointAt((v.x+1)*.5,(1-v.y)*.5)
      s.fire(true,true)
    }
  }
  return controls
}
