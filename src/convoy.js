// Arcade escort trial attached to the live high-altitude liner. The protection
// field is an ellipsoid in hull coordinates. The expanding impulse is a
// separate sphere and contact is tested in metres in world space.
import * as T from '../lib/three.module.js'
import {V,PI,sin,cos,forward,right,clamp,max,min,smooth,lerp} from './math.js'
import {lanes,hullPosition} from './fleet.js'
const shellVert=`
  varying vec3 local,normalEye,toEye;
  void main(){
    local=position;
    vec4 p=modelViewMatrix*vec4(position,1.);
    toEye=-p.xyz;
    normalEye=normalMatrix*normal;
    gl_Position=projectionMatrix*p;
  }
`
const shellFrag=`
  varying vec3 local,normalEye,toEye;
  uniform float pass,clock,alpha,warning;
  float cell(vec2 p){
    vec2 r=vec2(1.,1.732051);
    vec2 a=mod(p,r)-r*.5,b=mod(p+r*.5,r)-r*.5;
    vec2 q=abs(dot(a,a)<dot(b,b)?a:b);
    return max(dot(q,vec2(.5,.8660254)),q.x);
  }
  void main(){
    float angle=abs(dot(normalize(normalEye),normalize(toEye)));
    float rim=pow(max(0.,1.-angle),2.25);
    float edge=pow(max(0.,1.-angle),7.);
    vec2 q=vec2(atan(local.x,local.z)*5.73,asin(clamp(local.y,-1.,1.))*8.);
    float face=smoothstep(.445,.498,cell(q));
    float gleam=pow(.5+.5*cos(local.z*5.3-clock*3.57),10.);
    vec3 tint=mix(vec3(.097,1.142,1.797),vec3(2.302,.181,.044),warning);
    float field=rim*.79+(.046+.119*gleam)*face+.023+edge*.338;
    if(pass>.5){
      tint=vec3(.33,1.771,2.016);
      field=.045+.61*rim+.79*edge+.056*face;
    }
    gl_FragColor=vec4(tint*mix(.87,1.53,edge),alpha*min(field,1.));
  }
`
function field(pulse){
  const material=new T.ShaderMaterial({vertexShader:shellVert,fragmentShader:shellFrag,
    uniforms:{pass:{value:pulse?1:0},clock:{value:0},warning:{value:0},alpha:{value:0}},
    transparent:true,depthWrite:false,blending:T.AdditiveBlending})
  const m=new T.Mesh(new T.SphereGeometry(1,64,32),material)
  m.layers.set(4)
  m.renderOrder=pulse?36:35
  m.name=pulse?'防御脉冲':'巡空七号 · 护盾'
  return m
}
const formations=[
  // Lateral approach, vertical approach, seconds to collision, armour.
  [[-1,.38,5.42],[.89,.09,6.64]],
  [[.44,.84,4.62],[-1,-.19,5.72],[.92,-.29,6.11]],
  [[.97,.12,4.36],[-.17,1,5.03,2],[-.89,-.18,6.05]],
  [[-.93,.04,4.19],[.91,.03,4.84],[-.38,.903,5.03],[.32,-.477,5.44]],
  [[.31,.78,3.82,2],[-.94,.27,4.42],[.96,-.21,5.03],[-.37,-.46,5.35,2]]
]
export class Convoy{
  constructor(a){
    this.a=a
    this.p=a.p
    this.s=a.s
    this.hull=a.w.life.fleet.vessels[6].m
    this.center=V()
    this.shield=100
    this.kills=this.pulses=this.cool=this.hit=this.light=this.charge=0
    this.readyTime=7.8
    this.shell=a.geometry.convoyField??=field(false)
    this.pulse=a.geometry.convoyPulse??=field(true)
    this.shell.visible=true
    this.pulse.visible=false
    a.w.scene.add(this.shell,this.pulse)
    this.startWave()
  }
  startWave(){
    const a=this.a
    a.release()
    a.wave++
    this.start=a.elapsed
    this.lost=0
    a.nextWave=0
    for(const [i,[x,y,deadline,hp=1]] of formations[a.wave-1].entries()){
      const m=a.make('drone',this.center,hp>1?1.96:1.34)
      a.drones.push({i,alive:true,mesh:m,x,y,deadline,hp,eta:deadline})
    }
    if(a.wave>1)a.signal(a.wave===5?'最后一波   重型机来袭':'第 '+a.wave+' 波   守住飞艇',true,1.03)
    this.update(0)
  }
  dispose(){
    this.a.w.scene.remove(this.shell,this.pulse)
  }
  activate(){
    const a=this.a
    if(a.results||this.cool>.001||a.standby)return false
    this.cool=this.readyTime
    this.charge=.784
    this.pulses++
    this.light=1.041
    this.s.audio?.chime([1397,932,698])
    this.s.audio?.burstSound({high:3967,low:167,duration:.883,rise:.089,level:.745,band:1.357})
    return true
  }
  down(d,blast=false){
    if(!d.alive||this.a.results)return false
    if(!blast&&--d.hp>0){
      this.s.feedback={action:'破甲',name:'再命中一次',time:.865}
      return true
    }
    d.mesh.visible=d.alive=false
    this.kills++
    this.a.points=this.kills*25
    this.s.feedback={action:blast?'脉冲拦截':'击落',name:'来袭机   +25',time:.892}
    if(blast)this.s.effects.burst(d.mesh.position,.56)
    this.checkWave()
    return true
  }
  breach(d){
    const a=this.a
    this.shield=max(0,this.shield-20)
    this.hit=.93
    this.lost++
    d.alive=d.mesh.visible=false
    const point=d.mesh.position
    this.s.effects.burst(point,.493)
    if(this.s.audio?.enabled){
      const {distance,pan}=this.s.relative(point)
      this.s.audio.boom(distance,pan,'drone')
    }
    a.signal('护盾受损   −20%',false,1.04)
    this.checkWave()
  }
  checkWave(){
    const a=this.a
    if(this.shield<=0){
      a.points=0
      a.finish()
    }else if(a.drones.every(d=>!d.alive)){
      a.chips.push(this.lost?0:1)
      a.count++
      if(a.count>=a.job.total){
        a.points+=this.shield
        a.finish()
      }else a.nextWave=1.834
    }
  }
  update(dt){
    const a=this.a,p=this.p
    this.cool=max(0,this.cool-dt)
    this.hit=max(0,this.hit-dt*1.62)
    this.light=max(0,this.light-dt)
    this.charge=max(0,this.charge-dt)
    this.center.copy(hullPosition(lanes[6],p.clock))
    const shell=this.shell,u=shell.material.uniforms
    shell.position.copy(this.center)
    shell.quaternion.copy(this.hull.quaternion)
    shell.scale.set(32,34,75)
    shell.visible=this.shield>0||this.hit>0
    u.alpha.value=.42+.37*this.light+.46*this.hit
    u.warning.value=max(this.hit,this.shield<=20?.41+.174*sin(p.clock*6.29):0)
    u.clock.value=p.clock
    this.pulse.visible=this.charge>0
    const active=this.pulse.visible,radius=lerp(31,145,smooth(1-this.charge/.784))
    if(active){
      this.pulse.position.copy(this.center)
      this.pulse.scale.setScalar(radius)
      this.pulse.material.uniforms.clock.value=p.clock
      this.pulse.material.uniforms.alpha.value=min(1,this.charge*4.91)
    }
    if(a.results)return
    if(a.nextWave>0){
      a.nextWave-=dt
      if(a.nextWave<=0)this.startWave()
      return
    }
    const time=a.elapsed-this.start
    const F=forward(p.yaw),R=right(p.yaw),aspect=p.r.camera.aspect
    const k=clamp(aspect*.891,.286,1)
    for(const d of a.drones){
      if(!d.alive)continue
      const f=clamp(time/d.deadline,0,1)
      const phase=d.i*1.382+a.wave*2.3+p.clock*.965
      const sweep=sin(phase)*(1-f)*9.28
      const x=lerp((148+sweep)*k,18,f)*d.x+cos(phase)*6.38*k
      const y=d.y*lerp(87,26,f)+sweep+10.88
      // Arc around the near side of the envelope. Account for the length
      // of its angled hull even in a narrow view, where opponents approach
      // on a tighter line than on a wide display.
      const near=(1-smooth((Math.abs(x)-53)/38))*(1-smooth((Math.abs(y)-26)/41))
      const z=lerp(35-83*near,-44,smooth(f))
      const v=d.mesh.position
      v.copy(this.center).addScaledVector(R,x).addScaledVector(F,z)
      v.y+=y
      d.mesh.rotation.set(-.076*d.y,PI-p.yaw+d.x*.711+.114*sin(phase),.372*sin(phase),'YXZ')
      d.eta=d.deadline-time
      d.distance=v.distanceTo(this.center)
      if(active&&d.distance<=radius)this.down(d,true)
      else if(d.eta<=0)this.breach(d)
      if(a.results)break
    }
  }
}
