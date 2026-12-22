// AX-07 interior. Geometry is local to the canopy, so looking sideways actually
// moves the dashboard out of view. The three LCDs share one live instrument atlas.
import {buildAircraft} from './craft.js'
import * as T from '../lib/three.module.js'
import {V,PI,TAU,rad,range,lerp,smooth,clamp,cos,sin,mod,curve} from './math.js'
import {Batch,METAL,SKIN,CANOPY,GLASS,LIGHT,TRIM,MARK,jet,milk,gold,ice,steel,pearl,orange,night} from './mesh.js'

const graphite=0x13202c,rubber=0x081018,edge=0x465761,carbon=0x172430,lacquer=0xc43717
const f=(x,y,d=1.45)=>V(x*1.223*d,y*.714*d,-d)
function display(cockpit){
  const tex=document.createElement('canvas')
  tex.width=1728;tex.height=288
  const g=tex.getContext('2d')
  const image=new T.CanvasTexture(tex)
  image.colorSpace=T.NoColorSpace
  image.anisotropy=4
  const material=new T.MeshBasicMaterial({map:image,side:T.DoubleSide})
  const screen=(l,r,t,b,u1,u2,depth)=>{
    const v=[f(l,b,depth-.069),f(r,b,depth-.069),f(r,t,depth+.052),f(l,t,depth+.052)]
    const data=new T.BufferGeometry().setFromPoints(v)
    data.setAttribute('uv',new T.Float32BufferAttribute([u1,0,u2,0,u2,1,u1,1],2))
    data.setIndex([0,1,2,0,2,3])
    const m=new T.Mesh(data,material)
    m.layers.set(4);cockpit.add(m)
  }
  screen(-.238,.238,-.491,-.777,0,800/1728,1.288)
  screen(-.594,-.331,-.702,-.957,800/1728,1264/1728,1.163)
  screen(.331,.594,-.702,-.957,1264/1728,1,1.163)
  const cyan='#77f5f7',bright='#e1f9fc',muted='#79a6b5',amber='#ffac59'
  function label(text,x,y,px,color=bright,align='center',weight=620){
    g.fillStyle=color;g.font=weight+' '+px+'px "Helvetica Neue", "Arial", sans-serif'
    g.textAlign=align;g.textBaseline='middle'
    g.fillText(text,x,y)
  }
  function line(x,y,u,v,c,w=2){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()
  }
  const ring=(x,y,r,a,b,c,w)=>{
    g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke()
  }
  let last=-999,location=-2
  return p=>{
    if(Math.abs(last-p.clock)<1/18&&location===p.spot)return
    location=p.spot
    last=p.clock
    const speed=Math.round(p.speed*3.6),alt=Math.round(p.p.y)
    const angle=mod(p.yaw/rad,360)
    const speedUp=Math.round(p.motion.y)
    const back=g.createLinearGradient(0,0,0,288)
    back.addColorStop(0,'#0d2630');back.addColorStop(.56,'#04131f');back.addColorStop(1,'#072831')
    g.fillStyle=back;g.fillRect(0,0,1728,288)
    for(let j=1;j<1728;j+=32)line(j,0,j,288,'#152e38',1)
    for(let j=1;j<288;j+=32)line(0,j,1728,j,'#152e38',1)
    // Flight director, roll and vertical speed.
    for(const s of [-1,1]){
      const x=400+256*s
      label(s<0?'A I R S P E E D':'A L T I T U D E',x,46,24,cyan)
      label(s<0?speed:alt,x,146,104,bright,'center',650)
      label(s<0?'KM / H':'M   A S L',x,221,25,muted)
      const v=s<0?speed/505:alt/1060
      for(let k=0;k<20;k++){
        g.fillStyle=k<=v*19?(k>=16?amber:cyan):'#255062'
        g.fillRect(x-98+k*10,253,7,10)
      }
      line(400+131*s,20,400+131*s,268,'#254a57',3)
    }
    g.save()
    g.beginPath();g.arc(400,139,81,0,TAU);g.clip()
    g.translate(400,139);g.rotate(-p.roll)
    g.translate(0,p.pitch*169)
    g.fillStyle='#146e91';g.fillRect(-152,-204,304,204)
    g.fillStyle='#704634';g.fillRect(-152,0,304,204)
    line(-129,0,129,0,bright,4)
    for(let k=-5;k<=5;k++)if(k!==0){
      const w=k%2===0?39:19
      line(-w,k*22,w,k*22,'#d6ecf3',2)
    }
    g.restore()
    ring(400,139,82,0,TAU,'#9ed0da',3)
    line(339,142,386,142,amber,6);line(414,142,461,142,amber,6)
    line(386,142,400,158,amber,6);line(414,142,400,158,amber,6)
    label(String(Math.round(angle)%360).padStart(3,'0')+'°',400,28,32,bright)
    label((speedUp>0?'+':'')+speedUp+'  M / S',400,255,27,speedUp<0?amber:cyan)
    // Independent side screens for turbine output and inertial navigation.
    const pct=Math.round(16+p.speedBlend*84)
    label('D U A L    T U R B I N E',1032,29,21,muted)
    for(let k=0;k<2;k++){
      const x=926+k*211
      const level=clamp(pct+Math.round(Math.sin(p.clock*2+k)*1.38),12,100)
      ring(x,147,77,.76*PI,2.24*PI,'#2a505c',11)
      ring(x,147,77,.76*PI,PI*(.76+1.48*level/100),level>80?amber:cyan,11)
      for(let j=0;j<16;j++){
        const a=.76*PI+1.48*PI*j/15
        line(x+cos(a)*62,147+sin(a)*62,x+cos(a)*69,147+sin(a)*69,muted,3)
      }
      label(level,x,148,53)
      label(k?'R':'L',x,216,25,muted)
    }
    label('V E C T O R    /    0 7',1032,262,21,cyan)
    const origin=1416
    label('A U R E L I A   •   N A V',1496,28,22,muted)
    for(let i=1;i<4;i++)ring(origin,156,i*34,0,TAU,'#2a5a68',3)
    const heading=Math.atan2(-p.p.x,p.p.z)-p.yaw
    line(origin-98,156,origin+98,156,'#467884',2);line(origin,60,origin,252,'#467884',2)
    g.save();g.translate(origin,156);g.rotate(heading)
    line(0,-28,0,-99,cyan,4)
    line(-11,-84,0,-99,cyan,4);line(11,-84,0,-99,cyan,4)
    g.restore()
    line(origin-14,168,origin,138,amber,6);line(origin+14,168,origin,138,amber,6)
    label('CENTRE',1613,99,21,muted)
    label((Math.hypot(p.p.x,p.p.z)/1000).toFixed(2),1613,156,47,bright)
    label('KM',1613,205,22,cyan)
    image.needsUpdate=true
  }
}
function canopy(b){
  // Carbon arch with a recessed gasket, alloy lip and red outer edge.
  const arc=range(67,i=>{
    const a=(i/66-.5)*4.23
    return f(.887*sin(a),-.066+1.118*cos(a),1.48-.34*sin(a)**2)
  })
  b.tube(arc,t=>.108-.049*sin(t*PI),rubber,SKIN,14)
  b.tube(arc.map(p=>p.clone().add(V(0,.042,-.058))),.082,lacquer,SKIN,12)
  b.tube(arc.map(p=>p.clone().add(V(0,-.012,.046))),.034,edge,METAL,10)
  b.tube(arc.map(p=>p.clone().add(V(0,.008,.07))),.009,steel,METAL,6)
  for(const s of [-1,1]){
    const pt=(x,y,d)=>f(s*x,y,d)
    const border=curve([pt(1.26,-.422,.89),pt(.902,-.553,1.282),pt(.572,-.627,1.666),pt(.328,-.584,1.81),pt(.19,-.504,1.963)],24)
    b.tube(border,.128,rubber,SKIN,12)
    b.tube(border.map(q=>q.clone().add(V(0,.042,.085))),.058,lacquer,SKIN,12)
    b.tube(border.map(q=>q.clone().add(V(0,.075,.118))),.012,gold,TRIM,6)
    const joint=[pt(.944,-.18,1.094),pt(.898,-.305,1.11),pt(.829,-.416,1.142),pt(.821,-.672,1.127)]
    b.tube(joint,[.109,.113,.141,.144],graphite,SKIN,10)
    b.tube(joint.map(q=>q.clone().add(V(s*.055,.016,.084))),.033,steel,METAL,8)
    for(let i=0;i<5;i++){
      const p=arc[s<0?7+i*4:59-i*4].clone()
      b.ell(p.x,p.y,p.z+.087,.027,.031,.015,steel,METAL,7,4)
      b.ell(p.x,p.y,p.z+.1,.013,.014,.007,night,0,6,3)
    }
    // A real sill extends into the side window and around the pilot's shoulder.
    const rail=[pt(.738,-.654,1.268),V(s*1.29,-.524,-.758),V(s*1.185,-.533,-.089),V(s*1.229,-.586,.79),V(s*1.166,-.54,1.696)]
    b.tube(rail,.182,rubber,SKIN,12)
    b.tube(rail.map(q=>q.clone().add(V(0,.143,0))),.094,lacquer,SKIN,10)
    b.tube(rail.map(q=>q.clone().add(V(-s*.117,.174,0))),.024,steel,METAL,7)
    b.grid([rail,rail.map(q=>q.clone().add(V(0,-1.704,0)))],graphite,SKIN,1,1,0,false)
    const pillar=curve([rail[3],V(1.218*s,.641,.75),V(.922*s,1.31,.782),V(0,1.681,.795)],27)
    b.tube(pillar,.091,rubber,SKIN,12)
    b.tube(pillar.map(q=>q.clone().add(V(-.051*s,0,-.068))),.027,steel,METAL,8)
    b.tube([V(0,-.297,1.476),V(s*.91,-.341,1.427),V(s*1.18,-.382,1.205)],.135,graphite,SKIN,8)
    b.tube([V(0,-.247,1.362),V(s*.91,-.317,1.294),V(s*1.17,-.334,1.117)],.036,lacquer,SKIN,8)
    b.line(V(s*.381,-.282,1.383),V(s*.984,-.32,1.306),.012,gold,TRIM)
  }
}
function panel(b){
  // The coaming includes proper depth and chamfered aluminium edges. The top
  // surface slopes down toward the screen so the nose stays out of sight.
  const rim=[[-1.24,-.329,.961],[-.97,-.439,1.174],[-.889,-.514,1.236],[-.677,-.56,1.331],[-.625,-.645,1.301],[-.341,-.645,1.365],[-.3,-.609,1.432],[-.263,-.477,1.475],[-.211,-.449,1.5]]
  const row=rim.concat([[0,-.447,1.504]],rim.slice().reverse().map(([x,y,z])=>[-x,y,z]))
  const outline=row.map(([x,y,d])=>f(x,y,d))
  const base=row.map(([x,y,d])=>f(x,-1.632,d*.652))
  b.grid([outline.map(p=>p.clone().add(V(0,-.088,-.741))),outline,base],graphite,SKIN,1,1,0,false)
  b.tube(outline,.049,rubber,SKIN,9)
  b.tube(outline.map(p=>p.clone().add(V(0,-.01,.039))),.014,edge,METAL,7)
  b.tube(outline.map(p=>p.clone().add(V(0,-.029,.034))),.004,0xf7a04a,TRIM,5)
  const frame=(x0,x1,y0,y1,d)=>{
    const path=[f(x0,y0,d+.06),f(x1,y0,d+.06),f(x1,y1,d-.065),f(x0,y1,d-.065),f(x0,y0,d+.06)]
    b.tube(path,.032,rubber,SKIN,9)
    b.tube(path.map(p=>p.clone().add(V(0,0,.028))),.008,steel,METAL,7)
    for(let i=0;i<4;i++){
      const p=path[i]
      b.ell(p.x,p.y,p.z+.029,.014,.014,.008,edge,METAL,7,4)
    }
  }
  frame(-.243,.243,-.484,-.782,1.288)
  for(const s of [-1,1]){
    frame(s*.32,s*.605,-.691,-.968,1.164)
    const q=(x,y,d)=>f(s*x,y,d)
    for(let i=0;i<9;i++){
      const x=.279+i*.042,p=q(x,-.621,1.327)
      b.box(p.x,p.y,p.z,.063,.024,.031,0x213546,METAL)
      if(i===0||i===1||i===6)b.box(p.x,p.y+.002,p.z+.018,.036,.008,.007,i<2?ice:gold,LIGHT)
    }
    for(let i=0;i<4;i++){
      const p=q(.286,-.548-i*.097,1.206)
      b.line(p,p.clone().add(V(0,0,.092)),.044,rubber,SKIN,12)
      b.line(p.clone().add(V(0,0,.056)),p.clone().add(V(0,0,.086)),.045,steel,METAL,16)
      b.ell(p.x,p.y,p.z+.093,.041,.04,.014,jet,SKIN,10,6)
      b.box(p.x,p.y+.026,p.z+.104,.007,.02,.009,i===0?gold:ice,LIGHT)
    }
    for(let i=0;i<7;i++){
      const a=.682+i*.036
      b.beam(q(a,-.626,1.154),q(a+.101,-.939,1.039),.023,.045,edge,METAL)
    }
  }
}
function interior(root,b,r){
  // Extend the sides beneath the flight deck. These panels close the footwell
  // when the pilot tilts their head toward the stick or looks over a shoulder.
  b.box(0,-1.417,.035,3.209,.196,3.86,rubber,SKIN)
  b.box(0,-1.152,-1.187,3.362,.591,.283,graphite,SKIN)
  b.box(0,-.961,1.552,2.573,1.366,.341,graphite,SKIN)
  for(const s of [-1,1]){
    b.box(1.31*s,-.93,-.55,.202,1.098,1.426,rubber,SKIN)
    b.box(.733*s,-.973,-.063,.269,.561,1.49,edge,SKIN)
    b.box(.735*s,-.69,-.008,.251,.057,1.415,graphite,METAL)
    b.box(.848*s,-.652,-.016,.046,.085,1.426,steel,METAL)
    for(let j=0;j<8;j++){
      b.box(.735*s,-.642,-.656+j*.089,.121,.061,.062,jet,METAL)
      b.box(.735*s,-.608,-.656+j*.089,.075,.008,.029,j===4?gold:ice,TRIM)
    }
    for(let j=0;j<6;j++)b.box(.282*s,-1.127,-.978+j*.053,.29,.073,.044,steel,METAL)
    b.tower(.418*s,.619,[[-1.28,.149,.185],[-.448,.129,.164],[-.283,.108,.146]],graphite,SKIN,10,.64)
  }
  b.line(V(0,-1.323,-.661),V(0,-.881,-.639),.116,jet,SKIN,12)
  b.line(V(0,-1.17,-.669),V(0,-1.143,-.662),.121,steel,METAL,12)
  const b2=new Batch('转向操纵杆')
  for(const s of [-1,1]){
    const rim=curve([V(),V(s*.249,.019,.068),V(s*.294,.103,.052),V(s*.268,.276,.014)],14)
    b2.tube(rim,t=>.05+.017*Math.sin(PI*t),rubber,SKIN,10)
    b2.tube(rim.slice(6,11),.066,lacquer,SKIN,10)
    b2.ell(s*.268,.274,.025,.055,.061,.052,steel,METAL,9,5)
    b2.ell(s*.268,.297,.051,.039,.039,.034,s===1?0xf25012:ice,TRIM,9,5)
  }
  b2.box(0,0,.054,.306,.139,.097,graphite,SKIN)
  for(let s of [-1,1])b2.line(V(0,-.029,.103),V(.054*s,.031,.103),.007,ice,TRIM)
  const stick=b2.bake(root,r.surface,4)
  stick.position.set(0,-.884,-.636)
  const wings=buildAircraft(true).bake(root,r.surface,4)
  wings.position.set(0,-1.352,.878)
  return {stick,wings}
}
export function cockpit(r){
  if(typeof document==='undefined')return null
  const root=new T.Group()
  root.name='玄燕 · 驾驶舱'
  r.scene.add(root)
  const model=new Batch('风挡与仪表台')
  canopy(model)
  panel(model)
  const {stick,wings}=interior(root,model,r)
  model.bake(root,r.surface,4)
  const show=display(root)
  root.visible=false
  return {
    root,wings,
    update(p,c){
      root.visible=p.mode==='air'&&p.view===2&&!p.landscape
      if(!root.visible)return
      stick.rotation.z=-p.spin*.489
      stick.rotation.x=-p.pitch*.817
      root.position.copy(c.position)
      root.rotation.set(p.pitch+.024,-p.yaw,p.roll*.749,'YXZ')
      const tall=clamp((.83-c.aspect)/.42,0,1)
      const ratio=clamp(c.aspect/1.713,.65,1.423)
      const fy=1+clamp((1.35-c.aspect)/.88,0,1)*.235
      root.scale.set(ratio*fy,fy,1)
      if(tall>0)root.translateY(tall*.357)
      show(p)
    }
  }
}
