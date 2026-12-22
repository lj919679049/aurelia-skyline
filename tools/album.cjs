// Validate all image/title pairs and the local game link from the album.
const {chromium}=require('playwright')
const {resolve,join}=require('node:path')
const {mkdirSync}=require('node:fs')
const {pathToFileURL}=require('node:url')
const assert=require('node:assert/strict')
const args=process.argv.slice(2)
const root=resolve(args.find(item=>item!=='--thumbs')||resolve(__dirname,'..'))
const local=pathToFileURL(resolve(root,'preview','实机图集.html')).href
const errors=[]
// Render the album's thumbnail strip in an 8 by 5 grid at about 2x HUD resolution.
async function contactSheet(browser){
 const page=await browser.newPage({viewport:{width:208*8,height:117*5},deviceScaleFactor:1})
 await page.context().setOffline(true)
 await page.goto(local+'#33')
 const images=await page.evaluate(()=>shots.map((_,i)=>url(i)))
 assert.equal(images.length,40)
 const catalog='<style>body{margin:0;display:grid;grid-template-columns:repeat(8,208px)}img{width:208px;height:117px;object-fit:cover}</style>'
 await page.setContent(catalog+images.map(name=>'<img src="'+encodeURI(name)+'">').join(''))
 await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
 const data=await page.screenshot({path:join(root,'preview','contact.jpg'),type:'jpeg',quality:78})
 console.log('Thumbnail grid',data.length,'bytes')
 await page.close()
}
async function run(){
 const browser=await chromium.launch({headless:true,channel:process.env.CHANNEL||'chrome'})
 try{
  if(args.includes('--thumbs'))await contactSheet(browser)
  for(const [width,height,touch] of [[1366,768,false],[390,844,true],[844,390,true],[320,568,true]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch})
   const faces=new Set()
   p.on('request',req=>{if(req.url().endsWith('.jpg'))faces.add(req.url().split('/').pop())})
   p.on('pageerror',e=>errors.push(e.message))
   p.on('response',q=>{if(!q.ok()||q.url().startsWith('http'))errors.push(q.url())})
   await p.context().setOffline(true)
   await p.goto(local+'#15')
   await p.locator('#image').evaluate(t=>t.decode())
   const expected=[encodeURI('15-棕榈水岸.jpg')]
   if(height>520||height>=width)expected.push('contact.jpg')
   assert.deepEqual([...faces].sort(),expected.sort())
   const cells=await p.locator('li i').evaluateAll(elements=>elements.map(el=>el.style.backgroundPosition))
   assert.equal(new Set(cells).size,40)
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
