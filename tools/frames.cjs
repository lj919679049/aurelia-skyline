// Check the offline renderer across all light presets, travel points, station
// approaches and tour cuts. Inspect half-float buffers before tone mapping.
const {shoot}=require('./lens.cjs')
const fs=require('node:fs')
const assert=require('node:assert/strict')
async function survey(touch){
  const width=touch?540:960,height=touch?960:540
  return shoot({width,height,touch},async page=>{
    const report=await page.evaluate(({width,height,touch})=>{
      const {r,p}=lens,gl=r.gpu.getContext()
      lens.setSize(width,height)
      const rgba=new Uint8Array(width*height*4)
      const dark=[]
      const report={size:[width,height],compact:r.compact,hdr:r.hdr,samples:r.hdrTarget.samples,
        spots:0,train:0,flightViews:0,armor:0,tour:0,events:0,badChannels:0,glErrors:[],darkest:255,lightest:0,minContrast:255}
      function inspect(key,name){
        report[key]++
        const bad=lens.invalid()
        if(bad)throw Error(name+': '+bad+' non-finite colour channels')
        report.badChannels+=bad
        gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
        const error=gl.getError()
        if(error)report.glErrors.push({name,error})
        let s=0,s2=0,n=0
        for(let y=2;y<height;y+=7)for(let x=3;x<width;x+=7){
          const i=(y*width+x)*4
          const q=rgba[i]*.2126+rgba[i+1]*.7152+rgba[i+2]*.0722
          s+=q;s2+=q*q;n++
        }
        const light=s/n,sigma=Math.sqrt(Math.max(0,s2/n-light*light))
        if(sigma<18)dark.push({name,sigma:+sigma.toFixed(1),pixels:lens.pixels(.861)})
        if(light<6||light>246||sigma<4)throw Error(name+' invalid colour spread '+light+' ± '+sigma)
        report.darkest=Math.min(report.darkest,Math.round(light*10)/10)
        report.lightest=Math.max(report.lightest,Math.round(light*10)/10)
        report.minContrast=Math.min(report.minContrast,Math.round(sigma*10)/10)
      }
      for(let sky=0;sky<3;sky++){
        for(let spot=0;spot<25;spot++){
          lens.photo({sky,spot,d:241+spot*177,at:9.46*spot+sky*5.6})
          inspect('spots','air '+spot+'/'+sky)
        }
        for(let view=0;view<4;view++){
          lens.photo({sky,spot:sky===0?1:sky===1?16:14,view,at:31.7})
          inspect('flightViews','view '+view+'/'+sky)
        }
        for(const stop of w.route.stops){
          for(let view=0;view<5;view++){
            const d=stop.d+[-121,-14,61][sky]+9*view
            lens.photo({mode:'rail',d,view,sky,at:17.17+5.68*stop.id})
            inspect('train',stop.label+'/'+view+'/'+sky)
          }
        }
      }
      const tour=ui.makeTour(touch)
      for(let i=0;i<tour.shots.length;i++)for(let k=0;k<3;k++){
        tour.seek(i,(tour.shots[i].seconds-1/30)*k*.5)
        r.render(p.clock,0,true)
        inspect('tour','shot '+i+'/'+k)
      }
      tour.close()
      const sys=p.systems,a=sys.activities
      function sample(job,sky,times){
        a.start(job)
        r.time(sky,true)
        for(let tick=0;tick<=times.at(-1);tick++){
          if(job==='clear'||job==='intercept')sys.fire()
          if(job==='convoy'){
            if(tick===0)sys.fire()
            if(tick===54)a.convoy.activate()
          }
          p.update(1/30)
          sys.update(1/30)
          if(!times.includes(tick))continue
          r.render(p.clock,0,true)
          inspect('events',job+'/'+sky+'/'+tick)
        }
        a.cancel()
      }
      for(let sky=0;sky<3;sky++)sample('clear',sky,[14,41,69,100,166,212])
      for(const id of ['race','intercept','carry','stamps','convoy'])sample(id,1,[12,27,65])
      for(let sky=0;sky<3;sky++){
        sys.reset()
        for(let view=0;view<4;view++){
          lens.photo({mode:'suit',view,sky,at:13.57})
          inspect('armor','K-09 '+view+'/'+sky)
        }
        a.start('arena')
        const skill=sys.suit
        for(let tick=0;tick<=151;tick++){
          if(tick===1)sys.fire()
          if(tick===61)skill.use('guard')
          if(tick===90)skill.use('swarm')
          if(tick===119)skill.use('beam')
          p.update(1/30);sys.update(1/30)
          if(![6,53,76,101,129,143].includes(tick))continue
          r.render(p.clock,0,true)
          inspect('armor','duel '+sky+'/'+tick)
        }
        a.cancel()
      }
      report.lowContrast=dark
      return report
    },{width,height,touch})
    const low=report.lowContrast
    report.lowContrast=low.map(({name,sigma})=>({name,sigma}))
    if(process.env.SHOTS){
      fs.mkdirSync(process.env.SHOTS,{recursive:true})
      low.forEach(({pixels},i)=>fs.writeFileSync(require('node:path').join(process.env.SHOTS,'low'+width+'-'+i+'.jpg'),Buffer.from(pixels,'base64')))
    }
    assert.equal(report.compact,touch)
    assert.equal(report.spots,75)
    assert.equal(report.train,90)
    assert.equal(report.flightViews,12)
    assert.equal(report.armor,30)
    assert.equal(report.tour,touch?33:51)
    assert.equal(report.events,33)
    assert.deepEqual(report.glErrors,[])
    assert.equal(report.badChannels,0)
    return report
  })
}
;(async()=>{
  const desktop=await survey(false)
  console.log('Landscape',desktop)
  const mobile=await survey(true)
  console.log('Portrait',mobile)
  if(process.env.REPORT)fs.writeFileSync(process.env.REPORT,JSON.stringify({desktop,mobile},null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1})
