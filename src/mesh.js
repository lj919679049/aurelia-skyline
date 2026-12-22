// A small procedural modeller. Each batch retains indexed, smooth parametric
// surfaces alongside flat faces. Distances are metres, up is Y, noses point -Z.
import * as T from '../lib/three.module.js'
import {V,TAU,PI,UP,sin,cos,hypot,range,abs,pow,max,min,arc,curve,lerp} from './math.js'
export const SURFACE={
  STONE:0,ALLOY:1,GLAZE:2,FACADE:3,ASPHALT:4,TURF:5,BEACON:6,STRIP:7,
  LEAF:8,TRACK:9,PAVING:10,ROOF:11,WINDOW:12,LED:13,CASCADE:14,SKIN:15,
  CANOPY:16,ROCK:17,DISPLAY:18,MARK:19,PLUME:20,POOL:21
}
export const MATTE=0,METAL=1,GLASS=2,FACADE=3,ROAD=4,LAWN=5,LIGHT=6,TRIM=7,
  LEAF=8,TRACK=9,TILE=10,ROOF=11,WINDOW=12,LED=13,CASCADE=14,SKIN=15,
  CANOPY=16,ROCK=17,DISPLAY=18,MARK=19,PLUME=20,POOL=21
export const milk=0xf3f1e9,pearl=0xe8f1f3, white=0xfafafa, jet=0x182536,night=0x0e1c2d,
  steel=0x8295a5,shadow=0x495a70,gold=0xf6be6a,brass=0xd29b54, ice=0x75f9ff,orange=0xf34016,
  azure=0x146aa0,mint=0x3ad5ca,smoke=0x20415b, carbon=0x192234
