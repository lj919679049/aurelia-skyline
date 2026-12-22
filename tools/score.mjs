// 月海上升 / Mare Levans. Stereo score for the two captures. Generated from
// notes, envelopes, resonators and filtered noise. No recorded samples.
// node tools/score.mjs /tmp/levans.wav  (also supports VERTICAL=1)
import fs from 'node:fs'
const portrait=!!process.env.VERTICAL
const seconds=portrait?42:68, hz=48000, N=seconds*hz
const [L,R,sendL,sendR]=Array.from({length:4},()=>new Float32Array(N))
const {sin,cos,exp,tanh,sqrt,PI,abs,min,max,pow,floor}=Math
const tau=2*PI, h=1/hz
let seed=126989
function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/2147483648-1}
const clamp=v=>max(0,min(1,v))
const s=v=>{v=clamp(v);return v*v*(3-2*v)}
const toHz=n=>440*pow(2,(n-69)/12)
const tIndex=t=>Math.round(t*hz)
function add(t,d,pan,vol,send,fn){
  const first=tIndex(t),last=min(N,tIndex(t+d))
  const l=vol*sqrt(1-pan),r=vol*sqrt(1+pan)
  for(let i=max(0,first);i<last;i++){
    const q=fn((i-first)*h)
    L[i]+=l*q;R[i]+=r*q
    sendL[i]+=send*l*q;sendR[i]+=send*r*q
  }
}
// A slow ensemble of detuned voices with independent slow vibrato and bloom.
function silk(t,n,a,d,pan){
  const ω=tau*toHz(n)
  for(let k of [-1,1]){
    const rate=ω*(1+k*(.00186+.00077*rnd()))
    const p=PI*rnd(),v=3.9+rnd(),pm=.3*rnd()
    add(t-.41,d+2.36,pan*.4+k*.49,a*.51,.36,x=>{
      const phase=x*rate+p+.154*sin(x*v)+.57*sin(1.53*x+pm)
      const rise=s(x/1.42)*(.78+.22*sin(x*1.92+p))
      const tail=s((d+2.36-x)/2.5)
      return rise*tail*(sin(phase)+.26*sin(phase*2+pm)+(.043+.108*rise)*sin(phase*3)+.064*sin(4*phase))
    })
  }
}
function harbour(t,n,a,d){
  const ω=tau*toHz(n)
  add(t-.1,d+.96,0,a,.058,x=>{
    const y=ω*x+.085*sin(x*3.1),lvl=s(x/.36)*s((d+.96-x)/1.09)
    const dip=1-.143*pow(max(0,cos(x*2*PI-.86)),3)
    return lvl*dip*(.834*sin(y)+.245*sin(2*y)+.081*sin(y*3+.13))
  })
}
function key(t,n,a,pan,decay=1.17){
  const ω=tau*toHz(n),d=decay*4.31,phase=rnd()*.17
  add(t,d,pan,a,.543,x=>{
    const y=x*ω,k=x/decay,z=exp(-k),hit=exp(-x*33)
    return s(x/.009)*s((d-x)/.14)*z*(.64*sin(y+.26*hit*sin(3*y+phase))+.244*sin(1.0024*y+phase)+.238*z*sin(y*2.0004)+.113*z*z*sin(y*3.006+.25)+.058*hit*sin(y*6.061))
  })
}
function ping(t,n,a,pan,decay=.29){
  const ω=tau*toHz(n),d=2.44*decay
  add(t,d,pan,a,.53,x=>{
    const z=x*ω
    return s(x/.004)*s((d-x)/(.63*decay))*exp(-x*1.44/decay)*(sin(z+.92*exp(-32*x)*sin(z*2))+.107*sin(z*2.004)+.071*sin(z*4.063))
  })
}
function kick(t,a){
  add(t,.65,0,a,.016,x=>s(x/.00254)*s((.65-x)/.154)*exp(-x*8.96)*sin(tau*(48*x+2.21*(1-exp(-x*43)))))
}
function stick(t,a,pan=0){
  let low=0
  add(t,.28,pan,a,.14,x=>{
    low+=.396*(rnd()-low)
    return s(x/.0025)*exp(-x*23.4)*(.33*sin(tau*186*x)+low)
  })
}
function hat(t,a,pan,open){
  let lp=0
  add(t,.244,pan,a,.16,x=>{
    const q=rnd()
    lp+=.72*(q-lp)
    return s(x/.0032)*exp(-x*(open?24:57))*(q-lp)
  })
}
const voices={
  D:[38,50,57,61,64,66,69],A:[33,52,57,59,61,64,69],
  C:[37,49,52,57,59,64,69],E:[40,52,56,59,61,66,68],
  F:[30,49,54,57,61,64,68],B:[35,50,54,57,61,64,69],
  S:[40,52,57,59,62,66,71],G:[32,52,56,59,64,66,71]
}
const chords=portrait?'DCEFBCDEAEA':'DCEFBDEDSFCDABGEA'
const tune=portrait?[0,1,2,3,4,9,10,6,11,13,14]:[0,1,2,3,4,5,6,5,7,8,9,10,11,4,12,13,14]
const level=portrait?[.42,.6,.74,.55,.8,.89,1,1.02,.76,.46,0]:[.3,.44,.63,.72,.67,.4,.88,.77,.95,.69,.85,1,1,.851,.69,.33,0]
const la=[ // melodic figures. Time in seconds from the two-bar downbeat.
 [[.45,73,.9],[1.25,76,.83],[1.96,78,1],[3.43,81,.6]],
 [[.03,80,.92],[1.47,76,.78],[2,73,.91],[2.76,71,.7]],
 [[.02,68,.76],[.96,71,.9],[1.5,73,.81],[2.77,76,.79]],
 [[.0,73,1],[1.71,69,.65],[2.02,71,.72],[3.23,68,.63]],
 [[.0,66,.7],[.95,73,.6],[2.48,69,.55]],
 [[.49,69,.63],[.94,71,.56],[1.26,73,.7],[2.49,76,.75]],
 [[.05,76,.81],[.77,78,.84],[1.55,71,.61],[2.77,73,.65],[3.48,76,.86]],
 [[.06,78,1],[1.22,76,.75],[1.97,74,.81],[2.51,71,.72],[3.48,69,.69]],
 [[.0,73,.93],[1.94,69,.68],[2.5,71,.75],[3.21,73,.82]],
 [[.47,76,.8],[1.27,80,.75],[1.98,81,.89],[2.92,80,.65],[3.46,76,.69]],
 [[.02,78,.75],[.73,81,.74],[1.48,85,.8],[2.34,83,.62],[2.98,81,.78]],
 [[.0,80,1],[.99,76,.62],[1.51,73,.84],[2.48,71,.72],[3.46,73,.73]],
 [[.0,76,.72],[.76,78,.71],[1.95,80,.85],[3,76,.53]],
 [[.03,71,.55],[.73,73,.6],[1.46,76,.75],[2.52,68,.42],[3.46,71,.62]],
 [[.03,69,.82],[.12,76,.47],[.43,81,.63]]
]
const arp=[1,4,2,3,1,4,5,3,2,4,0,3,1,5,2,4]
for(let j=0;j<chords.length;j++){
  const t=j*4,d=min(seconds-t,4),q=level[j],last=j===chords.length-1
  const [root,...v]=voices[chords[j]]
  harbour(t,root,.118+.059*q,d)
  for(let k=0;k<v.length;k++)silk(t,v[k],(.039+q*.022)*(k===5?.59:1),d,(k%2?-1:1)*k/5)
  const figure=la[tune[j]]
  for(const [z,n,a] of figure){
    key(t+z,n,a*(.077+q*.024),.19*rnd(),last?1.69:1.28)
    if((q>.72||last)&&a>.71)key(t+z+.016,n-12,a*.052,-.28,1.34)
  }
  if(last)break
  for(let i=0;i<16;i++){
    const m=t+i*.25
    if(i%2&&q<.7||q<.45&&i%4)continue
    const note=v[arp[(i+(j%2)*3)%16]]+(i%3===0?12:0)
    ping(m+.005*rnd(),note,(i%2?.015:.027)*q*(1+.12*rnd()),.58*sin(i*2.31+j),.43)
  }
  if(q>=.45){
    for(let i=0;i<8;i++){
      const z=t+i*.5
      if(i%4===0||i%4===3&&q>.64||i%4===2&&q>.93)kick(z,.13*q*(i%4?.61:1))
      if(i%4===2)stick(z,.14*q,.11*rnd())
      if(q>.51)hat(z+.25,.074*q,.42*rnd(),i%4===3)
      if(q>.83&&i%2)hat(z+.368,.042*q,-.3,false)
      if(q>.63&&i%2===1)ping(z-.125,root+12,.039*q,0,.38)
    }
  }
}
// Cross the camera with a moving band of air, tuned turbine or rail noise.
function rush(t,d,a,pan,colour,depth=0){
  for(let side of [-1,1]){
    let low=0,hi=0,sub=0,phase=0
    const skew=rnd()*.046
    add(t,d,side*.64,a,.104,x=>{
      const u=x/d,cover=s(u/.37)*s((1-u)/.52),move=.5-.5*cos(PI*u)
      const level=cover*sqrt(1+side*pan*(2*move-1))
      const f=colour*(1.21-.73*move+skew)
      const r=rnd()
      hi+=(r-hi)*min(.9,f*11/hz)
      low+=(hi-low)*min(.83,f*1.92/hz)
      sub+=(low-sub)*.0062
      phase+=tau*(71+64*(1-move)+3*sin(7.7*x)+side*.61)/hz
      return level*((hi-low)*.71+low*.42+sub*1.31+depth*(.23*sin(phase)+.067*sin(phase*4.004)))
    })
  }
}
function rail(t,d,a){
  let z=0
  add(t,d,-.047,a,.117,x=>{
    z+=.212*(rnd()-z)
    const roll=1+.135*sin(x*20)+.085*sin(x*34)
    return s(x/.23)*s((d-x)/.41)*roll*(z+.225*sin(415*x)+.061*sin(x*1652))
  })
}
const station=portrait?11:17
rail(portrait?6.9:12.8,portrait?10.24:14.42,.058)
if(!portrait)rail(55.91,4.45,.064)
for(const [i,n] of [76,83,80,73].entries())ping(station+.14+i*.176,n,.047,-.12,.58)
const sounds=portrait?[
  [-.63,5.6,.108,.73,852,.52],[3.6,3.63,.139,-.88,1130,.76],
  [6.26,2.45,.147,.94,1340],[10.11,2.03,.125,.83,1130],
  [16.2,4.7,.146,-.88,720,.56],[20.27,5.74,.113,.71,1270,.27],
  [24.2,5.51,.091,.32,666],[28.1,5.95,.081,-.51,476]
]:[
  [-.36,5.72,.094,.4,636,.27],[4.68,4.78,.157,.76,846,.61],[8.64,4.46,.116,-.72,1140,.69],
  [11.64,1.51,.161,.62,622],[12.53,1.46,.162,-.82,1092],[16.21,2.21,.113,.53,1430],
  [22.94,3.24,.181,-.96,1292,.33],[26.58,4.58,.109,.45,1062,.43],
  [28.05,1.75,.174,.72,728],[30.11,5.94,.12,-.56,2486],[34.61,5.3,.113,.45,1143,.43],
  [38.31,5.68,.11,.63,990,.31],[42.08,7.2,.101,-.52,708],[47.23,3.15,.103,.57,1300],
  [51.4,4.94,.111,-.73,696,.31],[55.23,4.72,.091,.56,682]
]
for(const [t,...fx] of sounds){
  const delay=portrait?(t<16?0:t<28?4:8):(t<26?0:t<47?4:8)
  rush(t+delay,...fx)
}
rush(portrait?16.27:26.27,5.161,.134,.81,1761,.598)
rush(portrait?32.04:50.94,5.15,.133,-.485,511,.387)
// Cross-feedback delay followed by four damped reverberators on each side.
const offset1=tIndex(.375),offset2=tIndex(.51)
let u=0,v=0
for(let i=offset2;i<N;i++){
  u+=(sendR[i-offset1]-u)*.32
  v+=(sendL[i-offset2]-v)*.26
  sendL[i]+=u*.41;sendR[i]+=v*.39
  L[i]+=u*.29;R[i]+=v*.266
}
function room(send,result,delays){
  for(const [j,len] of delays.entries()){
    const ring=new Float32Array(len)
    let offset=0,x=0
    for(let i=0;i<N;i++){
      const early=ring[offset]
      x+=(early-x)*.31
      ring[offset]=send[i]+x*(.746-j*.024)
      result[i]+=(j%2?-1:1)*x*.119
      offset=(offset+1)%len
    }
  }
}
room(sendL,L,[2539,3097,3833,5417])
room(sendR,R,[2677,3373,4283,5023])
const wav=Buffer.alloc(44+4*N)
wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(2,22)
wav.writeUInt32LE(hz,24);wav.writeUInt32LE(hz*4,28);wav.writeUInt16LE(4,32)
wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(N*4,40)
let peak=0,power=0,dcL=0,dcR=0
for(let i=0;i<N;i++){
  const t=i*h
  const level=s(t/.46)*s((seconds-t)/(portrait?1.48:1.91))
  dcL+=(L[i]-dcL)*.0012;dcR+=(R[i]-dcR)*.0012
  const a=level*.924*tanh((L[i]-dcL)*1.61),b=level*.924*tanh((R[i]-dcR)*1.61)
  if(!Number.isFinite(a+b))throw Error('non-finite sample at '+i)
  peak=max(peak,abs(a),abs(b));power+=(a*a+b*b)*.5
  wav.writeInt16LE(Math.round(32767*a),44+i*4)
  wav.writeInt16LE(Math.round(32767*b),46+i*4)
}
const target=process.argv[2]||(portrait?'portrait.wav':'levans.wav')
fs.writeFileSync(target,wav)
console.log(target,seconds+'s',20*Math.log10(peak)+' dBFS peak',10*Math.log10(power/N)+' dBFS RMS')
