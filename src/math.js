import * as T from '../lib/three.module.js'
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
export const {sin,cos,atan2,sqrt,abs,hypot,max,min,PI,pow,floor,exp}=Math
export const TAU=2*PI, rad=PI/180
export const lerp=(a,b,t)=>a+(b-a)*t
export const clamp=(x,a,b)=>x<a?a:x>b?b:x
export const mix=(x,y,k,dt)=>x+(y-x)*(1-exp(-k*dt))
export const mod=(x,y)=>((x%y)+y)%y
export const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t))
export const angleDiff=(to,from)=>mod(to-from+PI,TAU)-PI
export const ease=(x,y,t)=>x+angleDiff(y,x)*t
export const heading=v=>atan2(v.x,-v.z)
export const forward=a=>V(sin(a),0,-cos(a)), right=a=>V(cos(a),0,sin(a))
export const polar=(x,y,z,r,a)=>V(x+cos(a)*r,y,z+sin(a)*r)
export const pts=a=>a.map(p=>Array.isArray(p)?V(...p):p)
export const UP=V(0,1,0)
export function rng(seed=1788) {
  let x=seed|0
  const rnd=(l=0,h=1)=>{
    x=(Math.imul(x,1664525)+1013904223)|0
    return l+(h-l)*((x>>>0)/4294967296)
  }
  rnd.pick=a=>a[Math.floor(rnd(0,a.length))]
  rnd.int=(l,h)=>Math.floor(rnd(l,h+1))
  rnd.maybe=p=>rnd()<p
  return rnd
}
export const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
export const arc=(x,y,z,r,a=0,b=TAU,n=64,rz=r)=>range(n+1,i=>V(x+r*cos(lerp(a,b,i/n)),y,z+rz*sin(lerp(a,b,i/n))))
export function curve(coords,steps,closed=false) {
  return new T.CatmullRomCurve3(pts(coords),closed).getPoints(steps)
}
export function vectorColor(rgb,k=1){
  return V(((rgb>>16)&255)/255*k,((rgb>>8)&255)/255*k,(rgb&255)/255*k)
}
