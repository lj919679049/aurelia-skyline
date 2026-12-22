import {Cluster} from './cluster.js'
import {CityTour} from './tour.js'
import {Controls} from './controls.js'
import {Soundscape} from './sound.js'
import {Navigation} from './navigation.js'
import {SKIES} from './sky.js'
import {SPOTS} from './pilot.js'
import {districtAt} from './city.js'
import {clamp} from './math.js'
const id=name=>document.getElementById(name)
const all=s=>Array.from(document.querySelectorAll(s))
const txt=(el,t)=>{if(el.textContent!==String(t))el.textContent=t}
const key=s=>s.split(' ').map(k=>'<kbd>'+k+'</kbd>').join('')
export class Interface{
  constructor(pilot){
    this.pilot=pilot
    this.w=pilot.w
    this.r=pilot.r
    this.layer='play'
    this.redraw=true
    this.notice=id('notice')
    this.ctrl=new Controls(this)
    this.sound=new Soundscape()
    this.activities=pilot.systems.activities
    this.cluster=new Cluster(this)
    this.tour=null
    this.els=Object.fromEntries(['velocity','alt','power','location','station','remaining','citysub','tips'].map(k=>[k,id(k)]))
    this.nav=new Navigation(pilot,i=>this.jump(i))
    this.quality='auto'
    this.slow=0;this.good=0;this.qualityClock=0
    this.frameClock=0
    this.announced=false
    this.lastCompass=-1
    this.start=performance.now()
    this.lastClick=0
    this.lastAudio=-1
    pilot.onSuitView=()=>this.sync()
    pilot.onNotice=(t,reason)=>this.notify(t,reason==='guard'?2050:1270)
    this.startActions()
    this.sync()
    this.update(0,true)
  }
  get frozen(){return ['map','settings','photo','jobs','achieved'].includes(this.layer)}
  notify(text,duration=1500,force=false){
    if(this.layer==='hidden'&&!force)return
    clearTimeout(this.noticeTimer)
    txt(this.notice,text)
    this.notice.classList.add('shown')
    this.noticeTimer=setTimeout(()=>this.notice.classList.remove('shown'),duration)
  }
  sync(){
    const sky=SKIES[this.r.timeIndex],audio=this.sound.enabled
    all('[data-act=sky]').forEach(b=>{
      b.querySelector('use').setAttribute('href','#i-'+['sun','dusk','moon'][this.r.timeIndex])
      const s=b.querySelector('span')
      if(s)txt(s,b.closest('#settings')?sky.name:sky.time)
      b.setAttribute('aria-label',sky.name+'，切换时段')
    })
    for(const speaker of all('.lens[data-act=audio]')){
      speaker.querySelector('use').setAttribute('href',audio?'#i-sound':'#i-mute')
      speaker.setAttribute('aria-label',audio?'关闭声音':'开启声音')
      speaker.title=(audio?'关闭声音':'开启声音')+'  M'
      speaker.setAttribute('aria-pressed',String(audio))
    }
    document.body.dataset.mode=this.pilot.mode
    document.body.dataset.view=this.pilot.title
    all('[data-quality]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.quality===this.quality)))
    const full=document.querySelector('#settings [data-act=full] span')
    if(full)txt(full,document.fullscreenElement||document.webkitFullscreenElement?'退出全屏':'全屏')
    const subject=document.querySelector('[data-act=subject]')
    const armored=this.pilot.armored
    const label=(this.pilot.landscape?'显示':'隐藏')+(armored?'战甲':'飞行器')
    subject.title=label+'  J'
    subject.querySelector('use').setAttribute('href',armored?'#i-suit':'#i-ship')
    txt(id('fire').querySelector('span'),armored?'掌炮':'发射')
    id('fire').setAttribute('aria-label',armored?'掌心连发':'发射导弹')
    id('fire').querySelector('use').setAttribute('href',armored?'#i-palm':'#i-shot')
    txt(id('thrust').querySelector('span'),armored?'突进':'加力')
    txt(id('pulse').querySelector('strong'),armored?'飞艇脉冲':'防御脉冲')
    txt(subject.querySelector('span'),label)
    subject.setAttribute('aria-label',label)
    subject.setAttribute('aria-pressed',String(this.pilot.landscape))
    this.nav.lastUpdate=-1
  }
  startActions(){
    all('[data-act]').forEach(el=>el.addEventListener('click',e=>{
      e.stopPropagation()
      el.blur()
      this.action(el.dataset.act)
    }))
    all('[data-quality]').forEach(el=>el.addEventListener('click',()=>this.selectQuality(el.dataset.quality)))
    for(const panel of [id('over'),id('chart'),id('career')]){
      panel.addEventListener('click',e=>{if(e.target===panel)this.open('play')})
    }
    document.addEventListener('fullscreenchange',()=>this.sync())
    if(!document.fullscreenEnabled&&!document.webkitFullscreenEnabled){
      const b=document.querySelector('#settings [data-act=full]')
      b.hidden=true
    }
    document.addEventListener('visibilitychange',()=>{
      this.ctrl.release()
      if(document.hidden){
        if(!this.frozen)this.open('settings')
        this.sound.pause(true)
      }else{
        this.redraw=true
        this.sound.pause(this.frozen)
      }
    })
    const fit=()=>{
      this.r.resize()
      this.redraw=true
      this.lastCompass=-1
    }
    window.addEventListener('resize',fit)
    if(window.visualViewport)window.visualViewport.addEventListener('resize',fit)
  }
  help(){
    const air=this.pilot.airborne
    const touch=this.ctrl.touch
    const escort=this.activities.id==='convoy'
    const sheet=this.pilot.armored?[
      this.activities.arena?['天幕交锋',touch?'左右推摇杆横移 · 躲开红线':key('A D')+' 横移闪避  '+key('Q E')+' 升降']:['白隼战甲',touch?'左摇杆移动，右侧升降与突进':key('W A S D')+' 移动  '+key('Q E')+' 升降'],
      ['掌炮',touch?'按住连发 · 可拖动瞄准':'点目标或按住空格连发'],
      ['胸炮 · 36 能量',(touch?'':key('F')+' ')+'轻点蓄能 · 长按增强'],
      ['齐射 · 28 能量',(touch?'':key('V')+' ')+'同时锁定 6 个目标'],
      ['护盾 · 18 能量',(touch?'':key('X')+' ')+(escort?'释放防御脉冲':this.activities.arena?'反弹来袭火力 · 回充 12':'开盾后突进可击穿楼桥')],
      ['推进与急停',touch?'按住突进，松开减速':key('Shift')+' 突进  '+key('B')+' 刹停'],
      ['视角与拍照',touch?'点镜头切换 · 暂停后拍照':key('C')+' 镜头  '+key('P')+' 拍照'],
      ['飞行器 / 高铁 / 战甲',touch?'点小地图旁的图标':key('1 2 3')]
    ]:escort?[
      ['自动伴飞','保护七号飞艇，挡住五波攻击'],
      ['点红框射击','黄色双框需要命中两次'],
      ['自动锁定',touch?'按住发射键':'按住空格'],
      ['防御脉冲',touch?'点左侧护盾清除近敌':key('X')+' 清除近敌'],
      ['调整镜头','拖动画面 · 双击回正'],
      ['退出或重试',touch?'轻点挑战进度':key('G R')]
    ]:touch?(air?[
      ['左侧摇杆','前进、倒退、转向'],['右侧按键','上升、下降、加力'],['轻点发射 / 长按','导弹 / 连发'],
      ['拖动发射键','移动准星瞄准'],['拖动画面','环顾四周'],['双指捏合 / 双击','缩放 / 回正镜头']
    ]:[
      ['环线自动巡航','点击倍速调整节奏'],['点小地图','跳至指定站点'],['拖动 · 双指捏合','环顾 · 缩放'],['双击画面','回正镜头']
    ]):[
      ...(air?[['前进 / 倒退 · 左转 / 右转',key('W S A D')],['下降 / 上升',key('Q E')+' 或 '+key('↓ ↑')],['加力 / 悬停刹车',key('Shift B')],
      ['导弹 / 精确瞄准','按住空格连发 · 点目标发射'],['重建城市',key('Y')]]:[
        ['按固定环线自动巡航','9.19 km · 6 站'],['切换巡航倍速',key('X')],['返回南侧跨河段',key('R')]
      ]),
      ['飞行 / 高铁 / 战甲 / 挑战',key('1 2 3 G')],['视角 / 时段 / 声音',key('C L M')],
      ['地图 / 拍照 / 纯净视野 / 全屏',key('Tab P H Z')],['环顾 / 缩放 / 镜头回正','拖动 · 滚轮 · 双击']
    ]
    id('shortcuts').innerHTML=sheet.map(([a,b])=>'<div><span>'+a+'</span><span>'+b+'</span></div>').join('')
  }
  makeTour(portrait){return new CityTour(this.pilot,portrait)}
  startJob(id){
    this.open('play')
    this.activities.start(id)
    this.sync()
    this.redraw=true
  }
  beginTour(){
    this.activities.cancel()
    this.pilot.systems.clear()
    this.open('tour')
    this.bellBeforeTour=this.sound.lastBell
    this.sound.lastBell=-60
    this.tour=this.makeTour(this.r.camera.aspect<.91)
    this.tour.seek(0)
    this.lastShot=-1
    this.segments=this.tour.shots.map(()=>{
      const track=document.createElement('span')
      track.append(document.createElement('i'))
      return track
    })
    id('tour-line').replaceChildren(...this.segments)
    this.tourHud()
  }
  tourHud(){
    const {index,elapsed,shot,shots}=this.tour
    if(index!==this.lastShot){
      this.lastShot=index
      this.sync()
      const two=n=>String(n).padStart(2,'0')
      txt(id('tour-no'),two(index+1)+' / '+two(shots.length))
      txt(id('tour-title'),shot.name)
      const take=document.querySelector('[data-act=take]'),air=this.pilot.airborne
      const label=air?'接管飞行':'留在高铁'
      txt(take.querySelector('span'),label)
      take.setAttribute('aria-label',label)
      take.querySelector('use').setAttribute('href',air?'#i-ship':'#i-train')
      for(let i=0;i<this.segments.length;i++){
        this.segments[i].firstChild.style.transform='scaleX('+(i<index?1:0)+')'
      }
    }
    this.segments[index].firstChild.style.transform='scaleX('+elapsed/shot.seconds+')'
  }
  endTour(take){
    if(!this.tour)return
    this.tour.close(take)
    this.tour=null
    this.sound.lastBell=take?-60:this.bellBeforeTour
    this.frameClock=1
    this.sync()
  }
  open(layer){
    if(this.tour&&layer!=='tour')this.endTour(false)
    const prev=this.layer
    if(prev==='achieved'&&layer!=='achieved')this.activities.cancel()
    if(prev==='jobs'&&this.activities.results&&layer!=='achieved')this.activities.cancel()
    this.layer=layer
    this.ctrl.release()
    this.notice.classList.remove('shown')
    document.body.dataset.layer=layer
    id('chart').hidden=layer!=='map'
    id('over').hidden=layer!=='settings'
    id('photo').hidden=layer!=='photo'
    id('journey').hidden=layer!=='tour'
    id('career').hidden=layer!=='jobs'
    id('achieved').hidden=layer!=='achieved'
    if(layer==='jobs')this.cluster.board()
    if(layer==='achieved')this.cluster.result()
    if(layer==='settings')this.help()
    if(layer==='map')this.nav.show()
    if(layer==='hidden')this.notify(this.ctrl.touch?'轻触画面恢复界面':'按 H 或轻点画面恢复界面',1590,true)
    if(prev==='photo'||layer==='photo'){
      this.pilot.landscape=false
      this.r.force=true
      this.sync()
    }
    this.sound.pause(this.frozen)
    this.nav.lastUpdate=-1
    this.redraw=true
  }
  action(type){
    const p=this.pilot
    if(this.tour&&type!=='audio'){
      if(type==='skip'||type==='prior'){
        this.tour.skip(type==='skip'?1:-1)
        this.tourHud()
        return
      }
      const back=type==='pause'||type==='tour'||type==='close'
      this.endTour(!back)
      this.open('play')
      if(back||type==='take')return
    }
    if(type==='jobs'){this.open(this.layer==='jobs'?'play':'jobs');return}
    if(type==='retry'&&this.activities.job){this.startJob(this.activities.id);return}
    if(type==='cancel'){
      this.activities.cancel()
      this.open('play')
      this.sync()
      return
    }
    if((type==='pulse'||type==='rate')&&this.activities.convoy){
      if(this.layer==='play'||this.layer==='hidden'){
        const a=this.activities
        if(a.standby)a.signal('先开火，开始护航')
        else if(p.armored)p.systems.suit.use('guard')
        else a.convoy.activate()
      }
      return
    }
    if(type==='stamp'&&this.layer==='play'){this.activities.stamp();return}
    if(type==='tour'){this.beginTour();return}
    if(type==='close'||type==='resume'){this.open('play');return}
    if(type==='pause'){
      this.open(this.frozen?'play':'settings')
      return
    }
    if(type==='map'){this.open(this.layer==='map'?'play':'map');return}
    if(type==='photo'){this.open(this.layer==='photo'?'play':'photo');return}
    if(type==='hide'){this.open(this.layer==='hidden'?'play':'hidden');return}
    if(type==='full'){
      this.fullscreen()
      return
    }
    if(type==='audio'){
      this.sound.toggle().then(()=>{
        this.sync()
        this.notify(this.sound.enabled?'声音已开启':'声音已关闭')
      }).catch(()=>this.notify('当前环境无法播放声音'))
      return
    }
    if(type==='sky'){
      this.r.time((this.r.timeIndex+1)%3,this.frozen)
      this.r.force=true
      this.sync()
      this.notify(SKIES[this.r.timeIndex].name,964)
      this.redraw=true
      return
    }
    if(type==='save'&&this.layer==='photo'){this.capture();return}
    if(type==='subject'&&p.airborne&&this.layer==='photo'){
      p.landscape=!p.landscape
      this.r.force=true;this.redraw=true
      this.sync()
      return
    }
    if(type==='repair'){
      this.activities.cancel()
      p.systems.reset()
      this.open('play')
      this.notify('城市已重建')
      return
    }
    if(type==='reset'){
      if(this.activities.job){this.startJob(this.activities.id);return}
      p.systems.clear()
      p.reset()
      p.update(0)
      this.open('play')
      this.sync()
      this.notify('已回到起点')
      return
    }
    if(!['play','hidden','photo'].includes(this.layer))return
    if(type==='camera'){
      p.changeView()
      p.camera(0)
      this.sync()
      this.redraw=true
    }
    if(type==='air'||type==='rail'||type==='suit'){
      if(this.pilot.mode===type)return
      this.ctrl.release()
      this.activities.cancel()
      p.systems.center()
      p.landscape=false
      p.switch(type)
      if(p.armored&&this.layer!=='photo')p.systems.suit.enter()
      this.w.rail.update(0,this.r.camera.position)
      p.update(0)
      this.redraw=true
      this.sync()
      this.sound.chime(type==='rail'?[660,831,988]:[740,1108])
      if(type==='suit')this.notice.classList.remove('shown')
      else this.notify(type==='rail'?'弦月号 · 环线自动巡航':'玄燕 07 · 自由飞行')
    }
    if(type==='rate'&&!p.airborne){p.cruiseRate();this.redraw=true}
  }
  async fullscreen(){
    try{
      if(document.fullscreenElement)await document.exitFullscreen()
      else if(document.webkitFullscreenElement)await document.webkitExitFullscreen()
      else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen()
      else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen()
      else throw Error()
      this.sync()
    }catch{this.notify('请使用浏览器的全屏功能')}
  }
  selectQuality(q){
    this.quality=q
    const r=this.r
    r.pixelCap=q==='fine'?(r.compact?1980000:4080000):q==='eco'?1090000:(r.compact?1460000:2720000)
    r.ratio=q==='eco'?.846:1
    r.u.quality.value=q==='fine'||q==='auto'&&!r.compact?1:0
    r.resize()
    this.qualityClock=0;this.slow=0;this.good=0
    this.redraw=true
    this.sync()
  }
  tune(dt){
    if(this.quality!=='auto'||this.frozen||dt>.128||dt<.002||this.pilot.clock<2.5)return
    this.qualityClock+=dt
    const r=this.r
    this.slow+=dt>.0348?dt:0
    this.good+=dt<.0202?dt:0
    if(this.qualityClock>3.9){
      const v=this.slow/this.qualityClock>.37?-1:this.good/this.qualityClock>.898?1:0
      const old=r.ratio
      r.ratio=clamp(old+.119*v,.64,1)
      if(r.ratio!==old)r.resize()
      this.qualityClock=0;this.slow=0;this.good=0
    }
  }
  jump(i){
    const p=this.pilot
    this.activities.cancel()
    p.systems.clear()
    if(p.airborne){
      p.place(i)
      if(SPOTS[i].sky!==undefined)this.r.time(SPOTS[i].sky,true)
    }else p.gotoStation(i)
    p.update(0)
    this.open('play')
    this.sync()
    if(p.escorting)this.notify(this.ctrl.touch?'已加入编队，推动摇杆即可脱离':'已加入编队，按驾驶键即可脱离',2420)
    else this.notify(p.airborne?SPOTS[i].name:p.w.route.stops[i].label+'站 · 即将进站')
  }
  capture(){
    const r=this.r,p=this.pilot
    const link=document.createElement('a')
    // Capture a separate WebGL frame without HTML controls or transient messages.
    // Maintain the exact view aspect and restore the prior interactive resolution.
    const scale=Math.min(2.22,(r.compact?1872:2880)/Math.max(innerWidth,innerHeight))
    const width=Math.round(innerWidth*scale),height=Math.round(innerHeight*scale)
    try{
      r.resize(width,height,true)
      p.update(0)
      r.render(p.clock,0,true)
      r.canvas.toBlob(blob=>{
        if(!blob){this.notify('无法保存，请检查浏览器下载设置');return}
        link.href=URL.createObjectURL(blob)
        link.download='弦月湾-'+(p.armored?'战甲':p.airborne?'飞行':'环线')+'-'+SKIES[r.timeIndex].name+'-'+Date.now()+'.png'
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(()=>URL.revokeObjectURL(link.href),30000)
      },'image/png')
      const fx=id('flash')
      fx.style.transition='none';fx.style.opacity='.9'
      requestAnimationFrame(()=>{fx.style.transition='opacity .44s';fx.style.opacity='0'})
    }catch{this.notify('无法保存图片')}
    finally{
      r.resize()
      this.redraw=true
    }
  }
  update(dt,force=false){
    const {pilot:p,els:e}=this
    this.frameClock+=dt
    if(this.tour){
      if(this.tour.tick(dt)){
        this.tourHud()
        if(this.frameClock>.055||this.redraw){
          this.frameClock=0
          this.sound.update(p)
        }
        this.tune(dt)
        return
      }
      this.open('play')
      this.notify('巡游结束，已回到原处')
    }
    if(this.layer==='play')this.cluster.update()
    if(this.frameClock>.055||force||this.redraw){
      this.frameClock=0
      const area=districtAt(p.position)
      txt(e.location,p.airborne&&p.spot>=0?SPOTS[p.spot].name:area.name)
      e.location.classList.toggle('long',e.location.textContent.length>4)
      txt(e.citysub,p.airborne&&p.spot>=0?SPOTS[p.spot].en:area.en)
      const speed=Math.round(p.speed*3.6)
      txt(e.velocity,speed)
      this.cluster.updateMeter(speed)
      e.power.style.transform='scaleX('+clamp(.069+p.speed/(p.airborne?134:153),.07,1)+')'
      if(p.airborne)txt(e.alt,Math.round(p.p.y))
      else{
        let next=p.w.route.next(p.rail.hero.d)
        txt(e.station,next.label+'站')
        txt(e.remaining,next.left>999?(next.left/1000).toFixed(1)+' km':Math.round(next.left)+' m')
        txt(document.querySelector('#rate b'),p.rail.multiplier+'×')
      }
      e.tips.classList.toggle('dim',p.wasActive||p.clock>10)
      this.sound.update(p)
      this.nav.update(p.clock)
    }
    this.tune(dt)
  }
}
