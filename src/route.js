import * as T from '../lib/three.module.js'
import {V,PI,TAU,UP,clamp,mod,lerp,range,hypot,pts,smooth} from './math.js'
import {STOPS} from './signs.js'
// Surveyed centreline of the grade-separated orbital. Height is railhead datum.
export const ALIGNMENT=[
  [-321,72,1504],[-146,70,1458],[53,67,1357],[196,59,1225],[364,56,1142],[574,55,1111],
  [799,52,1072],[1019,48,951],[1160,45,772],[1192,49,562],[1148,60,361],
  [1128,87,151],[1226,103,-38],[1391,109,-263],[1436,98,-519],[1336,83,-738],
  [1126,72,-912],[855,62,-1014],[526,62,-1086],[326,74,-1217],[76,99,-1320],
  [-170,111,-1282],[-350,109,-1140],[-483,97,-914],[-692,74,-845],
  [-948,60,-818],[-1133,52,-699],[-1198,48,-502],[-1184,60,-290],[-1187,89,-82],
  [-1326,101,168],[-1465,96,401],[-1452,81,654],[-1320,66,822],[-1116,59,930],
  [-924,63,1056],[-837,74,1262],[-704,79,1438],[-535,77,1500]
]
export class RingRoute {
  constructor(){
    const c=new T.CatmullRomCurve3(pts(ALIGNMENT),true,'centripetal')
    c.arcLengthDivisions=6144
    this.length=c.getLength()
    this.count=Math.ceil(this.length/2.65)
    this.inc=this.length/this.count
    this.nodes=range(this.count,i=>c.getPointAt(i/this.count))
    this.rights=range(this.count,i=>{
      const a=this.nodes[(i-1+this.count)%this.count],b=this.nodes[(i+1)%this.count]
      return V(a.z-b.z,0,b.x-a.x).normalize()
    })
    this.stops=[5,10,16,23,28,34].map((index,i)=>{
      const [x,,z]=ALIGNMENT[index]
      const d=this.near(x,z).d
      return {id:i,d,label:STOPS[i][0],en:STOPS[i][1],p:this.at(d)}
    })
  }
  at(d,offset=0,lift=0,out=V()){
    const i=mod(d,this.length)/this.inc
    const a=Math.floor(i)%this.count,b=(a+1)%this.count,f=i-Math.floor(i)
    out.copy(this.nodes[a]).lerp(this.nodes[b],f)
    if(offset)out.addScaledVector(this.rights[a],(1-f)*offset).addScaledVector(this.rights[b],f*offset)
    out.y+=lift
    return out
  }
  frame(d,lane=0,dir=1) {
    const p=this.at(d,lane),f=this.at(d+dir*2,lane).sub(this.at(d-dir*2,lane)).normalize()
    const right=V().crossVectors(f,UP).normalize(),up=V().crossVectors(right,f).normalize()
    return {p,f,right,up}
  }
  near(x,z){
    let min=Infinity,idx=0
    for(let i=0;i<this.count;i+=5){
      const p=this.nodes[i],dd=(p.x-x)**2+(p.z-z)**2
      if(dd<min){idx=i;min=dd}
    }
    let best=idx
    for(let i=idx-5;i<=idx+5;i++){
      const p=this.nodes[mod(i,this.count)],dd=(p.x-x)**2+(p.z-z)**2
      if(dd<min){best=i;min=dd}
    }
    const d=mod(best,this.count)*this.inc
    return {d,dist:Math.sqrt(min),y:this.nodes[mod(best,this.count)].y}
  }
  next(d){
    d=mod(d,this.length)
    let stop=this.stops.find(s=>s.d>=d)
    if(!stop)stop=this.stops[0]
    return {...stop,left:mod(stop.d-d,this.length)}
  }
  stationDistance(d) {
    let a=this.length
    for(const s of this.stops)a=Math.min(a,Math.abs(mod(s.d-d+this.length/2,this.length)-this.length/2))
    return a
  }
  rate(d){
    return lerp(34.5,76.4,smooth((this.stationDistance(d)-86)/337))
  }
}
