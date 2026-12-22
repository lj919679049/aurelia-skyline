// Export with precisely the same offline client as the player. There is no
// replacement geometry, external renderer, image background or online content.
const {chromium}=require('playwright')
const fs=require('node:fs')
const {resolve,join}=require('node:path')
const {pathToFileURL}=require('node:url')
const root=resolve(__dirname,'..')
const folder=resolve(process.env.OUT||join(root,'preview'))
function setup(){
  ui.open('photo')
  document.querySelector('#photo').style.display='none'
  pilot.onNotice=()=>{}
  ui.redraw=false
  const p=pilot,r=renderer,rail=w.rail,cam=r.camera
  const tau=2*Math.PI,rad=Math.PI/180
  const setSize=(width,height)=>{
    if(r.width!==width||r.height!==height)r.resize(width,height,true)
  }
  const shift=(arr,q)=>{
    p.p.set(...arr)
    p.camDir=p.yaw=q[0]*rad
    p.camTilt=p.lookAtHeight=q[1]*rad
  }
  const configure=(opt={})=>{
    const {sky=0,mode='air',view=0,spot=0,d=241,x,y,z,yaw=0,pitch=0,tilt,hide=false,at=0,rate=1}=opt
    p.switch(mode)
    p.place(spot)
    p.changeView(view)
    p.landscape=hide
    if(x!=null)shift([x,y,z],[yaw,tilt])
    else if(tilt!=null)p.camTilt=p.lookAtHeight=tilt*rad
    p.pitch=pitch*rad
    p.clock=at
    rail.multiplier=rate
    rail.go(d)
    rail.update(0,p.p)
    r.time(sky,true)
    p.update(0)
    rail.update(0,cam.position)
  }
  const orbit=(yaw=0,tilt=0,zoom=1)=>{
    Object.assign(p.orbit,{yaw,tilt,zoom,returning:0,dragging:true})
    p.camera(0)
  }
  const eye=(from,to,fov=59,bank=0)=>{
    cam.position.set(...from)
    cam.up.set(0,1,0)
    cam.lookAt(...to)
    if(bank)cam.rotateZ(bank)
    cam.fov=fov;cam.near=1.48;cam.updateProjectionMatrix();cam.updateMatrixWorld(true)
    w.detailAt(cam.position);w.life.update(p.clock,cam.position)
  }
  const photo=(options={})=>{
    if(options.size)setSize(...options.size)
    configure(options)
    orbit(...(options.orbit||[]))
    if(options.eye)eye(...options.eye)
    rail.update(0,cam.position)
    r.render(p.clock,0,true)
  }
  const pixels=(q=.96)=>r.canvas.toDataURL('image/jpeg',q).split(',')[1]
  const invalid=()=>{
    if(!r.hdr)return 0
    let errors=0
    for(const target of [r.hdrTarget,r.bloom,r.blur]){
      const {width,height}=target,buf=new Uint16Array(width*height*4)
      r.gpu.readRenderTargetPixels(target,0,0,width,height,buf)
      for(let i=0;i<buf.length;i++)if((buf[i]&0x7c00)===0x7c00)errors++
    }
    return errors
  }
  window.lens={p,r,cam,rail,rad,tau,setSize,configure,orbit,eye,shift,photo,pixels,invalid}
}
async function shoot(options,work){
  const {width=1440,height=810,touch=false,dpr=1}=options
  const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
  const errors=[]
  try{
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:dpr})
    page.on('pageerror',e=>errors.push(e.message.slice(0,500)))
    page.on('console',m=>{
      if((m.type()==='error'||/GL_INVALID|WebGL:.*error/.test(m.text()))&&errors.length<5)errors.push(m.text().slice(0,718))
    })
    await page.context().setOffline(true)
    await page.goto(pathToFileURL(join(root,'弦月湾-天空之城.html')).href+'?dev=1'+(options.manual?'&step=1':''),{timeout:60000})
    await page.waitForFunction(()=>window.ready||window.failed,null,{timeout:60000})
    await page.locator('#loading').waitFor({state:'hidden',timeout:15000})
    if(errors.length)throw Error(errors.join('\n'))
    if(!options.hud)await page.evaluate(setup)
    fs.mkdirSync(folder,{recursive:true})
    const result=await work(page)
    if(errors.length)throw Error(errors.join('\n'))
    return result
  }finally{await browser.close()}
}
module.exports={shoot,root,folder}
