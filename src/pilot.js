import {buildSuit} from './suit-model.js'
import {suitStep,suitCamera} from './suit-flight.js'
import {lanes,hullPosition} from './fleet.js'
import {observationSeat} from './saloon.js'
import {V,PI,TAU,cos,sin,atan2,hypot,rad,mix,clamp,abs,min,max,smooth,mod,lerp,forward,right,heading,UP,ease,angleDiff} from './math.js'
import {LANE,CAR} from './train.js'

// Camera headings and flight positions are world coordinates, without any
// dependence on the current viewport size or render resolution.
// Formation flight holds a slot outboard of the uppermost orbital liner.
// Use the same position and clock as the rendered vessel so stopping the
// game or temporarily switching to the train does not disturb the spacing.
export function escortPose(t){
  const spec=lanes[6]
  const [r,h,az,speed]=spec,a=az+t*speed/r
  const target=hullPosition(spec,t)
  const p=target.clone().add(V(sin(a)*189-cos(a)*71,35,cos(a)*189+sin(a)*71))
  const vel=V(speed*p.z/r,3.785*.215*cos(.215*t+az*2),-speed*p.x/r)
  return {p,vel,yaw:heading(target.clone().sub(p)),tilt:-.176}
}
const formation=escortPose(0)
export const SPOTS=[
  {name:'弦月湾',en:'LUNA BAY',p:[0,107,1540],yaw:0,tilt:2.9},
  {name:'飞虹桥',en:'RAINBOW BRIDGE',p:[0,53,971],yaw:0,tilt:11},
  {name:'天空之城',en:'SKY CITY',p:[-142,421,755],yaw:10,tilt:-2.5},
  {name:'天穹之巅',en:'ZENITH',p:[315,726,400],yaw:-35,tilt:-12},
  {name:'东空港',en:'SKYPORT',p:[457,470,217],yaw:-44,tilt:-9},
  {name:'镜湖水岸',en:'MIRROR LAKE',p:[-931,68,0],yaw:90,tilt:9},
  {name:'星桥北岸',en:'NORTH BANK',p:[0,192,-1286],yaw:180,tilt:3},
  {name:'白帆湾',en:'SAIL BAY',p:[1508,114,0],yaw:-90,tilt:4},
  {name:'潮汐音乐厅',en:'CONCERT HALL',p:[450,103,1138],yaw:29.3,tilt:-26.6},
  {name:'白帆双塔',en:'SAIL TOWERS',p:[1139,147,223],yaw:131.4,tilt:-7.13},
  {name:'云庭植物园',en:'CONSERVATORY',p:[1082,101,-932],yaw:-137,tilt:-31},
  {name:'星桥双城',en:'NOVA ARCH',p:[-607,112,-1174],yaw:180,tilt:2.8},
  {name:'镜湖之眼',en:'LAKE EYE',p:[-1153,83,-407],yaw:102.39,tilt:-6.28},
  {name:'望月台',en:'OBSERVATORY',p:[-786,124,1175],yaw:-17.3,tilt:-6.8},
  {name:'月海云端',en:'LUNAR SEA',p:[412,476,1156],yaw:-21.9,tilt:13},
  {name:'贴水航道',en:'WATERWAY',p:[0,11,1500],yaw:0,tilt:7},
  {name:'天城瀑布',en:'SKYFALL',p:[142,93,454],yaw:-16,tilt:14},
  {name:'椰风水岸',en:'PALM QUAY',p:[51,11,1195],yaw:27.68,tilt:2.49,sky:0},
  {name:'夕照长堤',en:'SUNSET PROMENADE',p:[47,14,1009],yaw:19.253,tilt:1.48,sky:1},
  {name:'镜湖沙滩',en:'MIRROR BEACH',p:[-943,17,-50],yaw:79,tilt:-4},
  {name:'星桥船埠',en:'NOVA MARINA',p:[-38,13,-1796],yaw:-147,tilt:-2},
  {name:'月华喷泉',en:'GARDEN SPRINGS',p:[74,29,398],yaw:151,tilt:-7.3},
  {name:'垂直森林',en:'GREEN TERRACES',p:[876,10,22],yaw:59,tilt:5},
  {name:'北湾巨月',en:'NORTH MOON',p:[17,12,-865],yaw:16,tilt:6,sky:1},
  {name:'飞艇伴飞',en:'FORMATION FLIGHT',p:formation.p.toArray(),yaw:formation.yaw/rad,tilt:formation.tilt/rad,escort:true}
]
export const angles={suit:['追随','远景','面罩','展翼'],air:['尾随','广角','座舱','俯瞰'],rail:['追车','车顶','前窗','全列','观景席']}
export const speedSteps=[1,1.5,2,.5]
const cap=2050
function empty(){return{turn:0,drive:0,lift:0,boost:false,stop:false}}
export class Pilot{
  constructor(world){
    this.w=world
    this.mode='air'
    this.r=world.r
    this.ship=world.ship
    this.rail=world.rail
    this.modeView={air:0,rail:0,suit:0}
    this.suit=null
    this.clock=0
    this.orbit={yaw:0,tilt:0,zoom:1,dragging:false,returning:0}
    this.camDir=0
    this.lastGuard=0
    this.guardText=''
    this.wasActive=false
    this.dropView=0
    this.landscape=false
    this.aimTilt=0;this.aimHold=0;this.aimGoal=0
    this.p=V()
    this.motion=V()
    this.place(0)
    this.onNotice=()=>{}
  }
  get airborne(){return this.mode!=='rail'}
  get armored(){return this.mode==='suit'}
  get view(){return this.modeView[this.mode]}
  get escorting(){return this.airborne&&SPOTS[this.spot]?.escort===true}
  holdFormation(){
    const {p,vel,yaw,tilt}=escortPose(this.clock)
    this.p.copy(p)
    this.motion.copy(vel)
    this.yaw=this.camDir=yaw
    this.camTilt=this.lookAtHeight=tilt
    this.pitch=.019
    this.roll=-.074
    this.spin=.033
    this.speedBlend=.25
  }
  get title(){return angles[this.mode][this.view]}
  get speed(){
    return this.airborne?this.motion.length():this.rail.hero.speed
  }
  get bearing(){
    return this.airborne?this.yaw:heading(this.w.route.frame(this.rail.hero.d,LANE).f)
  }
  get position(){return this.airborne?this.p:this.rail.hero.cars[0].m.position}
  get visiblePosition(){return this.r.camera.position}
  resetLook(){
    Object.assign(this.orbit,{yaw:0,tilt:0,zoom:1,dragging:false,returning:0})
  }
  place(i){
    const u=SPOTS[i]
    this.p.set(...u.p)
    this.motion.set(0,0,0)
    this.w.walls.resolve(this.p)
    this.yaw=u.yaw*rad
    this.pitch=0
    this.spin=0
    this.roll=0
    this.camDir=this.yaw
    this.lookAtHeight=u.tilt*rad
    this.camTilt=this.lookAtHeight
    this.speedBlend=0
    this.modeView.air=this.modeView.suit=0
    this.aimTilt=this.aimHold=this.aimGoal=this.dropView=0
    this.resetLook()
    this.r.force=true
    this.spot=i
    if(this.escorting)this.holdFormation()
    this.syncCraft()
  }
  stop(){
    this.motion.set(0,0,0)
    this.pitch=0;this.roll=0;this.spin=0
    this.speedBlend=0
    this.camDir=this.yaw
  }
  gotoStation(id){
    const {route}=this.w
    this.rail.go(route.stops[id].d-249)
    this.rail.update(0,this.r.camera.position)
    this.resetLook()
    this.r.force=true
  }
  reset(){
    if(this.airborne)this.place(0)
    else{
      this.rail.go(241)
      this.rail.update(0,this.r.camera.position)
      this.rail.multiplier=1
      this.modeView.rail=0
      this.resetLook()
      this.r.force=true
    }
  }
  switch(mode){
    if(mode===this.mode)return
    if(mode==='suit'&&!this.suit){
      this.suit=buildSuit(this.r)
      this.suit.paint(this.systems?.activities?.palette||0)
    }
    if(this.armored||mode==='suit'){
      if(mode==='suit')this.systems?.arm?.()
      this.systems?.clear?.()
      this.modeView.suit=0
    }
    this.mode=mode
    if(mode==='air'){
      this.p.y=max(this.p.y,2.37+4.19*smooth((min(abs(this.p.x),abs(this.p.z))-55)/21))
      this.w.walls.resolve(this.p,6.225,3.257)
    }
    this.stop()
    this.resetLook()
    this.r.force=true
    this.wasActive=true
    this.guardText=''
    this.syncCraft()
  }
  changeView(next=(this.view+1)%angles[this.mode].length){
    if(this.armored)this.systems?.suit?.cutIntro()
    this.modeView[this.mode]=next
    this.resetLook()
    this.r.force=true
    this.wasActive=true
    this.syncCraft()
    this.onNotice(this.title+'视角','view')
  }
  cruiseRate(step=1){
    const r=this.rail
    const idx=speedSteps.indexOf(r.multiplier)
    r.multiplier=speedSteps[mod(idx+step,speedSteps.length)]
    this.onNotice('巡航速度  ×'+r.multiplier,'speed')
  }
  warn(text){
    if(this.clock-this.lastGuard>3.52||this.guardText!==text){
      this.guardText=text;this.lastGuard=this.clock
      this.onNotice(text,'guard')
    }
  }
  update(dt,input=empty()){
    // Substeps stop a boost from skipping through a narrow elevated road.
    if(dt>0){
      this.clock+=dt
      const job=this.systems?.activities
      const landing=job?.id==='carry'&&job.point&&this.view===0&&!this.orbit.dragging
      const close=landing?1-smooth((hypot(job.point.x-this.p.x,job.point.z-this.p.z)-37)/128):0
      this.dropView=mix(this.dropView,close,3.37,dt)
      this.aimHold=max(0,this.aimHold-dt)
      if(this.orbit.dragging)this.aimHold=0
      this.aimTilt=mix(this.aimTilt,this.aimHold?this.aimGoal:0,this.aimHold?6.36:2.16,dt)
      if(this.escorting&&(input.turn||input.drive||input.lift||input.boost||input.stop)){
        if(job?.id==='convoy')this.orbit.returning=1
        else{
          this.spot=-1
          this.onNotice('已脱离编队')
        }
      }
      if(this.airborne&&!this.escorting){
        const steps=Math.ceil(dt/.012)
        for(let i=0;i<steps;i++)this.step(dt/steps,input)
      }
      this.rail.update(dt,this.r.camera.position)
    }
    if(this.escorting)this.holdFormation()
    this.syncCraft()
    this.camera(dt)
    this.w.life.update(this.clock,this.r.camera.position)
    this.w.detailAt(this.r.camera.position)
    this.w.rotor.rotation.y=-this.clock*.093
    for(const update of this.w.mechanisms)update(this.clock)
  }
  step(dt,{turn,drive,lift,boost,stop}){
    if(this.armored)return suitStep(this,dt,{turn,drive,lift,boost,stop})
    const speed=this.motion.length(),power=clamp(speed/124,0,1)
    if(turn||drive||lift||boost||stop){
      this.wasActive=true
      this.spot=-1
      this.lookAtHeight=2.2*rad
      if(!this.orbit.dragging&&(this.orbit.tilt||this.orbit.yaw))this.orbit.returning=1
    }
    this.spin=mix(this.spin,turn*lerp(1.38,.805,power),7.16,dt)
    this.yaw=mod(this.yaw+this.spin*dt+PI,TAU)-PI
    const F=forward(this.yaw)
    const target=(stop?0:boost&&drive>=0&&(!lift||drive>0)?130:drive>0?drive*76:drive*29)
    const coast=min(abs(this.p.x),abs(this.p.z))
    const minH=2.37+4.19*smooth((coast-55)/21)
    const drop=lift<0?min(boost?65:48,2.47+max(0,this.p.y-minH)*2.137):boost?58:39
    const rise=stop?0:lift*drop
    const tau=stop?7.5:target===0?1.96:target*F.dot(this.motion)<0?3.635:1.36
    this.motion.x=mix(this.motion.x,F.x*target,tau,dt)
    this.motion.z=mix(this.motion.z,F.z*target,tau,dt)
    this.motion.y=mix(this.motion.y,rise,stop?9:lift?2.91:4.6,dt)
    if(!target&&hypot(this.motion.x,this.motion.z)<.199)this.motion.x=this.motion.z=0
    if(!rise&&abs(this.motion.y)<.049)this.motion.y=0
    this.p.addScaledVector(this.motion,dt)
    let x0=this.p.x,y0=this.p.y,z0=this.p.z
    const d=hypot(x0,z0)
    if(d>cap){
      this.p.x*=cap/d;this.p.z*=cap/d
      this.warn('已到城区边界，请转向市中心')
    }
    const clearance=2.37+4.19*smooth((min(abs(x0),abs(z0))-55)/21)
    let floor=clearance+power*.611
    const delivery=this.systems?.activities
    if(delivery?.id==='carry')for(const dock of delivery.targets){
      const d=hypot(x0-dock.point.x,z0-dock.point.z)
      if(d<34)floor+=1.63*smooth((34-d)/6)
    }
    this.clearance=max(0,y0-floor)
    this.p.y=clamp(y0,floor,1060)
    if(y0>1060)this.warn('已达飞行高度上限')
    const hit=this.w.walls.resolve(this.p,6.225,3.257)
    if(hit&&speed>10)this.warn('接近建筑，请转向或调整高度')
    if(this.p.y!==y0)this.motion.y=0
    const correction=V(this.p.x-x0,0,this.p.z-z0)
    if(correction.lengthSq()>.000000001){
      correction.normalize()
      const rejected=min(0,this.motion.dot(correction))
      this.motion.addScaledVector(correction,-rejected)
    }
    this.speedBlend=mix(this.speedBlend,power,3,dt)
    this.roll=mix(this.roll,-this.spin*(.254+power*.374)*(.212+.788*smooth(this.clearance/9)),5.7,dt)
    this.pitch=mix(this.pitch,clamp(this.motion.y*.008,-.355,.355)*(.179+.821*smooth(this.clearance/11))-target*.00039,4.6,dt)
    this.camDir=ease(this.camDir,this.yaw,1-Math.exp(-dt*(5.34+power*1.13)))
    this.camTilt=mix(this.camTilt,this.lookAtHeight+this.pitch*.842,3.28,dt)
  }
  syncCraft(){
    const {root}=this.ship
    if(this.suit){
      if(!this.armored||this.view!==2||this.landscape)this.suit.sleeves.visible=false
      this.suit.root.visible=this.armored&&this.view!==2&&!this.landscape
      if(this.armored)this.suit.pose(this,this.systems?.suit)
    }
    root.visible=this.mode==='air'&&this.view!==2&&!this.landscape
    const bob=Math.sin(this.clock*1.5)*.123*(1-this.speedBlend)
    root.position.copy(this.p).y+=bob
    root.rotation.set(this.pitch,-this.yaw,this.roll+.0098*sin(this.clock*1.342),'YXZ')
    this.ship.thrust(this.speedBlend,this.clock)
  }
  rotate(dx,dy){
    if(this.armored)this.systems?.suit?.cutIntro()
    const o=this.orbit
    o.returning=0
    o.yaw=mod(o.yaw-dx+PI,TAU)-PI
    o.tilt=clamp(o.tilt+dy,-1.19,1.112)
    this.wasActive=true
  }
  zoom(factor){this.orbit.zoom=clamp(this.orbit.zoom*factor,.56,2.874)}
  camera(dt=0){
    const c=this.r.camera,o=this.orbit
    if(o.returning&&!o.dragging){
      const a=Math.exp(-dt*4.8)
      o.yaw*=a;o.tilt*=a
      if(abs(o.yaw)+abs(o.tilt)<.002){o.yaw=0;o.tilt=0;o.returning=0}
    }
    const t=this.clock
    const tall=clamp((1.35-c.aspect)/.88,0,1),narrow=clamp((.82-c.aspect)/.39,0,1)
    let fov=60+tall*15
    let bank=0
    if(this.armored)fov=suitCamera(this,dt)
    else if(this.airborne){
      const v=this.view
      const speed=this.speedBlend
      const p=this.ship.root.position
      if(v===2){
        const yaw=this.yaw+o.yaw,tilt=clamp(this.pitch+.024-o.tilt,-1.34,1.34)
        c.position.copy(p).addScaledVector(forward(this.yaw),.85)
        c.position.y+=1.19
        c.rotation.set(tilt,-yaw,this.roll*.749,'YXZ')
        fov=71+tall*12+speed*5
      }else{
        const large=v===1,over=v===3
        fov+=speed*8.413+(large?6:over?2:0)
        const dir=this.camDir+o.yaw
        const F=forward(dir)
        let offset=(large?35.89:over?64:24.07)+narrow*9+tall*4
        const port=!over&&!large?this.dropView:0
        offset=(offset+port*23)*o.zoom
        const gap=over?0:(.312-.055*tall)*(large?.78:1)*(1-port*.56)
        let pitch=(over?-1.18:this.camTilt+(large?-.067:0)-this.aimTilt)
        // Separate horizon pitch from the camera boom so the craft is low in frame.
        const down=clamp(lerp(over?1.18:gap-pitch,1.207,port)+o.tilt,-1.08,1.44)
        const from=F.clone().multiplyScalar(-cos(down))
        from.y=sin(down)
        const dist=this.w.walls.ray(p,from,offset,1.28)
        let realDist=dist
        if(dist<8.33&&offset>9.1){
          const top=V(0,1,0)
          const room=this.w.walls.ray(p,top,18.43,.69)
          if(room>dist+4.22){
            from.lerp(top,clamp((9.1-dist)/7.07,0,1)).normalize()
            realDist=min(this.w.walls.ray(p,from,offset,1.05),max(dist,12.97))
          }
        }
        c.position.copy(p).addScaledVector(from,realDist)
        const actualPitch=Math.asin(clamp(from.y,-1,1))
        c.rotation.set(clamp(-actualPitch+gap,-1.552,1.482),-dir,this.roll*.099,'YXZ')
        if(realDist<6.89)this.ship.root.visible=false
      }
    }else{
      const {route}=this.w,d=this.rail.hero.d
      const pos=route.at(d,LANE)
      const k=1-smooth((route.stationDistance(d+18)-119)/83)
      let eye,target
      if(this.view===0){
        const {p,f,right:r}=route.frame(d,LANE)
        const scale=1+tall*.31
        eye=p.clone().addScaledVector(f,(20.57+2.41*tall)*scale).addScaledVector(r,lerp(13.22+2.67*tall,5.33,k))
        eye.y+=lerp(7.97,6.44,k)
        target=p.clone().addScaledVector(f,-3.48)
        target.y+=3.951+1.229*tall
        fov=56.6+tall*14.2
      }else if(this.view===1){
        const at=d-48.52
        const s=1-smooth((route.stationDistance(at)-115)/80)
        eye=route.at(at,LANE,lerp(10.02,6.7,s))
        target=route.at(d+22.16,LANE,7.68)
        fov=65+tall*12.2
      }else if(this.view===2){
        eye=route.at(d+11.99,LANE,3.685)
        target=route.at(d+57,LANE,4.165)
        fov=71+tall*11.5
      }else if(this.view===4){
        const seat=observationSeat(route,d)
        eye=seat.eye;target=seat.target
        bank=-Math.atan2(seat.up.dot(forward(this.bearing)),seat.up.y)
        fov=82.82+tall*6
      }else{
        const at=d-182
        const s=1-smooth((route.stationDistance(at)-110)/88)
        eye=route.at(at,LANE+lerp(11.241,5.303,s),lerp(17.38,6.686,s))
        target=route.at(d-89,LANE,5.23)
        fov=59+tall*12
      }
      // Orbit the train from all tracking views. The cab rotates in place.
      const dir=target.clone().sub(eye)
      const h=heading(dir)+o.yaw,delta=clamp(Math.atan2(dir.y,hypot(dir.x,dir.z))-o.tilt,-1.43,1.43)
      const F=forward(h).multiplyScalar(cos(delta))
      F.y=sin(delta)
      if(this.view===2||this.view===4)c.position.copy(eye)
      else c.position.copy(target).addScaledVector(F,-dir.length()*o.zoom)
      c.position.y=max(7.11,c.position.y)
      c.rotation.set(delta,-h,bank*cos(o.yaw),'YXZ')
      if(this.view===0||this.view===2)c.fov=fov
    }
    if(this.view===2||this.view===4)fov=clamp(fov*Math.sqrt(o.zoom),36,96)
    c.fov=fov
    if(!this.armored)c.near=this.view===4?.19:this.view===2?.414:this.airborne&&c.position.distanceTo(this.p)<10?.86:1.932
    c.updateProjectionMatrix()
    c.updateMatrixWorld(true)
    if(this.armored)this.suit.visor(this,this.systems?.suit)
    this.w.cockpit?.update(this,c)
    this.w.lounge?.update(this)
  }
}
