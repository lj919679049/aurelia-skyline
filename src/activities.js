import {SuitArena} from './suit-arena.js'
import {Convoy} from './convoy.js'
import {V,PI,TAU,cos,sin,abs,hypot,max,min,range,smooth,rad,mod,clamp} from './math.js'
import {objective} from './objectives.js'

// The clock advances with simulation time only, including rail acceleration.
// A menu, hidden tab or photograph never spends challenge time.
export const challenges=[
  {id:'race',name:'飞虹竞速',icon:'race',text:'穿过九道航门。漏过航门会送回上一道，罚时 3 秒。',gold:31,silver:53,total:9,unit:'航门',paint:'离子蓝'},
  {id:'intercept',name:'空域拦截',icon:'target',text:'点红框击落三波靶机。长按开火可自动锁定，射速较慢。',gold:11,silver:22,total:9,unit:'靶机',paint:'曜石金'},
  {id:'carry',name:'水上速递',icon:'parcel',text:'沿河飞往三座浮台。在台面上方降到 12 米以内，刹停 1 秒。',gold:44,silver:72,total:3,unit:'浮台',paint:'极光绿'},
  {id:'clear',name:'拆解演练',icon:'crash',text:'点标记拆除桥梁与高楼，补射残部。也可长按开火自动锁定。',gold:6.5,silver:17,total:3,unit:'目标',paint:'暮光紫'},
  {id:'stamps',name:'六站集章',icon:'stamp',text:'列车进入站台时盖章，每站一次。越靠近站台中心，得分越高。',gold:530,silver:385,total:6,unit:'车站',paint:'霜月银'},
  {id:'convoy',name:'云海护航',icon:'shield',text:'自动伴飞。击落五波来袭机，重型机需两发。脉冲可清除近敌。',gold:480,silver:365,total:5,unit:'波',paint:'苍穹黑'},
  {id:'arena',name:'天幕交锋',icon:'suit',text:'驾驶白隼战甲抵御三波敌机。横移闪避，开盾反弹，击破蚀星。',gold:480,silver:400,total:3,unit:'波',paint:'潮汐青'}
]
export const timed=a=>a?.id!=='stamps'&&a?.id!=='convoy'&&a?.id!=='arena'
export const timeText=value=>{
  let m=Math.floor(value*100+.0001)
  const pad=v=>String(v).padStart(2,'0')
  return pad(Math.floor(m/6000))+':'+pad(Math.floor(m/100)%60)+'.'+pad(m%100)
}
export const scoreText=(a,value)=>timed(a)?timeText(value):value+' 分'
export const rank=(a,v)=>timed(a)?v<=a.gold?'S':v<=a.silver?'A':'B':v>=a.gold?'S':v>=a.silver?'A':v>0?'B':'—'
const gates=[
  [0,115,1313,31],[0,118,991,41],[-5,93,615,36],[-16,64,187,32],[14,68,-198,32],
  [2,108,-554,36],[0,139,-914,39],[0,194,-1169,36],[0,258,-1550,43]
]
const ports=[[0,0,986],[0,0,429],[0,0,-470]]
const saveKey='aurelia.bay.career.2'
const projected=V(),ray=V(),towards=V()
const paintCodes=[
  [0xf23b16,0xff5623,0xa81c12,0x132838,0xe9eef1],
  [0x0684ff,0x41c6ff,0x164bdb,0x0d1c39,0xfefbff],
  [0xd28b23,0xffb63b,0x846231,0x111720,0x27313a],
  [0x18e1a8,0x36fbd2,0x1b9c91,0x152630,0xe9fbf4],
  [0x814fff,0xce66f9,0x4623d5,0x241544,0xffbda3],
  [0xe1ebed,0xffffff,0x7b8d9e,0x333547,0x182431],
  [0x132333,0x203449,0x041322,0x329eaf,0x85fff1],
  [0x11838f,0x0ad7cc,0x015068,0x001b34,0xbaffef]
]
export const colors=paintCodes.map(arr=>'#'+arr[1].toString(16).padStart(6,'0'))
export class Activities{
  constructor(flight){
    this.s=flight
    this.p=flight.p
    this.w=flight.w
    this.job=null
    this.convoy=null
    this.arena=null
    this.meshes=[]
    this.drones=[]
    this.targets=[]
    this.geometry={}
    this.results=null
    this.records={}
    this.palette=0
    this.message=null
    this.onFinish=()=>{}
    this.onChange=()=>{}
    try{
      const save=JSON.parse(localStorage.getItem(saveKey)||'{}')
      for(const j of challenges){
        const v=save[j.id]
        if(Number.isFinite(v)&&v>0&&(timed(j)||v<=600))this.records[j.id]=v
      }
      if(Number.isInteger(save.paint)&&this.canPaint(save.paint))this.paint(save.paint)
    }catch{}
  }
  save(){
    try{localStorage.setItem(saveKey,JSON.stringify({...this.records,paint:this.palette}))}catch{}
  }
  canPaint(i){return i===0||!!this.records[challenges[i-1]?.id]}
  paint(n){
    if(!this.canPaint(n))return
    this.p.suit?.paint(n)
    this.palette=n
    const src=paintCodes[0],hues=paintCodes[n]
    for(const item of [this.w.ship.body,this.w.cockpit?.wings]){
      if(!item)continue
      const attr=item.geometry.getAttribute('pigment'),a=attr.array
      const origin=item.basePaint??=a.slice()
      for(let i=0;i<a.length;i+=4){
        const old=origin[i]<<16|origin[i+1]<<8|origin[i+2]
        const k=src.indexOf(old)
        if(k<0)continue
        const c=hues[k]
        a[i]=c>>16;a[i+1]=c>>8;a[i+2]=c
      }
      attr.needsUpdate=true
    }
    this.w.r.force=true
    this.save()
  }
  get id(){return this.job?.id}
  get defending(){return this.id==='intercept'||this.id==='convoy'||this.id==='arena'}
  get next(){return this.targets[this.count]}
  get point(){
    if(!this.job||this.results)return null
    if(this.id==='stamps')return this.w.route.stops[this.count]?.p
    if(this.defending)return this.nearestDrone()?.mesh.position
    return this.next?.point
  }
  make(name,at,scale){
    const m=objective(this.w,this.geometry,name,at,scale)
    this.meshes.push(m)
    return m
  }
  release(){
    for(const mesh of this.meshes)this.w.scene.remove(mesh)
    this.meshes.length=this.drones.length=this.targets.length=0
  }
  cancel(){
    if(!this.job)return
    this.convoy?.dispose()
    this.convoy=null
    this.arena=null
    this.release()
    this.s.clear()
    this.job=null;this.results=null;this.message=null
    this.p.dropView=0
    this.onChange()
  }
  start(id){
    const job=challenges.find(q=>q.id===id)
    if(!job)return
    this.cancel()
    const p=this.p
    this.s.damage.reset()
    this.s.clear()
    p.switch(id==='stamps'?'rail':id==='arena'||p.armored?'suit':'air')
    p.landscape=false
    p.wasActive=true
    this.job=job
    this.count=this.elapsed=this.points=this.dwell=this.wave=this.hits=0
    this.resultDelay=this.nextWave=0
    this.chips=[]
    this.standby=id!=='stamps'
    this.results=this.message=null
    if(id==='stamps'){
      p.rail.multiplier=2
      p.modeView.rail=0
      p.gotoStation(0)
      this.gap=249
    }else{
      p.place(0)
      p.spot=-1
      if(id==='arena')this.arena=new SuitArena(this)
      if(id==='convoy'){
        p.place(24)
        p.update(0)
        this.convoy=new Convoy(this)
      }
      if(id==='race'){
        this.targets=gates.map(([x,y,z,r])=>({point:V(x,y,z),r}))
        this.showGates()
        p.camTilt=p.lookAtHeight=0
      }
      if(id==='carry'){
        p.p.set(0,81,1182)
        p.camTilt=p.lookAtHeight=-.165
        this.flat=Math.abs(p.p.z-ports[0][2])
        this.targets=ports.map(a=>{
          const point=V(...a)
          return {point,mesh:this.make('pad',point)}
        })
      }
      if(id==='intercept'){
        this.spawnWave()
        p.camTilt=p.lookAtHeight=.073
      }
      if(id==='clear'){
        const tall=clamp((1.14-p.r.camera.aspect)/.68,0,1)
        p.p.set(0,133+60*tall,1640+371*tall)
        p.camTilt=p.lookAtHeight=-.069
        this.targets=[['白浪桥',0,1231],['曜金中心',-206,1306],['连廊双塔',212,1319]].map(([name,x,z])=>{
          const body=this.w.structures.list.find(s=>s.name===name&&hypot(s.center.x-x,s.center.z-z)<42)
          const point=body.center.clone()
          if(body.kind==='bridge')point.y=44
          return {body,point}
        })
      }
      this.prev=p.p.clone()
    }
    p.update(0)
    this.w.r.force=true
    this.s.audio?.chime([554,831,1108])
    this.onChange()
  }
  signal(text,good=true,duration=1.14){
    this.message={text,time:duration,good}
    this.s.audio?.chime(good?[932,1244]:[370,277])
  }
  finish(){
    if(this.results||!this.job)return
    const a=this.job,last=this.records[a.id],v=timed(a)?Math.max(.01,Math.floor(this.elapsed*100)/100):this.points
    const record=v>0&&(!last||(timed(a)?v<last:v>last))
    const unlock=record&&!last
    this.results={job:a,value:v,rank:rank(a,v),record,unlock,last}
    if(record){this.records[a.id]=v;this.save()}
    this.s.fireHeld=false
    this.s.audio?.chime(v>0?[554,698,831,1108,1397]:[392,311,247])
    this.resultDelay=1.72
    this.message=null
  }
  showGates(){
    this.releaseGates()
    for(let i=0;i<3;i++){
      const t=this.targets[this.count+i]
      if(t)t.mesh=this.make(i?'next':'gate',t.point,t.r)
    }
  }
  releaseGates(){
    for(const m of this.meshes)this.w.scene.remove(m)
    this.meshes.length=0
  }
  race(dt){
    const t=this.next,q=t.point,p=this.p,v=p.p
    const before=this.prev.z-q.z,after=v.z-q.z
    t.mesh.rotation.z=-.18*this.elapsed
    if(before>=0&&after<=0&&before>after){
      const a=this.prev.clone().lerp(v,before/(before-after))
      const d=hypot(a.x-q.x,a.y-q.y)
      if(d<=t.r+.24){
        this.count++
        this.signal((d<t.r*.37?'正中圆心':'通过航门')+'  '+this.count+' / '+gates.length)
        this.showGates()
        if(this.count===this.job.total)this.finish()
        return
      }
    }
    if(after<-58){
      const at=this.targets[this.count-1]?.point||V(0,107,1540)
      p.p.copy(at);p.yaw=0;p.stop();p.resetLook();p.camTilt=0
      p.update(0);this.w.r.force=true
      this.elapsed+=3
      this.signal('错过航门   +3 秒',false,1.84)
    }
  }
  carry(dt){
    const t=this.next,q=t.point,p=this.p
    const d=this.flat=hypot(p.p.x-q.x,p.p.z-q.z)
    const under=d<=23
    this.dwell=under&&p.p.y<=12.01&&p.speed<7.41?min(1,this.dwell+dt):0
    if(this.dwell<.9999)return
    this.dwell=0;this.count++
    this.signal('货物已送达   '+this.count+' / '+ports.length,true,1.54)
    if(this.count===this.job.total)this.finish()
  }
  spawnWave(){
    this.release()
    this.wave++
    this.nextWave=0
    for(let i=0;i<3;i++){
      const m=this.make('drone',V(),1.48)
      const d={i,alive:true,mesh:m}
      this.drones.push(d)
    }
    this.waveStart=this.elapsed
    this.flyDrones()
    if(this.wave>1)this.signal('第 '+this.wave+' 波   发现靶机')
  }
  flyDrones(){
    const t=this.elapsed-this.waveStart
    for(const {i,alive,mesh} of this.drones){
      if(!alive)continue
      const a=i*2.712+this.wave*1.221,h=t*(.706+this.wave*.233)+a
      mesh.position.set((i-1)*45+21*cos(h),133+(i%2)*46+17*sin(h*1.676)+12*(this.wave-1),
        1276-i*126-54*(this.wave-1)+65*sin(t*.58+a))
      mesh.rotation.set(.137*sin(h*.91),PI+.338*cos(h),.38*sin(h),'YXZ')
    }
  }
  nearestDrone(){
    let d=1e10,chosen
    for(const q of this.drones){
      if(!q.alive||q.warded)continue
      const l=q.mesh.position.distanceToSquared(this.p.p)
      if(l<d){chosen=q;d=l}
    }
    return chosen
  }
  // A homing round won't reserve an already engaged target. Check target
  // visibility against its own line of sight, not the centre of the camera.
  selectDrone(x,y,auto){
    if(!this.defending||this.results)return null
    const cam=this.p.r.camera,o=cam.position
    let best=Infinity,hit=null
    for(const q of this.drones){
      if(!q.alive||auto&&q.warded)continue
      if(!this.arena&&(this.s.active.some(s=>s.hit.drone===q)||this.s.suit?.pending.some(s=>s.hit.drone===q)))continue
      if(this.arena&&auto&&q.hp<=this.arena.reserved(q))continue
      const pt=q.mesh.position,d=pt.distanceTo(o)
      projected.copy(pt).project(cam)
      const uv=projected
      if(uv.z>1||uv.z<-1||d>1750)continue
      const r=hypot((uv.x+1-2*x)*cam.aspect,1-2*y-uv.y)
      // A formation can span most of the view. In escort mode a held
      // trigger should still acquire the first pair at maximum separation.
      if((this.convoy||this.arena)&&auto&&(abs(uv.x)>1.015||abs(uv.y)>1.015))continue
      const reach=auto?(this.convoy||this.arena?1.89:.896):max(.083,(q.boss?34.5:22.19)/d)
      const cost=this.convoy&&auto?q.eta+r*.112:r
      if(r>reach||cost>best)continue
      ray.copy(pt).sub(o).normalize()
      if(this.w.structures.trace(o,ray,d-4.75))continue
      hit={point:pt.clone(),distance:d,drone:q}
      best=cost
    }
    return hit
  }
  strikeDrone(d,kind){
    if(this.results||!this.defending||!d.alive||!this.drones.includes(d))return false
    if(this.arena)return this.arena.down(d,kind)
    if(this.convoy)return this.convoy.down(d)
    d.alive=d.mesh.visible=false
    this.count++
    this.s.feedback={action:'击落',name:'无人靶机',time:1.152}
    if(this.count>=this.job.total)this.finish()
    else if(this.count%3===0)this.nextWave=.752
    return true
  }
  // Resolve the actual facade and its new silhouette after every hit.
  selectBuilding(){
    if(this.id!=='clear'||this.results)return null
    const c=this.p.r.camera,o=c.position
    const {body,point}=this.next
    if(this.s.active.some(q=>q.hit.body===body)||this.s.suit?.pending.some(q=>q.hit.body===body))return false
    const pos=projected.copy(point).project(c)
    if(pos.z>1||abs(pos.x)>1.36||abs(pos.y)>1.11)return null
    const variants=body.kind==='bridge'?[[0,0],[0,-.55],[0,-.94],[0,-.38],[-15,-.34],[12,-.4]]:[[0,0],[-26,0],[26,0],[0,-11],[-37,0],[37,0],[0,.6]]
    for(const [dx,h] of variants){
      towards.copy(point)
      towards.x+=dx;towards.y=max(body.base+1.3,point.y+h)
      const q=this.w.structures.trace(o,ray.copy(towards).sub(o).normalize(),2040)
      if(q?.body===body)return q
    }
    return null
  }
  structureHit(s){
    if(this.id!=='clear'||this.results)return
    const ix=this.targets.findIndex(t=>t.body===s)
    if(ix<0)return
    const target=this.targets[ix]
    if(s.gone){
      this.targets.splice(ix,1)
      this.targets.unshift(target)
      this.count++
      this.signal(s.name+'   拆除完成')
      if(this.count===this.job.total)this.finish()
    }else{
      target.point.y=(s.base+s.limit)*.5
      this.signal('继续瞄准下方残部')
    }
  }
  stationGap(){
    const l=this.w.route.length
    return mod(this.w.route.stops[this.count].d-this.p.rail.hero.d+l/2,l)-l/2
  }
  stamp(){
    if(this.id!=='stamps'||this.results)return
    const diff=abs(this.stationGap())
    if(diff>110){this.signal('还未进站',false,.752);return}
    const points=clamp(Math.round(101-diff*.912),1,100)
    this.chips.push(points)
    this.points+=points
    this.signal((points>=90?'完美盖章   +':'盖章   +')+points,true,1.63)
    this.hits++
    this.count++
    if(this.count===this.job.total)this.finish()
    else this.gap=this.stationGap()
  }
  update(dt){
    if(!this.job)return
    if(this.results){
      this.convoy?.update(dt)
      if(this.resultDelay>0){
        this.resultDelay-=dt
        if(this.resultDelay<=0)this.onFinish(this.results)
      }
      return
    }
    if(this.standby){
      if(this.arena&&!this.s.fired){this.arena.update(0);return}
      if(this.convoy&&!this.s.fired){this.convoy.update(0);return}
      if(this.p.speed<.1&&!this.s.fired&&abs(this.p.spin)<.01)return
      this.standby=false
    }
    this.elapsed+=dt
    if(this.message){
      this.message.time-=dt
      if(this.message.time<=0)this.message=null
    }
    if(this.arena)this.arena.update(dt)
    else if(this.convoy)this.convoy.update(dt)
    else if(this.id==='race')this.race(dt)
    else if(this.id==='intercept'){
      this.flyDrones()
      if(this.nextWave>0&&(this.nextWave-=dt)<=0)this.spawnWave()
    }else if(this.id==='carry')this.carry(dt)
    else if(this.id==='stamps'){
      this.gap=this.stationGap()
      if(this.gap< -110){
        this.signal('错过车站',false)
        this.chips.push(0)
        this.count++
        if(this.count===this.job.total)this.finish()
        else this.gap=this.stationGap()
      }
    }
    if(this.prev)this.prev.copy(this.p.p)
  }
}
