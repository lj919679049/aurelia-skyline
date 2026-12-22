import * as T from '../lib/three.module.js'
import {V,PI,TAU,cos,sin,range,lerp} from './math.js'
import {Batch,METAL,GLASS,TRIM,LIGHT,MARK,steel,gold,ice,jet,milk,night,pearl,white} from './mesh.js'
import {sign} from './signs.js'
import {CAR,LANE} from './train.js'

// The observation coach occupies the space of car 03. Its pose is derived from
// exactly the same two coupling positions as the exterior, including gradients.
const wall=0xf1e6d7,trim=0x394952,rubber=0x0b1821,seat=0x14586a,oak=0xa76238,linen=0xf7eee3
const interior=30
function glazing(b,s,z){
  const xp=1.932*s
  const path=(width,height,r,x)=>{
    const result=[]
    for(let i=0;i<4;i++){
      const a0=i*PI*.5
      const u=(width-r)*(i===0||i===3?1:-1),v=(height-r)*(i<=1?1:-1)
      for(let k=0;k<=8;k++){
        const a=a0+k*PI/16
        result.push(V(x,2.683+v+r*sin(a),z+u+r*cos(a)))
      }
    }
    result.push(result[0])
    return result
  }
  const a=path(2.105,.914,.244,xp),c=path(2.173,.977,.289,s*1.841),d=path(2.218,1.023,.322,s*1.817)
  b.grid([a,c,d],wall,interior)
  b.tube(a,.038,rubber,interior,9)
  b.tube(c,.032,trim,METAL,8)
  b.tube(d,.016,0xffd994,TRIM,8,.15)
  const outer=path(2.282,1.12,.08,s*1.829)
  b.grid([d,outer],trim,interior)
  for(const k of [-1,1]){
    b.box(1.832*s,2.7,z+k*2.273,.114,2.26,.125,wall,interior)
  }
  b.box(1.86*s,1.186,z,.183,.941,4.637,0x314150,interior)
  b.box(1.786*s,1.65,z,.245,.102,4.637,oak,interior)
  b.box(1.715*s,1.702,z,.025,.017,4.636,0xffd993,LIGHT)
  b.box(1.847*s,3.895,z,.144,.358,4.632,wall,interior)
  b.box(1.777*s,3.97,z,.036,.024,4.637,0xffd690,TRIM)
}
function furnishings(b){
  b.box(0,.721,0,4.058,.126,23.265,0x23303e,interior)
  b.box(0,4.139,0,4.061,.177,23.351,wall,interior)
  b.box(0,4.021,0,1.156,.074,23.168,0xfff7dc,TRIM,0,.257)
  for(const s of [-1,1]){
    for(const z of [-9.2,-4.6,0,4.6,9.2])glazing(b,s,z)
    b.box(.537*s,.792,0,.031,.014,23.16,gold,TRIM)
    b.box(1.778*s,3.975,0,.151,.119,23.184,trim,interior)
    b.box(1.418*s,3.958,0,.536,.13,23.06,0x3d5261,interior)
    b.box(1.468*s,3.874,0,.46,.043,23.006,0xf7e5c9,interior)
    b.box(1.197*s,3.874,0,.074,.029,23.052,0xffda9f,LIGHT)
    b.box(0,2.381,s*11.442,3.946,3.352,.149,trim,interior)
    b.box(0,2.246,s*11.346,1.503,2.886,.073,wall,interior)
    b.box(0,2.589,s*11.293,1.155,1.451,.047,darkPane,GLASS)
    b.box(0,3.784,s*11.344,1.823,.337,.071,rubber,interior)
    sign(b,18,V(0,3.773,s*11.292),V(-s*.762,0,0),V(0,.149,0))
    for(let z=-9.2;z<=9.3;z+=4.6){
      table(b,s,z)
      for(const k of [-1,1])chair(b,1.198*s,z+1.169*k,k)
      if(s===-1&&Math.abs(z)<1.)continue
      b.box(s*1.747,3.796,z,.058,.178,1.376,trim,interior)
      sign(b,8,V(s*1.714,3.796,z),V(0,0,s*.326),V(0,.073,0))
    }
  }
  for(let i=-6;i<=6;i++){
    b.box(0,4.071,i*1.758,3.84,.082,.044,trim,interior)
    b.box(0,.783,i*1.758,3.786,.017,.013,0x152233,interior)
  }
}
const darkPane=0x153952
function chair(b,x,z,k){
  b.drum(x,1.047,z,.179,.54,trim,METAL,9)
  b.tower(x,z-.158*k,[[1.193,.45,.426],[1.266,.502,.481],[1.387,.463,.432]],seat,interior,16,.417)
  b.tower(x,z+.112*k,[[1.124,.466,.078],[1.685,.469,.087,0,.067*k],[2.258,.437,.092,0,.181*k],[2.495,.348,.082,0,.236*k]],seat,interior,12,.534)
  b.tower(x,z+.264*k,[[2.199,.345,.108],[2.349,.374,.124],[2.505,.341,.106],[2.523,.3,.092]],linen,interior,14,.465)
  b.box(x,1.904,z+.312*k,.568,.339,.071,0x0a2432,interior)
  b.box(x,1.904,z+.35*k,.511,.255,.009,0x2e5261,interior)
  sign(b,18,V(x,1.907,z+.358*k),V(k*.248,0,0),V(0,.089,0))
  b.box(x,1.619,z+.275*k,.422,.029,.083,steel,METAL)
  for(let s of [-1,1]){
    b.box(x+s*.453,1.487,z-.138*k,.067,.362,.457,trim,interior)
    b.box(x+s*.454,1.689,z-.193*k,.096,.068,.541,oak,interior)
    b.box(x+s*.397,1.987,z+.22*k,.019,.658,.021,gold,METAL)
  }
}
function table(b,s,z){
  // A cantilevered table and a small porcelain cup give a human scale to the view.
  b.box(s*1.331,1.535,z,.96,.088,.693,oak,interior)
  b.box(s*1.331,1.584,z,.961,.016,.698,0xc69568,interior)
  b.box(s*1.694,1.157,z,.107,.688,.57,trim,METAL)
  b.box(s*.847,1.548,z,.018,.058,.691,0xa3a69d,METAL)
  b.drum(s*1.339,1.605,z+.179,.111,.016,milk,interior,22)
  b.tower(s*1.339,z+.179,[[1.618,.041],[1.637,.06],[1.731,.067]],wall,interior,18)
  b.drum(s*1.339,1.733,z+.179,.054,.003,0x593013,interior,20)
}
function signboard(root){
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=144
  const g=canvas.getContext('2d')
  const tex=new T.CanvasTexture(canvas)
  tex.generateMipmaps=true
  tex.colorSpace=T.NoColorSpace
  const plate=new T.Mesh(new T.PlaneGeometry(2.086,.194),new T.MeshBasicMaterial({map:tex}))
  plate.layers.set(4)
  plate.position.set(-1.741,3.785,-.071)
  plate.rotation.y=PI*.5
  root.add(plate)
  let prev=''
  return p=>{
    const train=p.rail.hero
    const next=p.w.route.next(train.d)
    const speed=Math.round(train.speed*3.6)
    const metres=Math.round(next.left/10)*10
    const key=metres+'-'+next.id+'-'+speed
    if(prev===key)return
    prev=key
    g.fillStyle='#092133';g.fillRect(0,0,1536,144)
    g.fillStyle='#efae58';g.fillRect(0,0,12,144)
    g.fillStyle='#375469';g.fillRect(161,30,3,84);g.fillRect(1131,30,3,84)
    const text=(a,x,y,h,col,align='left')=>{
      g.textAlign=align;g.textBaseline='middle';g.fillStyle=col
      g.font='600 '+h+'px "Helvetica Neue","PingFang SC",sans-serif'
      g.fillText(a,x,y)
    }
    text('03',84,76,74,'#ffc36f','center')
    text('下一站',204,53,46,'#c4dcea')
    text('NEXT',209,102,29,'#82bacb')
    text(next.label,392,77,76,'#f2faff')
    text(next.en,649,75,32,'#83f3fa')
    text(metres>999?(metres/1000).toFixed(1)+' km':metres+' m',1082,75,44,'#bcdce4','right')
    text(speed,1359,78,78,'#ffe6ad','right')
    text('km/h',1395,87,38,'#d4ebed')
    tex.needsUpdate=true
  }
}
export function lounge(r){
  if(typeof document==='undefined')return null
  const root=new T.Group()
  const b=new Batch('弦月号 · 第三节观景车厢')
  furnishings(b)
  b.bake(root,r.surface,4)
  const refresh=signboard(root)
  root.visible=false
  r.scene.add(root)
  return {
    root,
    update(p){
      const isOpen=!p.airborne&&p.view===4
      if(!isOpen&&!root.visible)return
      const car=p.rail.hero.cars[2].m
      car.visible=!isOpen
      p.rail.inside=isOpen
      root.visible=isOpen
      if(!isOpen)return
      root.position.copy(car.position)
      root.quaternion.copy(car.quaternion)
      refresh(p)
    }
  }
}
export function observationSeat(route,d){
  const distance=d-2*CAR
  const front=route.at(distance+CAR*.5,LANE,.149)
  const rear=route.at(distance-CAR*.5,LANE,.149)
  const f=front.clone().sub(rear).normalize()
  const right=V().crossVectors(f,V(0,1,0)).normalize(),up=V().crossVectors(right,f).normalize()
  const eye=front.clone().lerp(rear,.5).addScaledVector(up,2.711).addScaledVector(right,-.391)
  const target=eye.clone().addScaledVector(right,-17).addScaledVector(f,.681).addScaledVector(up,.642)
  return {eye,target,up}
}
