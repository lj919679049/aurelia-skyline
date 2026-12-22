import {Activities} from './activities.js'
import {FlightSystems} from './actions.js'
import {Renderer} from './render.js'
import {buildWorld} from './world.js'
import {Pilot} from './pilot.js'
import {Interface} from './interface.js'

const $=id=>document.getElementById(id)
const query=new URLSearchParams(location.search)
const tick=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const load=async(value,text)=>{
  $('fill').style.width=value+'%'
  $('status').textContent=text
  await tick()
}
const fail=error=>{
  console.error(error)
  document.body.classList.remove('booted')
  $('loading').hidden=false
  $('status').textContent='无法启动三维场景，请在开启硬件加速并支持 WebGL 2 的浏览器中打开。'
  window.failed=true
}
async function start(){
  await load(12,'正在绘制月海')
  const canvas=$('stage')
  const compact=matchMedia('(any-pointer: coarse)').matches||navigator.maxTouchPoints>0
  const driver=new Renderer(canvas,compact)
  await driver.init()
  const w=await buildWorld(driver,load)
  await load(79,'正在启动悬浮引擎')
  const pilot=new Pilot(w)
  const systems=pilot.systems=new FlightSystems(pilot)
  systems.activities=new Activities(systems)
  const ui=new Interface(pilot)
  systems.audio=ui.sound
  systems.notify=t=>ui.notify(t)
  const debug=query.has('dev')
  if(debug)Object.assign(window,{renderer:driver,w,pilot,ui,systems})
  window.addEventListener('pagehide',()=>ui.ctrl.release())
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault()
    ui.open('settings')
    ui.notify('图形环境中断，正在恢复',3500)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    driver.bakedSun=null;driver.force=true;ui.redraw=true
  })
  if(query.has('arena'))ui.startJob('arena')
  else if(query.has('suit'))ui.action('suit')
  await load(92,'正在点亮弦月湾')
  pilot.update(0)
  w.rail.update(0,driver.camera.position)
  driver.render(0,0,true)
  await load(100,'准备就绪')
  await tick()
  document.body.classList.add('booted')
  setTimeout(()=>$('loading').hidden=true,580)
  let last=performance.now()
  function advance(delta,input=ui.ctrl.drive,draw=true){
    if(!ui.frozen||ui.redraw){
      const dt=ui.frozen?0:delta
      if(!ui.tour){
        pilot.update(dt,input)
        systems.update(dt)
      }
      ui.update(dt)
      if(draw)driver.render(pilot.clock,dt)
      ui.redraw=false
    }
  }
  function frame(now){
    const delta=Math.min(.095,Math.max(0,(now-last)/1000))
    last=now
    advance(delta)
    requestAnimationFrame(frame)
  }
  window.ready=true
  if(debug&&query.has('step'))window.advance=advance
  else requestAnimationFrame(frame)
}
start().catch(fail)
