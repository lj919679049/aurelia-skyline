// Convert the NASA LOLA elevation samples (unsigned half-metres) to a compact
// slope map. Only a local build step. The runtime uses two channel slopes.
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
const w=5760,h=2880
const samples=execFileSync('ffmpeg',['-v','error','-i',process.argv[2],'-pix_fmt','gray16le','-f','rawvideo','pipe:1'],{maxBuffer:64<<20})
if(samples.length!==w*h*2) throw Error('Expected the 16px/degree LOLA grid')
const heights=new Uint16Array(samples.buffer,samples.byteOffset,samples.length/2)
const rgb=Buffer.alloc(w*h*3)
const clamp=x=>Math.max(0,Math.min(255,x))
for(let y=0;y<h;y++){
 const c=Math.max(.18,Math.sin(Math.PI*(y+.5)/h))
 for(let x=0;x<w;x++){
  const i=y*w+x
  const dx=(heights[i+(x===0?w-1:-1)]-heights[i+(x===w-1?1-w:1)])/(7580*c)
  const dy=(heights[y===h-1?i:i+w]-heights[y===0?i:i-w])/7580
  rgb[3*i]=clamp(128+dx*290)
  rgb[3*i+1]=clamp(128+dy*290)
  rgb[3*i+2]=clamp(148+dx*225+dy*105)
 }
}
const dst=fileURLToPath(new URL('../assets/relief.jpg',import.meta.url))
execFileSync('ffmpeg',['-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','5760x2880','-i','pipe:0','-vf','scale=3072:1536:flags=lanczos','-pix_fmt','yuvj444p','-q:v','2',dst],{input:rgb})
console.log(fs.statSync(dst).size,'bytes written')
