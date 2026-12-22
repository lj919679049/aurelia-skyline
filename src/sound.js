// Local stereo procedural sound. The graph is only constructed after an
// intentional sound-toggle gesture, and never requests any device input.
import {clamp,sin,rng} from './math.js'
export class Soundscape {
  constructor(){this.enabled=false;this.ctx=null;this.paused=false;this.lastBell=0}
  init(context=null){
    const AC=window.AudioContext||window.webkitAudioContext
    if(!AC&&!context)return false
    const c=this.ctx=context||new AC()
    const master=this.master=c.createGain()
    master.gain.value=0
    const compressor=c.createDynamicsCompressor()
    compressor.threshold.value=-16;compressor.knee.value=21
    master.connect(compressor);compressor.connect(c.destination)
    const oscillator=(type,freq,volume)=>{
      const o=c.createOscillator(),g=c.createGain()
      o.type=type;o.frequency.value=freq
      g.gain.value=volume
      o.connect(g);g.connect(master);o.start()
      return {freq:o.frequency,vol:g.gain}
    }
    this.low=oscillator('sine',54,.048)
    this.motor=oscillator('triangle',153,0)
    this.high=oscillator('sine',322,0)
    const data=this.noise=c.createBuffer(2,c.sampleRate*4,c.sampleRate)
    this.random=rng(6313)
    this.landTime=[-9,-9]
    const rnd=rng(816)
    for(let j=0;j<2;j++){
      const buf=data.getChannelData(j)
      for(let i=0;i<buf.length;i++)buf[i]=rnd(-1,1)
    }
    const band=(freq,q)=>{
      const n=c.createBufferSource()
      n.buffer=data;n.loop=true
      const f=c.createBiquadFilter()
      f.type='bandpass';f.Q.value=q;f.frequency.value=freq
      const level=c.createGain();level.gain.value=0
      n.connect(f);f.connect(level);level.connect(master);n.start()
      return {freq:f.frequency,vol:level.gain}
    }
    this.wind=band(228,.75)
    this.rails=band(1280,1.42)
    this.turbine=band(722,2.16)
    this.fall=band(3100,.65)
    return true
  }
  get now(){return this.offlineNow??this.ctx.currentTime}
  apply(){
    if(this.ctx)this.master.gain.setTargetAtTime(this.enabled&&!this.paused?.51:0,this.now,.085)
  }
  pause(v){this.paused=v;this.apply()}
  async toggle(){
    if(!this.ctx&&!this.init())return false
    this.enabled=!this.enabled
    if(this.ctx.state==='suspended'&&this.enabled)await this.ctx.resume()
    this.apply()
    if(this.enabled)this.chime([554,830])
    return this.enabled
  }
  chime(notes){
    if(!this.enabled||!this.ctx||this.paused)return
    const c=this.ctx
    notes.forEach((freq,i)=>{
      const t=this.now+i*.167
      const o=c.createOscillator(),e=c.createGain()
      o.frequency.value=freq;e.gain.value=0
      e.gain.setValueAtTime(.00001,t)
      e.gain.linearRampToValueAtTime(.089/(1+.18*i),t+.024)
      e.gain.exponentialRampToValueAtTime(.00008,t+1.133)
      o.connect(e);e.connect(this.master);o.start(t);o.stop(t+1.18)
    })
  }
  // Every transient has a fresh starting point in the shared noise bed.
  // The two frequency sweeps are independent of the amplitude envelope.
  burstSound({low,high,duration,level,side=0,noise=true,pitch=0,delay=0,rise=.009,
    sustain=0,tail=.04,rate=1,band=0,endPitch=pitch*.243}){
    if(!this.enabled||!this.ctx||this.paused)return
    const c=this.ctx,g=c.createGain(),filter=c.createBiquadFilter()
    const t=this.now+delay
    let source
    if(noise){
      source=c.createBufferSource()
      source.buffer=this.noise
      source.loop=true
      source.playbackRate.value=rate
    }else{
      source=c.createOscillator()
      source.frequency.setValueAtTime(pitch,t)
      source.frequency.exponentialRampToValueAtTime(Math.max(endPitch,17),t+duration)
    }
    if(band){filter.type='bandpass';filter.Q.value=band}
    else {filter.type='lowpass';filter.Q.value=-2.4}
    filter.frequency.setValueAtTime(high,t)
    filter.frequency.exponentialRampToValueAtTime(low,t+duration)
    const pan=c.createStereoPanner?.()
    if(pan){pan.pan.value=clamp(side,-1,1);g.connect(pan);pan.connect(this.master)}
    else g.connect(this.master)
    source.connect(filter);filter.connect(g)
    g.gain.setValueAtTime(.00001,t)
    g.gain.linearRampToValueAtTime(level,t+rise)
    if(sustain)g.gain.linearRampToValueAtTime(level*.95,t+rise+sustain)
    g.gain.exponentialRampToValueAtTime(level*tail,t+duration*.825)
    g.gain.exponentialRampToValueAtTime(.00001,t+duration)
    if(noise)source.start(t,this.random(0,3.9))
    else source.start(t)
    source.stop(t+duration+.01)
  }
  launch(side){
    if(!this.enabled)return
    const k=this.random(.94,1.04),x=side*.61
    this.burstSound({low:315,high:5267*k,duration:.28*k,level:.424,side:x,rise:.004})
    this.burstSound({low:99,high:946,duration:.244*k,level:.239,pitch:193*k,noise:false,side:x*.7})
    this.burstSound({low:193,high:1884*k,duration:.894,level:.45,side:x*.56,rise:.064,sustain:.04,band:1.11,tail:.033})
    this.burstSound({low:361,high:963*k,duration:.721,level:.041,pitch:859*k,endPitch:208*k,noise:false,side:x*.52,rise:.049,delay:.019})
  }
  boom(distance,pan,kind){
    if(!this.enabled)return
    const random=this.random,drone=kind==='drone',wet=kind==='splash'
    const gain=(drone?.751:1)*(.178+1.15/(1+distance/246))
    const k=random(.903,1.1)*(drone?1.479:1)
    const high=clamp(1-distance/2180,.287,1)
    const at=(opt)=>this.burstSound({...opt,side:pan*.82+(opt.side||0),level:gain*opt.level})
    // Fast shock front followed by low pressure, flutter and a return
    // from the waterfront on the opposite side of the listener.
    at({low:324,high:high*(wet?7624:4658)*k,duration:.253/k,level:.982,rise:.003,tail:.024})
    at({low:49,high:651,duration:.699/k,level:.503,noise:false,pitch:(wet?185:91)*k,endPitch:28,tail:.008})
    at({low:68,high:(wet?2593:1117)*k,duration:1.963/k,level:1.24,rate:.582,rise:.021,tail:.031})
    at({low:114,high:374*k,duration:2.13/k,level:1.413,rate:.645,band:.778,rise:.092,delay:.051,tail:.036,side:random(-.22,.22)})
    at({low:169,high:1732*k,duration:1.21/k,level:.365,rate:.825,rise:.027,delay:.187,side:-pan*1.38})
    if(!drone&&!wet){
      // Glass and broken cladding fall in a staggered cascade.
      for(let i=0;i<8;i++)at({low:random(373,916),high:random(2719,8126)*high,duration:random(.066,.273),
        delay:random(.052,.784),level:random(.037,.162),band:random(.9,3.5),side:random(-.36,.36)})
    }
    if(wet)at({low:585,high:6450,duration:1.731,rise:.093,sustain:.176,level:.314,band:.62})
  }
  // Physical contacts arrive in clusters. Keep the strongest first strikes
  // audible without creating a separate audio graph for every fragment.
  land(distance,pan,speed,size,wet){
    if(!this.enabled||this.paused||!this.ctx||distance>1280)return
    const channel=wet?1:0,t=this.now
    const energy=clamp((speed-4)/24,.19,1)*clamp(size/11,.38,1.2)
    if(t-this.landTime[channel] < .231-.117*energy)return
    this.landTime[channel]=t
    const level=energy*(.065+.493/(1+distance/219))
    const k=this.random(.795,1.11),side=pan*.79
    if(wet){
      this.burstSound({level:level*1.04,side,high:1245*k,low:133,duration:1.2,rate:.63,tail:.039})
      this.burstSound({level:level*.51,side,high:5264*k,low:857,duration:1.3*k,delay:.048,rise:.115,band:.93})
    }else{
      this.burstSound({level:level*1.5,side,high:778*k,low:81,duration:.876*k,rate:.59})
      this.burstSound({level:level*.458,side,high:2210*k,low:433,duration:.544,delay:.067,rate:.784,band:1.15})
    }
  }
  update(p){
    if(!this.enabled||!this.ctx||this.paused)return
    const air=p.airborne,t=p.clock,s=clamp(p.speed/(air?130:85),0,1)
    const set=(o,f,a,tau=.158)=>{
      o.freq.setTargetAtTime(f,this.now,tau)
      o.vol.setTargetAtTime(a,this.now,tau)
    }
    set(this.wind,157+597*s,.068+.237*s)
    set(this.motor,air?83+s*106+1.66*sin(t*2):65+s*41,air?.029+s*.021:.023)
    set(this.low,air?42+34*s:42+s*26,.053+.025*s)
    set(this.high,air?289+s*355:235+s*85,air?.006+.008*s:.005)
    set(this.turbine,air?612+s*1190:429+s*911,air?.053+s*.086:.039)
    let railSound=0
    if(air){
      for(const unit of p.rail.units){
        const d=p.position.distanceTo(unit.cars[0].m.position)
        railSound=Math.max(railSound,clamp(1-d/176,0,1)*.202)
      }
    }else{
      const distance=p.w.route.next(p.rail.hero.d).left
      railSound=(.078+.12*s)*(.73+.164*sin(t*24.88)+.091*sin(t*40.54))
      if(distance<138&&t-this.lastBell>7.1){
        this.chime([660,988,831,554])
        this.lastBell=t
      }
    }
    set(this.rails,989+714*s,railSound,.044)
    const pos=p.position
    const d=Math.hypot(pos.x,pos.z)
    set(this.fall,1540,air?clamp(1-Math.abs(d-312)/226,0,1)*clamp((419-pos.y)/233,0,1)*.108:0)
  }
}
