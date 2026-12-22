import {SPOTS,escortPose} from './pilot.js'
import {TAU,PI,cos,sin,range,mod,clamp,rad} from './math.js'
const N=1640
function line(g,x,y,dx,dy){
  g.beginPath();g.moveTo(x,y);g.lineTo(dx,dy);g.stroke()
}
function dot(g,x,y,r,c,stroke,w=1){
  g.beginPath();g.arc(x,y,r,0,TAU)
  if(c){g.fillStyle=c;g.fill()}
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
}
function baseChart(route){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=N
  const g=canvas.getContext('2d')
  const f=N/5000
  g.translate(N/2,N/2);g.scale(f,f)
  g.fillStyle='#10344b';g.fillRect(-2500,-2500,5000,5000)
  for(const a of [-1,1])for(const b of [-1,1]){
    g.save()
    g.scale(a,b)
    g.beginPath()
    g.moveTo(2300,86);g.lineTo(624,86)
    g.arc(624,624,538,-PI*.5,-PI,true)
    g.lineTo(86,2300);g.lineTo(2250,2300);g.closePath()
    g.fillStyle='#1d4857'
    g.fill()
    g.strokeStyle='#51717d';g.lineWidth=12;g.stroke()
    g.clip()
    for(let i=0;i<14;i++){
      const x=139+i*156
      g.strokeStyle=i%3===0?'#3a5e6b':'#2d5261';g.lineWidth=i%3===0?14:8
      line(g,x,82,x,2300);line(g,82,x,2300,x)
      for(let j=0;j<14;j++){
        const z=139+j*156
        if((i*33+j*17+a)%5===1)continue
        g.fillStyle=['#2a4e61','#255064','#25475b','#234858'][mod(2*i+3*j+a,4)]
        g.fillRect(x+21,z+22,111,109)
      }
    }
    g.restore()
  }
  for(let i of [-1,1])for(let p of [763,1231,1699]){
    g.strokeStyle='#5d7c88';g.lineWidth=20
    line(g,-139,i*p,139,i*p)
    line(g,i*p,-139,i*p,139)
  }
  dot(g,0,0,302,'#355668','#72a1b0',15)
  dot(g,0,0,219,null,'#75aabb',12)
  g.strokeStyle='#90bbc6';g.lineWidth=10
  for(let i=0;i<12;i++){
    const a=i*PI/6
    line(g,cos(a)*127,sin(a)*127,cos(a)*289,sin(a)*289)
  }
  dot(g,0,0,112,'#3d6777','#b1d9df',18)
  for(const s of [-1,1])dot(g,353*s,25*s,55,'#416f7d','#98c4d0',11)
  g.beginPath()
  route.nodes.forEach(({x,z},i)=>i%4===0&&g.lineTo(x,z))
  g.closePath()
  g.strokeStyle='#071826cb';g.lineWidth=65;g.stroke()
  g.strokeStyle='#ffb664';g.lineWidth=34;g.stroke()
  for(const {p} of route.stops)dot(g,p.x,p.z,64,'#0b2538','#f6fcff',28)
  return canvas
}
function marker(g,x,y,yaw,r){
  g.save()
  g.translate(x,y);g.rotate(yaw)
  g.beginPath()
  g.moveTo(0,-r*1.12);g.lineTo(.794*r,r*.83);g.lineTo(0,r*.531);g.lineTo(-r*.794,r*.83)
  g.closePath()
  g.lineJoin='round'
  g.shadowBlur=r*1.4;g.shadowColor='#43faff'
  g.strokeStyle='#062f47';g.lineWidth=r*.345;g.stroke()
  g.fillStyle='#74ecff';g.fill()
  g.shadowBlur=0
  g.strokeStyle='white';g.lineWidth=r*.105;g.stroke()
  g.restore()
}
function drawChart(canvas,pilot,map,full){
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  const scale=full?H/3950:H/4340
  const X=x=>x*scale+W/2,Z=z=>z*scale+H/2
  g.clearRect(0,0,W,H)
  g.save()
  g.globalAlpha=full?.968:.81
  g.drawImage(map,X(-2500),Z(-2500),scale*5000,scale*5000)
  g.restore()
  const x=X(pilot.position.x),y=Z(pilot.position.z)
  const yaw=pilot.bearing
  if(full){
    g.strokeStyle='#80bed624';g.lineWidth=1.7
    for(let i=-5;i<=5;i++){
      line(g,X(500*i),0,X(500*i),H)
      line(g,0,Z(500*i),W,Z(500*i))
    }
  }
  for(const unit of pilot.w.rail.units){
    const v=unit.cars[0].m.position
    const r=full?7:3.3
    dot(g,X(v.x),Z(v.z),r,'#fff4dc','#f99838',r*.51)
  }
  if(!full){
    const grad=g.createRadialGradient(W/2,H/2,90,W/2,H/2,185)
    grad.addColorStop(.01,'rgba(1,15,27,0)');grad.addColorStop(1,'rgba(1,14,28,.63)')
    g.fillStyle=grad;g.fillRect(0,0,W,H)
    for(let i=0;i<48;i++){
      const theta=i*TAU/48
      const r=i%3?172:168
      g.lineWidth=i%3?1:2.6;g.strokeStyle=i%3?'#c5ebff56':'#c5ebffb3'
      line(g,182+cos(theta)*r,182+sin(theta)*r,182+cos(theta)*177,182+sin(theta)*177)
    }
    g.fillStyle='#ffffff';g.font='bold 24px system-ui';g.textAlign='center'
    g.fillText('N',182,38)
    dot(g,182,182,6.8,'#c6fdff')
  }else{
    g.save()
    g.translate(58,55)
    g.fillStyle='white';g.font='bold 23px system-ui';g.textAlign='center';g.fillText('N',0,-4)
    g.beginPath();g.moveTo(0,7);g.lineTo(10,31);g.lineTo(0,26);g.lineTo(-10,31);g.closePath();g.fill()
    g.restore()
  }
  g.save()
  g.translate(x,y);g.rotate(yaw)
  const beam=g.createLinearGradient(0,0,0,-H*.275)
  beam.addColorStop(0,'#84dfff71');beam.addColorStop(1,'#76cfff00')
  g.fillStyle=beam
  g.beginPath();g.moveTo(0,0);g.lineTo(-.161*H,-.275*H);g.lineTo(.161*H,-.275*H);g.closePath();g.fill()
  g.restore()
  marker(g,x,y,yaw,full?25:23)
}
const airLabels=[[.5,.939],[.244,.761],[.264,.597],[.528,.332],[.751,.597],[.156,.399],[.54,.104],[.853,.393],[.757,.81],[.243,.912],[.517,.494]]
const placeLabels=[[.711,.863],[.86,.612],[.82,.181],[.322,.123],[.149,.353],[.173,.819]]
const specialLabels=[[.696,.912],[.337,.868],[.162,.383],[.354,.083],[.31,.654],[.834,.602],[.702,.221],[.538,.444]]
const stopLabels=[[.686,.868],[.875,.623],[.834,.2],[.327,.147],[.136,.333],[.144,.799]]
// A short, heading-up map for driving. The full travel chart stays north-up.
function radarMap(world){
  const canvas=document.createElement('canvas')
  const size=2360
  canvas.width=canvas.height=size
  const g=canvas.getContext('2d'),f=size/5200
  g.translate(size/2,size/2);g.scale(f,f)
  g.fillStyle='#164f6a';g.fillRect(-2600,-2600,5200,5200)
  for(let i=-8;i<=8;i++){
    g.strokeStyle='#83c2dd1d';g.lineWidth=1.8
    line(g,-2600,i*312,2600,i*312);line(g,i*312,-2600,i*312,2600)
  }
  for(const a of [-1,1])for(const b of [-1,1]){
    g.save()
    g.scale(a,b)
    g.beginPath()
    g.moveTo(2700,86);g.lineTo(624,86)
    g.arc(624,624,538,-Math.PI/2,-Math.PI,true)
    g.lineTo(86,2700);g.lineTo(2700,2700);g.closePath()
    g.fillStyle='#132838';g.fill()
    g.strokeStyle='#9ac3cc';g.lineWidth=9;g.stroke()
    g.clip()
    for(let j=0;j<17;j++){
      let v=139+j*156
      g.lineWidth=j%3===1?15:9
      g.strokeStyle=j%3===1?'#95a4ae':'#627886'
      line(g,86,v,2630,v);line(g,v,86,v,2630)
    }
    g.beginPath();g.moveTo(2650,104);g.lineTo(624,104)
    g.arc(624,624,520,-PI/2,-PI,true)
    g.lineTo(104,2660)
    g.strokeStyle='#61877c';g.lineWidth=18;g.stroke()
    g.restore()
  }
  for(const t of world.structures.list){
    if(t.kind!=='building'||t.base>75)continue
    const {min:a,max:b}=t.bounds
    g.fillStyle=t.height>180?'#3f5365':'#263e51'
    g.fillRect(a.x+3,a.z+3,b.x-a.x-6,b.z-a.z-6)
  }
  dot(g,0,0,277,null,'#cedce6',17)
  dot(g,0,0,222,'#1033469d','#6e99a6',8)
  dot(g,0,0,116,null,'#6e99a6',8)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    line(g,cos(a)*42,sin(a)*42,cos(a)*213,sin(a)*213)
  }
  pathRail(g,world.route)
  g.strokeStyle='#09141f';g.lineWidth=35;g.stroke()
  g.strokeStyle='#ffd168';g.lineWidth=16;g.stroke()
  for(const stop of world.route.stops)dot(g,stop.p.x,stop.p.z,25,'#0a1927','#fff',12)
  return canvas
}
function pathRail(g,route){
  g.beginPath()
  for(let j=0;j<route.nodes.length;j+=5){const p=route.nodes[j];g.lineTo(p.x,p.z)}
  g.closePath()
}
function radar(canvas,pilot,map){
  const g=canvas.getContext('2d'),W=canvas.width,H=canvas.height
  const x=W/2,y=H*.57,yaw=pilot.bearing
  const sc=H/(pilot.airborne?1220:1710),pos=pilot.position
  const X=u=>(u-pos.x)*sc,Z=v=>(v-pos.z)*sc
  const a=pilot.systems.activities
  g.clearRect(0,0,W,H)
  g.save()
  g.translate(x,y);g.rotate(-yaw)
  g.drawImage(map,X(-2600),Z(-2600),sc*5200,sc*5200)
  for(const s of pilot.w.structures.list){
    if(s.gone||s.kind!=='bridge')continue
    const {x:u,z:v}=s.center
    g.lineWidth=sc*22;g.strokeStyle='#b8cad4'
    if(Math.abs(u)<60)line(g,X(-148),Z(v),X(148),Z(v))
    else if(Math.abs(v)<60)line(g,X(u),Z(-148),X(u),Z(148))
  }
  for(const unit of pilot.w.rail.units){
    const v=unit.cars[0].m.position
    dot(g,X(v.x),Z(v.z),5.5,'#fff','#f09035',3)
  }
  if(a.job&&a.point){
    const pts=a.defending?a.drones.filter(d=>d.alive).map(d=>d.mesh.position):[a.point]
    for(const p of pts){
      const u=X(p.x),v=Z(p.z)
      const color=a.defending?'#ff634a':'#ffe245'
      if(pilot.airborne){
        g.setLineDash([9,7]);g.strokeStyle=color;g.lineWidth=2.8
        line(g,0,0,u,v)
        g.setLineDash([])
      }
      const f=Math.min(1,128/Math.hypot(u,v))
      dot(g,u*f,v*f,10,color,'#001426',3)
      dot(g,u*f,v*f,14,null,color,2)
    }
  }
  g.restore()
  g.save()
  const grad=g.createRadialGradient(x,x,55,x,x,182)
  grad.addColorStop(.01,'#02081605');grad.addColorStop(1,'#010c17a6')
  g.fillStyle=grad;g.fillRect(0,0,W,H)
  const beam=g.createLinearGradient(0,y,0,y-116)
  beam.addColorStop(0,'#95faff69');beam.addColorStop(1,'#a9f5ff01')
  g.fillStyle=beam
  g.beginPath();g.moveTo(x,y);g.lineTo(x-71,y-116);g.lineTo(x+71,y-116);g.closePath();g.fill()
  marker(g,x,y,0,28)
  g.restore()
  dot(g,x,x,176,null,'#041324b8',12)
  dot(g,x,x,172,null,'#ffffffc9',2)
  for(let i=0;i<48;i++){
    const th=i*TAU/48
    const d=i%3?168:163
    g.strokeStyle=i%3?'#ffffff73':'white';g.lineWidth=i%3?1:2.33
    line(g,x+cos(th)*d,x+sin(th)*d,x+cos(th)*172,x+sin(th)*172)
  }
  const nx=x-149*sin(yaw),ny=x-149*cos(yaw)
  dot(g,nx,ny,15,'#091725bd')
  g.fillStyle='white';g.font='bold 22px Arial';g.textAlign='center'
  g.fillText('N',nx,ny+7)
}
export class Navigation{
  constructor(pilot,onJump){
    this.pilot=pilot
    this.map=baseChart(pilot.w.route)
    this.closeMap=radarMap(pilot.w)
    this.mini=document.querySelector('#mini')
    this.compass=document.querySelector('#compass')
    this.chart=document.querySelector('#chart-canvas')
    this.onJump=onJump
    this.kind=0
    for(const b of document.querySelectorAll('[data-kind]')){
      b.addEventListener('click',()=>this.show(+b.dataset.kind))
    }
    this.lastUpdate=-1
  }
  show(kind=this.kind){
    const p=this.pilot
    const panel=document.querySelector('#destinations')
    if(p.airborne)this.kind=kind
    for(const b of document.querySelectorAll('[data-kind]'))b.setAttribute('aria-pressed',String(+b.dataset.kind===this.kind))
    const indices=kind===2?[17,18,19,20,21,22,23,24]:kind===1?[8,9,10,11,12,13]:[0,1,2,3,4,5,6,7,14,15,16]
    const points=p.airborne?indices.map(i=>SPOTS[i]):p.w.route.stops
    const labels=p.airborne?kind===2?specialLabels:kind===1?placeLabels:airLabels:stopLabels
    document.querySelector('#map-title').textContent=p.airborne?'城市地图':'环城高铁'
    document.querySelector('#map-descr').textContent=p.airborne?(p.armored?'选择地标，穿战甲前往。':'选择地标，将飞行器移至观景位置。'):'选择车站，从进站前的弯道开始巡航。'
    if(p.airborne&&kind===2)document.querySelector('#map-descr').textContent='可加入飞艇编队，或近距离探索滨水街区。'
    if(p.systems.activities.job)document.querySelector('#map-descr').textContent='选择目的地将结束本次挑战。'
    drawChart(this.chart,p,this.map,true)
    const g=this.chart.getContext('2d'),W=this.chart.width,H=this.chart.height
    panel.replaceChildren()
    points.forEach((dest,i)=>{
      const loc=dest.escort?escortPose(p.clock).p.toArray():dest.p
      const x=p.airborne?loc[0]:loc.x,z=p.airborne?loc[2]:loc.z
      const u=W/2+x*H/3950,v=H/2+z*H/3950
      const [a,b]=labels[i]
      const btn=document.createElement('button')
      btn.textContent=p.airborne?dest.name:dest.label+'站'
      btn.style.left=(a*100)+'%'
      btn.style.top=(b*100)+'%'
      btn.dataset.site=p.airborne?indices[i]:i+10
      btn.addEventListener('click',()=>this.onJump(p.airborne?indices[i]:i))
      panel.appendChild(btn)
      g.strokeStyle='#b7eafaab';g.lineWidth=2.6
      line(g,u,v,a*W,b*H)
      if(p.airborne)dot(g,u,v,8,'#fff6e3','#c18a4d',3)
    })
  }
  update(t){
    if(t-this.lastUpdate<.073&&t>=this.lastUpdate)return
    this.lastUpdate=t
    const p=this.pilot
    radar(this.mini,p,this.closeMap)
    const g=this.compass.getContext('2d'),bearing=mod(p.bearing/rad,360)
    const W=560,H=84
    g.clearRect(0,0,W,H)
    g.textAlign='center'
    g.font='650 23px system-ui'
    g.shadowBlur=4;g.shadowColor='#09233c99'
    const names=['N','NE','E','SE','S','SW','W','NW']
    for(let h=Math.floor(bearing/5)*5-60;h<bearing+60;h+=5){
      const x=280+(h-bearing)*4.82
      const f=1-clamp((Math.abs(x-280)-133)/147,0,1)
      const main=h%45===0
      const mid=h%15===0
      g.globalAlpha=f
      g.strokeStyle=main?'#fff':'#ffffffc2';g.lineWidth=mid?2.3:1.6
      line(g,x,47,x,mid?33:39)
      if(main){
        g.fillStyle='#fff'
        g.fillText(names[mod(h/45,8)],x,23)
      }
    }
    g.globalAlpha=1
    g.beginPath();g.moveTo(280,50);g.lineTo(289,64);g.lineTo(271,64);g.closePath();g.fillStyle='#ffce42';g.fill()
  }
}
