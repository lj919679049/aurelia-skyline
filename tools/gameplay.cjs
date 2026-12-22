// Capture the real, composited game window in a fresh offline browser context.
// The manual clock takes the normal 30 Hz update path. HUD instruments, hit
// effects, challenge logic and spatial audio all share one simulation time.
const {shoot,folder,root}=require('./lens.cjs')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {join,resolve}=require('node:path')
const fs=require('node:fs')
const story=!!process.env.STORY
const size=story?[1024,576]:[1920,1080],fps=30
const sequence=[
  ['白浪桥',4],['断层与坍落',6],['贴水穿桥',5],['飞虹竞速',6],['空域拦截',11],
  ['挑战与涂装',2],['水上速递',6],['六站集章',5],['云海护航',7],['飞艇伴飞',4]
]
const duration=sequence.reduce((n,item)=>n+item[1],0)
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
  window.movieSound=async()=>{
    const buffer=await ui.sound.ctx.startRendering()
    const L=buffer.getChannelData(0),R=buffer.getChannelData(1)
    const pcm=new Int16Array(L.length*2)
    let peak=0
    const sample=v=>Math.round(32767*Math.min(1,Math.max(-1,v)))
    for(let i=0;i<L.length;i++){
      const fade=Math.min(1,i/4800,(L.length-1-i)/25800)
      peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]))
      pcm[2*i]=sample(L[i]*fade)
      pcm[2*i+1]=sample(R[i]*fade)
    }
    let data=''
    const raw=new Uint8Array(pcm.buffer)
    for(let i=0;i<raw.length;i+=24576)data+=btoa(String.fromCharCode(...raw.subarray(i,i+24576)))
    return {data,peak}
  }
}
async function record(){
  const [width,height]=size
  const {steer}=await import('./service.mjs')
  const out=resolve(process.env.MOVIE||join(folder,'play-raw.mp4'))
  const cut=out.replace(/\.mp4$/,'')
  const t0=Date.now()
  console.log('Game capture',size,duration,'s')
  await shoot({width,height,hud:true,manual:true},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.evaluate('window.demoSteer=('+steer.toString()+');void 0')
    await page.evaluate(setup,duration)
    const client=await page.context().newCDPSession(page)
    const render=story?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=iw:ih:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4','-preset','fast','-crf','17','-maxrate','22M','-bufsize','35M','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],{stdio:['pipe','inherit','inherit']})
    const done=render?once(render,'exit'):null
    let frame=0,meta=';FFMETADATA1\ntitle=弦月湾 · 飞行与挑战\nartist=AURELIA\n'
    try{
      for(let i=0;i<sequence.length;i++){
        const [title,len]=sequence[i]
        meta+='[CHAPTER]\nTIMEBASE=1/30\nSTART='+frame+'\nEND='+(frame+len*fps)+'\ntitle='+title+'\n'
        for(let j=0;j<len*fps;j++){
          const draw=!story||j%30===14||j===len*fps-2
          await page.evaluate(args=>movieFrame(args),[i,j,frame,draw])
          if(draw){
            const pic=await client.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true})
            const bytes=Buffer.from(pic.data,'base64')
            if(story)fs.writeFileSync(join(folder,'play'+i+'-'+String(j).padStart(3,'0')+'.jpg'),bytes)
            else if(!render.stdin.write(bytes))await once(render.stdin,'drain')
          }
          frame++
        }
        console.log(i+1,title,frame,((Date.now()-t0)/1000).toFixed(2)+' s',JSON.stringify(await page.evaluate(()=>movieReport())))
      }
      const audio=await page.evaluate(()=>movieSound())
      console.log('Peak audio',audio.peak)
      if(!audio.peak||audio.peak>1)throw Error('Audio out of bounds')
      fs.writeFileSync(cut+'.pcm',Buffer.from(audio.data,'base64'))
      fs.writeFileSync(cut+'.txt',meta)
    }finally{
      if(render){
        render.stdin.end()
        const [code]=await done
        if(code)throw Error('Export failed '+code)
      }
    }
  })
  if(story)return
  const dest=resolve(process.env.DEST||join(root,'preview','弦月湾-飞行与挑战.mp4'))
  fs.mkdirSync(require('node:path').dirname(dest),{recursive:true})
  const tmp=dest+'.part.mp4'
  const fx='volume=6.35dB,alimiter=limit=0.805:attack=4:release=160:level=0:latency=1'
  execFileSync('ffmpeg',['-v','error','-y','-i',out,'-f','s16le','-ar','48000','-ac','2','-i',cut+'.pcm','-f','ffmetadata','-i',cut+'.txt','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2','-c:v','copy','-af',fx,'-c:a','aac','-ar','48000','-b:a','224k','-shortest','-movflags','+faststart',tmp],{stdio:'inherit'})
  const data=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_chapters','-show_streams','-of','json',tmp],{encoding:'utf8'}))
  const v=data.streams.find(s=>s.codec_type==='video'),a=data.streams.find(s=>s.codec_type==='audio')
  if(v.nb_frames!=duration*fps||v.width!==width||v.height!==height||a.channels!==2||Math.abs(+a.duration-duration)>.035||data.chapters.length!==sequence.length)throw Error('Export validation failed')
  fs.renameSync(tmp,dest)
  console.log(dest,v.nb_frames+' frames',a.duration+' seconds',data.chapters.length+' chapters',data.format.size+' bytes')
}
record().catch(e=>{console.error(e);process.exitCode=1})
