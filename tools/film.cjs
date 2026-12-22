/** Render consecutive WebGL frames from the released game into ffmpeg.
 *  STORY=1 exports the storyboard for inspection. VERTICAL=1 selects the
 *  companion portrait cut. No post-production camera warp or generated stills.
 */
const {shoot,folder}=require('./lens.cjs')
const {spawn}=require('node:child_process')
const {once}=require('node:events')
const {join,resolve}=require('node:path')
const fs=require('node:fs')
const story=!!process.env.STORY,portrait=!!process.env.VERTICAL
const W=+(process.env.W|| (story?(portrait?270:480):portrait?1080:1920))
const H=+(process.env.H|| (story?(portrait?480:270):portrait?1920:1080))
const fps=30
function script({portrait,W,H}){
  const {p,r,setSize}=lens
  setSize(W,H)
  const tour=ui.makeTour(portrait)
  window.frameAt=([id,sec,inspect])=>{
    tour.seek(id,sec)
    w.rail.update(0,r.camera.position)
    r.render(p.clock,0,true)
    if(inspect){
      const bad=lens.invalid()
      if(bad)throw Error(tour.shot.name+' non-finite colour channels '+bad)
    }
    return lens.pixels(.955)
  }
  return tour.shots.map(({name,seconds})=>({name,seconds}))
}
async function record(){
  await shoot({width:Math.min(1440,W),height:Math.min(900,H)},async page=>{
    const sequence=await page.evaluate(script,{portrait,W,H})
    const seconds=sequence.reduce((n,q)=>n+q.seconds,0)
    console.log({seconds,W,H,portrait,story})
    const out=resolve(process.env.MOVIE||join(folder,portrait?'vertical-raw.mp4':'panorama-raw.mp4'))
    const render=story?null:spawn('ffmpeg',['-loglevel','error','-y','-f','image2pipe','-vcodec','mjpeg','-framerate',String(fps),'-i','pipe:0','-vf','scale=iw:ih:out_color_matrix=bt709:in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-threads','4','-preset','fast','-crf','16','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',out],{stdio:['pipe','inherit','inherit']})
    const finished=render?once(render,'exit'):null
    const start=Date.now()
    let frame=0
    try{
      for(let i=0;i<sequence.length;i++){
        const {seconds:d,name}=sequence[i]
        if(process.env.SHOT&&!process.env.SHOT.split(',').includes(String(i+1)))continue
        const count=story?+(process.env.SAMPLES||3):d*fps
        for(let k=0;k<count;k++){
          const sec=story?(d-1/fps)*(count===1?.5:k/(count-1)):k/fps
          const data=await page.evaluate(param=>frameAt(param),[i,sec,story||k%37===0])
          const bytes=Buffer.from(data,'base64')
          if(story)fs.writeFileSync(join(folder,'seq'+String(i+1).padStart(2,'0')+'-'+k+'.jpg'),bytes)
          else if(!render.stdin.write(bytes))await once(render.stdin,'drain')
          frame++
        }
        console.log(i+1,name,frame,((Date.now()-start)/1000).toFixed(1)+'s')
      }
    }finally{
      if(render){
        render.stdin.end()
        const [code]=await finished
        if(code)throw Error('ffmpeg failed '+code)
      }
    }
  })
}
record().catch(e=>{console.error(e);process.exitCode=1})
