// District-specific architecture. Dimensions are local metres in plan. Every
// occupied section registers a matching collision volume at its real height.
import {V,rng,PI,TAU,cos,sin,abs,min,max,range,lerp,arc} from './math.js'
import {round,TRIM,METAL,TILE,LAWN,GLASS,FACADE,LED,ROOF,POOL,MARK,LIGHT,milk,pearl,steel,ice,gold,jet,night,brass,white} from './mesh.js'
import {towerWall} from './towers.js'
const cream=0xffebc8,terra=0xb66243,bronze=0xb57e48,ivory=0xfff4e6
const names=['曜金中心','珊瑚公寓','连廊双塔','琥珀晶庭','垂直森林','星港信标','海风球场','月帆大厦','南岸公馆']
// Intentionally alternate long and broad silhouettes along the first flight.
const inlet={
  '-1':[null,2,7,1,null,4,1,0,null,3,8,5,1],
  '1':[null,4,0,8,3,null,7,2,4,null,1,0,8]
}
export function buildingStyle(i,j,sx,sz,h,seed,near,compact){
  const random=rng(seed*131+551)
  if(near&&i===0&&sz===1){
    const type=inlet[sx][j]
    if(type==null)return -1
    if(h<68)return 8
    return type
  }
  if(!near||random()>.62)return -1
  if(compact||h<80)return random()<.22?6:8
  if(h<134&&random()<.21)return 6
  const palette=sx>0?sz>0?[0,4,1,2,3,8,1,8,0,7]:[4,2,1,4,4,7,2,3,0]:
    sz>0?[1,8,0,2,3,8,1,3,4,0]:[3,2,7,7,2,0,4,0,3]
  if(h>166&&random()<.076)return 5
  return random.pick(palette)
}
export function buildAlternative(w,b,d,o,id){
  const {x,z,r,h,base,spin:a,seed,tier}=o
  const rng1=rng(seed+374),ca=cos(a),sa=sin(a),detail=tier>0,near=tier===2
  const wall=rng1.pick([cream,ivory,0xe6d3b9,milk,pearl])
  const core=rng1.pick([0x194656,0x125760,0x1e4069,0x1c4451,0x2a4259])
  const lamp=rng1.pick([0x76fff1,0xffbd75,0x98e3ff,0xffeeaf])
  const parts=w.structures.active
  if(parts){parts.name=names[id];parts.style=id}
  const P=(u,y,v)=>V(x+ca*u-sa*v,base+y,z+sa*u+ca*v)
  function box(g,u,y,v,dx,dy,dz,color,mat=METAL,rot=0){
    const p=P(u,y,v)
    g.box(p.x,p.y,p.z,dx,dy,dz,color,mat,a+rot)
  }
  function solid(u,v,y0,y1,rx,rz,rot=0){
    const p=P(u,0,v)
    w.walls.box(p.x,p.z,base+y0,base+y1,rx,rz,a+rot)
  }
  const ring=(u,y,v,rx,rz,k=.27,n=16,rot=0)=>range(n+1,i=>{
    const [xx,zz]=round(i*TAU/n,k)
    return P(u+rx*xx*cos(rot)-rz*zz*sin(rot),y,v+rz*zz*cos(rot)+rx*xx*sin(rot))
  })
  const floor=(g,row,u,y,v,c,k=ROOF)=>g.cap(row,P(u,y,v),c,k)
  function ledge(g,row,width,height,col,glow=0,center=P(0,0,0)){
    const shift=(r,y)=>row.map(p=>{
      const q=V(p.x-center.x,0,p.z-center.z).setLength(r)
      return p.clone().add(q).add(V(0,y,0))
    })
    const edge=shift(width,.018)
    g.grid([row,edge],col,METAL)
    g.grid([edge,shift(width,-height)],col,METAL)
    if(glow)g.grid([shift(width+.026,-height*.59),shift(width+.026,-height*.94)],glow,TRIM)
  }
  function block(u,v,y0,y1,rx,rz,tint,style,rot=0,cap=wall,k=.237){
    const n=detail?16:12
    const lo=ring(u,y0,v,rx,rz,k,n,rot),hi=ring(u,y1,v,rx,rz,k,n,rot)
    towerWall(b,[lo,hi],tint,style,[0,max(1,Math.round((y1-y0)/(id===8?3.47:4.05)))])
    floor(b,hi,u,y1,v,cap,ROOF)
    if(y0>1)floor(b,lo,u,y0,v,jet,METAL)
    if(detail)ledge(d,hi,.68,.859,cap,tier===2?lamp:0,P(u,0,v))
    solid(u,v,y0,y1,rx+.74,rz+.74,rot)
    return hi
  }
  const plant=(u,y,v,scale,type='palm')=>{
    const p=P(u,y,v)
    w.flora.tree(p.x,p.y,p.z,scale,type)
  }
  const hedge=(u,y,v,s=1,rot=0)=>{
    const p=P(u,y,v)
    w.flora.add('hedge',p.x,p.y,p.z,a+rot,s)
  }
  function beacon(u,y,v,sz,finish=ivory){
    const p=P(u,y,v)
    b.tower(p.x,p.z,[[p.y,sz*.078],[p.y+sz*.2,sz*.052],[p.y+sz,.134]],finish,METAL,8)
    d.ell(p.x,p.y+sz,p.z,.384,.64,.384,0xff3922,LED,6,4,.17)
    w.walls.disc(p.x,p.z,p.y,p.y+sz+1,1.37)
  }
  if(id===0){
    // Tapered setbacks with brass mullions, stone shoulders and copper spire.
    const heights=[0,.475,.716,.868,.955,1]
    const stone=rng1.pick([0xfce5bd,0xfce8cf,0xeeb577]),glaze=rng1.pick([0x1c534d,0x45535a,0x284957])
    const R=[.912,.756,.564,.362,.223]
    for(let j=0;j<5;j++){
      const y0=h*heights[j],y1=h*heights[j+1],rx=r*R[j],rz=rx*.818
      const row=block(0,0,y0,y1,rx,rz,glaze,1.73,0,stone,.212)
      ledge(b,row,1.021,1.72,stone,gold)
      for(let s of [-1,1])for(let m of [-1,1]){
        box(b,s*rx*.827,.5*(y0+y1),m*rz*.894,rx*.244,y1-y0+.34,rz*.177,stone)
        if(detail&&j<3){
          const t=rx*.392
          box(d,s*t,.5*(y0+y1),m*rz,1.135,y1-y0,.961,bronze)
          box(d,s*t,.5*(y0+y1),m*(rz+.503),.277,y1-y0,.134,0xffc176,TRIM)
        }
      }
      if(j>=2||near)for(const k of [-1,1]){
        box(d,0,(y0+y1)*.5,k*rz,rx*.279,y1-y0+.543,.711,stone)
        box(d,0,(y0+y1)*.5,k*(rz+.363),.845,y1-y0+.543,.21,gold,TRIM)
        box(d,rx*k,(y0+y1)*.5,0,1.41,y1-y0+.543,rz*.417,stone)
        if(near&&j<3){
          const tall=y1-y0
          box(d,(rx+.751)*k,(y0+y1)*.5,0,.21,tall-1.36,rz*.248,0x1b333e,GLASS)
          for(let side=-1;side<=1;side++){
            box(d,(rx+.955)*k,(y0+y1)*.5,side*rz*.094,.24,tall-.72,.394,side?brass:cream,METAL)
            if(side)box(d,(rx+1.103)*k,(y0+y1)*.5,side*rz*.094,.139,tall-2,.157,gold,TRIM)
          }
          const n=Math.max(1,Math.round(tall/8.03))
          for(let i=1;i<n;i++)box(d,(rx+.891)*k,y0+i*tall/n,0,.14,.43,rz*.245,brass,METAL)
          for(const side of [-1,1])for(const m of [-1,1]){
            box(d,rx*k*(.827+.078*m),(y0+y1)*.5,side*rz*.987,.472,tall,.412,brass,METAL)
            box(d,rx*k*.953,(y0+y1)*.5,side*rz*(.894+.047*m),.374,tall,.239,bronze,METAL)
          }
        }
      }
      if(near&&j<3){
        for(let s of [-1,1]){
          for(let v=-1;v<=1;v++)plant(s*(rx-1.831),y1,rz*.524*v,.62+j*.05,j===1?'jade':'palm')
          hedge(0,y1,(rz-1.71)*s,.934)
        }
      }
    }
    const crown=h*.084
    for(const s of [-1,1])for(const t of [-1,1]){
      const p=P(s*r*.142,h,t*r*.112)
      b.beam(p,P(0,h+crown*.597,0),2.4,1.184,cream,METAL)
      b.line(p,P(0,h+crown*.687,0),.428,gold,TRIM,5)
    }
    beacon(0,h,0,max(15,h*.139),brass)
  }else if(id===1){
    // The slab edge undulates separately from the glass. Every other floor
    // becomes a shaded balcony with a warm soffit and an inset planting bed.
    const n=near?28:20,N=min(26,max(7,Math.round(h/(near?8.635:12.59))))
    const shell=rng1.pick([ivory,pearl,0xf9dbc7,0xfce7d8])
    function shape(t,pad){
      const row=ring(-t*r*.116,h*t,0,r*(.846-.233*t)+pad,r*(.733-.099*t)+pad,.644,n)
      return row.map((point,i)=>{
        const phi=TAU*i/n
        const shift=sin(phi*3+t*4.9)*r*.129
        point.x+=cos(phi+a)*shift
        point.z+=sin(phi+a)*shift
        return point
      })
    }
    const rows=range(N+1,j=>shape(j/N,0))
    towerWall(b,rows,rng1.pick([0x1b7174,0x2a6568,0x335475]),2.24,range(N+1,j=>j*h/(N*3.663)))
    for(let j=1;j<=N;j++){
      const t=j/N,far=(j%3===0||j===N)?b:d
      const pad=2.56+.682*sin(j*2)
      const row=shape(t,pad),lower=row.map(p=>p.clone().add(V(0,-1.16,0)))
      far.grid([rows[j],row],0xc19573,TILE)
      far.grid([row,lower],shell,METAL)
      if(near){
        const top=row.map(p=>p.clone().add(V(0,1.084,0)))
        d.grid([row,top],j%4?0x1b5061:0x1c6572,GLASS)
        d.grid([lower,lower.map(q=>q.clone().add(V(0,-.091,0)))],0xffb966,TRIM)
      }
      if(detail&&j%3===1){
        for(let q=0;q<5;q++){
          const x=Math.round(q*n/5),p=row[x].clone().lerp(rows[j][x],.418)
          const tangent=row[(x+1)%n].clone().sub(row[(x+n-1)%n])
          w.flora.add('vine',p.x,p.y,p.z,Math.atan2(tangent.z,tangent.x),rng1(.83,1.37))
        }
      }
      if(j===N){
        floor(b,row,-t*r*.116,h,0,ivory,TILE)
        const p=P(-r*.11,h+.14,0)
        b.drum(p.x,p.y,p.z,r*.397,.24,0x23baca,POOL,20,r*.229,.436,a)
        for(let k=0;k<7;k++)plant(r*.45*cos(k*TAU/7)-r*.102,h+.15,r*.394*sin(k*TAU/7),rng1(.533,.736))
      }
    }
    solid(-r*.061,0,0,h+1.2,r+.96,r*.893)
  }else if(id===2){
    // A real slot runs through the pair, with two occupiable skybridges.
    const R=r*.285,Z=r*.556,wall=rng1.pick([0xe4f0ed,0xffc184,0xc3e1dd])
    for(const s of [-1,1]){
      const H=h*(s>0?1:.796)
      const uc=s*r*.611
      block(uc,0,0,H,R,Z,s>0?core:0x1b495c,1.395,0,wall,.186)
      for(const t of [-1,1]){
        box(b,uc+s*(R-.38),H*.513,t*Z*.86,1.82,H*1.026,Z*.275,wall)
        box(b,uc+s*(R+.546),H*.513,t*Z*.832,.13,H*1.026,.639,lamp,TRIM)
        box(d,uc,H*.511,t*(Z-.066),2,H*1.022,1.6,wall)
        if(near)for(let k=1;k<6;k++){
          const u=uc+R*s,v=(k/6-.5)*Z*1.87
          box(d,u,H*.496,v,1.39,H*.986,.44,steel)
        }
      }
      box(b,uc,H+1.04,0,R*1.61,2.05,Z*1.669,0x5d852e,LAWN)
      for(let i=-1;i<2;i++)plant(uc,H+2.06,i*Z*.521,.932,i===0?'rose':'jade')
      if(s>0)beacon(uc,H,0,H*.088)
    }
    for(const t of (h>140?[.319,.749]:[.711])){
      const y=h*t,z0=(t>.45?.21:-.24)*r
      block(0,z0,y-4.2,y+4.2,r*.393,r*.206,0x154d6d,3.65,0,wall)
      for(const s of [-1,1])box(d,0,y+4.35*s,z0,r*.82,1.051,r*.44,t>.41?cream:wall)
      if(near)hedge(0,y+4.876,z0,r/24)
    }
  }else if(id===3){
    // A folded prism, with a ridge that runs up into a light-catching knife edge.
    const levels=[0,.265,.579,.816,1],n=6
    const faces=range(6,i=>[0x235069,0x1f6980,0x69545b,0x375670,0x206c7b,0x755f54][i])
    const pts=levels.map(t=>range(n+1,k=>{
      const q=k*TAU/n+.28*t
      return P((.94-.399*t)*cos(q)*r+t*r*.176,h*t-h*.193*t**3*(.5-.5*cos(q)),(.88-.276*t)*sin(q)*r)
    }))
    for(let i=1;i<pts.length;i++)for(let j=0;j<n;j++){
      const p=pts[i-1],q=pts[i]
      const right=(i+j)%2
      const col=faces[(i+j)%6]
      b.face(p[j],p[j+1],q[j+1],q[j],col,FACADE,p[j].distanceTo(p[j+1])/3.37,p[j].distanceTo(q[j])/4.38,3.463)
      b.line(p[j],q[j],1.325,wall,METAL,5)
      b.beam(p[j],p[j+1],.828,1.47,steel,METAL)
      d.line(p[j+right],q[j+1-right],1.018,ivory,METAL,5)
      if(near&&right)d.line(p[j+right],q[j+1-right],1.168,lamp,TRIM,4)
    }
    floor(b,pts.at(-1),r*.176,h*.907,0,steel,METAL)
    for(let k=0;k<4;k++)w.walls.disc(x,z,base+h*k/4,base+h*(k+1)/4+1.4,r*(.97-.053*k))
  }else if(id===4){
    // Asymmetric open-air garden decks cantilevered from a solid central lift.
    const slabs=max(4,min(9,Math.round(h/26))),H=h/slabs
    const frame=rng1.pick([0xf3e2d4,0xe2ccaf,ivory,0xe8e5cd])
    block(0,0,0,h+4.74,r*.356,r*.328,0x49576a,2.41)
    for(let j=0;j<slabs;j++){
      const u=sin(j*PI*.673+.414)*r*.218,v=cos(j*PI*.625)*r*.24
      const R=r*(j%2?.651:.566),Z=r*(j%2?.529:.677)
      const y=j*H
      block(u,v,y+1.67,y+H-3.72,R,Z,j%3===2?0x3c604f:core,1.53,0,frame,.29)
      for(const f of [1.861,H-3.72])box(b,u,y+f,v,2*R+5.77,1.823,2*Z+5.23,frame)
      box(b,u,y+H-2.62,v,2*R+4.98,.59,2*Z+4.337,0x51853f,LAWN)
      if(detail)for(const s of [-1,1]){
        const t=j%2===0?1:-1,py=y+H-2.284
        const xu=u+s*(R+1.05)
        box(d,xu,y+H*.483,v+t*Z*.73,1.88,H-4.8,Z*.439,terra)
        if(near||s===1){
          for(const f of [-.6,0,.6]){
            if(j===slabs-1||s*u>.01)plant(xu+s*.16,py,v+Z*f,rng1(.548,.887),s>0?'jade':j%3?'green':'rose')
            hedge(u+R*f,py,v+Z*s+1.818*s,rng1(.72,1.13))
          }
          w.flora.add('vine',...P(u,py,v+s*(Z+2.747)),a,1.591)
        }
      }
    }
  }else if(id===5){
    // Communications platform with a legible open tripod and a pressurised ring.
    const yp=h*.676
    b.tower(x,z,[[base,.344*r],[base+h*.163,.174*r],[base+yp,.127*r]],wall,METAL,14)
    w.walls.disc(x,z,base,base+yp,.357*r)
    for(let j=0;j<4;j++){
      const f=j*PI*.5+a,R=r*.857
      const path=range(9,i=>{
        const t=i/8,rr=R*(1.-.982*sin(PI*t*.843)-t*.137)+3.5
        return P(cos(f)*rr,t*yp,sin(f)*rr)
      })
      b.tube(path,t=>r*(.152-.104*t),ivory,METAL,7)
      d.tube(path.map(u=>u.clone().add(V(1.1,0,-1.623))),.604,gold,TRIM,5)
      for(let l=0;l<8;l++){
        const p=path[l].clone().lerp(path[l+1],.5)
        w.walls.disc(p.x,p.z,path[l].y,path[l+1].y,5.17)
      }
    }
    const Y=base+yp,R=r*.956
    b.tower(x,z,[[Y-9,R*.438],[Y-2,R],[Y,R*1.027],[Y+9,R*.912],[Y+11,R*.741]],wall,METAL,28)
    b.drum(x,Y+4.367,z,R*1.034,7.54,core,GLASS,32)
    for(const y of [Y-.014,Y+8.1])b.ring(x,y,z,R*1.039,.55,lamp,TRIM,32,5)
    for(let j=0;j<18;j++)b.line(P(R*cos(j*TAU/18),yp,R*sin(j*TAU/18)),P(.75*R*cos(j*TAU/18),yp+10,.75*R*sin(j*TAU/18)),.846,wall,METAL,4)
    w.walls.disc(x,z,Y-10,Y+13,R+1.2)
    beacon(0,yp+8,0,h*.322,pearl)
  }else if(id===6){
    const R=r*1.068,H=min(43,h*.413),n=near?40:28
    const shell=ring(0,0,0,R*.887,R*.756,.746,n)
    const rim=ring(0,H,0,R,R*.888,.746,n)
    for(let i=0;i<=n;i++)rim[i].y+=sin(i*TAU/n*2)*H*.16
    towerWall(b,[shell,rim],core,3.431,[0,H/4.2])
    const bowl=ring(0,H*.855,0,R*.631,R*.457,.697,n)
    b.grid([rim,bowl],ivory,METAL)
    b.grid([ring(0,.42,0,R*.646,R*.379,.362,n),bowl],rng1.pick([0xf89541,0x3ea9b2,0xe2705b]),METAL)
    for(let j=0;j<n;j++){
      d.beam(shell[j],rim[j+1],1.616,1.7,wall,METAL)
      if(near)d.beam(shell[j+1],rim[j],.893,1.199,steel,METAL)
    }
    b.tube(rim,.693,gold,TRIM,5)
    box(b,0,.19,0,R*1.36,.34,R*.93,0x298554,LAWN)
    for(const s of [-1,1]){
      box(d,0,.39,s*R*.282,R*.996,.051,.26,white,MARK)
      box(d,R*.494*s,.39,0,.26,.051,R*.578,white,MARK)
    }
    box(d,0,.392,0,.25,.051,R*.565,white,MARK)
    d.ring(x,base+.409,z,R*.132,.14,white,MARK,16,4)
    for(let j=0;j<24;j++){
      const u=rim[Math.round(n*j/24)]
      w.walls.disc(u.x,u.z,base,u.y+1.45,6.51)
    }
  }else if(id===7){
    const n=near?24:16
    const shell=(t,i,extra=0)=>{
      const phi=TAU*i/n,k=sin(phi),u=cos(phi)
      const w=r*(.84-.64*t**2)
      return P((w+extra)*u-r*.411*t,h*t,(r*(.494+.231*sin(t*PI)-.308*t*t)+extra)*k)
    }
    const rows=range(12,j=>range(n+1,i=>shell(j/11,i)))
    towerWall(b,rows,0x16657c,3.21,range(12,j=>h/4.12*j/11))
    floor(b,rows.at(-1),-.411*r,h,0,pearl)
    for(const s of [-1,1]){
      const path=range(16,j=>shell(j/15,s*n*.25,1.99))
      d.tube(path,t=>3.18-t*2,milk,METAL,7)
      if(s===1)b.line(P(r*-.893,0,0),P(-r*.678,h*1.068,0),1.689,ivory,METAL,7)
      const q=range(13,j=>shell(j/12,0,.9))
      for(let k=1;k<12;k++){
        const t=k/12
        b.beam(P(-r*(.893-.216*t),h*t,0),shell(t,s*n*.28,1.99),1.259,1.447,ivory,METAL)
      }
      if(s===1)b.tube(q,1.721,pearl,METAL,7)
      if(near)b.tube(path.map(p=>p.clone().add(V(1.592,0,0))),.589,lamp,TRIM,5)
    }
    for(let j=0;j<5;j++)solid(-r*.14*j/5,0,j*h/5,(j+1)*h/5+1.3,r*(.92-.045*j),r*.735)
  }else{
    // Lower streets have painted residential masonry and deep sunshades.
    const H=min(h,105),floors=max(2,Math.round(H/7.54))
    const stone=rng1.pick([0xe79d75,0xf8d597,0xffecd8,0xbce3db,0xddd1e0])
    const R=r*.794,Z=r*.708
    block(0,0,0,H,R,Z,0x38515e,4.38,0,stone,.175)
    for(let j=1;j<=floors;j++){
      const y=j*H/floors
      box(j%2?b:d,0,y,0,2*R+2.866,1.11,2*Z+2.877,stone)
      for(const s of [-1,1]){
        box(d,s*R,y-H/(floors*2),0,2,H/floors,Z*.61,stone)
        if(detail&&j%2===0)hedge(-R*.3,y+.538,(Z+.418)*s,.926)
      }
    }
    for(const s of [-1,1])for(const t of [-1,1]){
      box(b,R*.881*s,H*.5,t*Z*.945,3.57,H+1,3.82,stone)
    }
    box(b,0,H+2,0,R*1.15,4.86,Z*1.16,wall)
    if(detail)for(let k=0;k<5;k++)plant((k-2)*R*.366,H+.64,-Z*.805,.785,k===0?'rose':'palm')
  }
}
