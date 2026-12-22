// Bounded GPU batches for the K-09's ion wakes, tracing rounds, focus coils and
// energy halos. Endpoints live in world space so an orbit changes perspective
// on a shot in flight. The normal scene depth test hides effects behind towers.
import * as T from '../lib/three.module.js'
import {V,cos,sin,TAU,smooth,clamp,rng,min,max,lerp,UP} from './math.js'
const lineV=`
  attribute vec4 aSize,bSize,tone,style;
  varying vec4 tint;
  varying vec3 shape;
  void main(){
    tint=tone;
    float u=position.x+.5;
    shape=vec3(position.x*2.,position.y*2.,style.x);
    vec3 a=(viewMatrix*vec4(aSize.xyz,1.)).xyz;
    vec3 b=(viewMatrix*vec4(bSize.xyz,1.)).xyz;
    vec3 p=mix(a,b,u);
    float w=mix(aSize.w,bSize.w,u);
    if(style.x>1.5){
      p.xy+=position.xy*2.*w;
    }else{
      vec2 a2=a.xy/max(.015,-a.z),b2=b.xy/max(.015,-b.z);
      vec2 v=b2-a2;
      vec2 r=v*inversesqrt(max(dot(v,v),.0000000001));
      p.xy+=vec2(-r.y,r.x)*w*position.y*2.+r*position.x*min(w*.32,length(b-a)*.20);
    }
    gl_Position=projectionMatrix*vec4(p,1.);
  }`
const lineF=`
  varying vec4 tint;
  varying vec3 shape;
  void main(){
    float d=abs(shape.y),fall=1.;
    float k=shape.z;
    if(k>1.5)d=length(shape.xy);
    if(k>.5&&k<1.5) fall=1.-smoothstep(.58,1.,abs(shape.x));
    float dimmer=pow(max(0.,1.-d),2.);
    float stripe=exp(-d*d*17.);
    float core=exp(-d*d*87.);
    vec3 hue=tint.rgb*(dimmer*.49+stripe*.311)+vec3(.703,.89,1.)*core*.77;
    if(k>1.5){
      hue=tint.rgb*(.34*dimmer+stripe*.53)+vec3(.57,.878,1.)*core;
      if(k>2.5)hue+=tint.rgb*.262*exp(-1123.*shape.y*shape.y)*pow(max(0.,1.-abs(shape.x)),2.);
    }
    gl_FragColor=vec4(hue,tint.a*fall);
  }`
export const cyan=[.042,1.613,2.81],indigo=[.152,.376,2.34],gold=[3.07,.966,.061],
  violet=[1.09,.464,2.87],aqua=[.14,2.51,1.77],red=[2.47,.188,.034]
