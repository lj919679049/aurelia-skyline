import {V,rad,heading,clamp,mod} from './math.js'

// The interactive tour and both video masters use these same camera moves.
// Character, traffic and train poses are evaluated by the normal simulation.
export function itinerary(p,portrait=false){
  const orbit=(yaw=0,tilt=0,zoom=1)=>{
    Object.assign(p.orbit,{yaw,tilt,zoom,returning:0,dragging:true})
    p.camera(0)
  }
  const eye=(from,to,fov)=>{
    const c=p.r.camera
    c.position.set(...from)
    c.up.set(0,1,0)
    c.lookAt(...to)
    c.fov=fov
    c.near=1.48
    c.updateProjectionMatrix()
    c.updateMatrixWorld(true)
    p.w.life.update(p.clock,c.position)
  }
  const E=u=>u*u*(3-2*u)
  const A=(a,b,u)=>a+(b-a)*u
  const zero={drive:0,turn:0,lift:0,boost:false,stop:false}
  const key=(drive,lift=0,turn=0,boost=false)=>({...zero,drive,lift,turn,boost})
  const train=(d,view=0,sky=0,rate=1)=>({mode:'rail',d,view,sky,rate})
  const atSpeed=(f)=>{
    p.spot=-1
    const speed=76*f
    p.motion.set(Math.sin(p.yaw)*speed,0,-Math.cos(p.yaw)*speed)
    p.speedBlend=speed/124
    p.pitch=-speed*.00039
    p.syncCraft()
  }
  const clips=[
    {name:'海湾起航',seconds:5,setup:{d:184,at:7.04},
      control:t=>key(t<.75?0:.88),
      camera:(t,u)=>orbit(A(-.112,.03,E(u)),A(-.053,-.013,u),A(1.266,.914,u))},
    {name:'玄燕 07',seconds:4,setup:{x:0,y:96,z:1171,yaw:0,tilt:2.2,at:19},init:()=>atSpeed(.787),
      control:t=>key(.787),
      camera:(t,u)=>orbit(A(-1.43,-2.798,u),-.105+.147*u,.821+.105*u)},
    {name:'贴水穿桥',seconds:4,setup:{x:0,y:8.5,z:1490,yaw:0,tilt:1.14,view:2,d:279,at:5.39},
      init:()=>atSpeed(1),control:t=>key(1),
      camera:(t,u)=>orbit(.018*Math.sin(t),-.148+.093*E(u),1)},
    {name:'弦月号',seconds:4,setup:train(243),camera:(t,u)=>orbit(A(-.175,.297,u),A(.051,.242,u),A(1.24,1.021,u))},
    {name:'潮汐港站',seconds:3,setup:train(906),camera:(t,u)=>orbit(0,.012,.997)},
    {name:'三号观景车厢',seconds:3,setup:train(313,4,0,.5),camera:(t,u)=>orbit(A(.036,-.024,u),-.005,1.)},
    {name:'双线交会',seconds:4,setup:train(1457),camera:(t,u)=>orbit(A(.169,.553,u),.219+.128*u,A(1.089,1.336,u))},
    {name:'星桥双城',seconds:4,setup:{spot:11,at:13.71},init:()=>atSpeed(.738),
      control:t=>key(.85),camera:(t,u)=>orbit(.048*(1.-u),-.079+.024*u,1.09)},
    {name:'天城瀑布',seconds:4,setup:{spot:16,sky:1,at:7.7},init:()=>atSpeed(.42),control:t=>key(.398),
      camera:(t,u)=>orbit(A(-.139,.233,u),A(-.154,-.325,E(u)),1.132)},
    {name:'东空港',seconds:4,setup:{spot:4,sky:1,at:5.5},init:()=>atSpeed(.352),
      control:t=>key(.316),camera:(t,u)=>orbit(A(.216,-.19,u),A(.137,.337,E(u)),1.288)},
    {name:'破云而上',seconds:4,setup:{x:-124,y:265,z:875,yaw:8.11,tilt:11,at:7,sky:1},
      init:()=>{atSpeed(.598);p.motion.y=39;p.pitch=.281;p.speedBlend=.422},
      control:t=>key(.598,1),camera:(t,u)=>orbit(.014,A(.076,.24,u),1.22)},
    {name:'天空之城',seconds:5,setup:{spot:2,hide:true,at:7,sky:1},
      camera:(t,u)=>{
        const turn=.416-.565*u,radius=799-u*54
        eye([radius*Math.sin(turn),513+103*u,radius*Math.cos(turn)],[0,473+29*u,0],62-3*u)
      }},
    {name:'环线夜行',seconds:4,setup:train(1265,0,2),camera:(t,u)=>orbit(A(.468,.078,u),A(.121,-.019,u),A(1.15,.916,u))},
    {name:'星空座舱',seconds:4,setup:{view:2,sky:2,x:-138,y:422,z:871,yaw:9.3,tilt:0,at:5},init:()=>atSpeed(.748),
      control:t=>key(.738),camera:(t,u)=>orbit(A(.058,-.105,u),-.124,.982)},
    {name:'月海云端',seconds:4,setup:{spot:14,sky:2,x:412,y:476,z:1156,yaw:-26,tilt:13,at:33.8},
      camera:(t,u)=>orbit(A(.051,.221,E(u)),A(.077,-.085,E(u)),A(1.563,.876,E(u)))}
  ]
  const upright=[
    {...clips[0],seconds:4,camera:(t,u)=>orbit(A(.077,-.09,u),-.041,1.112)},
    {...clips[1],seconds:3,camera:(t,u)=>orbit(A(-1.941,-2.69,u),A(-.11,.126,u),1.23)},
    {...clips[3],seconds:4,camera:(t,u)=>orbit(A(.058,.229,u),A(.056,.139,u),1.31)},
    {...clips[4],seconds:3,setup:train(942,0,0,1)},
    {...clips[5],seconds:3,setup:train(314,4,0,.5)},
    {...clips[7],seconds:4},
    {...clips[10],seconds:4},
    {...clips[11],seconds:4,camera:(t,u)=>{
      const a=.428-.175*u
      eye([1038*Math.sin(a),521+37*u,1038*Math.cos(a)],[0,485,0],79)
    }},
    {...clips[14],seconds:5,setup:{spot:14,sky:2,x:412,y:476,z:1156,yaw:-26,tilt:13,at:11,hide:true},camera:(t,u)=>orbit(A(.095,.044,u),A(.047,-.023,E(u)),.97)}
  ]
  // Keep both tours on the same world-space paths. The narrow frame uses a
  // wider chase boom to leave the launch and the palms clear of the wingtips.
  const coast={
    name:'椰风水岸',seconds:4,setup:{x:40.3,y:12.74,z:1158,yaw:0,tilt:2.25,at:7.173,d:959},
    init:()=>atSpeed(.619),control:()=>key(.619),
    camera:(t,u)=>orbit(A(portrait?.19:.326,portrait?.416:.554,E(u)),A(-.046,.053,E(u)),A(1.333,1.131,u))
  }
  const escort={
    name:'飞艇伴飞',seconds:4,setup:{spot:24,sky:1,at:17.529},
    camera:(t,u)=>orbit(A(portrait?-.052:-.206,portrait?.063:.227,E(u)),A(.092,-.038,E(u)),A(1.401,1.117,u))
  }
  clips.splice(7,0,coast)
  clips.splice(13,0,escort)
  upright.splice(5,0,coast)
  upright.splice(9,0,escort)
  return portrait?upright:clips
}

