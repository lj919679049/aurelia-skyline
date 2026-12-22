const {shoot,folder}=require('./lens.cjs')
const {join}=require('node:path')
const fs=require('node:fs')
const sets=[
  ['01-海湾起航',{spot:0,d:268,at:.16}],
  ['02-巨月',{spot:14,sky:2,hide:true,size:[1260,2240]}],
  ['03-弦月号',{mode:'rail',d:515,at:6.67,orbit:[.129,.086,1.11]}],
  ['04-潮汐港',{mode:'rail',d:980,at:17.2}],
  ['05-第三节车厢',{mode:'rail',d:364,view:4,at:18}],
  ['06-暮色之城',{spot:2,sky:1,hide:true,at:13.72,orbit:[.024,-.147,1.21]}],
  ['07-驾驶舱',{spot:1,view:2,sky:0,at:5.33,orbit:[0,-.139,1]}],
  ['08-星桥双城',{spot:11,sky:2,at:31.26}],
  ['09-天城瀑布',{spot:16,sky:1,at:2.25}],
  ['10-月海云端',{spot:14,sky:2,at:38.92,orbit:[-.01156,0,1.38]}],
  ['11-贴水航道',{spot:15,sky:1,d:385,at:5.15}],
  ['14-海湾新貌',{spot:0,d:320,at:2.3,hide:true,eye:[[12,168,1561],[12,191,124],62]}],
  ['15-棕榈水岸',{spot:17,hide:true,eye:[[51,11,1195],[104,16,1094],60],at:0,d:241}],
  ['19-夕照长堤',{spot:18,sky:1,hide:true,eye:[[47,14,1009],[98,18,863],60],at:0}],
  ['20-飞艇伴飞',{spot:24,sky:1,at:20}],
  ['26-北湾巨月',{spot:23,sky:1,at:8.91,hide:true}],
  ['27-月华喷泉',{spot:21,sky:2,at:6.8,hide:true}],
  ['28-垂直森林',{spot:22,sky:0,at:4.37,hide:true,orbit:[-.11,-.194,1.06]}],
  ['31-云下车流',{spot:14,sky:2,view:3,x:339,y:322,z:1204,yaw:-12,tilt:3,at:31.7}],
  ['32-滨海夜行',{sky:2,eye:[[139,22,1098],[138,7,853],65],at:5,hide:true}]
]
async function main(){
  const W=+(process.env.W||2240),H=+(process.env.H||1260)
  await shoot({},async page=>{
    for(const [name,setup] of sets){
      if(process.env.ONLY&&!name.match(process.env.ONLY))continue
      const {jpg,errors}=await page.evaluate(opt=>{
        lens.photo(opt)
        return {jpg:lens.pixels(.958),errors:lens.invalid()}
      },{size:[W,H],...setup})
      if(errors)throw Error(name+' non-finite fragments '+errors)
      fs.writeFileSync(join(folder,name+'.jpg'),Buffer.from(jpg,'base64'))
      console.log(name,Math.round(jpg.length*.00075),'kB')
    }
  })
  const {steer}=await import('./service.mjs')
  const hudSets=[
    [1536,864,false,1.25,['12-桌面驾驶','16-新版驾驶界面','17-飞虹竞速','18-城市挑战','21-拆除桥梁','22-楼体断裂','23-空域拦截','24-云海护航','25-六站集章']],
    [390,844,true,3,['13-手机竖屏','29-触屏护航']],
    [844,390,true,2,['30-触屏驾驶']]
  ]
  for(const [width,height,touch,dpr,names] of hudSets){
    const targets=names.filter(n=>!process.env.ONLY||n.match(process.env.ONLY))
    if(!targets.length)continue
    await shoot({width,height,touch,dpr,hud:true,manual:true},async page=>{
      await page.emulateMedia({reducedMotion:'reduce'})
      await page.evaluate('window.photoSteer=('+steer.toString()+');void 0')
      for(const name of targets){
        await page.evaluate(index=>{
          const p=pilot,s=systems,a=ui.activities,r=renderer
          a.cancel()
          s.reset()
          ui.open('play')
          p.switch('air')
          p.place(0)
          w.rail.go(268)
          p.clock=.11
          p.wasActive=false
          ui.notify=()=>{}
          ui.notice.classList.remove('shown')
          ui.selectQuality('fine')
          r.time(0,true)
          const run=(n,cmd)=>{
            for(let j=0;j<n;j++)advance(1/30,cmd?.(j),j===n-1)
          }
          p.update(0)
          if(index===13){p.place(14);r.time(1,true)}
          if(index===12||index===30){
            p.place(1)
            p.clock=8.49
            p.camTilt=p.lookAtHeight=.032
            r.time(index===12?1:0,true)
            run(index===12?65:51,j=>({drive:1,turn:0,lift:j<59?-1:0}))
          }
          if(index===17){
            ui.startJob('race')
            run(27,()=>photoSteer(a))
          }
          if(index===18){
            p.clock=8.72
            r.time(1,true)
          }
          if(index===21){
            p.p.set(0,69,1362)
            p.camTilt=p.lookAtHeight=-.198
            p.update(0)
            s.fire()
            run(29)
          }
          if(index===22){
            p.clock=8.77
            p.rotate(.627,0)
            p.zoom(1.134)
            p.camera(0)
            const pos=w.structures.list.find(b=>b.name==='曜金中心'&&b.center.z>1200&&b.center.z<1400&&b.center.x>-285&&b.center.x<0).center.clone()
            pos.y=191.6
            pos.project(r.camera)
            s.pointAt(.5+.5*pos.x,.5-.5*pos.y)
            s.fire(true,true)
            run(53)
          }
          if(index===23){
            ui.startJob('intercept')
            r.time(1,true)
            s.fire()
            run(32)
          }
          if(index===24||index===29){
            p.clock=15.23
            r.time(1,true)
            ui.startJob('convoy')
            s.fire()
            run(34)
            a.convoy.activate()
            run(index===29?122:11)
          }
          if(index===25){
            ui.startJob('stamps')
            r.time(2,true)
            run(64)
          }
          ui.sync()
          run(1)
          if(index===18){
            ui.open('jobs')
            run(1)
          }
          if(r.gpu.getContext().getError())throw Error('GPU validation failed')
        },parseInt(name))
        await page.waitForTimeout(140)
        await page.screenshot({path:join(folder,name+'.jpg'),type:'jpeg',quality:96})
        console.log(name,width*dpr+' × '+height*dpr)
      }
    })
  }
}
main().catch(e=>{console.error(e);process.exitCode=1})
