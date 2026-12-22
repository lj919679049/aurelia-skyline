// Shared frame-locked scene capture and Web Audio export.
const {shoot,folder,root}=require('./lens.cjs')
const {spawn,execFileSync}=require('node:child_process')
const {once}=require('node:events')
const {join,resolve}=require('node:path')
const fs=require('node:fs')
const movieSound=async()=>{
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
async function record({name,prefix,setup,sequence,stills=[]}){
  const duration=sequence.reduce((n,item)=>n+item[1],0)
  const selected=!!process.env.STILLS
  const story=!!process.env.STORY||selected
  const size=selected?[2240,1260]:story?[1024,576]:[1920,1080],fps=30
  const [width,height]=size
  const {steer}=await import('./service.mjs')
  const out=resolve(process.env.MOVIE||join(folder,prefix+'-raw.mp4'))
  const cut=out.replace(/\.mp4$/,'')
  const t0=Date.now()
  console.log('Game capture',size,duration,'s')
  await shoot({width,height,hud:true,manual:true},async page=>{
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.evaluate('window.demoSteer=('+steer.toString()+');void 0')
    await page.addStyleTag({content:'*{transition:none!important}'})
    await page.evaluate(setup,duration)
    const client=await page.context().newCDPSession(page)
    const render=story?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=iw:ih:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4','-preset','fast','-crf','17','-maxrate','22M','-bufsize','35M','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],{stdio:['pipe','inherit','inherit']})
    const done=render?once(render,'exit'):null
    let frame=0,meta=';FFMETADATA1\ntitle=弦月湾 · '+name+'\nartist=AURELIA\n'
    try{
      for(let i=0;i<sequence.length;i++){
        const [title,len]=sequence[i]
        meta+='[CHAPTER]\nTIMEBASE=1/30\nSTART='+frame+'\nEND='+(frame+len*fps)+'\ntitle='+title+'\n'
        for(let j=0;j<len*fps;j++){
          const still=stills.find(q=>q[0]===i&&q[1]===j)
          const draw=selected?!!still:!story||!!still||j%30===14||j===len*fps-2
          await page.evaluate(args=>movieFrame(args),[i,j,frame,draw])
          if(draw){
            const pic=await client.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true})
            const bytes=Buffer.from(pic.data,'base64')
            if(selected)fs.writeFileSync(join(folder,still[2]+'.jpg'),bytes)
            else if(story)fs.writeFileSync(join(folder,prefix+i+'-'+String(j).padStart(3,'0')+'.jpg'),bytes)
            else if(!render.stdin.write(bytes))await once(render.stdin,'drain')
          }
          frame++
        }
        console.log(i+1,title,frame,((Date.now()-t0)/1000).toFixed(2)+' s',JSON.stringify(await page.evaluate(()=>movieReport())))
      }
      if(selected)return
      const audio=await page.evaluate(movieSound)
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
  const dest=resolve(process.env.DEST||join(root,'preview','弦月湾-'+name+'.mp4'))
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
module.exports={record}
