// Verify the delivered cuts, including complete A/V decode and named chapters.
// Use scene samples to catch an accidentally empty capture from a lost context.
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const root=fileURLToPath(new URL('..',import.meta.url))
const source=resolve(process.argv[2]||join(root,'preview'))
const report={}
for(const [name,width,height,duration,chapters] of [
  ['白隼战甲',1920,1080,56,10],['飞行与挑战',1920,1080,56,10],['实机演示',1920,1080,68,17],['竖屏漫游',1080,1920,42,11]]){
  const file='弦月湾-'+name+'.mp4',input=join(source,file)
  const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-show_format','-show_chapters','-of','json',input],{encoding:'utf8'}))
  const v=meta.streams.find(q=>q.codec_type==='video'),a=meta.streams.find(q=>q.codec_type==='audio')
  assert(v&&a&&v.codec_name==='h264'&&a.codec_name==='aac')
  assert.equal(v.width,width)
  assert.equal(v.height,height)
  assert.equal(v.pix_fmt,'yuv420p')
  assert.equal(v.avg_frame_rate,'30/1')
  assert.equal(+v.nb_frames,duration*30)
  assert.equal(+a.sample_rate,48000)
  assert.equal(a.channels,2)
  for(const track of [v,a,meta.format])assert(Math.abs(+track.duration-duration)<.036)
  assert.equal(meta.chapters.length,chapters)
  let last=0
  const markers=meta.chapters.map(ch=>{
    assert(ch.tags.title&&+ch.start_time===last&&+ch.end_time>last)
    last=+ch.end_time
    return [+ch.start_time,ch.tags.title]
  })
  assert.equal(last,duration)
  const frames=execFileSync('ffmpeg',['-xerror','-v','error','-i',input,'-map','0:v:0','-filter:v','fps=2,scale=80:44,format=gray','-f','rawvideo','pipe:1','-map','0:a:0','-f','null','-'],{maxBuffer:2**24})
  const size=80*44
  assert.equal(frames.length,size*2*duration)
  let darkest=255,brightest=0,lowest=255,silent=0
  for(let start=0;start<frames.length;start+=size){
    let s=0,s2=0,delta=0
    for(let i=start;i<start+size;i++){
      const p=frames[i]
      s+=p;s2+=p*p
      if(start>0)delta+=Math.abs(frames[i-size]-p)
    }
    const avg=s/size,sigma=Math.sqrt(s2/size-avg*avg)
    if(start>0&&delta===0)silent++
    assert(avg>6&&avg<246&&sigma>4,'Invalid frame '+start/size)
    darkest=Math.min(darkest,avg)
    brightest=Math.max(brightest,avg)
    lowest=Math.min(lowest,sigma)
  }
  const pcm=execFileSync('ffmpeg',['-v','error','-i',input,'-vn','-ar','24000','-ac','2','-f','s16le','pipe:1'],{maxBuffer:2**24})
  let peak=0,audible=0
  for(let i=0;i<pcm.length;i+=2){
    const sample=Math.abs(pcm.readInt16LE(i))
    peak=Math.max(peak,sample)
    if(sample>51)audible++
  }
  assert(peak>8000&&peak<32767&&audible>pcm.length*.05)
  report[file]={resolution:[width,height],frames:+v.nb_frames,seconds:duration,bytes:+meta.format.size,chapters:markers,
    decode:'H.264 + AAC 48k stereo',checkedFrames:frames.length/size,identicalPairs:silent,minMean:+darkest.toFixed(2),maxMean:+brightest.toFixed(2),minContrast:+lowest.toFixed(2),pcmPeak:+(peak/32768).toFixed(4)}
}
const text=JSON.stringify(report,null,2)+'\n'
if(process.env.REPORT)writeFileSync(process.env.REPORT,text)
process.stdout.write(text)
