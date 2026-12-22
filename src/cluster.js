import {skills} from './suit.js'
import {V,PI,TAU,sin,cos,hypot,clamp,max,min,abs,rad,heading,angleDiff} from './math.js'
import {challenges,colors,timeText,scoreText,rank} from './activities.js'
const el=name=>document.getElementById(name)
const txt=(n,m)=>{if(n.textContent!==String(m))n.textContent=m}
const icon=name=>'<svg><use href="#i-'+name+'"/></svg>'
const pair=i=>String(i).padStart(2,'0')
const distance=m=>m>=999.5?(m/1000).toFixed(1)+' km':Math.round(m)+' m'
const amber='#ffcd43',cyan='#6ef8ff'
const pt=V(),delta=V()
function gauge(g,speed,air,suit=false){
  const limit=air&&!suit?500:600
  const starts=154*rad,extent=232*rad
  const f=clamp(speed/limit,0,1),angle=starts+extent*f
  const color=air&&speed>=293?amber:cyan
  g.setTransform(3,0,0,3,312,318)
  g.clearRect(-104,-106,208,177)
  g.save()
  const surface=g.createRadialGradient(-1,6,3,0,0,100)
  surface.addColorStop(0,'#0312228c');surface.addColorStop(.66,'#030f1a85')
  surface.addColorStop(.92,'#020d1844');surface.addColorStop(1,'#06142200')
  g.fillStyle=surface
  g.fillRect(-104,-106,208,177)
  g.restore()
  function arc(r,w,a,b,col){
    g.strokeStyle=col;g.lineWidth=w
    g.beginPath();g.arc(0,0,r,a,b);g.stroke()
  }
  const line=(a,d,r,w,col)=>{
    g.strokeStyle=col;g.lineWidth=w
    g.beginPath();g.moveTo(cos(a)*d,sin(a)*d);g.lineTo(cos(a)*r,sin(a)*r);g.stroke()
  }
  g.shadowColor='#010b168c';g.shadowBlur=6
  arc(93.3,1.18,starts,starts+extent,'#fffefff7')
  arc(87.5,8,starts,starts+extent,'#05172770')
  arc(92.7,3.2,starts+extent*.8,starts+extent,'#ff6337')
  arc(97,.72,starts+extent*.8,starts+extent,'#ff7045')
  g.font='bold italic 10.2px Arial,sans-serif'
  g.textAlign='center';g.textBaseline='middle'
  const n=limit/10
  for(let i=0;i<=n;i++){
    const a=starts+i*extent/n,large=i%10===0,med=i%5===0
    const d=large?79:med?82:86
    line(a,d,91,large?2.8:med?1.91:1.27,i/n>=.8?'#ff885b':large?'#fff':'#ffffffc9')
    if(large){
      g.fillStyle=i/n>=.8?'#ff9a71':'#f6fcff'
      g.fillText(String(i*10),cos(a)*68,sin(a)*68)
    }
  }
  if(f>.001)arc(94.63,3.7,starts,angle,color)
  g.save()
  g.rotate(angle)
  g.shadowBlur=13;g.shadowColor=color;g.fillStyle=color
  g.beginPath();g.moveTo(61,0);g.lineTo(98,-3.68);g.lineTo(98,3.68);g.closePath();g.fill()
  g.restore()
  g.shadowBlur=0
}
export class Cluster{
  constructor(ui){
    this.ui=ui
    this.p=ui.pilot
    this.s=this.p.systems
    this.a=this.s.activities
    this.g=el('dial').getContext('2d')
    this.aim=el('aim');this.report=el('hit-report')
    this.ammo=Array.from(el('magazine').children)
    this.lockMarks=Array.from({length:6},(_,i)=>{
      const m=document.createElement('i')
      m.innerHTML='<b>'+(i+1)+'</b>'
      el('lock-marks').append(m)
      m.hidden=true
      return m
    })
    this.cards=Array.from(document.querySelectorAll('[data-skill]'),button=>({
      button,id:button.dataset.skill,text:button.querySelector('b'),bar:button.querySelector('em')
    }))
    this.dots=Array.from({length:4},()=>{
      const m=document.createElement('div')
      m.className='bogey'
      m.innerHTML='<span></span><i><b></b></i>'
      el('drone-marks').append(m)
      return m
    })
    this.pin=el('beacon')
    this.a.onChange=()=>this.refresh()
    this.a.onFinish=()=>this.ui.open('achieved')
    this.refresh()
  }
  refresh(){
    const a=this.a,job=a.job
    document.body.dataset.job=a.id||''
    txt(el('tally'),Object.keys(a.records).length+' / '+challenges.length)
    el('tracker').hidden=!job
    el('challenge').hidden=!!job
    el('pulse').hidden=!a.convoy
    el('stamp').hidden=a.id!=='stamps'
    this.pin.hidden=true
    this.dots.forEach(q=>q.hidden=true)
    this.progress=[]
    el('feedback').hidden=true
    el('incoming').hidden=el('hull-flash').hidden=true
    if(!job)return
    el('timer').style.color=''
    txt(el('challenge-name'),job.name)
    el('tracker-icon').setAttribute('href','#i-'+job.icon)
    for(let i=0;i<job.total;i++)this.progress.push(document.createElement('i'))
    el('progress').replaceChildren(...this.progress)
  }
  board(){
    const a=this.a
    txt(el('job-tally'),Object.keys(a.records).length+' / '+challenges.length+'  已完成')
    el('ongoing').hidden=!a.job||!!a.results
    const list=el('choose-job')
    list.replaceChildren()
    const jobs=this.p.armored?[challenges.at(-1),...challenges.slice(0,-1)]:challenges
    for(const j of jobs){
      const q=document.createElement('button'),best=a.records[j.id]
      q.className='job'
      q.dataset.start=j.id
      const medal=best?rank(j,best):''
      q.innerHTML='<span class="job-mark">'+icon(j.icon)+'</span><span class="job-desc"><strong>'+j.name+
        '</strong><small>'+j.text+'</small></span><span class="job-time"><b>'+ (best?medal:'S')+
        '</b><small>'+(best?'最佳 ':'目标 ')+scoreText(j,best||j.gold)+'</small></span>'+icon('next')
      q.dataset.rank=medal
      q.classList.toggle('playing',j===a.job&&!a.results)
      q.addEventListener('click',()=>this.ui.startJob(j.id))
      list.append(q)
    }
    this.paintBar()
    el('job-panel').scrollTop=0
  }
  paintBar(){
    const a=this.a,bar=el('paints')
    bar.replaceChildren()
    txt(el('paint-title').querySelector('strong'),this.p.armored?'白隼 K-09':'玄燕 07')
    txt(el('paint-name'),a.palette?challenges[a.palette-1].paint:this.p.armored?'白隼蓝':'焰橙')
    for(let i=0;i<colors.length;i++){
      const j=challenges[i-1],swatch=document.createElement('button')
      const full=a.canPaint(i),name=j?j.paint:this.p.armored?'白隼蓝':'焰橙'
      swatch.dataset.paint=i
      swatch.title=full?name:'完成「'+j.name+'」获得'+name
      swatch.setAttribute('aria-label',swatch.title)
      swatch.setAttribute('aria-pressed',String(i===a.palette))
      swatch.style.setProperty('--paint',this.p.armored&&i===0?'#234fcc':colors[i])
      swatch.innerHTML='<i></i>'+(full?'':icon('locked'))
      swatch.addEventListener('click',()=>{
        if(!full){this.ui.notify(swatch.title);return}
        a.paint(i)
        this.ui.redraw=true
        this.paintBar()
        this.ui.notify('已换装   '+name)
      })
      bar.append(swatch)
    }
  }
  result(){
    const a=this.a,r=a.results,j=r.job
    txt(el('result-name'),a.arena?(r.value?'蚀星已击破':'战甲离线'):a.convoy?(r.value?'护航成功':'护航失败'):j.name)
    txt(el('medal'),r.rank)
    txt(el('score'),scoreText(j,r.value))
    txt(el('results-info'),(r.value===0?(a.arena?'装甲耗尽':a.convoy?'飞艇护盾耗尽':'未能集章  '):r.record?'刷新纪录  ':'个人最佳  '+scoreText(j,a.records[j.id]))+'   /   S 级目标  '+scoreText(j,j.gold))
    const line=el('unlock')
    if(a.arena){
      const k=a.arena
      txt(line,'击落 '+k.kills+' / 10    反弹 '+k.returns+'    闪避 '+k.evaded+(r.unlock?'\n解锁涂装  ·  '+j.paint:'    装甲 '+k.health+'%'))
    }else if(r.unlock)txt(line,'获得涂装  ·  '+j.paint)
    else if(a.convoy)txt(line,'击落  '+a.convoy.kills+' / 16    护盾  '+a.convoy.shield+'%    脉冲  '+a.convoy.pulses+' 次')
    else if(a.id==='stamps')txt(line,a.chips.map(n=>n>0?'+'+n:'×').join('   '))
    else if(['intercept','clear'].includes(a.id))txt(line,'发射 '+this.s.fired+' 次    命中 '+this.s.confirmed+' 次')
    else txt(line,'已通过  '+j.total+' / '+j.total+'  '+j.unit)
    el('results').dataset.rank=r.rank
  }
  updateMeter(speed){
    const air=this.p.airborne,f=this.s
    if(speed!==this.lastSpeed||this.p.mode!==this.lastMode){
      this.lastSpeed=speed;this.lastMode=this.p.mode
      gauge(this.g,speed,air,this.p.armored)
      txt(el('zeros'),speed<10?'00':speed<100?'0':'')
      el('instruments').classList.toggle('fast',air&&speed>293)
    }
    if(!air)return
    const v=this.p.motion.y
    el('vertical').classList.toggle('fall',v< -1)
    el('vertical').classList.toggle('climb',v>1)
    txt(el('shells'),pair(f.ammo))
    for(let i=0;i<f.capacity;i++){
      this.ammo[i].classList.toggle('out',f.reload>0?i>=(1-f.reload/2.19)*6:i>=f.ammo)
    }
    el('loading-ammo').hidden=!f.reload
    if(f.reload)txt(el('loading-ammo'),'装填 '+f.reload.toFixed(1))
  }
  armorHud(){
    const p=this.p,s=this.s,f=s.suit,c=p.r.camera,b=f.beam
    const intro=el('deploy')
    intro.hidden=f.intro<=.374
    if(!intro.hidden)intro.style.opacity=clamp((f.intro-.374)*1.71,0,1)
    const cell=el('cell')
    txt(cell.querySelector('b'),Math.floor(f.energy+.001))
    cell.classList.toggle('low',f.energy<18)
    cell.querySelector('i').style.transform='scaleX('+clamp(f.energy*.01,0,1)+')'
    for(const x of this.cards){
      const id=x.id,definition=skills[id],cd=f.cool[id]||0
      const n=id==='palm'&&f.recharging?'回充':id==='beam'&&b?b.firing?'发射':Math.round(100*clamp(b.age/1.53,0,1))+'%':id==='guard'&&f.guardTime?f.guardTime.toFixed(1):id==='swarm'&&f.locks.length?'×'+f.locks.length:cd>.05?cd.toFixed(1):''
      txt(x.text,n)
      const mark=id==='guard'?f.guardTime>0:id==='beam'?!!b:id==='swarm'?f.locks.length>0:!f.recharging&&(s.fireHeld||s.cooldown>0)
      x.button.classList.toggle('hot',mark)
      x.button.classList.toggle('delay',!mark&&cd>.05)
      x.button.classList.toggle('dry',!mark&&!cd&&(f.energy<(definition?.cost||4.5)||id==='palm'&&f.recharging))
      const k=id==='beam'&&b?(b.firing?1-b.age/b.duration:b.age/1.53):
        id==='guard'&&f.guardTime?f.guardTime/3.18:cd>0?1-cd/(id==='guard'&&this.a.convoy?this.a.convoy.readyTime:definition.cd):id==='palm'?1-s.cooldown/.221:1
      x.bar.style.transform='scaleX('+clamp(k,0,1)+')'
    }
    for(const [i,m] of this.lockMarks.entries()){
      const q=f.locks[i]
      if(!q||q.drone&&(!q.drone.alive||f.locks.indexOf(q)!==i)){m.hidden=true;continue}
      pt.copy(q.drone?.mesh.position||q.point).project(c)
      m.hidden=pt.z<0||pt.z>1||abs(pt.x)>.97||abs(pt.y)>.96
      if(!m.hidden){
        const size=1+clamp((f.lockClock-.855)*1.89,0,.53)
        m.style.transform='translate('+(innerWidth*(.5+.5*pt.x))+'px,'+(innerHeight*(.5-.5*pt.y))+'px) scale('+size+')'
        m.style.opacity=clamp(f.lockClock*4.72,0,1)
      }
    }
    const charging=el('flux-reticle')
    charging.hidden=!b
    if(b){
      const span=charging.querySelector('span')
      const part=b.firing?1-b.age/b.duration:b.age/1.53
      txt(span,b.firing?'聚能束':part>.925?'过载':part>=.41?'增强':'蓄能')
      el('flux-charge').style.strokeDasharray=clamp(part,0,1)+' 1'
      pt.copy(b.end).project(c)
      const x=clamp(.5+.5*pt.x,.07,.93),y=clamp(.5-.5*pt.y,.133,.859)
      charging.style.transform='translate('+Math.round(x*innerWidth)+'px,'+Math.round(y*innerHeight)+'px)'
    }
    if(p.view===2)el('visor').classList.toggle('field',!!f.guardTime)
  }
  aimHud(){
    const s=this.s,{x,y,manual}=s.aim,lock=s.tracked
    const a=this.aim,c=this.p.r.camera
    const shown=this.p.armored&&!s.suit.intro&&this.p.view!==3||manual||s.fireHeld||s.hitTime>.02||s.fired>0&&s.cooldown>0||['intercept','clear','convoy'].includes(this.a.id)
    a.hidden=!shown
    if(shown){
      let qx=x,qy=y
      if(this.p.armored&&s.suit.beam){
        pt.copy(s.suit.beam.end).project(c)
        qx=.5+pt.x*.5;qy=.5-pt.y*.5
      }else if(!manual&&lock?.drone?.alive){
        pt.copy(lock.drone.mesh.position).project(c)
        qx=.5+pt.x*.5;qy=.5-pt.y*.5
      }
      a.classList.toggle('locked',!!(lock?.body||lock?.drone))
      a.classList.toggle('hit',s.hitTime>.01)
      a.classList.toggle('manual',manual)
      a.style.transform='translate('+Math.round(qx*innerWidth)+'px,'+Math.round(qy*innerHeight)+'px)'
      const target=lock?.body?.name||(lock?.fixed?'防护区域':'')|| (lock?.drone?(lock.drone.name|| (this.a.convoy?(lock.drone.hp>1?'重型机':'来袭机'):'无人靶机')):'')
      const locking=!manual&&s.lockDelay>1&&s.cooldown>.01
      txt(el('target-info'),manual&&target?target+'  '+distance(lock.distance):locking?'锁定 '+s.cooldown.toFixed(1):'')
      a.classList.toggle('at-right',qx>.785)
      a.classList.toggle('at-bottom',qy>.903)
    }
    this.report.hidden=!s.feedback
    if(s.feedback){
      const {action,name,pieces,time}=s.feedback
      txt(this.report,action+'   '+name+(pieces?'    /   '+pieces+' 块':''))
      this.report.style.opacity=clamp(time*3.4,0,1)
    }
  }
  mark(){
    const a=this.a,c=this.p.r.camera,beacon=this.pin
    const q=a.point,pos=this.p.position,W=innerWidth,H=innerHeight
    const size=min(W,H)
    if(a.defending){
      for(let i=0;i<this.dots.length;i++){
        const d=a.drones[i],m=this.dots[i]
        if(!d?.alive){m.hidden=true;continue}
        const v=d.mesh.position
        pt.copy(v).project(c)
        const visible=pt.z>0&&pt.z<1&&abs(pt.x)<1&&abs(pt.y)<1
        m.hidden=!visible
        if(!visible)continue
        if(a.arena){
          const height=H/(v.distanceTo(c.position)*Math.tan(c.fov*rad*.5))
          const span=clamp(height*(d.boss?32:13),d.boss?56:28,min(d.boss?179:86,size*(d.boss?.32:.126)))
          m.className='bogey duel'+(d.boss?' main':'')+(d.warded?' warded':d.eta<2.31?' danger':'')
          const label=d.warded?'蚀星  ◈':d.boss?'蚀星  '+d.hp:d.link?'节点':''
          txt(m.firstElementChild,label)
          m.lastElementChild.firstElementChild.style.transform='scaleX('+d.hp/d.total+')'
          m.style.setProperty('--span',Math.round(span)+'px')
          m.style.transform='translate('+Math.round(W*(.5+.5*pt.x))+'px,'+Math.round(H*(.5-pt.y*.5))+'px)'
          continue
        }
        m.classList.remove('duel','main','warded')
        const span=clamp(H*19/(v.distanceTo(c.position)*Math.tan(c.fov*rad*.5)),24,min(99,.16*size))
        m.classList.toggle('heavy',d.hp>1)
        m.classList.toggle('danger',d.eta<1.45)
        m.classList.toggle('reserved',this.s.active.some(m=>m.hit.drone===d))
        m.style.transform='translate('+(W*(.5+pt.x*.5))+'px,'+(H*(.5-pt.y*.5))+'px) scale('+span/50+') rotate(45deg)'
      }
    }
    beacon.hidden=true
    if(!q||!this.p.airborne)return
    delta.copy(q).sub(pos)
    const dist=delta.length()
    pt.copy(q).project(c)
    const sx=pt.x,sy=-pt.y
    const beyond=pt.z>1||pt.z<0||abs(sx)>.88||sy<-.77||sy>.76
    let x,y,bottom=false
    beacon.className=''
    if(beyond){
      const dx=angleDiff(heading(delta),this.p.bearing+this.p.orbit.yaw)
      const vertical=delta.y
      x=W*(.5+clamp((pt.z>1?Math.sign(dx||1):sx)*.5,-.397,.397))
      y=H*(.5+clamp(pt.z>1?-vertical/(dist+4)*.46:sy*.5,-.28,.225))
      if(a.id==='carry'&&a.flat<30){x=.5*W;y=.45*H}
      else if(pt.z>1)beacon.className=dx>0?'rt':'lt'
      else if(abs(sx)>.88)beacon.className=sx>0?'rt':'lt'
      else beacon.className=sy>0?'down':'up'
    }else{
      x=(.5+sx*.5)*W
      y=(.5+sy*.5)*H
      if(a.defending)return
      if(a.id==='race'){
        if(dist<104)return
        const lift=a.next.r*H/(dist*2*Math.tan(c.fov*rad*.5))
        y-=clamp(lift+13,22,H*.223)
        bottom=true
      }
      if(a.id==='carry'&&a.flat<30)return
    }
    const icon=a.id==='carry'?'port':a.id==='clear'?'demolition':'checkpoint'
    beacon.classList.add(icon)
    beacon.hidden=false
    if(bottom)y=max(y,.15*H)
    const m=beacon.lastElementChild
    txt(m,(a.id==='clear'?a.next.body.name+'  ':'')+distance(a.id==='carry'?(a.flat??dist):dist))
    const half=a.id==='clear'?73:45
    beacon.style.transform='translate('+clamp(x,half,W-half)+'px,'+clamp(y,.154*H,.814*H)+'px)'
  }
  update(){
    const a=this.a,p=this.p,s=this.s
    if(p.airborne)this.aimHud()
    if(p.armored)this.armorHud()
    if(!a.job)return
    this.mark()
    const job=a.job,done=!!a.results,n=a.count
    const note=el('feedback')
    note.hidden=!a.message&&!done
    if(!note.hidden){
      note.classList.toggle('bad',a.message?.good===false)
      txt(note,done?(a.results.rank==='—'?(a.arena?'装甲耗尽':a.convoy?'护盾耗尽   护航失败':'挑战结束'):'挑战完成    '+a.results.rank):a.message.text)
    }
    txt(el('timer'),a.arena?'装甲 '+a.arena.health+'%':a.convoy?'护盾 '+a.convoy.shield+'%':a.id==='stamps'?a.points+' 分':timeText(a.elapsed))
    txt(el('count'),n+' / '+job.total)
    this.progress.forEach((m,i)=>{
      m.className=i<n?(a.chips[i]===0?'lost':'won'):i===n?'active':''
      if(a.id==='carry')m.style.setProperty('--dwell',i===n?a.dwell*100+'%':'0%')
    })
    let instruction='挑战完成'
    const touch=this.ui.ctrl.touch
    if(done){
      el('stamp').hidden=el('pulse').hidden=el('incoming').hidden=el('hull-flash').hidden=true
      if(!a.results.value)instruction='挑战结束'
    }else if(a.arena){
      const k=a.arena,b=k.boss,field=s.suit.guardTime>0
      const warning=el('incoming'),flash=el('hull-flash')
      warning.hidden=k.alarm<.218&&k.deflect<.12
      const ready=s.suit.cool.guard<=.01&&s.suit.energy>=18
      if(!warning.hidden){
        warning.classList.toggle('parry',field||k.deflect>.15)
        txt(warning.lastElementChild,k.deflect>.15?'反弹成功':field?'护盾展开':ready?touch?'开盾反弹':'X  开盾反弹':touch?'左右闪避':'A / D  闪避')
      }
      flash.hidden=k.damageGlow<=.02
      if(!flash.hidden)flash.style.opacity=k.damageGlow*.836
      el('timer').style.color=k.health<=40?'#ff8269':'#87ffef'
      instruction=a.standby?(touch?'点掌炮开始 · 横移闪避':'空格开火 · A D 横移'):a.nextWave>0?'下一波  '+a.nextWave.toFixed(1)+'s':b?.warded?'击破两侧节点':b?'蚀星  '+b.hp+' / '+b.total:'第 '+a.wave+' 波    '+k.kills+' 击落'
    }else if(a.convoy){
      const k=a.convoy,u=el('pulse'),cd=k.cool
      const nearby=a.drones.filter(d=>d.alive&&d.distance<145).length
      u.classList.toggle('in-range',!cd&&!!nearby&&!a.standby)
      u.classList.toggle('cool',cd>0)
      txt(u.querySelector('b'),cd?cd.toFixed(1)+'s':nearby&&!a.standby?'×'+nearby:'')
      u.lastElementChild.style.transform='scaleX('+(1-cd/k.readyTime)+')'
      el('timer').style.color=k.shield<=40?'#ff8269':'#87ffef'
      txt(el('count'),a.points+' 分')
      instruction=a.standby?(touch?'点红框开始':'点红框或按空格'):a.nextWave>0?'下一波  '+a.nextWave.toFixed(1)+'s':'第 '+a.wave+' 波   '+(a.drones.some(d=>d.alive&&d.hp>1)?'黄框两发':'守住飞艇')
    }
    else if(a.id==='race'){
      const dy=Math.round(a.next.point.y-p.p.y)
      instruction=a.standby?(touch?'向前推摇杆开始':'按 W 出发   ⇧ 加力'):('航门 '+a.next.point.y+' m  '+(abs(dy)<a.next.r*.645?'保持高度':dy>0?'↑ 爬升':'↓ 下降'))
    }else if(a.id==='carry'){
      const flat=a.flat??a.next.point.distanceTo(p.p)
      instruction=flat<=23?p.p.y>12?'下降到 12 米内':p.speed>7.41?(touch?'松开摇杆悬停':'按 B 刹停'):'正在卸货   '+Math.floor(a.dwell*100)+'%':flat<=80?'减速靠近浮台':p.p.y<72&&n?'升到 80 米再出发':'靠近浮台后下降'
    }else if(a.id==='intercept'){
      instruction='第 '+a.wave+' 波   '+(touch?'轻点红框发射':'点红框或按空格')
    }else if(a.id==='clear'){
      instruction=(a.next.body.hits?'补射  ':'拆除  ')+a.next.body.name
    }else if(a.id==='stamps'){
      const station=this.a.w.route.stops[n],ready=abs(a.gap)<=110
      instruction=station.label+'站  '+(ready?'现在盖章':distance(a.gap))
      const t=el('stamp')
      t.classList.toggle('near',ready)
      t.firstElementChild.firstElementChild.style.left=clamp(.5-a.gap/350,0,1)*100+'%'
      txt(t.querySelector('b'),ready?Math.round(abs(a.gap))+' m':'')
    }
    txt(el('objective'),instruction)
  }
}
