import {clamp,hypot,max} from './math.js'
const keys={
  Digit1:'air',Digit2:'rail',Digit3:'suit',KeyC:'camera',KeyV:'camera',KeyL:'sky',KeyM:'audio',
  KeyR:'reset',KeyH:'hide',KeyP:'photo',KeyZ:'full',KeyG:'jobs',KeyY:'repair',Tab:'map',
  Escape:'pause',KeyO:'pause',Slash:'pause',KeyX:'rate',KeyJ:'subject',KeyT:'tour'
}
const moveKeys=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyQ','ShiftLeft','ShiftRight','ControlLeft','ControlRight','KeyB'])
const distance=list=>{const [a,b]=list.values();return a&&b?hypot(a.x-b.x,a.y-b.y):0}
export class Controls{
  constructor(game){
    this.game=game
    this.held=new Set()
    this.fingers=new Map()
    this.sticks=new Map()
    this.steer={x:0,y:0}
    this.touch=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0
    document.body.classList.toggle('touch',this.touch)
    this.stage=document.querySelector('#stage')
    this.thumb=document.querySelector('#thumb')
    this.setup()
  }
  get drive(){
    const h=this.held
    const has=(...args)=>args.some(k=>h.has(k))?1:0
    const joy=this.steer
    return {
      drive:clamp(joy.y+has('KeyW')-has('KeyS'),-1,1),
      turn:clamp(joy.x+has('KeyD','ArrowRight')-has('KeyA','ArrowLeft'),-1,1),
      lift:has('KeyE','ArrowUp','up')-has('KeyQ','ArrowDown','ControlLeft','ControlRight','down'),
      boost:!!has('ShiftLeft','ShiftRight','boost'),stop:!!has('KeyB')
    }
  }
  release(){
    this.held.clear();this.fingers.clear();this.sticks.clear()
    clearTimeout(this.pendingClick)
    clearTimeout(this.longPress)
    clearTimeout(this.launchDelay)
    this.trigger=null
    this.stickPointer=null
    this.continuous=false
    document.querySelector('#fire')?.classList.remove('on')
    this.game.pilot.systems.fireHeld=false
    if(this.game.pilot.systems.suit)this.game.pilot.systems.suit.chargeHeld=false
    this.focusFinger=null
    this.palmFinger=null
    this.game.pilot.orbit.dragging=false
    this.steer={x:0,y:0}
    this.thumb.style.transform=''
    this.stickPointer=null
    document.querySelectorAll('[data-key].on').forEach(b=>b.classList.remove('on'))
  }
  setup(){
    const ui=this.game,p=ui.pilot,c=this.stage
    window.addEventListener('keydown',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey&&e.code!=='ControlLeft'&&e.code!=='ControlRight')return
      if(ui.tour){
        const cmd={ArrowLeft:'prior',ArrowRight:'skip',Space:'take',Enter:'take'}[e.code]
        if(cmd){
          if(e.code==='Enter'&&e.target.tagName==='BUTTON')return
          e.preventDefault()
          if(!e.repeat)ui.action(cmd)
          return
        }
        if(moveKeys.has(e.code)&&!e.repeat)ui.action('take')
      }
      if(e.code==='Tab'&&ui.frozen)return
      if(e.code==='Space'&&e.target.tagName==='BUTTON'&&ui.layer!=='play')return
      if(e.code==='Enter'&&ui.layer==='achieved'&&e.target.tagName!=='BUTTON'){ui.action('cancel');return}
      if(e.code==='Enter'&&ui.layer==='photo'&&e.target.tagName!=='BUTTON'){ui.action('save');return}
      if(p.armored&&['play','hidden'].includes(ui.layer)&&['KeyF','KeyV','KeyX'].includes(e.code)){
        e.preventDefault()
        if(!e.repeat)p.systems.suit.use({KeyF:'beam',KeyV:'swarm',KeyX:'guard'}[e.code],true)
        return
      }
      if((e.code==='Space'||e.code==='KeyF')&&['play','hidden'].includes(ui.layer)){
        e.preventDefault()
        if(e.repeat)return
        if(!p.airborne){
          if(ui.activities.id==='stamps')ui.activities.stamp()
          else ui.action('rate')
          return
        }
        const systems=p.systems
        systems.center()
        systems.repeating=false
        systems.fireHeld=true
        systems.fire()
        return
      }
      if(keys[e.code]){
        e.preventDefault()
        if(!e.repeat)ui.action(keys[e.code])
        return
      }
      if(!moveKeys.has(e.code))return
      if(ui.layer!=='play'&&ui.layer!=='hidden')return
      e.preventDefault()
      this.held.add(e.code)
      if(!p.airborne&&!e.repeat){
        if(e.code==='ArrowUp'||e.code==='KeyW'||e.code==='Space')ui.action('rate')
        if(e.code==='ArrowDown'||e.code==='KeyS')p.cruiseRate(-1)
      }
    })
    window.addEventListener('keyup',e=>{
      this.held.delete(e.code)
      if(e.code==='KeyF'&&p.systems.suit)p.systems.suit.chargeHeld=false
      if(e.code==='Space'||e.code==='KeyF'&&!p.armored)p.systems.fireHeld=false
    })
    window.addEventListener('blur',()=>this.release())
    c.addEventListener('contextmenu',e=>e.preventDefault())
    c.addEventListener('pointerdown',e=>{
      if(e.button===1){p.resetLook();ui.redraw=true;return}
      if(e.button!==0&&e.button!==2)return
      if(!['play','hidden','photo'].includes(ui.layer))return
      if(p.armored)p.systems.suit.cutIntro()
      if(e.pointerType==='mouse'&&e.button===0&&p.airborne&&ui.layer==='play'){
        clearTimeout(this.pendingClick)
        this.continuous=false
        p.systems.pointAt(e.clientX/innerWidth,e.clientY/innerHeight)
        // Distinguish an intentional held trigger from the start of an orbit.
        this.longPress=setTimeout(()=>{
          if(!this.moved&&this.fingers.has(e.pointerId)&&ui.layer==='play'){
            this.continuous=p.systems.fireHeld=p.systems.repeating=true
          }
        },258)
      }
      this.fingers.set(e.pointerId,{x:e.clientX,y:e.clientY,downX:e.clientX,downY:e.clientY,button:e.button})
      c.setPointerCapture(e.pointerId)
      p.orbit.dragging=true
      if(this.fingers.size===1)this.moved=false
      else this.moved=true
    })
    c.addEventListener('pointermove',e=>{
      const last=this.fingers.get(e.pointerId)
      if(e.pointerType==='mouse'&&p.airborne&&ui.layer==='play'&&(!last||this.continuous)){
        p.systems.pointAt(e.clientX/innerWidth,e.clientY/innerHeight)
        if(this.continuous)return
      }
      if(!last)return
      const dx=e.clientX-last.x,dy=e.clientY-last.y
      const old=distance(this.fingers)
      last.x=e.clientX;last.y=e.clientY
      if(this.fingers.size>1){
        const now=distance(this.fingers)
        if(old>20&&now>20)p.zoom(old/now)
      }else{
        const gain=2.8/max(410,Math.min(innerWidth,innerHeight*1.25))
        p.rotate(dx*gain,dy*gain)
        if(hypot(e.clientX-last.downX,e.clientY-last.downY)>3){
          this.moved=true
          clearTimeout(this.longPress)
          p.systems.center()
        }
      }
      ui.redraw=true
    })
    const end=e=>{
      if(!this.fingers.has(e.pointerId))return
      const button=this.fingers.get(e.pointerId).button
      this.fingers.delete(e.pointerId)
      if(this.fingers.size===0){
        clearTimeout(this.longPress)
        const firing=this.continuous
        if(firing){p.systems.fireHeld=false;this.continuous=false}
        p.orbit.dragging=false
        if(!this.moved&&e.type==='pointerup'){
          if(ui.layer==='hidden')ui.action('hide')
          else if(performance.now()-(this.lastTap||-1000)<272&&hypot(e.clientX-this.tapX,e.clientY-this.tapY)<11){
            clearTimeout(this.pendingClick)
            p.resetLook()
            p.systems.center()
            ui.redraw=true
          }else if(!firing&&(e.pointerType==='mouse'||p.armored||['clear','intercept','convoy'].includes(ui.activities.id))&&button===0&&p.airborne&&ui.layer==='play'){
            const x=e.clientX/innerWidth,y=e.clientY/innerHeight
            this.pendingClick=setTimeout(()=>{
              if(ui.layer!=='play'||!p.airborne)return
              p.systems.pointAt(x,y)
              p.systems.fire(true,true)
            },e.pointerType==='mouse'?122:25)
          }
          this.lastTap=performance.now()
          this.tapX=e.clientX;this.tapY=e.clientY
        }
      }
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(type,end)
    c.addEventListener('wheel',e=>{
      e.preventDefault()
      if(['play','photo','hidden'].includes(ui.layer)){
        p.zoom(Math.exp(clamp(e.deltaY,-190,190)*.0018))
        ui.redraw=true
      }
    },{passive:false})
    const base=document.querySelector('#stick')
    const stickMove=e=>{
      if(e.pointerId!==this.stickPointer)return
      const bounds=base.getBoundingClientRect()
      let x=e.clientX-bounds.x-bounds.width*.5,y=e.clientY-bounds.y-bounds.height*.5
      const maxR=bounds.width*.328
      const size=max(1,hypot(x,y)/maxR)
      x/=size;y/=size
      const zone=v=>Math.sign(v)*clamp((Math.abs(v)-.089)/.911,0,1)
      this.steer={x:zone(x/maxR),y:zone(-y/maxR)}
      this.thumb.style.transform='translate('+x+'px,'+y+'px)'
    }
    base.addEventListener('pointerdown',e=>{
      if(this.stickPointer!=null)return
      e.preventDefault();this.stickPointer=e.pointerId
      base.setPointerCapture(e.pointerId);stickMove(e)
    })
    base.addEventListener('pointermove',stickMove)
    const stickEnd=e=>{
      if(this.stickPointer!==e.pointerId)return
      this.steer={x:0,y:0};this.stickPointer=null
      this.thumb.style.transform=''
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])base.addEventListener(type,stickEnd)
    for(const button of document.querySelectorAll('[data-skill]')){
      const id=button.dataset.skill
      const press=e=>{
        if(!p.armored||ui.layer!=='play')return
        const s=p.systems
        s.center()
        if(id==='palm'){
          if(this.palmFinger!=null)return
          this.palmFinger=e?.pointerId
          s.repeating=false;s.fireHeld=!!e;s.fire()
        }else{
          if(id==='beam'&&e)this.focusFinger=e.pointerId
          s.suit.use(id,!!e)
        }
      }
      button.addEventListener('pointerdown',e=>{
        if(e.button!==0)return
        e.preventDefault()
        button.setPointerCapture(e.pointerId)
        press(e)
      })
      const release=e=>{
        if(id==='beam'&&e.pointerId===this.focusFinger){
          this.focusFinger=null
          if(p.systems.suit)p.systems.suit.chargeHeld=false
        }
        if(id==='palm'&&e.pointerId===this.palmFinger){
          this.palmFinger=null;p.systems.fireHeld=false
        }
      }
      for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release)
      button.addEventListener('click',e=>{button.blur();if(e.detail===0&&!e.pointerType)press()})
    }
    const fire=document.querySelector('#fire')
    fire.addEventListener('pointerdown',e=>{
      if(this.trigger)return
      e.preventDefault()
      fire.setPointerCapture(e.pointerId)
      fire.classList.add('on')
      this.trigger={x:e.clientX,y:e.clientY,id:e.pointerId,manual:false,continuous:false}
      p.systems.center()
      this.launchDelay=setTimeout(()=>{
        if(!this.trigger)return
        this.trigger.continuous=true
        p.systems.repeating=this.trigger.manual
        p.systems.fireHeld=true
      },p.armored?184:346)
    })
    fire.addEventListener('pointermove',e=>{
      const f=this.trigger
      if(!f||f.id!==e.pointerId)return
      const x=e.clientX-f.x,y=e.clientY-f.y
      if(hypot(x,y)>7)f.manual=true
      if(!f.manual)return
      p.systems.pointAt(.5+x/Math.min(411,innerWidth*.6),.494+y/Math.min(474,innerHeight*.63))
      if(f.continuous)p.systems.repeating=true
    })
    const up=e=>{
      const f=this.trigger
      if(!f||f.id!==e.pointerId)return
      fire.classList.remove('on')
      clearTimeout(this.launchDelay)
      p.systems.fireHeld=false
      if(e.type==='pointerup'&&!f.continuous)p.systems.fire(f.manual,f.manual)
      this.trigger=null
    }
    for(const type of ['pointerup','pointercancel','lostpointercapture'])fire.addEventListener(type,up)
    document.querySelectorAll('[data-key]').forEach(button=>{
      const key=button.dataset.key
      button.addEventListener('pointerdown',e=>{
        e.preventDefault()
        this.sticks.set(e.pointerId,key)
        button.setPointerCapture(e.pointerId);button.classList.add('on');this.held.add(key)
      })
      const release=e=>{
        this.sticks.delete(e.pointerId)
        if(![...this.sticks.values()].includes(key)){
          button.classList.remove('on');this.held.delete(key)
        }
      }
      for(const type of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(type,release)
    })
  }
}
