// Ridged, domain-warped terrain surrounding the mouth of the four canals.
import {V,PI,TAU,sin,cos,lerp,smooth,rng,range,abs,min,max,hypot} from './math.js'
import {Batch,ROCK} from './mesh.js'
const rnd=rng(85914)
const table=Float32Array.from(range(128*128,()=>rnd(-1,1)))
function value(x,z){
  let i=Math.floor(x),j=Math.floor(z)
  const fx=smooth(x-i),fz=smooth(z-j)
  const a=(j&127)*128,b=((j+1)&127)*128
  return lerp(lerp(table[(i&127)+a],table[((i+1)&127)+a],fx),
              lerp(table[(i&127)+b],table[((i+1)&127)+b],fx),fz)
}
function point(t,index,N){
  const a=(index%N)/N*TAU
  const r=2618+2600*t+116*sin(5*a+.46*sin(2*a))
  let x=r*cos(a),z=r*sin(a)
  const wx=value(x*.0023+48.8,z*.0023+33.65)
  const wz=value(z*.00181+79.15,x*.00181-36.29)
  let u=x*.00199+wx*.314,v=z*.00199+wz*.314
  const ridge=.29+.152*sin(a*7+2.23)+.104*sin(a*17)+.106*value(u*.476,v*.476)
  const shape=.53+.54*ridge
  let fractal=0,amp=.79
  for(let j=0;j<6;j++){
    const sample=value(u,v)
    fractal+=amp*(1-abs(sample))**2
    const z=u
    u=u*1.654+v*1.296
    v=v*1.654-z*1.296
    amp*=.503
  }
  const d=clamp01((t-.009+wx*.061)/.45)
  const shoulder=1-Math.pow(abs(t-.548+.104*wz)*1.94,1.29)
  let y=(smooth(d)*.415+.71*max(0,shoulder))*shape*(278+496*fractal)
  y*=1-smooth((t-.74)/.28)
  if(t===0||t===1)y=0
  return V(x,y-4,z)
}
const clamp01=x=>Math.min(1,Math.max(0,x))
export function highlands(w){
  const N=960
  for(let i=0;i<20;i++){
    const b=new Batch('山海交界')
    const rows=range(49,j=>range(N/20+1,k=>point(j/48,k+i*N/20,N)))
    b.grid(rows,0x547a7f,ROCK,1,1,0,false)
    b.bake(w.scene,w.mat,2)
  }
}
