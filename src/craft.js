import * as T from '../lib/three.module.js'
import {V,PI,TAU,cos,sin,range,curve,arc,lerp,rad} from './math.js'
import {Batch,round,SKIN,METAL,GLASS,TRIM,LIGHT,CANOPY,LED,MARK,pearl,steel,gold,jet,ice,carbon,night,white,orange} from './mesh.js'
import {sign} from './signs.js'

const red=0xf23b16, lacquer=0xff5623, shade=0xa81c12, trim=0xff9e32, naval=0x132838
function band(b,row,col,k,r=.025){
  b.tube(row,r,col,k,7)
}
function panel(b,coords,depth,col,wall=carbon){
  const low=coords.map(p=>p.clone().add(V(0,-depth,0)))
  for(let i=1;i+1<coords.length;i++){
    b.tri(coords[0],coords[i],coords[i+1],col,SKIN)
    b.tri(low[0],low[i+1],low[i],wall,METAL)
  }
  coords.forEach((p,i)=>{
    const j=(i+1)%coords.length
    b.face(p,coords[j],low[j],low[i],wall,SKIN)
  })
}
// Ducted thrust unit. The hollow nozzle is revolved about the longitudinal axis.
function duct(b,s){
  const X=2.88*s
  const section=(a,col,mat=SKIN,p=.93,n=32)=>{
    b.hull(a.map(([z,r,y=.02,h=r])=>[z,r,h,y,X]),col,mat,n,p,0,false)
  }
  section([[-1.76,.69],[-1.64,.83],[-1.29,.898],[.24,1.092],[1.71,1.061],[2.3,1.0],[2.81,.96],[3.02,.87]],naval)
  section([[-1.61,.82],[-1.42,.923],[-.97,1.012],[.46,1.12],[1.38,1.113],[2.2,1.052],[2.29,1.015]],s===1?lacquer:red)
  section([[-1.79,.658],[-1.74,.831],[-1.59,.899],[-1.51,.889]],pearl)
  section([[-1.786,.666],[-1.28,.611]],carbon)
  section([[-1.28,.618],[-1.31,.017]],jet)
  section([[-1.785,.689],[-1.79,.73]],ice,LIGHT)
  section([[-.68,1.052],[-.568,1.076]],pearl)
  section([[1.609,1.105],[1.7,1.103]],white)
  section([[1.737,1.099],[1.77,1.098]],naval)
  section([[2.136,1.07],[2.197,1.055],[2.26,1.033]],gold)
  section([[2.3,.913],[2.39,1.048],[2.51,1.04],[2.57,.996]],steel,METAL)
  section([[2.48,.934],[3.44,.883]],carbon)
  for(let j=0;j<4;j++){
    const t=j*.183
    section([[2.61+t,1.002-.13*t],[2.663+t,1.015-.132*t],[2.72+t,.932-.114*t]],j===3?steel:0x455465,METAL)
  }
  section([[3.27,.907],[3.43,.926],[3.537,.89],[3.55,.78]],jet)
  section([[3.552,.796],[3.586,.742],[3.552,.622]],0x48f5ff,LIGHT,1,44)
  section([[3.55,.62],[3.49,.555],[3.04,.366]],0x116782,CANOPY)
  section([[3.08,.405],[3.111,.322]],ice,LIGHT)
  section([[3.07,.335],[3.078,.002]],0x013751,MARK)
  section([[3.14,.116],[3.19,.002]],0x4ed3f5,LIGHT)
  for(let i=0;i<22;i++){
    const t=i*TAU/22
    const p=(r,a,z)=>V(X+cos(a)*r,.02+sin(a)*r,z)
    b.face(p(.22,t,-1.614),p(.63,t+.18,-1.45),p(.63,t+.35,-1.38),p(.22,t+.175,-1.584),i%2?0x5b6f82:0x8597a1,METAL)
    b.line(p(.93,t,3.27),p(.89,t,3.5),.014,steel,METAL,4)
    b.line(p(.587,t,3.49),p(.395,t+.075,3.13),.026,jet,METAL,4)
  }
  b.hull([[-1.9,.025,.025,.02,X],[-1.76,.167,.167,.02,X],[-1.5,.249,.249,.02,X]],carbon,SKIN,20)
  // Cowling seams, service hatches, turbine louvers and leading stripes.
  for(const q of [-1,1]){
    b.tube([V(X+q*.58,.65,-1.405),V(X+q*.723,.808,-.35),V(X+q*.76,.853,.8),V(X+q*.665,.84,2.054)],.025,naval,METAL,6)
    b.tube([V(X+q*.64,.595,-1.28),V(X+q*.775,.746,-.327),V(X+q*.825,.785,.742),V(X+q*.754,.746,2.067)],.032,pearl,SKIN,6)
  }
  for(let i=0;i<7;i++){
    const z=-.17+i*.168
    b.box(X,1.148,z,.67,.051,.073,naval,METAL)
  }
  b.box(X,1.126,1.286,.43,.028,.277,naval,SKIN)
  b.box(X,1.145,1.286,.369,.012,.06,ice,LIGHT)
  sign(b,15,V(X,1.109,-.404),V(.413*s,0,0),V(0,-.019,-.134))
}
export function buildAircraft(wingsOnly=false){
  const b=new Batch('玄燕 07 · 单座巡航艇')
  // Lifting body, dark belly and independent spine.
  const shell=[
    [-5.9,.045,.036,-.224],[-5.56,.543,.188,-.195],[-4.77,.944,.405,-.141],[-3.11,1.367,.762,-.08],
    [-1.38,1.548,.963,-.036],[.35,1.56,1.045,-.029],[1.84,1.412,.992,.009],[2.92,1.14,.782,.027],
    [3.756,.867,.534,.026],[4.082,.633,.341,.059]
  ]
  if(!wingsOnly){
  b.hull(shell,pearl,SKIN,36,.79)
  b.hull(shell.map(([z,r,h,y])=>[z+.085,r*1.01,h*.67,y-h*.49]),naval,SKIN,30,.77)
  b.hull(shell.map(([z,r,h,y])=>[z+.02,r*1.016,h*.133,y-h*.07]),red,SKIN,36,.8)
  b.hull([[1.21,1.103,.75,.454],[2.12,.93,.545,.637],[3.002,.653,.441,.545],[3.78,.376,.224,.451],[4.16,.132,.08,.351]],red,SKIN,24,.73)
  // A separate bubble with segmented titanium frames follows a taller loft.
  const dome=[[-4.233,.192,.108,.332],[-3.721,.654,.336,.5],[-2.63,1.01,.742,.661],[-1.32,1.236,.962,.698],
    [-.167,1.29,1.026,.72],[.859,1.201,.94,.737],[1.864,.886,.706,.74],[2.632,.337,.242,.805],[2.759,.17,.119,.835]]
  b.hull(dome,0x102c43,CANOPY,42,.94)
  for(const j of [1,4,6]){
    const [z,w,h,y]=dome[j]
    const rib=range(31,i=>{const [a,d]=round(i*PI/30,.94);return V(w*a,y+h*d,z)})
    b.tube(rib,.069,naval,SKIN,8)
    b.tube(rib.map(v=>v.clone().add(V(0,.04,0))),.028,steel,SKIN,7)
  }
  for(const s of [-1,1]){
    b.tube(dome.map(([z,w,h,y])=>V(s*w,y,z)),.085,naval,SKIN,7)
    b.tube(dome.map(([z,w,h,y])=>V(s*w,y+.056,z)),.032,gold,SKIN,7)
    const line=shell.slice(1).map(([z,w,h,y])=>V(s*w*1.013,y-h*.184,z+.045))
    b.tube(line,.044,jet,SKIN,6)
    b.tube(line.slice(0,4),.035,0xfff6d3,LIGHT,6)
    b.tube(line.slice(6),.055,0xff290d,LIGHT,6)
  }
  }
  for(const s of [-1,1]){
    // Faceted gull-wing planform with an outboard cant and a dropped trailing edge.
    const p=(x,y,z)=>V(s*x,y,z)
    panel(b,[p(1.008,.14,-2.18),p(3.11,.219,-.61),p(5.262,.641,1.502),p(5.904,.798,2.715),p(5.878,.788,3.486),p(1.034,.166,2.244)],.238,0xe9eef1,naval)
    panel(b,[p(3.735,.441,.106),p(5.49,.742,1.49),p(6.352,.98,3.192),p(6.165,.913,3.627),p(4.034,.534,3.12)],.28,red,shade)
    panel(b,[p(4.044,.57,.982),p(4.612,.666,1.494),p(5.385,.847,3.425),p(4.942,.754,3.327)],.03,naval)
    b.line(p(4.13,.433,.466),p(5.37,.74,1.525),.042,pearl,SKIN)
    b.line(p(5.71,.791,2.12),p(6.236,.945,3.156),.061,s>0?0x37ffbc:0xff3333,LIGHT)
    b.line(p(4.053,.458,3.121),p(6.17,.805,3.63),.043,0xff4421,LIGHT)
    b.line(p(4.13,.553,3.122),p(6.178,.897,3.624),.021,gold,SKIN)
    // Twin swept tail fins with glass inserts and separate tip light.
    const fin=[p(3.401,.563,.454),p(3.648,1.451,1.31),p(4.119,2.389,2.755),p(4.219,2.453,3.371),p(3.795,.608,2.66)]
    const thick=fin.map(v=>v.clone().add(V(-s*.168,.015,0)))
    const slice=(a,c)=>{
      for(let i=1;i+1<a.length;i++)b.tri(a[0],a[i],a[i+1],c,SKIN)
    }
    slice(fin,lacquer);slice(thick,red)
    for(let i=0;i<fin.length;i++){
      const j=(i+1)%fin.length
      b.face(fin[i],fin[j],thick[j],thick[i],i===2?0xffdbc5:naval,SKIN)
    }
    b.line(fin[0],fin[2],.054,pearl,SKIN,6)
    b.line(fin[2],fin[3],.06,0xffb762,LIGHT)
    b.line(p(4.127,2.04,3.23),p(3.859,1.04,2.821),.052,0xff3012,LIGHT)
    b.line(p(4.081,2.065,2.31),p(4.167,2.18,3.17),.067,white,SKIN)
    b.line(p(3.907,1.568,1.765),p(3.99,1.68,3.035),.09,naval,SKIN)
    // Chin canards and wing root heat exchangers
    panel(b,[p(.794,-.03,-4.085),p(2.374,.037,-2.811),p(2.54,.057,-2.231),p(1.113,.02,-2.609)],.147,red)
    b.line(p(1.038,.02,-3.91),p(2.361,.071,-2.804),.031,pearl,SKIN)
    b.hull([[-1.73,.144,.097,.376,1.276*s],[-.39,.412,.31,.633,1.51*s],[1.449,.39,.413,.789,1.568*s],[2.89,.308,.304,.639,1.437*s],[3.536,.185,.197,.452,1.197*s]],naval,SKIN,16,.739)
    b.tube([p(1.134,.475,-2.132),p(1.64,.993,.34),p(1.717,1.166,1.321),p(1.475,.94,2.848),p(1.267,.623,3.44)],.084,red,SKIN,8)
    b.line(p(.483,.269,3.991),p(.92,.593,3.458),.076,0xff3611,LIGHT,8)
    b.line(p(.611,.174,4.068),p(1.068,.069,3.242),.048,0xff4615,LIGHT)
    for(let j=0;j<6;j++)b.box(s*.512,.976-j*.038,2.433+j*.152,.209,.053,.083,naval,METAL)
    // Twin low-profile launch cradles below the outer wings.
    b.beam(p(4.446,.352,.746),p(4.446,-.083,.906),.271,1.731,naval,SKIN)
    b.hull([[-1.234,.086,.073,-.074,s*4.446],[-.582,.264,.254,-.074,s*4.446],[1.711,.296,.245,-.074,s*4.446],[2.103,.219,.207,-.074,s*4.446]],0xe0e0dc,SKIN,10,.67)
    b.hull([[1.76,.299,.245,-.074,s*4.446],[2.097,.25,.23,-.074,s*4.446]],naval,SKIN,10)
    b.line(p(4.446,-.083,2.102),p(4.446,-.083,2.129),.145,0xff9f39,LIGHT,8)
    duct(b,s)
  }
  if(wingsOnly)return b
  b.box(0,-.134,4.101,1.295,.561,.161,night,SKIN)
  b.box(0,.109,4.188,1.009,.076,.05,0xff3916,LIGHT)
  sign(b,11,V(0,-.119,4.196),V(.551,0,0),V(0,.146,0))
  b.line(V(0,1.45,1.93),V(0,1.49,2.61),.035,ice,LIGHT)
  b.ell(0,-.322,-5.59,.291,.161,.206,0xfff8bd,LIGHT)
  return b
}
const plumeVertex=`varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
export function playerModel(r){
  const root=new T.Group()
  root.name='玄燕 · AX-07'
  const body=buildAircraft().bake(root,r.surface,4)
  body.layers.enable(5)
  const jets=[]
  const geo=new T.CylinderGeometry(.09,.674,1,32,1,true)
  geo.rotateX(Math.PI/2)
  geo.translate(0,0,.5)
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,
    uniforms:{clock:r.u.clock,power:{value:.11}},
    vertexShader:plumeVertex,
    fragmentShader:`
      varying vec2 tex;
      uniform float clock,power;
      void main(){
        float f=pow(max(0.,1.-tex.y),2.2);
        float s=.65+.18*cos(tex.x*62.8318+tex.y*2.)+.166*sin(tex.y*35.-clock*31.);
        vec3 c=mix(vec3(.09,.35,1.),vec3(.26,1.19,1.46),f);
        gl_FragColor=vec4(c,f*s*(.21+power*.34));
      }`
  })
  for(const s of [-1,1]){
    const m=new T.Mesh(geo,mat)
    m.position.set(2.88*s,.02,3.49)
    m.layers.set(4);root.add(m);jets.push(m)
  }
  r.scene.add(root)
  return {root,body,thrust(speed,t){
    mat.uniforms.power.value=speed
    for(const m of jets)m.scale.z=.56+speed*4.89+.09*sin(41*t)+.073*sin(28*t)
  }}
}
