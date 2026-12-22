// Every image is a frame of the game in the standalone file. A single
// uninterrupted fight starts in chapter seven and runs to the score screen.
const {record}=require('./record.cjs')
const sequence=[
  ['白隼 K-09',3.5],['贴水飞行',3.5],['掌心连发',3],['聚能胸炮',4],['肩部齐射',4],
  ['重拳突进',4],['天幕交锋',8],['蚀星与护盾节点',9],['护盾反击',14],['月下展翼',3]
]
const stills=[
  [0,32,'33-白隼战甲'],[1,14,'34-贴水突进'],[2,21,'35-面罩视角'],[3,58,'36-聚能胸炮'],
  [4,22,'37-肩部齐射'],[5,55,'38-相位护盾'],[7,72,'39-天幕交锋'],[9,47,'40-月下展翼']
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
  const stage=({sky=0,t=0,x=0,y=107,z=1540,yaw=0,tilt=0,view=0,clean=false})=>{
    a.cancel()
    s.clear();s.damage.reset()
    p.switch('suit')
    p.place(0)
    p.clock=t
    p.p.set(x,y,z)
    p.camDir=p.yaw=yaw
    p.lookAtHeight=p.camTilt=tilt
    p.changeView(view)
    p.wasActive=true
    r.time(sky,true)
    ui.open(clean?'hidden':'play')
    p.update(0)
    ui.sync()
  }
  const smooth=x=>(x=Math.min(1,Math.max(0,x)),x*x*(3-2*x))
  window.movieFrame=([id,j,total,draw])=>{
    ui.sound.offlineNow=total/30
    if(!j){
      if(id===0){
        stage({t:.14})
        s.suit.enter()
      }else if(id===1)stage({sky:1,t:19,y:11.2,z:1480,clean:true,tilt:.039})
      else if(id===2)stage({sky:0,t:2.38,view:2,tilt:-.062})
      else if(id===3)stage({sky:1,t:17,y:127,tilt:-.074,yaw:-.988})
      else if(id===4)stage({sky:2,t:24.4,y:149,tilt:-.094})
      else if(id===5)stage({sky:0,t:8.11,y:39})
      else if(id===6){
        stage({sky:1,t:3.17})
        ui.startJob('arena')
      }else if(id===9){
        if(!a.results||a.results.value<400||ui.layer!=='achieved')throw Error('Duel did not finish')
        stage({sky:2,t:12.31,y:176,yaw:Math.PI+.474,view:3,clean:true})
      }
    }
    const f=s.suit
    let cmd={...blank}
    if(id===0&&j>86)cmd.drive=1
    if(id===1){
      cmd.boost=true
      p.orbit.dragging=true
      p.orbit.yaw=1.21*(1-smooth((j-6)/59))-.088*smooth(j/100)
      p.orbit.tilt=.036-.095*smooth((j-21)/82)
      p.orbit.zoom=.87+.27*smooth((j-28)/59)
    }
    if(id===2)s.fireHeld=j>=8&&j<30
    if(id===3){
      if(j===7){
        const point=w.structures.list.find(q=>q.name==='曜金中心'&&q.center.z>1200&&q.center.z<1400&&q.center.x>-285&&q.center.x<0).center.clone()
        point.y=169
        point.project(r.camera)
        s.pointAt(.5+.5*point.x,.5-.5*point.y)
        if(!f.use('beam',true))throw Error('No beam')
      }
      if(j===106&&!s.damage.impactCount)throw Error('Missed tower')
    }
    if(id===4){
      if(j===3&&!f.use('swarm'))throw Error('No volley')
      if(j>44){p.orbit.dragging=true;p.orbit.yaw=.273*smooth((j-44)/116)}
    }
    if(id===5){
      if(j===2)f.use('guard')
      cmd.boost=j>6&&j<87
      cmd.stop=j>=87
      p.orbit.dragging=true
      p.orbit.yaw=2.89*smooth((j-57)/51)
      p.orbit.tilt=.119*smooth((j-59)/34)
      p.orbit.zoom=1+.873*smooth((j-54)/47)
      if(j===96&&!f.rams)throw Error('Missed bridge')
    }
    if(id>=6&&id<=8)cmd=demoSteer(a)
    if(id===9){
      p.orbit.dragging=true
      p.orbit.yaw=.157+.415*smooth((j+8)/114)
      p.orbit.tilt=.042-.107*smooth(j/91)
      p.orbit.zoom=1.056-.178*smooth((j+8)/111)
    }
    advance(1/30,cmd,draw)
    if(draw&&r.gpu.getContext().getError())throw Error('Capture failed')
  }
  window.movieReport=()=>({position:[...p.position].map(Math.round),shots:s.fired,hits:s.confirmed,
    fractures:s.damage.impactCount,wave:a.wave,reflected:a.arena?.returns,score:a.results?.value,layer:ui.layer})
}
record({name:'白隼战甲',prefix:'suit',setup,sequence,stills}).catch(e=>{console.error(e.message?.slice(0,1000));process.exitCode=1})
