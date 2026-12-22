// Offline export. The source edition uses native modules. The single-page build
// keeps the same module graph in an import map and embeds local textures once.
import fs from 'node:fs'
import {posix as path} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createHash} from 'node:crypto'
process.chdir(fileURLToPath(new URL('..',import.meta.url)))
const read=p=>fs.readFileSync(p,'utf8')
const data=(type,raw)=>'data:'+type+';base64,'+Buffer.from(raw).toString('base64')
const assets=Object.fromEntries(fs.readdirSync('assets').filter(f=>f.endsWith('.jpg')).sort().map(f=>['assets/'+f,data('image/jpeg',fs.readFileSync('assets/'+f))]))
const modules={}
const wants=new Set()
for(const folder of ['lib','src']){
  for(const entry of fs.readdirSync(folder).filter(f=>f.endsWith('.js')).sort()){
    const file=folder+'/'+entry
    let content=read(file)
      .replace(/\bfrom\s*(['"])(\.[^'"]+\.js)\1/g,(match,q,id)=>{
        const joined='aurelia/'+path.join(folder,id)
        wants.add(joined)
        return 'from '+JSON.stringify(joined)
      })
      .replace(/(['"])(assets\/[\w.-]+\.jpg)\1/g,(_m,q,id)=>{
        if(!assets[id])throw Error('Missing texture '+id)
        return 'window.__maps['+JSON.stringify(id)+']'
      })
    modules['aurelia/'+file]=data('text/javascript',content)
  }
}
for(const m of wants)if(!(m in modules))throw Error('Missing import '+m)
const html=read('index.html')
  .replace(/<!-- web:begin -->[\s\S]*?<!-- web:end -->\n?/g,'')
  .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+read('game.css')+'</style>')
  .replace('</head>',()=>'<!--\n'+read('lib/LICENSE')+'\nLunar texture and topography. NASA’s Scientific Visualization Studio, LRO, LROC and LOLA teams. https://svs.gsfc.nasa.gov/4720/\n-->\n</head>')
  .replace('<script type="module" src="src/main.js"></script>',()=>'<script>window.__maps='+JSON.stringify(assets)+'</script>\n<script type="importmap">'+JSON.stringify({imports:modules})+'</script>\n<script type="module">import "aurelia/src/main.js"</script>')
const file='弦月湾-天空之城.html'
fs.writeFileSync(file,html)
console.log('Built',file,Buffer.byteLength(html),'bytes,',Object.keys(modules).length,'modules,',Object.keys(assets).length,'textures')
console.log(createHash('sha256').update(html).digest('hex'))