const unitZ=V(0,0,1)
const mono=V()
function facing(axis){
  const u=V().crossVectors(axis,Math.abs(axis.y)>.92?unitZ:UP).normalize()
  return [u,V().crossVectors(axis,u).normalize()]
}
function lines(scene){
  const geo=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1)
  geo.setAttribute('position',q.attributes.position)
  geo.setIndex(q.index)
  const count=1650
  const add=k=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(4*count),4).setUsage(T.DynamicDrawUsage)
    geo.setAttribute(k,attr)
    return attr
  }
  const a=add('aSize'),b=add('bSize'),t=add('tone'),f=add('style')
  const mat=new T.ShaderMaterial({vertexShader:lineV,fragmentShader:lineF,transparent:true,
    blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false,forceSinglePass:true})
  const mesh=new T.Mesh(geo,mat)
  mesh.name='白隼 · 能量轨迹'
  mesh.layers.set(4);mesh.layers.enable(5)
  mesh.frustumCulled=false
  mesh.renderOrder=47
  mesh.visible=false
  scene.add(mesh)
  let index=0
  const line=(p,end,w,w1,color,opacity=1,mode=0)=>{
    if(index>=count||opacity<.002||w+w1<=.0001)return
    a.setXYZW(index,p.x,p.y,p.z,w)
    b.setXYZW(index,end.x,end.y,end.z,w1)
    t.setXYZW(index,...color,opacity)
    f.setXYZW(index++,mode,0,0,0)
  }
  const put=(p,w,color,opacity=.86,flare=2)=>line(p,p,w,w,color,opacity,flare)
  const ring=(center,n,r,w,c,alpha,segments=36,arc=TAU,start=0)=>{
    if(r<.001||w<.0001||alpha<.001)return
    const [u,v]=facing(n)
    let last
    for(let j=0;j<=segments;j++){
      const k=start+j/segments*arc
      const point=center.clone().addScaledVector(u,r*cos(k)).addScaledVector(v,r*sin(k))
      if(j)line(last,point,w,w,c,alpha)
      last=point
    }
  }
  function close(){
    geo.instanceCount=index
    mesh.visible=index>0
    if(index)for(const attr of [a,b,t,f]){
      attr.clearUpdateRanges()
      attr.addUpdateRange(0,index*4)
      attr.needsUpdate=true
    }
    index=0
  }
  return {mesh,line,put,ring,close,clear(){index=0;close()}}
}
function shield(scene){
  const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{opacity:{value:0},age:{value:0},rebound:{value:0}},
    vertexShader:`varying vec3 q,n,v;
      void main(){q=position;n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(q,1.);v=-p.xyz;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`
      varying vec3 q,n,v;
      uniform float opacity,age,rebound;
      float cell(vec2 p){
        vec2 w=vec2(1.,1.73205);
        vec2 a=mod(p,w)-.5*w,b=mod(p-.5*w,w)-.5*w;
        vec2 u=abs(dot(a,a)<dot(b,b)?a:b);
        return max(u.x,dot(u,vec2(.5,.866025)));
      }
      void main(){
        float a=clamp(1.-abs(dot(normalize(n),normalize(v))),0.,1.);
        float f=pow(a,2.79);
        vec2 p=vec2(atan(q.z,q.x)*5.729578,asin(clamp(q.y,-1.,1.))*5.7);
        float h=cell(p);
        float lip=smoothstep(.433,.492,h);
        float wave=pow(.5+.5*cos(q.y*9.+age*5.08),8.);
        vec3 hue=mix(vec3(.031,1.86,2.212),vec3(.73,.25,1.764),.5+.5*q.y);
        float intensity=.014+.67*f+lip*(.101+.27*a)+wave*(.064+.27*lip);
        gl_FragColor=vec4(hue+rebound*vec3(1.213,.477,.197),intensity*opacity);
      }`})
  const dome=new T.Mesh(new T.SphereGeometry(1,72,40),mat)
  dome.name='白隼 · 相位护壁'
  dome.layers.set(4);dome.visible=false;dome.renderOrder=39
  scene.add(dome)
  return dome
}
export class SuitFX{
  constructor(w){
    this.atlas=lines(w.scene)
    this.dome=shield(w.scene)
    this.shadow=contactShadow(w.scene)
    this.random=rng(901109)
    this.puffs=[]
    this.rings=[]
    this.tracks=new Map()
    this.time=0
  }
  clear(){
    this.atlas.clear();this.dome.visible=this.shadow.visible=false
    this.tracks.clear()
    this.puffs.length=this.rings.length=0
  }
  halo(o,axis,size,tone=cyan,maxAge=.377,stroke=.072){
    if(this.rings.length>14)this.rings.shift()
    this.rings.push({o:o.clone(),axis:axis.clone(),size,tone,maxAge,stroke,t:0})
  }
  flash(o,scale,c=cyan,n=14,d=.306){
    const rand=this.random
    this.puffs.push({p:o.clone(),sa:scale*1.96,maxAge:d*.74,t:0,c,light:true})
    for(let i=0;i<n;i++){
      if(this.puffs.length>336)this.puffs.shift()
      const v=V(rand(-1,1),rand(-.78,1.23),rand(-1,1)).normalize().multiplyScalar(scale*rand(1.1,2.77))
      this.puffs.push({p:o.clone(),delta:v,sa:scale*rand(.023,.063),maxAge:d*rand(.5,1.51),t:0,c})
    }
  }
  follow(k,o,lifetime,width,color,alpha=1){
    let path=this.tracks.get(k)
    if(!path){path={samples:[],width,color,alpha,lifetime};this.tracks.set(k,path)}
    const a=path.samples
    if(a.length&&(a.at(-1).t===this.time||a.at(-1).p.distanceToSquared(o)>.01&&this.time-a.at(-1).t<.009))a.pop()
    if(a.length&&a.at(-1).p.distanceToSquared(o)>25000)a.length=0
    if(a.length>=32)a.shift()
    a.push({p:o.clone(),t:this.time})
    path.alpha=alpha
    path.width=width
  }
  render(s,dt){
    const {line,ring,put,close}=this.atlas,p=s.p,w=p.suit,c=p.r.camera
    const t=this.time+=dt,pos=p.p,first=p.view===2
    const power=s.beamPower||0,rush=s.rush||0
    this.shadow.visible=!first&&!p.landscape&&s.ground>.002
    if(this.shadow.visible){
      this.shadow.position.set(pos.x,4.319,pos.z)
      this.shadow.rotation.set(-Math.PI*.5,-p.yaw,0,'YXZ')
      this.shadow.material.uniforms.strength.value=s.ground
    }
    if(first&&!p.landscape){
      for(const [i,h] of w.hands.entries()){
        const hand=h.origin.getWorldPosition(V()),a=s.hands[i]
        const glow=Math.max(a.amount*.46+a.kick*.531,power*.55,s.guarding*.59)
        if(glow>.012)put(hand,.122,cyan,glow,3)
      }
    }else if(!p.landscape){
      for(const [i,h] of w.limbs.entries()){
        const k=h.s
        const foot=h.bootJet.getWorldPosition(V()),pack=h.packJet.getWorldPosition(V()),hand=h.palm.getWorldPosition(V())
        const hot=(1-s.ground)*(.84+.136*cos(51*t+4*k))
        put(foot,.281+.123*rush,cyan,hot,3)
        put(pack,.25+.118*rush,cyan,hot,3)
        if(h.palmJet.visible)put(hand,.124,cyan,hot*.791,2)
        if(k>0&&s.strike>.15&&p.speed>1){
          const axis=p.motion.clone().normalize()
          put(hand,.327,aqua,s.strike,3)
          for(let j=0;j<3;j++)ring(hand.clone().addScaledVector(axis,.021-.099*j),axis,
            .183+.069*j,.021,cyan,.94*s.strike,24,TAU*.805,t*5.1+2.1*j)
        }
        if(s.hands[i].amount>.3){
          put(hand,.229,cyan,.45*s.hands[i].amount+.832*s.hands[i].kick,3)
          if(s.hands[i].kick>.13)ring(hand,s.hands[i].dir,.144-.081*s.hands[i].kick,.025,cyan,s.hands[i].kick,18)
        }
        if(p.speed>36){
          const a=clamp((p.speed-36)/56,0,1)
          this.follow('b'+k,foot,.206,.084,cyan,.49*a)
          this.follow('p'+k,pack,.118,.06,indigo,.46*a)
          this.follow('w'+k,h.wtip.getWorldPosition(V()),.363,.054,aqua,.583*a)
        }
        if(s.launching>.22)put(h.rail.getWorldPosition(V()),.156,gold,.8*s.launching,3)
      }
      if(s.intro>1.17){
        const k=clamp((2.76-s.intro)/1.59,0,1)
        const scan=pos.clone().addScaledVector(UP,k*2.466-1.39)
        for(let i=0;i<3;i++)ring(scan,UP,.446+.245*k,.012,cyan,.58*sin(k*3.142),18,1.68,i*TAU/3+t*3.76)
      }
    }
    this.dome.visible=s.guarding>.008&&!first&&!p.landscape
    if(this.dome.visible){
      this.dome.position.copy(pos)
      this.dome.scale.setScalar(1.31+.19*s.guarding+.022*cos(4*t)+s.strike*.22)
      const u=this.dome.material.uniforms
      u.opacity.value=s.guarding;u.age.value=t;u.rebound.value=s.bounce
      ring(pos,UP,1.503,.044,aqua,.59*s.guarding,56,4.81,3.63*t)
      ring(pos,V(.206,.946,-.175).normalize(),1.52,.036,cyan,.46*s.guarding,48,3.46,-3.84*t)
    }
    if(power>.02&&s.beam){
      const from=w.heart.getWorldPosition(V()),end=s.beam.end,dir=end.clone().sub(from).normalize()
      const d=from.distanceTo(end)
      const focus=first?c.localToWorld(V(0,-.528,-1.44)):from.clone().addScaledVector(dir,.58)
      const aperture=first?.452:1
      const aim=end.clone().sub(focus).normalize(),hot=s.beam.firing
      const k=hot?1:power
      if(!first){
        put(from,.483*k,cyan,k,3)
        line(from,focus,.147*k,.309*k,cyan,1)
        for(const limb of w.limbs)line(limb.palm.getWorldPosition(V()),focus,.028*k,.053*k,cyan,k*.43)
      }
      put(focus,.57*k*aperture,cyan,1.05,3)
      for(let i=0;i<3;i++)ring(focus.clone().addScaledVector(aim,.249*i),aim,
        (.26+.079*i)*(.47+.55*k)*aperture,(.011+.039*k)*aperture,i===1?aqua:cyan,.861*k,28,TAU*(.72+.071*i),TAU*i*.33+t*(i===1?-5:5))
      if(hot){
        const endSize=clamp(.0331*d,.43,13),alpha=(.91+.076*sin(t*44))*k
        line(focus,end,.456*aperture,endSize,indigo,alpha)
        line(focus,end,.196*aperture,endSize*.616,cyan,1.32*alpha)
        line(focus,end,.089*aperture,endSize*.126,cyan,1.65*alpha)
        const [u,v]=facing(aim)
        for(const side of [-1,1]){
          let last=focus
          for(let j=1;j<=34;j++){
            const f=j/34,dist=d*f*f
            const a=f*29-.9*t*23
            const radius=(.117*aperture+endSize*f*f*.16)*side
            const q=focus.clone().lerp(end,f*f).addScaledVector(u,radius*cos(a)).addScaledVector(v,radius*sin(a))
            line(last,q,radius*side*.366,radius*side*.419,cyan,.687*alpha)
            last=q
          }
        }
        if(s.beam.contact)put(end,endSize*2.23,cyan,.83,3)
      }
    }
    for(const shot of s.s.active){
      if(!shot.suit)continue
      const at=shot.mesh.position,dist=at.distanceTo(pos)
      if(shot.suit==='palm'){
        const scale=clamp(.112+dist*.009,.106,2.28)
        // A fading plasma filament gives each alternating hand a readable
        // path while the bolt itself travels to the collision point.
        const trail=1-smooth((shot.age-.08)/.143)
        if(trail>0){
          const a=shot.start.clone().lerp(at,.082*Math.pow(1-trail,3))
          line(a,at,first?.038:.092,.915*scale,indigo,trail*.99)
          line(a,at,first?.021:.047,.508*scale,cyan,trail*1.18)
        }
        put(at,scale*2.372,cyan,.986,3)
        const tail=at.clone().addScaledVector(shot.vector,-min(dist*.622,17.8))
        line(tail,at,scale*.13,scale*1.28,cyan,1.334)
        line(tail,at,scale*.091,scale*.463,aqua,1.2)
      }else{
        put(at,.143+min(2.1,dist*.0126),gold,1.26,3)
        this.follow(shot,at,.383,.029+min(1.23,dist*.0045),gold,.98)
      }
    }
    for(const [k,q] of this.tracks){
      const a=q.samples
      while(a.length&&t-a[0].t>q.lifetime)a.shift()
      if(!a.length){this.tracks.delete(k);continue}
      for(let i=1;i<a.length;i++){
        const f=clamp(1.-(t-a[i].t)/q.lifetime,0,1)
        const thickness=q.width*(.5+.5*f)
        line(a[i-1].p,a[i].p,thickness*.874,thickness,q.color,f*q.alpha)
      }
    }
    for(let i=this.rings.length-1;i>=0;i--){
      const r=this.rings[i]
      const k=(r.t+=dt)/r.maxAge
      if(k>=1){this.rings.splice(i,1);continue}
      ring(r.o,r.axis,r.size*(.139+.861*k*(2-k)),r.size*r.stroke*(1-.57*k),r.tone,1-k,45)
    }
    for(let i=this.puffs.length-1;i>=0;i--){
      const q=this.puffs[i],a=(q.t+=dt)/q.maxAge
      if(a>=1){this.puffs.splice(i,1);continue}
      if(q.light)put(q.p,q.sa*(.718+a),q.c,1.48*(1-a),3)
      else{
        const head=q.p.clone().addScaledVector(q.delta,a*(2-a))
        const tail=mono.copy(head).addScaledVector(q.delta,-.342*(1-a))
        line(tail,head,q.sa*.377,q.sa,q.c,1-a,1)
      }
    }
    s.arena?.draw?.(this.atlas)
    close()
  }
}
function contactShadow(scene){
  const m=new T.Mesh(new T.PlaneGeometry(2.71,2.13),new T.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:{strength:{value:0}},
    vertexShader:`varying vec2 v;
      void main(){
        v=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`varying vec2 v;
      uniform float strength;
      void main(){
        vec2 foot=vec2(abs(v.x)-.19,(v.y-.043)*.67);
        float contact=.22*exp(-5.04*dot(v,v))+.43*exp(-56.*dot(foot,foot));
        gl_FragColor=vec4(.002,.006,.018,contact*strength);
      }`}))
  m.name='白隼 · 接地阴影'
  m.visible=false
  m.layers.set(4)
  scene.add(m)
  return m
}
