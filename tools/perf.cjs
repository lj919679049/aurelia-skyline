// Reproducible local WebGL benchmark. Measure the actual game's render loop,
// including HUD, traffic, materials, shadow maps and display scheduling.
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const {join}=require('node:path')
const fs=require('node:fs')
const url=process.argv[2]||pathToFileURL(join(__dirname,'..','弦月湾-天空之城.html')).href
const width=+(process.env.W||1440),height=+(process.env.H||830),duration=+(process.env.DURATION||4700)
const touch=!!process.env.TOUCH,dpr=+(process.env.DPR||1)
const quality=process.env.QUALITY||'auto'
;(async()=>{
  const browser=await chromium.launch({channel:process.env.CHANNEL||'chrome',headless:true,args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:dpr,isMobile:touch,hasTouch:touch})
    page.on('pageerror',e=>console.error(e.message.slice(0,500)))
    page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,360))})
    if(url.startsWith('file:'))await page.context().setOffline(true)
    await page.goto(url+'?dev=1')
    await page.waitForFunction(()=>window.ready||window.failed,null,{timeout:60000})
    const measures=await page.evaluate(async({duration,quality})=>{
      if(!window.ready)throw Error('Launch failed')
      const gl=renderer.gpu.getContext(),key=gl.getExtension('WEBGL_debug_renderer_info')
      const gpu=key?gl.getParameter(key.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
      const result={gpu,loadMs:Math.round(performance.now()),quality,msaa:renderer.hdrTarget.samples,scenes:[]}
      const tick=()=>new Promise(fn=>requestAnimationFrame(fn))
      if(quality!=='auto')ui.selectQuality(quality)
      for(const [name,setup] of [
        ['悬停 · 弦月湾',()=>{}],
        ['飞越河道',()=>{ui.ctrl.held.add('KeyW')}],
        ['天空之城 · 晚霞',()=>{ui.ctrl.release();pilot.place(2);renderer.time(1,true);ui.ctrl.held.add('KeyE')}],
        ['环线巡航 · 晴昼',()=>{ui.ctrl.release();ui.action('rail');w.rail.go(171);renderer.time(0,true)}],
        ['车站 · 夜间',()=>{pilot.changeView(1);w.rail.go(w.route.stops[0].d-97);renderer.time(2,true)}],
        ['拆解演练 · 连发',()=>{ui.startJob('clear');renderer.time(0,true);systems.fireHeld=true}],
        ['云海护航 · 拦截',()=>{ui.startJob('convoy');renderer.time(1,true);systems.fireHeld=true}],
        ['白隼 · 高速突进',()=>{ui.action('suit');ui.jump(0);renderer.time(0,true);ui.ctrl.held.add('ShiftLeft');systems.suit.use('guard')}],
        ['白隼 · 多重锁定',()=>{ui.ctrl.release();ui.jump(0);renderer.time(2,true);systems.suit.use('swarm');systems.fireHeld=true}],
        ['白隼 · 天幕交锋',()=>{ui.startJob('arena');renderer.time(1,true);systems.fireHeld=true;systems.suit.use('guard')}]
      ]){
        setup()
        const init=await tick()
        while(await tick()<init+770){}
        const start=await tick()
        let now=start,draws=0,tris=0,frames=renderer.frames
        const times=[]
        while(now-start<duration){
          const t=await tick()
          times.push(t-now)
          now=t
          const info=renderer.gpu.info.render
          draws+=info.calls;tris+=info.triangles
        }
        times.sort((a,b)=>a-b)
        result.scenes.push({name,elapsed:Math.round(now-start),frames:renderer.frames-frames,
          fps:+((renderer.frames-frames)*1000/(now-start)).toFixed(1),
          medianMs:+times[Math.floor(times.length*.5)].toFixed(1),p95Ms:+times[Math.floor(times.length*.95)].toFixed(1),
          maxMs:+times.at(-1).toFixed(1),draws:Math.round(draws/times.length),triangles:Math.round(tris/times.length),
          resolution:renderer.u.resolution.value.toArray()})
      }
      return result
    },{duration,quality})
    const out={browser:browser.version(),viewport:[width,height],dpr,touch,...measures}
    console.log(JSON.stringify(out,null,2))
    if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify(out,null,2)+'\n')
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
