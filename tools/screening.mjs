// Join a WebGL capture and its matching original stereo score.
// Add seekable scene names, including in players that support MP4 chapters.
import fs from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {execFileSync} from 'node:child_process'
import {itinerary} from '../src/tour.js'
const tall=!!process.env.VERTICAL
const paths=process.argv.slice(2)
if(paths.length<2)throw Error('Usage: node tools/screening.mjs capture.mp4 score.wav [destination.mp4]')
const [movie,wav,out]=paths
const root=fileURLToPath(new URL('..',import.meta.url))
const text=tall?'竖屏漫游':'实机演示'
const dest=resolve(out||resolve(root,'preview','弦月湾-'+text+'.mp4'))
let duration=0,meta=';FFMETADATA1\ntitle=弦月湾 · 天空之城 ｜ '+text+'\nartist=AURELIA\n'
const timeline=itinerary(null,tall)
for(const {name,seconds} of timeline){
  meta+='[CHAPTER]\nTIMEBASE=1/1000\nSTART='+duration+'\n'
  duration+=seconds*1000
  meta+='END='+duration+'\ntitle='+name+'\n'
}
const probe=path=>JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-show_chapters','-of','json',path],{encoding:'utf8'}))
for(const p of [movie,wav]){
  const t=probe(p).format.duration
  if(Math.abs(t*1000-duration)>5)throw Error('Wrong duration '+t)
}
const video=process.env.LOSSLESS_COPY?['-c:v','copy']:['-c:v','libx264','-threads','3','-preset','medium','-crf','19','-profile:v','high','-level:v','4.1','-maxrate','21M','-bufsize','34M','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709']
const tmp=dest+'.part.mp4'
execFileSync('ffmpeg',['-v','error','-y','-i',movie,'-i',wav,'-f','ffmetadata','-i','pipe:0','-map','0:v:0','-map','1:a:0','-map_metadata','2','-map_chapters','2',...video,'-c:a','aac','-b:a','224k','-ar','48000','-movflags','+faststart','-shortest',tmp],{stdio:['pipe','inherit','inherit'],input:meta})
const result=probe(tmp)
const v=result.streams.find(i=>i.codec_type==='video'),a=result.streams.find(i=>i.codec_type==='audio')
if(v.nb_frames!=duration*.03||v.width!==(tall?1080:1920)||v.height!==(tall?1920:1080)||v.avg_frame_rate!=='30/1'||a.channels!==2||Math.abs(a.duration*1000-duration)>35||result.chapters.length!==timeline.length)throw Error('Invalid result')
fs.renameSync(tmp,dest)
console.log(dest,v.codec_name,v.nb_frames,v.width+'×'+v.height,a.codec_name,a.duration,result.chapters.length+' chapters',result.format.size+' bytes')
