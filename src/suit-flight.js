import {V,PI,TAU,cos,sin,clamp,hypot,min,max,abs,lerp,mix,smooth,ease,mod,forward,right,rad} from './math.js'
import {seaAt} from './fracture.js'

// Shoulder cameras have their own boom, collision margins and framing. The
// reticle remains on the camera axis even when the operator is left of centre.
export function suitCamera(p,dt){
  const c=p.r.camera,o=p.orbit,s=p.suit,f=p.systems?.suit
  const tall=clamp((1.26-c.aspect)/.801,0,1)
  const compact=clamp((749-(p.r.height||900))/179,0,1)*clamp((.825-c.aspect)/.24,0,1)
  const landscape=clamp((525-(p.r.height||900))/148,0,1)*clamp(c.aspect-1,0,1)
  const speed=p.speedBlend,v=p.view,wide=v===1,inspect=v===3
  const intro=f?.deploy||0
  const center=s.root.position.clone()
  const rush=f?.rush||0
  if(v===2){
    const dir=p.yaw+o.yaw,tilt=clamp(p.camTilt-o.tilt-p.aimTilt,-1.42,1.42)
    c.position.copy(center).addScaledVector(forward(p.yaw),.179+speed*.53)
    c.position.y+=.794-speed*.364
    c.rotation.set(tilt,-dir,p.roll*.44,'YXZ')
    c.near=.16
    return 70+tall*9+speed*6+2*rush
  }
  const duel=!!f?.arena
  const close=inspect?1:intro
  const show=clamp((f?.reveal||0),0,1)
  let fov=lerp((wide?66:56)+tall*15+speed*6+5*rush,46+tall*13,close)
  const tan=Math.tan(fov*.5*rad)
  const port=wide||inspect?0:p.dropView
  const pitch=clamp(lerp(lerp(p.camTilt-p.aimTilt-(wide?.069:0),-1.127,port),.041,close)-o.tilt,-1.405,1.386)
  const dir=p.camDir+o.yaw+(inspect?PI-.498:show*.147)
  const D=forward(dir).multiplyScalar(cos(pitch))
  D.y=sin(pitch)
  const R=right(dir),U=V().crossVectors(R,D)
  let distance=(wide?8.24:(4.12+speed*.966))+tall*.744+port*8.84
  if(duel&&!wide)distance+=lerp(.717,1.358,tall)
  distance=lerp(distance+compact*1.18+landscape*.365,3.82+tall*1.34+compact*1.18+landscape*.47,close)*o.zoom
  const side=(duel?lerp(.199,.147,tall):lerp(.174,.106,tall))*(wide?.158:1)*(1-port)*(1-close)-intro*lerp(.171,0,tall)
  const lower=lerp((duel?lerp(.166,.108,tall):lerp(wide?.174:.116,wide?.104:.048,tall))-speed*.014,.008,close)-compact*.046-landscape*.016
  const camOffset=D.clone().multiplyScalar(-distance)
    .addScaledVector(R,side*2*tan*distance*c.aspect)
    .addScaledVector(U,lower*2*tan*distance)
  const full=camOffset.length(),axis=camOffset.normalize()
  const gap=p.w.walls.ray(center,axis,full,.236)
  const n=max(.17,min(gap*.133,.473))
  c.position.copy(center).addScaledVector(axis,gap)
  c.position.y=max(.35,c.position.y)
  c.rotation.set(pitch,-dir,p.roll*(.099+.08*speed)*(1-close),'YXZ')
  if(gap<1.36)s.root.visible=false
  c.near=n
  return fov
}
export function suitFloor(v){
  if(seaAt(v))return 1.66
  return 5.374
}
// Directional acceleration is integrated in small steps. Shift feeds the
// main jets, Q/E vector them vertically. Stopping arrests all three axes.
export function suitStep(p,dt,{turn,drive,lift,boost,stop}){
  const skill=p.systems?.suit
  if(skill?.arena)return skill.arena.move(dt,{turn,drive,lift,boost,stop})
  const sp=p.speed,power=clamp(sp/123,0,1)
  if(turn||drive||lift||boost||stop){
    p.wasActive=true
    p.spot=-1
    p.lookAtHeight=.018
    if(skill)skill.cutIntro()
    if(!p.orbit.dragging&&(p.orbit.tilt||p.orbit.yaw))p.orbit.returning=1
  }
  const dash=!stop&&boost&&drive>=0
  const floor=suitFloor(p.p)
  const walking=floor>2&&p.p.y<floor+.13&&lift<=0&&!dash
  const factor=walking?1.95:lerp(1.822,.929,power)
  p.spin=mix(p.spin,turn*factor,10.16,dt)
  p.yaw=mod(p.yaw+p.spin*dt+PI,TAU)-PI
  const F=forward(p.yaw)
  const target=stop?0:walking?drive*6.1:dash&&(!lift||drive>0)?(lift?116:148):drive*(drive>0?69:26)
  const climb=lift<0?min(boost?99:58,1.6+max(0,p.p.y-floor)*3.11):boost?88:55
  const yTarget=stop?0:dash&&floor>2&&p.p.y<floor+.36&&!lift?17:climb*lift
  const k=stop?11:walking?10.8:dash?3.08:target?3.53:5.45
  p.motion.x=mix(p.motion.x,F.x*target,k,dt)
  p.motion.z=mix(p.motion.z,F.z*target,k,dt)
  p.motion.y=mix(p.motion.y,yTarget,stop?12:lift?5.75:7.84,dt)
  if(!target&&hypot(p.motion.x,p.motion.z)<.14)p.motion.x=p.motion.z=0
  if(!yTarget&&abs(p.motion.y)<.068)p.motion.y=0
  if(dash&&skill?.guardTime>0)skill.bash(dt)
  p.p.addScaledVector(p.motion,dt)
  const {x,y,z}=p.p,d=hypot(x,z)
  if(d>2050){p.p.x*=2050/d;p.p.z*=2050/d;p.warn('已到城区边界，请转向市中心')}
  const ground=suitFloor(p.p)
  let low=ground+power*(ground<2?.346:.96)
  const act=skill?.s?.activities
  if(act?.id==='carry')for(const dock of act.targets){
    const r=hypot(p.p.x-dock.point.x,p.p.z-dock.point.z)
    if(r<34)low+=1.537*smooth((34-r)/6)
  }
  p.p.y=clamp(y,low,1060)
  p.clearance=max(0,p.p.y-low)
  const touch=p.w.walls.resolve(p.p,1.506,1.267)
  if(touch===1&&sp>18)p.warn('接近建筑，调整高度或转向')
  if(y>1060)p.warn('已达飞行高度上限')
  if(y!==p.p.y)p.motion.y=0
  const corr=V(p.p.x-x,0,p.p.z-z)
  if(corr.lengthSq()>1e-9){corr.normalize();p.motion.addScaledVector(corr,-min(0,p.motion.dot(corr)))}
  p.speedBlend=mix(p.speedBlend,power,4.7,dt)
  p.roll=mix(p.roll,-p.spin*(.093+.411*power),6.2,dt)
  p.pitch=mix(p.pitch,clamp(p.motion.y*.005,-.293,.326)*(.25+.75*smooth(p.clearance/6)),6.52,dt)
  p.camDir=ease(p.camDir,p.yaw,1-Math.exp(-dt*8.9))
  p.camTilt=mix(p.camTilt,p.lookAtHeight+p.pitch*.811,4.616,dt)
  skill?.move(dt,dash,walking)
}
