// Validate all image/title pairs and the local game link from the album.
const {chromium}=require('playwright')
const {resolve,join}=require('node:path')
const {mkdirSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const root=resolve(process.argv[2]||resolve(__dirname,'..'))
const local=pathToFileURL(resolve(root,'preview','实机图集.html')).href
const errors=[]
async function run(){
 const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'chrome'})
 try{
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[844,390,true],[320,568,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',q=>{if(!q.ok()||q.url().startsWith('http'))errors.push(q.url())})
   await p.context().setOffline(true)
   await p.goto(local+'#15')
   await p.locator('#image').evaluate(t=>t.decode())
   const title=()=>p.locator('h1').textContent()
   assert.equal(await title(),'棕榈水岸')
   await p.keyboard.press('ArrowRight')
   assert.equal(await title(),'新版驾驶界面')
   assert.equal(await p.locator('li button').count(),40)
   const count=width>1200?40:10
   let sizes=[]
   for(let i=0;i<count;i++){
     const j=width>1200?i:[0,1,12,14,19,23,29,32,38,39][i]
     await p.locator('li button').nth(j).evaluate(el=>el.click())
     const box=await p.locator('#image').evaluate(async image=>{
       await image.decode()
       const h=document.querySelector('h1')
       return [image.naturalWidth,image.naturalHeight,document.body.scrollWidth,document.body.scrollHeight,h.getBoundingClientRect().bottom]
     })
     assert(box[0]>1000&&box[1]>760&&box[2]<=width&&box[3]<=height&&box[4]<height,JSON.stringify({j,width,height,box}))
     const game=pathToFileURL(join(root,'弦月湾-天空之城.html')).href
     assert.equal(await p.locator('header a').evaluate(el=>el.href),game+(j===38?'?arena':j>=32?'?suit':''))
     sizes.push(box.slice(0,2))
     if(process.env.SHOTS&&[0,12,14,23].includes(j)){
       mkdirSync(process.env.SHOTS,{recursive:true})
       await p.screenshot({path:join(process.env.SHOTS,'album-'+width+'-'+(j+1)+'.jpg'),quality:91,type:'jpeg'})
     }
   }
   await p.locator('#next').click()
   assert.equal(await title(),'海湾起航')
   await p.locator('#prev').click()
   assert.equal(await title(),'月下展翼')
   assert.equal(await p.locator('header a').evaluate(el=>el.href),pathToFileURL(join(root,'弦月湾-天空之城.html')).href+'?suit')
   console.log(width,height,sizes.length,errors.length)
   await p.close()
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
