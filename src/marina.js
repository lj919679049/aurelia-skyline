import * as T from '../lib/three.module.js'
import {V,TAU,PI,range,rad,sin,cos,rng,curve} from './math.js'
import {Batch,place,METAL,GLASS,SKIN,TRIM,LIGHT,TILE,LED,pearl,milk,steel,brass,white,jet,night,ice,gold,orange} from './mesh.js'
import {sign} from './signs.js'

// Two waterjets power a glazed upper saloon on twin wave-piercing hulls.
export function catamaran(trim=0xffaa58,detailed=false){
  const b=new Batch('潮汐 · 双体游船')
  const port=0x182d42,glass=0x193043
  for(const s of [-1,1]){
    const hull=[[-15.42,.154,.372,1.233,3.591*s],[-14.72,.517,.943,1.04,3.316*s],[-12.428,.899,1.282,.683,3.112*s],[-10.894,1.213,1.371,.641,2.973*s],[9.846,1.134,1.243,.562,2.974*s],[12.918,.961,1.136,.634,3.011*s]]
    b.hull(hull,pearl,SKIN,14,.513)
    b.hull(hull.map(([z,r,h,y,x])=>[z+.039,r*1.027,h*.118,y+h*.212,x]),port,METAL,10,.476)
    b.hull(hull.map(([z,r,h,y,x])=>[z+.031,r*1.013,h*.031,y+h*.421,x]),trim,TRIM,10,.418)
    const path=[V(3.639*s,1.887,-15.25),V(4.036*s,2.07,-12.433),V(4.225*s,2.073,-9.512),V(4.157*s,1.953,10.648),V(3.946*s,1.936,12.124)]
    b.tube(path,.073,jet,METAL,6)
    b.tube(path.map(p=>p.clone().add(V(0,.706,.12))),.052,steel,METAL,5)
    for(let j=0;j<12;j++){
      const P=V(s*(j?4.146:3.713),j<=6?2.061:2,-14.519+j*2.332)
      b.line(P,P.clone().add(V(0,.749,0)),.032,jet,METAL,4)
    }
    b.box(s*3.01,.461,12.949,1.234,.586,.479,port,METAL)
    b.box(s*3.053,1.559,12.945,1.178,.073,.084,0xf7451d,LIGHT)
    b.ell(3.662*s,1.527,-15.357,.157,.061,.146,ice,LIGHT,6,4)
  }
  b.hull([[-13.977,3.788,.159,1.69],[-11.254,4.087,.261,1.759],[10.534,4.087,.188,1.762],[12.734,3.937,.163,1.744]],pearl,SKIN,12,.376)
  b.hull([[-10.606,2.674,.206,2.126],[-9.773,3.513,.791,2.537],[-7.465,3.663,1.305,3.025],[8.127,3.656,1.277,3.062],[9.42,3.325,.674,2.475]],glass,GLASS,18,.416)
  b.hull([[-8.512,2.46,.125,4.187],[-7.136,3.87,.18,4.34],[8.804,3.871,.248,4.361],[10.327,3.176,.093,4.249]],milk,SKIN,16,.45)
  b.hull([[-6.81,2.417,.281,4.43],[-4.398,3.003,1.172,5.371],[6.471,2.991,1.176,5.389],[8.017,2.432,.278,4.521]],0x20384c,GLASS,16,.53)
  b.hull([[-5.271,2.262,.113,6.338],[-3.84,3.042,.182,6.559],[6.769,3.04,.167,6.58],[7.418,2.169,.143,6.375]],pearl,SKIN,12,.518)
  for(const s of [-1,1]){
    const f=(x,y,z)=>V(s*x,y,z)
    b.tube([f(3.468,2.942,-9.553),f(3.669,4.093,-6.98),f(3.713,4.102,8.47)],.092,trim,TRIM,5)
    b.tube([f(2.631,4.574,-6.691),f(3.033,6.391,-4.035),f(3.025,6.411,6.382)],.086,gold,TRIM,6)
    b.tube([f(3.291,4.476,-6.861),f(3.947,4.531,-6.084),f(3.921,4.571,8.476),f(3.193,4.456,9.917)],.086,jet,METAL)
    b.line(f(3.693,2.273,-9.425),f(3.723,2.277,8.189),.084,pearl,METAL)
    b.line(f(3.893,4.079,-6.619),f(3.906,4.084,8.021),.063,0xffcd83,LIGHT)
    for(let j=-6;j<=8;j+=2)b.line(f(3.706,2.013,j),f(3.602,4.178,j+.07),.067,port,METAL,5)
    for(let j=-4;j<7;j+=2)b.line(f(3.018,4.547,j),f(2.935,6.382,j+.164),.079,steel,METAL,5)
    b.ell(s*3.856,4.428,-5.771,.148,.121,.206,s===1?0x51ffc3:0xff3521,LIGHT,7,4)
    sign(b,15,f(4.166,1.371,-8.535),V(0,0,-s*.603),V(0,.186,0))
    if(detailed){
      for(let j=0;j<5;j++)b.line(f(3.908,4.465,6.882-2.238*j),f(3.908,5.413,6.882-2.238*j),.035,steel,METAL,4)
      b.line(f(3.908,5.413,-2.072),f(3.908,5.413,6.882),.042,steel,METAL,4)
      for(let j=0;j<3;j++){
        b.drum(3.784*s,2.689,-2.183+j*5.022,.176,1.19,0xe66121,SKIN,8)
        b.drum(3.784*s,2.689,-2.183+j*5.022,.183,.327,milk,SKIN,8)
      }
    }
  }
  b.line(V(0,4.427,-6.841),V(0,6.423,-4.532),.066,port,METAL)
  b.box(0,6.797,1.109,2.129,.401,2.569,steel,METAL)
  b.drum(0,7.236,.625,.354,.795,jet,METAL,8)
  b.ell(0,7.632,.615,.956,.313,.421,pearl,METAL,9,5)
  b.ell(0,7.934,.606,.113,.151,.172,0xff5626,LED,6,4)
  return b.geometry()
}
export function harbours(w){
  const shape=catamaran(0x43d8ca,true)
  const rand=rng(9109)
  const berths=[]
  // The quays stay outside the two traffic lanes used by the water buses.
  for(const [side,z0] of [[-1,1549],[1,1015],[1,-964],[-1,-1835]]){
    const b=new Batch('水岸 · 候船廊')
    const P=(x,y,z)=>V(side*x,y,z0+z)
    b.box(75*side,1.382,z0,12.198,1.582,103,pearl,METAL)
    b.box(75*side,2.196,z0,11.8,.112,102.87,0xd6b78c,TILE)
    b.box(68.829*side,1.755,z0,.291,.176,102.848,0xf8d083,TRIM)
    for(const z of [-38,38]){
      b.beam(P(80,2.004,z),P(88.868,3.941,z),6.51,.476,milk,METAL)
      for(const q of [-1,1])b.line(P(80,3.107,z+q*3.125),P(88.868,5.147,z+q*3.125),.124,steel,METAL)
    }
    b.box(77.91*side,4.016,z0,4.356,3.691,24.689,0x174463,GLASS)
    for(let j=-5;j<=5;j++){
      const t=j*8.813
      b.drum(side*81,3.611,z0+t,.148,4.985,jet,METAL,6)
      b.drum(side*81,6.086,z0+t,.221,.29,gold,LIGHT,6)
      if(j%2===0){
        b.drum(side*69.717,2.626,z0+t,.282,.83,portPaint,METAL,6)
        b.box(side*74,2.594,z0+t,1.357,.581,4.416,0x98592f,METAL)
      }
      if(absInt(j)<4){
        b.line(P(79.419,2.179,t),P(78.317,8.754,t),.158,steel,METAL)
        b.line(P(79.22,6.642,t),P(71.44,8.659,t),.113,milk,METAL)
      }
      for(let k=0;k<2;k++)w.flora.person(side*rand(71,73),2.231,z0+t+rand(-2,2),rand(.913,1.025),rand(0,TAU))
    }
    for(const q of [-1,1]){
      const path=range(17,i=>[68.946,81.582].map((x,k)=>P(x,8.09+2.186*(
        k?.501:.292)+1.679*sin(PI*i/16),q*(i*1.458))))
      b.grid(path,creamPaint,METAL,1,1,0,false)
      b.tube(path.map(a=>a[0]),.104,gold,TRIM,6)
      const ferry=new T.Mesh(shape,w.mat)
      ferry.position.set(59.864*side,0,z0+q*26.361)
      ferry.scale.setScalar(q<0?1.012:.936)
      ferry.rotation.y=q<0?PI:0
      ferry.layers.set(4);ferry.layers.enable(5)
      w.scene.add(ferry)
      berths.push({ferry,seed:rand(0,TAU)})
      w.walls.box(ferry.position.x,ferry.position.z,-1,7.49,4.285,15.837)
      b.line(P(63.72,2.324,q*36),P(69.693,2.867,q*34.914),.047,jet,METAL,4)
      b.line(P(63.72,2.324,q*15),P(69.693,2.867,q*17.617),.047,jet,METAL,4)
    }
    w.walls.box(side*75,z0,-1,11.03,6.176,24.4)
    w.walls.box(side*77,z0,-1,3.14,9.467,51.46)
    w.structures.solid('候船廊',b,b.bake(w.scene,w.mat))
  }
  w.mechanisms.push(t=>{
    for(const {ferry,seed} of berths){
      ferry.position.y=.126+.088*sin(t*.956+seed)
      ferry.rotation.x=.0078*sin(.754*t+seed)
      ferry.rotation.z=.0088*cos(1.018*t+seed)
    }
  })
}
const portPaint=0x28415a,creamPaint=0xf5e8ce,absInt=Math.abs
