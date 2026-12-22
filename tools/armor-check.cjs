// Play the source URL or the isolated export. Use real input events and a
// fixed simulation step to sample short charge, volley and parry windows.
const {chromium,webkit}=require('playwright')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const wk=process.env.ENGINE==='webkit'
const root=resolve(__dirname,'..')
const link=new URL(process.argv[2]||pathToFileURL(join(root,'弦月湾-天空之城.html')).href)
const offline=link.protocol==='file:'
link.searchParams.set('dev','1')
link.searchParams.set('step','1')
link.searchParams.set('suit','')
const out={target:offline?'standalone':'website',runs:[]}
const shots=process.env.SHOTS
if(shots)fs.mkdirSync(shots,{recursive:true})
async function trial(browser,width,height,touch){
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:touch?1.53:1,acceptDownloads:true})
  const errors=[],external=[]
  page.on('pageerror',e=>errors.push(e.message.slice(0,384)))
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|WebGL:.*error/i.test(m.text()))errors.push(m.text().slice(0,260))})
  page.on('request',r=>{if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==link.origin)external.push(r.url().slice(0,173))})
  if(offline){
    if(wk)await page.route(/^https?:/,route=>route.abort())
    else await page.context().setOffline(true)
  }
  const step=seconds=>page.evaluate(t=>{
    const n=Math.max(1,Math.round(t*60))
    for(let i=0;i<n;i++)advance(t/n,undefined,i===n-1)
  },seconds)
  const press=key=>page.keyboard.press(key)
  const act=async selector=>{
    const el=page.locator(selector).first()
    if(touch)await el.tap({timeout:4900})
    else await el.click({timeout:4900})
  }
  const snap=async name=>{
    if(shots)await page.screenshot({path:join(shots,width+'-'+name+'.jpg'),quality:94,type:'jpeg'})
  }
  const read=fn=>page.evaluate(fn)
  async function centreCheck(selector){
    const bad=await page.evaluate(s=>[...document.querySelectorAll(s)].flatMap(el=>{
      const b=el.getBoundingClientRect()
      if(!b.width||!b.height)return []
      const x=b.left+b.width*.5,y=b.top+b.height*.5
      const top=document.elementFromPoint(x,y)
      return el.contains(top)?[]:[{button:el.title||el.id||el.getAttribute('aria-label'),obstacle:top?.outerHTML.slice(0,60),x,y}]
    }),selector)
    assert(!bad.length,width+' blocked buttons '+JSON.stringify(bad))
  }
  const initial=async url=>{
    await page.goto(url,{timeout:75000,waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>window.ready||window.failed,null,{timeout:65000})
    assert(await read(()=>window.ready&&typeof advance==='function'),JSON.stringify(errors.slice(0,4)))
    await page.locator('#loading').waitFor({state:'hidden',timeout:9000})
    await step(.1)
  }
  await initial(link.href)
  const run={viewport:[width,height],touch}
  assert.equal(await read(()=>pilot.mode),'suit')
  assert(await read(()=>!document.getElementById('deploy').hidden&&
    ['arsenal','dashboard','touchpilot','instruments','challenge'].every(id=>{
      const css=getComputedStyle(document.getElementById(id))
      return css.visibility==='hidden'&&Number(css.opacity)===0
    })),width+' controls overlapped the deployment title')
  await snap('intro')
  await step(3.1)
  await page.waitForFunction(()=>{
    const css=getComputedStyle(document.getElementById('arsenal'))
    return css.visibility==='visible'&&Number(css.opacity)>.995
  },null,{timeout:2400})
  assert.deepEqual(await read(()=>[pilot.suit.root.visible,w.ship.root.visible,pilot.suit.sleeves.visible,systems.suit.energy]),[true,false,false,100])
  const skillButtons='#skills button,#touchpilot button,#switcher button,#challenge,#tracker,#actions button'
  await snap('suit')
  await centreCheck(skillButtons)
  await act(touch?'#fire':'[data-skill=palm]')
  await step(.65)
  assert.equal(await read(()=>systems.confirmed),1)
  await act(touch?'#fire':'[data-skill=palm]')
  await step(.66)
  assert.equal(await read(()=>systems.damage.lastHit?.name),'白浪桥')
  await press('y')
  if(!touch){
    await press('m');await step(.1)
    assert(await read(()=>ui.sound.enabled))
    await page.keyboard.down('f')
    await step(.96)
    assert(await read(()=>!!systems.suit.beam&&!systems.suit.beam.firing))
    await page.keyboard.up('f')
  }else await act('[data-skill=beam]')
  await step(touch?.82:.17)
  await snap('beam')
  assert(await read(()=>systems.suit.beam?.firing&&systems.damage.impactCount>0))
  await press('y')
  await act('[data-skill=swarm]')
  await step(.527)
  assert(await read(()=>systems.suit.locks.length>=4&&systems.active.length>0))
  await snap('swarm')
  await act('[data-skill=guard]')
  await step(.345)
  await snap('guard')
  assert(await read(()=>systems.suit.fx.dome.visible&&systems.suit.guardTime>2))
  await press('y')
  if(!touch)await press('m')
  run.actions=['palm','beam','swarm','guard']
  for(const n of [1,2,3,0]){
    if(touch)await act('[data-act=camera]:visible')
    else await press('c')
    await step(.18)
    assert.deepEqual(await read(()=>[pilot.view,pilot.suit.root.visible,pilot.suit.sleeves.visible]),[n,n!==2,n===2])
    if(n===2){
      await page.keyboard.down('Space');await step(.415)
      await snap('hands')
      await page.keyboard.up('Space')
      await press('y')
    }
    if(n===3)await snap('inspect')
  }
  if(!touch){
    await press('p');await step(.1)
    await press('j');await step(.1)
    assert(await read(()=>pilot.landscape&&!pilot.suit.root.visible))
    await press('j');await step(.1)
    assert(await read(()=>!pilot.landscape&&pilot.suit.root.visible))
    await press('p')
    await page.keyboard.down('q');await step(2.86);await page.keyboard.up('q')
    run.water=await read(()=>pilot.p.y)
    assert(run.water<1.8)
    await press('r')
    await press('x')
    await page.keyboard.down('Shift');await step(.979);await page.keyboard.up('Shift')
    run.dash=await read(()=>Math.round(pilot.speed*3.6))
    assert(run.dash>468)
    await press('r')
  }
  if(touch&&!wk){
    const cdp=await page.context().newCDPSession(page)
    const coord=async(s,id)=>page.locator(s).evaluate((el,id)=>{
      const b=el.getBoundingClientRect()
      return {x:b.left+b.width*.5,y:b.top+b.height*.5,id}
    },id)
    const finger=await coord('#stick',15),up=await coord('[data-key=up]',16),shield=await coord('[data-skill=guard]',17)
    const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points})
    await send('touchStart',[finger])
    const pushed={...finger,y:finger.y-31}
    await send('touchMove',[pushed])
    await send('touchStart',[pushed,up])
    await send('touchStart',[pushed,up,shield])
    await step(.72)
    run.threeTouches=await read(()=>[Math.round(pilot.p.y),Math.round(pilot.p.z),systems.suit.guardTime>0])
    assert(run.threeTouches[0]>115&&run.threeTouches[1]<1530&&run.threeTouches[2],JSON.stringify(run))
    await send('touchEnd',[])
    await step(.06)
    await press('r')
    await cdp.detach()
  }
  await act('#switcher [data-act=rail]');await step(.06)
  await snap('rail')
  assert(await read(()=>pilot.mode==='rail'&&!pilot.suit.root.visible&&!pilot.suit.sleeves.visible))
  await centreCheck('#switcher button')
  await act('#switcher [data-act=air]');await step(.08)
  assert(await read(()=>pilot.mode==='air'&&w.ship.root.visible))
  await act('#to-suit');await step(3.15)
  assert(await read(()=>pilot.mode==='suit'&&pilot.suit.root.visible&&systems.suit.energy===100))
  run.modes=['suit','rail','air','suit']
  await act('#challenge')
  assert.equal(await page.locator('.job').count(),7)
  await snap('board')
  await act('[data-start=arena]');await step(.177)
  await snap('standby')
  await centreCheck(skillButtons)
  assert(await read(()=>ui.activities.standby&&ui.activities.arena.health===100))
  await act(touch?'#fire':'[data-skill=palm]');await step(2.55)
  assert(await read(()=>ui.activities.arena.alarm>.5))
  await snap('incoming')
  await act('[data-skill=guard]');await step(.84)
  assert.equal(await read(()=>ui.activities.arena.returns),1)
  await snap('deflect')
  await act('#tracker')
  const pause=await read(()=>ui.activities.elapsed)
  await step(3)
  assert.equal(await read(()=>ui.activities.elapsed),pause)
  await act('#ongoing [data-act=retry]');await step(.1)
  assert(await read(()=>ui.activities.standby&&ui.activities.arena.returns===0))
  await act('#tracker');await act('#ongoing [data-act=cancel]');await step(.05)
  assert(await read(()=>!ui.activities.job&&pilot.armored&&systems.suit.energy===100))
  run.deflection=true
  if(!touch){
    const arena=new URL(link)
    arena.searchParams.delete('suit');arena.searchParams.set('arena','')
    await initial(arena.href)
    assert(await read(()=>ui.activities.arena&&pilot.armored&&ui.activities.standby))
    await press('Space');await step(21.9)
    assert.equal(await read(()=>ui.layer),'achieved')
    assert.equal(await read(()=>ui.activities.results.value),0)
    await act('#options [data-act=retry]');await step(.1)
    assert(await read(()=>ui.activities.standby))
    run.directArena=true
  }
  assert.equal(await read(()=>renderer.gpu.getContext().getError()),0)
  assert.deepEqual(external,[])
  assert.deepEqual(errors.slice(0,3),[])
  out.runs.push(run)
  console.error('K-09',width,'x',height,'ok')
  await page.close()
}
;(async()=>{
  const browser=wk?await webkit.launch({headless:true}):await chromium.launch({headless:true,channel:process.env.CHANNEL||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  try{
    out.engine=(wk?'WebKit ':'Chrome ')+browser.version()
    for(const [w,h,touch] of [[1440,820,false],[844,390,true],[390,844,true],...wk?[]:[[320,568,true],[667,375,true],[1024,768,true]]])await trial(browser,w,h,touch)
    console.log(JSON.stringify(out,null,2))
  }finally{await browser.close()}
})().catch(e=>{console.error(e.message.slice(0,850),e.stack?.split('\n').filter(l=>l.includes('armor-check')).join('\n'));process.exitCode=1})
