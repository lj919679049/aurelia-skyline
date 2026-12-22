// Capture the real, composited game window in a fresh offline browser context.
// The manual clock takes the normal 30 Hz update path. HUD instruments, hit
// effects, challenge logic and spatial audio all share one simulation time.
const {record}=require('./record.cjs')
const sequence=[
  ['白浪桥',4],['断层与坍落',6],['贴水穿桥',5],['飞虹竞速',6],['空域拦截',11],
  ['挑战与涂装',2],['水上速递',6],['六站集章',5],['云海护航',7],['飞艇伴飞',4]
]
function setup(seconds){
  const s=systems,p=pilot,r=renderer,a=ui.activities
  ui.selectQuality('fine')
  ui.open('play')
  ui.sound.init(new OfflineAudioContext(2,48000*seconds,48000))
  ui.sound.offlineNow=0
  ui.sound.enabled=true
  ui.sound.apply()
  ui.notify=()=>{}
  p.wasActive=true
  ui.sync()
  const blank={turn:0,lift:0,drive:0,boost:false,stop:false}
  const stage=(spot,sky,t)=>{
    a.cancel()
    s.reset()
    p.clock=t
    p.switch('air')
    p.place(spot)
    p.wasActive=true
    r.time(sky,true)
    ui.open('play')
    p.update(0)
    ui.sync()
  }
  const aim=target=>{
    const pos=target.clone().project(r.camera)
    s.pointAt(.5+.5*pos.x,.5-.5*pos.y)
  }
  let landmark
  window.movieFrame=([id,j,total,draw])=>{
    ui.sound.offlineNow=total/30
    if(j===0){
      if(id===0){
        stage(0,0,.23)
        p.p.set(0,69,1362)
        p.camTilt=p.lookAtHeight=-.198
        p.update(0)
        w.rail.go(244)
      }
      if(id===1){
        stage(0,0,8.77)
        p.rotate(.627,0)
        p.zoom(1.134);p.camera(0)
        landmark=w.structures.list.find(b=>b.name==='曜金中心'&&b.center.z>1200&&b.center.z<1400&&b.center.x>-285&&b.center.x<0)
      }
      if(id===2){
        stage(1,1,8.49)
        p.camTilt=p.lookAtHeight=.032
      }
      if(id===3){
        r.time(0,true)
        ui.startJob('race')
      }
      if(id===4){
        r.time(1,true);ui.startJob('intercept')
      }
      if(id===5){
        if(!a.results||!a.canPaint(2))throw Error('Incomplete intercept')
        ui.action('jobs')
      }
      if(id===6){
        ui.startJob('carry')
        r.time(0,true)
      }
      if(id===7){
        ui.startJob('stamps')
        r.time(2,true)
        ui.sound.lastBell=-20
      }
      if(id===8){
        stage(24,1,14.8)
        ui.startJob('convoy')
      }
      if(id===9)stage(24,1,21.8)
    }
    let cmd=blank
    if(id===0&&j===20)s.fire()
    if(id===0&&j===90&&s.damage.lastHit?.name!=='白浪桥')throw Error('Unexpected bridge '+JSON.stringify(s.damage.lastHit))
    if(id===1){
      if((j>=4&&j<=21)||(j>=73&&j<=93)){
        const center=landmark.center.clone()
        center.y=j<=21?191.6:68.25
        aim(center)
        if(j===21||j===93)s.fire(true,true)
      }
      if(j===175&&!landmark.gone)throw Error('Tower not cleared')
    }
    if(id===2)cmd={...blank,drive:1,lift:j<59?-1:0}
    if(id===3||id===6||id===7)cmd=demoSteer(a)
    if(id===4&&j>=7&&!a.results){
      const next=a.drones.find(d=>d.alive&&!s.active.some(m=>m.hit.drone===d))
      if(next){
        aim(next.mesh.position)
        if(j>=16&&s.ammo>0&&!s.cooldown)s.fire(true,true)
      }
    }
    if(id===5&&j===25)document.querySelector('[data-paint="2"]').click()
    if(id===8){
      if(j===16)s.fire()
      if(j===67)a.convoy.activate()
      if(a.wave===2&&j>=151&&j%17===0){
        const d=a.drones.find(d=>d.alive&&!s.active.some(m=>m.hit.drone===d))
        if(d){aim(d.mesh.position);s.fire(true,true)}
      }
      if(j===207&&a.count<2)throw Error('Incomplete escort '+a.count)
    }
    if(id===9){
      const u=j/120
      p.orbit.yaw=-.206+.327*u
      p.orbit.zoom=1.273-u*.156
      p.orbit.tilt=.088-.114*u
    }
    advance(1/30,cmd,draw)
    if(draw&&r.gpu.getContext().getError())throw Error('Capture failed')
  }
  window.movieReport=()=>({p:[...p.position].map(Math.round),shots:s.fired,hits:s.confirmed,progress:a.count,rank:a.results?.rank,layer:ui.layer})
}
record({name:'飞行与挑战',prefix:'play',setup,sequence}).catch(e=>{console.error(e);process.exitCode=1})
