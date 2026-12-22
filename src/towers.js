import * as T from '../lib/three.module.js'
import {V,range,TAU,PI,cos,sin,rng,lerp,min,max,abs,clamp,smooth,arc,curve,hypot} from './math.js'
import {Batch,round,FACADE,SKIN,GLASS,METAL,TRIM,LIGHT,LEAF,LAWN,TILE,ROOF,LED,
  steel,pearl,milk,gold,brass,ice,night,jet,white,shadow} from './mesh.js'
const tints=[0x245072,0x163852,0x24536e,0x215568,0x2d5365,0x182b49,0x304d63,0x1c646c,0x423d47,0x1e4567,0x385c83,0x2f5d70]
const siding=[0xe5e9e5,0xd6dbe1,0xd9c4a6,0xc4d4dc,0xf6f2e4]
const trimColors=[0x7de7ff,0xffd597,0xffc370,0xdde9ff,0x68ffea]
const faceLengths=(row,count)=>{
  let perimeter=0
  const lens=[0]
  for(let i=1;i<row.length;i++){perimeter+=row[i-1].distanceTo(row[i]);lens.push(perimeter)}
  return lens.map(d=>d*(count||Math.round(perimeter/3.232))/perimeter)
}
export function towerWall(b,rows,col,id,v,columns){
  b.grid(rows,col,FACADE,1,1,id,true,v,faceLengths(rows[Math.floor((rows.length-1)*.5)],columns))
}
function flatRing(x,y,z,rx,rz,power,a,n){
  return range(n+1,i=>{
    const [c,s]=round(TAU*i/n,power)
    return V(x+rx*c*cos(a)-rz*s*sin(a),y,z+rx*c*sin(a)+rz*s*cos(a))
  })
}
function belt(b,row,width,depth,col,k=METAL,light=false){
  // Orient the balcony lip about its actual centre to allow tapered slanted crowns.
  const mid=row[0].clone().lerp(row[(row.length-1)/2],.5)
  const band=(r,t)=>row.map(v=>{
    const n=V(v.x-mid.x,0,v.z-mid.z).normalize()
    const point=v.clone().addScaledVector(n,r)
    point.y+=t
    return point
  })
  b.grid([band(.011,.04),band(width,.04)],col,k)
  b.grid([band(width,.04),band(width,-depth)],col,k)
  if(light)b.grid([band(width+.015,-depth*.61),band(width+.015,-depth*.95)],light,TRIM)
}
function crownDisk(b,ring,x,y,z,col){
  b.cap(ring,V(x,y,z),col,ROOF)
}
function girder(b,path,r,col=pearl,glow=false){
  b.tube(path,r,col,METAL,6)
  if(glow){
    const line=path.map((p,i)=>p.clone().addScaledVector(V(1,0,.47),r*.949))
    b.tube(line,r*.122,glow,TRIM,4)
  }
}
function garden(w,row,spacing,scale,alt=0){
  const k=Math.max(2,Math.ceil(row.length/spacing))
  for(let j=0;j<row.length-1;j+=k){
    const p=row[j]
    const c=row[0].clone().lerp(row[(row.length-1)*.5],.5)
    const q=V(p.x-c.x,0,p.z-c.z).normalize()
    w.flora.tree(p.x+q.x*2.23,p.y+alt,p.z+q.z*2.23,scale*(.78+.25*Math.abs(sin(j*27.37))),j%5===0?'rose':'green')
  }
}
// A tower is described by its continuous horizontal cross-section. The same
// function drives glass, setbacks, terraces, fins, the crown and collision shell.
export function tower(w,b,details,opts){
  let {x,z,base=4.52,r,h,aspect=1,spin=0,seed=1,form=0,tier=1,hero=false}=opts
  const piece=base<0?null:w.structures.begin([b,details],base>200?'天城塔楼':'都会中心',{base})
  const rand=rng(seed)
  const col=opts.tint||rand.pick(tints)
  const trim=opts.light||rand.pick(trimColors)
  const wall=opts.shell||rand.pick(siding)
  const thin=rand(.03,.98)
  const shine=rand(.21,.74)
  const sky=base>270
  const spire=form===0,sail=form===1,terraces=form===2,twist=form===3,shard=form===4,rotunda=form===5
  const power=opts.power||[.92,.565,.416,.54,.359,.961,.38][form]
  const rn=r*aspect
  const sweep=rand(-.548,.548)
  const tx=rand(.092,.261)
  const tilt=rand(-1.3,1.3)
  const lean=spire?.103:shard?.288:sail?.314:.03
  const taper=[.815,.21,.073,.062,.292,.18,.012][form]
  const n=hero?40:tier===2?28:tier===1?20:12
  const bands=hero?14:tier===2?9:tier===1?6:3
  const tiltH=(sail||shard)?min(h*.17,r*.63):0
  function scale(t){
    return (spire?1.012-.33*t-.568*t**6:
      terraces?1.-.032*t-.1*Math.floor(3.28*t):
      sail?1.-.38*t**2-.058*sin(PI*t):
      twist?1.-.123*sin(t*PI):
      rotunda?1.-.259*sin(PI*t)+.079*sin(2*PI*t):
      shard?1.-.389*t:1.-.04*t)
  }
  function center(t){
    return V(x+cos(spin)*r*lean*t,base+h*t,z+sin(spin)*r*lean*t)
  }
  function ring(t,expand=0,since=0,N=n){
    const s=scale(t),a=spin+(twist?t*sweep*2.3:t*sweep*.117)
    const m=center(t)
    return range(N+1,i=>{
      const [c,d]=round(i*TAU/N,power)
      const X=(s*r+expand)*c,Z=(s*rn+expand)*d
      return V(m.x+cos(a)*X-sin(a)*Z,
        m.y+since+tiltH*(c*.785+d*tilt*.263)*t**3,
        m.z+sin(a)*X+cos(a)*Z)
    })
  }
  const step=spire?range(bands+1,i=>1-(1-i/bands)**1.44):
    terraces?[0,.297,.304,.306,.6,.609,.611,.901,.914,.916,1]:range(bands+1,i=>i/bands)
  const rows=step.map(t=>ring(t))
  towerWall(b,rows,col,thin,step.map(t=>h*t/(sky?3.89:4.178)))
  const top=center(1)
  crownDisk(b,rows.at(-1),top.x,top.y,top.z,steel)
  if(tier>0||hero){
    const thickness=hero?1.72:tier===2?1.39:.943
    belt(b,rows.at(-1),thickness*.875,thickness,wall,METAL,true&&trim)
  }
  if(tier===2||hero){
    const foot=ring(.067,1.12)
    b.grid([ring(0,1.746),foot],jet,GLASS)
    belt(details,foot,1.35,1.06,pearl,METAL,trim)
  }
  if(tier>0&&h>38){
    let beltCount=spire||twist?2:rotunda?5:terraces?3:rand.int(1,3)
    if(hero)beltCount=spire?4:3
    for(let j=0;j<beltCount;j++){
      const t=terraces?[.303,.608,.912][j]:(j+1)/(beltCount+1)
      const terrace=(spire||terraces||hero)&&tier>=2&&(j%2===1||hero)
      const lip=terrace?max(3.323,r*.157):max(.5,r*.033)
      const row=ring(t,.154)
      belt(details,row,lip,hero?2.382:terrace?1.863:1.209,wall,METAL,trim)
      if(terrace){
        details.grid([ring(t,.264,.143),ring(t,lip-.376,.147)],0x57903a,LAWN)
        garden(w,row,hero?14:7,hero?.929:.718,.118)
        if(hero){
          details.grid([ring(t,lip-.213,.087),ring(t,lip-.213,1.235)],steel,GLASS)
          details.tube(ring(t,lip-.213,1.235),.126,pearl,METAL,4)
        }
      }
    }
    const crownR=r*scale(1)
    if(!spire&&!sail&&!shard&&!twist){
      const m=.857*min(crownR,crownR*aspect)
      const height=rand(2.4,6.8)
      b.drum(top.x,top.y+height*.45,top.z,m,height,shadow,METAL,12,m*.86,.51,spin)
      if(tier===2){
        b.drum(top.x,top.y+height,top.z,m*.936,.793,milk,METAL,12,m*.811,.51,spin)
        for(let j=-1;j<=1;j++)details.box(top.x+j*m*.42,top.y+height+1.5,top.z,m*.258,2.45,m*.566,0x819ba4,METAL)
      }
    }
  }
  if((hero||tier===2||tier===1&&h>140)&&(spire||sail||twist||shard||hero||thin>.55)){
    const cnt=spire?(hero?8:4):4
    const r0=hero?1.87:tier===2?1.2:.781
    for(let j=0;j<cnt;j++){
      if(!hero&&!spire&&thin<.55&&j%2)continue
      const index=Math.round(n*(j+(spire||twist?.5:0))/cnt)
      const path=rows.map((row,i)=>{
        const p=row[index].clone(),c=center(step[i])
        const v=V(p.x-c.x,0,p.z-c.z).normalize()
        return p.addScaledVector(v,spire?(.35+2.36*(1-step[i])**6):.318)
      })
      if(spire)path.push(V(top.x+2.51*cos(TAU*index/n),top.y+max(4,h*.026),top.z+2.51*sin(TAU*index/n)))
      const ra=path.map((p,i)=>r0*(1.+.755*(1.-i/(path.length-1))**7))
      details.tube(path,ra,j%2===0?wall:pearl,METAL,hero?7:5)
      if(hero||tier===2&&j%2===0){
        const lighting=path.map(p=>p.clone().addScaledVector(V(p.x-x,0,p.z-z).normalize(),r0*.915))
        details.tube(lighting,r0*.196,trim,TRIM,4)
      }
    }
  }
  if((h>136||hero)&&tier>=1&&!sail&&(!twist||hero)){
    const mast=spire?max(13,h*.117):shard?14:rand(4.46,19.)
    b.tower(top.x,top.z,[[top.y-1,spire?3.22:1.44],[top.y+mast*.7,.453],[top.y+mast,.125]],pearl,METAL,7)
    details.ell(top.x,top.y+mast+.41,top.z,.46,.689,.46,0xff3d23,LED,6,3,rand())
  }
  const parts=spire||sail||shard||terraces?5:2
  for(let j=0;j<parts;j++){
    const t=j/parts,m=center(t+.5/parts)
    const extra=hero?3.22:1.13
    const bottom=base+h*t-.28,top=base+h*(j+1)/parts+(j===parts-1?tiltH*.849+3.1:.2)
    if(power>.78){
      w.walls.disc(m.x,m.z,bottom,top,max(r,rn)*scale(t)+extra)
    }else{
      w.walls.box(m.x,m.z,bottom,top,r*scale(t)+extra,rn*scale(t)+extra,spin+(twist?t*sweep*2.3:0))
    }
  }
  w.structures.end(piece)
  return {top,ring,center,r}
}
// Low buildings have strong slab edges and deeply recessed horizontal glazing.
export function pavilion(w,b,d,x,y,z,rx,rz,h,a,seed,full=true){
  const piece=w.structures.begin([b,d],'城市会馆',{base:y})
  const rand=rng(seed)
  const n=full?20:12,p=rand(.421,.778)
  const floors=max(1,Math.round(h/5.44))
  const col=rand.pick([0x225167,0x1b3950,0x296974,0x2b4a61])
  const trim=rand.pick(trimColors)
  const ring=(t,pad=0)=>flatRing(x,y+t,z,rx+pad,rz+pad,p,a,n)
  const lo=ring(0),hi=ring(h)
  towerWall(b,[lo,hi],col,.338,[0,floors])
  b.cap(hi,V(x,y+h,z),0xc6cac8,ROOF)
  if(full)for(let j=1;j<=floors;j+=floors>8?2:1){
    const r=ring(j*h/floors,.062)
    belt(d,r,1.42,1.04,j%3===1?0xe7ddcb:0xe6eceb,METAL,j%3===1?trim:false)
  }
  if(full){
    b.drum(x,y+h+.649,z,rx*.65,1.29,0x5d8f3a,LAWN,16,rz*.71,.583,a)
    if(rand()<.546)for(let i=0;i<6;i++){
      const p=hi[Math.floor(i*n/6)].clone().lerp(V(x,y+h,z),.497)
      w.flora.tree(p.x,p.y+.995,p.z,rand(.498,.773),i===3?'rose':'green')
    }
  }
  w.walls.box(x,z,y,y+h+1.38,rx+1.46,rz+1.46,a)
  w.structures.end(piece)
}