const sgnPow=(x,p)=>p===1?x:Math.sign(x)*pow(abs(x),p)
export function round(a,p=1){return [sgnPow(cos(a),p),sgnPow(sin(a),p)]}
const N=V(),A=V(),B=V(),C=V(),D=V(),unitZ=V(0,0,1)
function lengthen(old){
  const n=new old.constructor(old.length*2)
  n.set(old)
  return n
}
export class Batch {
  constructor(name='') {
    this.name=name
    this.f=new Float32Array(10*512)
    this.c=new Uint8Array(4*512)
    this.t=new Uint32Array(512*6)
    this.n=0
    this.i=0
    this.transform=null
  }
  push(p,n,c,k=0,u=0,v=0,o=0){
    if(this.n*4===this.c.length){this.f=lengthen(this.f);this.c=lengthen(this.c)}
    const j=this.n++,l=j*10,f=this.f,r=this.c,b=j*4
    if(this.transform){
      p=C.copy(p).applyMatrix4(this.transform)
      n=D.copy(n).transformDirection(this.transform)
    }
    f[l]=p.x;f[l+1]=p.y;f[l+2]=p.z
    f[l+3]=n.x;f[l+4]=n.y;f[l+5]=n.z
    f[l+6]=u;f[l+7]=v;f[l+8]=k;f[l+9]=o
    r[b]=c>>16;r[b+1]=c>>8;r[b+2]=c;r[b+3]=255
    return j
  }
  quad(a,b,c,d){
    if(this.i+6>this.t.length)this.t=lengthen(this.t)
    const i=this.i,t=this.t
    t[i]=a;t[i+1]=b;t[i+2]=d;t[i+3]=b;t[i+4]=c;t[i+5]=d
    this.i+=6
  }
  face(a,b,c,d,col,k=0,w=1,h=1,o=0,u0=0,v0=0){
    const n=N.crossVectors(A.subVectors(b,a),B.subVectors(d,a)).normalize()
    const j=this.push(a,n,col,k,u0,v0,o)
    this.push(b,n,col,k,u0+w,v0,o)
    this.push(c,n,col,k,u0+w,v0+h,o)
    this.push(d,n,col,k,u0,v0+h,o)
    this.quad(j,j+1,j+2,j+3)
  }
  tri(a,b,c,col,k=0,o=0){
    const n=N.crossVectors(A.subVectors(b,a),B.subVectors(c,a)).normalize()
    const j=this.push(a,n,col,k,0,0,o)
    this.push(b,n,col,k,1,0,o)
    this.push(c,n,col,k,.5,1,o)
    if(this.i+3>this.t.length)this.t=lengthen(this.t)
    this.t[this.i++]=j;this.t[this.i++]=j+1;this.t[this.i++]=j+2
  }
  // Grid around a circumference, or an open sheet. U can be actual length.
  grid(rows,color,k=0,w=1,h=1,o=0,closed=true,vs=null,us=null){
    const H=rows.length-1,W=rows[0].length-1
    for(let j=0;j<=H;j++){
      const row=rows[j],r0=rows[max(0,j-1)],r1=rows[min(H,j+1)]
      const v=vs?vs[j]:h*j/H
      for(let i=0;i<=W;i++){
        const n=N.crossVectors(A.subVectors(row[i<W?i+1:closed?1:W],row[i?i-1:closed?W-1:0]),B.subVectors(r1[i],r0[i]))
        if(n.lengthSq()<.0000000001)n.copy(UP)
        else n.normalize()
        const l=this.push(row[i],n,typeof color==='function'?color(i,j):color,k,us?us[i]:w*i/W,v,o)
        if(i&&j)this.quad(l-W-2,l-W-1,l,l-1)
      }
    }
  }
  shadeRows(rows,col,k=0,o=0){
    for(let j=1;j<rows.length;j++){
      const a=rows[j-1],b=rows[j]
      for(let i=1;i<a.length;i++)this.face(a[i-1],a[i],b[i],b[i-1],col,k,1,1,o)
    }
  }
  cap(points,center,col,k=0,o=0){
    const n=N.crossVectors(A.subVectors(points[0],center),B.subVectors(points[1],center)).normalize()
    const j=this.push(center,n,col,k,center.x,center.z,o)
    points.forEach((p,i)=>{
      const b=this.push(p,n,col,k,p.x,p.z,o)
      if(!i)return
      if(this.i+3>this.t.length)this.t=lengthen(this.t)
      this.t[this.i++]=j;this.t[this.i++]=b-1;this.t[this.i++]=b
    })
  }
  box(x,y,z,sx,sy,sz,col,k=0,angle=0,o=0){
    const ca=cos(angle),sa=sin(angle)
    const u=V(ca*sx*.5,0,sa*sx*.5),v=V(0,sy*.5,0),w=V(-sa*sz*.5,0,ca*sz*.5)
    this.block(V(x,y,z),u,v,w,col,k,o)
  }
  block(p,u,v,w,col,k=0,o=0){
    const abc=(a,b,c)=>p.clone().addScaledVector(u,a).addScaledVector(v,b).addScaledVector(w,c)
    const a=abc(-1,-1,-1),b=abc(1,-1,-1),c=abc(1,-1,1),d=abc(-1,-1,1)
    const e=abc(-1,1,-1),f=abc(1,1,-1),g=abc(1,1,1),h=abc(-1,1,1)
    const x=u.length()*2,y=v.length()*2,z=w.length()*2
    this.face(e,h,g,f,col,k,z,x,o)
    this.face(a,b,c,d,col,k,x,z,o)
    this.face(d,c,g,h,col,k,x,y,o)
    this.face(b,a,e,f,col,k,x,y,o)
    this.face(a,d,h,e,col,k,z,y,o)
    this.face(c,b,f,g,col,k,z,y,o)
  }
  beam(a,b,w,d,c,k=0,o=0,up=UP){
    const v=b.clone().sub(a).multiplyScalar(.5)
    if(v.lengthSq()<.00000001)return
    const u=V().crossVectors(v,up)
    if(u.lengthSq()<.000001)u.crossVectors(v,unitZ)
    u.setLength(w*.5)
    const l=V().crossVectors(u,v).setLength(d*.5)
    this.block(a.clone().add(v),u,v,l,c,k,o)
  }
  // Extruded smooth tube with a parallel-transport frame.
  tube(path,r,col,k=0,sides=6,o=0,ry=1){
    let side
    const rows=path.map((p,i)=>{
      const tangent=path[min(path.length-1,i+1)].clone().sub(path[max(0,i-1)]).normalize()
      if(!side)side=V().crossVectors(tangent,abs(tangent.y)>.93?unitZ:UP)
      const top=V().crossVectors(side,tangent).normalize()
      side=V().crossVectors(tangent,top).normalize()
      const rad=Array.isArray(r)?r[i]:typeof r==='function'?r(i/(path.length-1)):r
      return range(sides+1,j=>{
        const a=TAU*j/sides
        return p.clone().addScaledVector(side,cos(a)*rad).addScaledVector(top,sin(a)*rad*ry)
      })
    })
    this.grid(rows,col,k,1,1,o)
  }
  line(a,b,r,col,k=0,sides=6,o=0){this.tube([a,b],r,col,k,sides,o)}
  ring(x,y,z,r,t,col,k=0,n=64,sides=6,rz=r,start=0,end=TAU,o=0){
    this.tube(arc(x,y,z,r,start,end,n,rz),t,col,k,sides,o)
  }
  lathe(x,z,profile,col,k=0,n=32,o=0,angle0=0,angle1=TAU){
    const rows=profile.map(([y,r,rz=r])=>arc(x,y,z,r,angle0,angle1,n,rz))
    this.grid(rows,col,k,1,1,o)
  }
  // Each station is [y,rx,rz,dx,dz,angle,tiltX,tiltZ].
  tower(x,z,stations,col,k=0,n=32,power=1,o=0,caps=true,uv=null) {
    const rows=stations.map(([y,rx,rz=rx,dx=0,dz=0,a=0,tx=0,tz=0])=>range(n+1,i=>{
      const [c,s]=round(i*TAU/n,power)
      return V(x+dx+cos(a)*rx*c-sin(a)*rz*s,y+tx*c+tz*s,z+dz+sin(a)*rx*c+cos(a)*rz*s)
    }))
    const top=stations.at(-1),bottom=stations[0]
    this.grid(rows,col,k,1,1,o,true,uv?.v,uv?.u)
    if(caps)for(const [ring,s] of [[rows.at(-1),top],[rows[0],bottom]]){
      this.cap(ring,V(x+(s[3]||0),s[0],z+(s[4]||0)),col,k===FACADE?ROOF:k,o)
    }
    return rows
  }
  drum(x,y,z,r,h,col,k=0,n=24,rz=r,power=1,a=0,o=0){
    this.tower(x,z,[[y-h*.5,r,rz,0,0,a],[y+h*.5,r,rz,0,0,a]],col,k,n,power,o)
  }
  // Superelliptic sections [z, halfWidth, halfHeight, y, x, roll].
  hull(rows,col,k=0,n=24,p=1,o=0,caps=true){
    const pts=rows.map(([z,w,h,y=0,x=0,a=0])=>range(n+1,i=>{
      const [u,v]=round(i*TAU/n,p)
      return V(x+u*w*cos(a)-v*h*sin(a),y+v*h*cos(a)+u*w*sin(a),z)
    }))
    this.grid(pts,col,k,1,1,o)
    if(caps)for(const j of [0,rows.length-1]){
      let [z,w,h,y=0,x=0]=rows[j]
      this.cap(pts[j],V(x,y,z),col,k,o)
    }
    return pts
  }
  ell(x,y,z,rx,ry,rz,col,k=0,n=12,m=7,o=0){
    const rows=range(m+1,i=>{
      const a=PI*(i/m-.5)
      return arc(x,y+ry*sin(a),z,rx*max(.0001,cos(a)),0,TAU,n,rz*max(.0001,cos(a)))
    })
    this.grid(rows,col,k,1,1,o)
  }
  geometry(){
    const g=new T.BufferGeometry()
    const f=new T.InterleavedBuffer(this.f.slice(0,this.n*10),10)
    g.setAttribute('position',new T.InterleavedBufferAttribute(f,3,0))
    g.setAttribute('normal',new T.InterleavedBufferAttribute(f,3,3))
    g.setAttribute('pigment',new T.BufferAttribute(this.c.slice(0,this.n*4),4,true))
    g.setAttribute('spec',new T.InterleavedBufferAttribute(f,4,6))
    const t=this.n>=65535?this.t.slice(0,this.i):new Uint16Array(this.t.subarray(0,this.i))
    g.setIndex(new T.BufferAttribute(t,1))
    g.computeBoundingSphere()
    return g
  }
  bake(parent,material,layer=0){
    if(!this.n)return
    const mesh=new T.Mesh(this.geometry(),material)
    mesh.name=this.name
    if(this.ranges)for(const part of this.ranges)part.mesh=mesh
    mesh.layers.set(layer)
    if(parent)parent.add(mesh)
    return mesh
  }
}
export function instances(parent,geometry,material,transforms,name,layer=0) {
  if(!transforms.length)return
  const mesh=new T.InstancedMesh(geometry,material,transforms.length)
  for(let i=0;i<transforms.length;i++)mesh.setMatrixAt(i,transforms[i])
  mesh.name=name
  mesh.layers.set(layer)
  parent.add(mesh)
  return mesh
}
export function place(x,y,z,a=0,s=1,sy=s,sz=s){
  const m=new T.Matrix4().makeRotationY(-a)
  m.scale(V(s,sy,sz))
  m.setPosition(x,y,z)
  return m
}