// Remember the player's own flight, station progress, gaze, light and clock.
// Browsing scenes never forces them to abandon their original position.
function mark(p){
  const state={}
  for(const key of ['clock','mode','spin','yaw','pitch','roll','camDir','camTilt','lookAtHeight',
    'speedBlend','spot','wasActive','landscape','lastGuard','guardText'])state[key]=p[key]
  state.modeView={...p.modeView}
  state.orbit={...p.orbit,dragging:false}
  const {t,multiplier,laps}=p.rail
  return {state,pos:p.p.clone(),motion:p.motion.clone(),sky:p.r.timeIndex,train:{t,multiplier,laps}}
}
function align(p){
  p.rail.update(0,p.p)
  p.update(0)
  p.rail.update(0,p.r.camera.position)
  p.r.force=true
}
function cue(p,setup,at){
  const {sky=0,mode='air',view=0,spot=0,d=241,x,y,z,yaw=0,tilt=0,hide=false,rate=1}=setup
  p.switch(mode)
  p.place(spot)
  p.changeView(view)
  p.landscape=hide
  if(x!=null){
    p.p.set(x,y,z)
    p.camDir=p.yaw=yaw*rad
    p.camTilt=p.lookAtHeight=tilt*rad
  }
  p.clock=at
  p.rail.multiplier=rate
  p.rail.go(d)
  p.r.time(sky,true)
  align(p)
}
export class CityTour {
  constructor(p,portrait=false){
    this.p=p
    this.saved=mark(p)
    this.shots=itinerary(p,portrait)
    this.index=-1
    this.elapsed=0
    this.notice=p.onNotice
    p.onNotice=()=>{}
  }
  get shot(){return this.shots[this.index]}
  seek(index,sec=0){
    const p=this.p,shot=this.shots[index]
    if(this.index!==index||sec<this.elapsed){
      cue(p,shot.setup,shot.setup.at??8.6+index*.91)
      shot.init?.()
      this.index=index
      this.elapsed=0
    }
    while(sec>this.elapsed+1e-8){
      const dt=Math.min(1/30,sec-this.elapsed)
      p.update(dt,shot.control?.(this.elapsed))
      this.elapsed+=dt
    }
    if(sec===0)p.update(0)
    shot.camera(sec,sec/shot.seconds)
    // Final eye position can differ by many metres from the chase camera.
    if(p.landscape||sec===0)p.rail.update(0,p.r.camera.position)
    p.w.detailAt(p.r.camera.position)
  }
  tick(dt){
    if(this.index<0){this.seek(0);return true}
    const next=this.elapsed+dt
    if(next<this.shot.seconds){this.seek(this.index,next);return true}
    if(this.index+1>=this.shots.length)return false
    this.seek(this.index+1,next-this.shot.seconds)
    return true
  }
  skip(direction){this.seek(mod(this.index+direction,this.shots.length))}
  close(take=false){
    const p=this.p,saved=this.saved
    p.onNotice=this.notice
    if(!take){
      Object.assign(p,saved.state)
      p.p.copy(saved.pos)
      p.motion.copy(saved.motion)
      Object.assign(p.rail,saved.train)
      p.r.time(saved.sky,true)
    }else{
      // A free camera circling the spire has no vehicle. Spawn at the eye
      // when control is taken, facing exactly the same point.
      if(p.landscape&&this.shot.setup.spot===2){
        const c=p.r.camera,F=c.getWorldDirection(V())
        p.p.copy(c.position)
        p.w.walls.resolve(p.p)
        p.camDir=p.yaw=heading(F)
        p.camTilt=p.lookAtHeight=Math.asin(clamp(F.y,-1,1))
        p.spot=-1
      }
      if(p.airborne&&p.spot===14){
        // The portrait panorama finishes with the camera looking across the
        // ship. Re-centre on the lunar disc when the player takes the controls.
        const {yaw,tilt,zoom}=p.orbit
        const gaze=p.camDir+yaw
        p.place(14)
        Object.assign(p.orbit,{yaw:gaze-p.camDir,tilt,zoom})
      }
      if(!p.airborne){
        p.p.copy(saved.pos)
        for(const key of ['spot','yaw','camDir','camTilt','lookAtHeight'])p[key]=saved.state[key]
        p.modeView.air=saved.state.modeView.air
      }else p.modeView.rail=saved.state.modeView.rail
      p.landscape=false
      p.wasActive=true
      p.orbit.dragging=false
      p.orbit.returning=1
      p.lastGuard=0
      p.guardText=''
    }
    align(p)
  }
}
