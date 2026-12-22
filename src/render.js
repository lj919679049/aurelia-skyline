import {cloudVolume,mistPass} from './mist.js'
import * as T from '../lib/three.module.js'
import {V,lerp,clamp,rad,cos,sin} from './math.js'
import {skyHeader,createSky,resources,skyTime} from './sky.js'
import {worldMaterial,sunShadow} from './material.js'

const seaFragment=skyHeader+sunShadow+`
  uniform mat4 reflectMatrix;
  uniform sampler2D reflection;
  uniform vec4 blast;
  uniform vec2 resolution;
  varying vec3 vP;
  vec2 wave(vec2 point){
    vec2 drift=vec2(.52,-.31)*clock;
    vec2 p=point*vec2(1.,1.6);
    float a=noise(p*.98+drift)*.6+noise(p*2.54-drift*.8)*.25+noise(p*5.21+drift*1.3)*.15;
    float b=noise(p*.82-drift*.61)*.72+noise(p*2.82+drift*1.12)*.28;
    return vec2(a,b)-.5;
  }
  void main(){
    vec3 delta=cameraPosition-vP;
    float d=length(delta);
    vec3 V=delta/d;
    vec4 clip=reflectMatrix*vec4(vP,1.);
    vec2 uv=.5+.5*(clip.xy/clip.w);
    vec2 wobble=wave(vP.xz*.29);
    vec3 normal=normalize(vec3(wobble.x*.19,1.,wobble.y*.235));
    float flatness=1.-smoothstep(85.,1195.,d);
    vec3 R=reflect(-V,normal);
    float fresnel=.20+.69*pow(1.-sat(dot(V,normal)),3.66);
    uv+=wobble*vec2(.022,.073)*(.31+.76*flatness);
    vec3 image=texture2D(reflection,clamp(uv,.002,.998)).rgb;
    float vis=shadowAt(vP,vec3(0.,1.,0.));
    float inlet=noise(vP.xz*.025+clock*.012);
    vec3 base=mix(vec3(.021,.339,.428),vec3(.025,.721,.737),.3+.45*inlet);
    base*=ambient*.79+light*.51*vis;
    float caustic=pow(sat(.53+.78*wobble.y+.52*wobble.x),5.);
    base+=vec3(.1,.22,.234)*caustic*vis*flatness*(1.-night);
    vec3 water=mix(base,image,fresnel);
    water+=image*.16*night;
    float glint=sat(dot(sun,R));
    water+=light*vis*(.41*pow(glint,120.)+3.17*pow(glint,2600.));
    if(blast.w>0.){
      vec3 toFlash=blast.xyz-vP;
      water+=vec3(1.84,.582,.118)*blast.w/(1.+dot(toFlash,toFlash)*.000486);
    }
    water=atmosphere(water,-V,d);
    gl_FragColor=vec4(water,1.);
  }`
function sea(u){
  const m=new T.ShaderMaterial({
    uniforms:u,vertexShader:`varying vec3 vP;
      void main(){
        vP=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
      }`,fragmentShader:seaFragment})
  const o=new T.Mesh(new T.PlaneGeometry(17000,17000),m)
  o.name='内海';o.rotation.x=-Math.PI/2
  o.layers.set(3)
  return o
}
const screenVertex=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`
const bloomFragment=`
  varying vec2 v;
  uniform sampler2D colorTex;
  uniform vec2 stepSize;
  uniform float threshold;
  vec3 tap(vec2 a){
    vec3 t=texture2D(colorTex,a).rgb;
    if(any(isnan(t))||any(isinf(t)))return vec3(0.);
    float energy=max(max(t.r,t.g),t.b);
    return t*smoothstep(threshold,threshold+.32,energy);
  }
  void main(){
    vec2 u=vec2(stepSize.x,stepSize.y);
    vec3 q=tap(v)*.28;
    q+=.18*(tap(v+u)+tap(v-u)+tap(v+vec2(u.x,-u.y))+tap(v-vec2(u.x,-u.y)));
    gl_FragColor=vec4(q,1.);
  }`
const finishFragment=`
  varying vec2 v;
  uniform sampler2D colorTex,bloomMap,blurMap,zBuffer,clouds;
  uniform vec2 focal;
  uniform float night,dusk,quality,zNear,zFar;
  uniform vec2 resolution;
  float viewDepth(vec2 p){
    float z=texture2D(zBuffer,p).r;
    return zNear*zFar/(zFar-z*(zFar-zNear));
  }
  float occlude(vec2 offset,float d){
    float s=(d-viewDepth(v+offset))/max(.1,min(d*.12,36.));
    return smoothstep(.017,.21,s)*(1.-smoothstep(.26,.94,s));
  }
  float occlusion(){
    float d=viewDepth(v);
    if(d>970.)return 1.;
    vec2 r=vec2(1.)/resolution*min(11.,1000./(d+54.));
    vec2 a=vec2(.968,.36)*r;
    vec2 b=vec2(.282,-.967)*r;
    vec2 c=vec2(-.673,.739)*r*.49;
    vec2 e=vec2(.704,.693)*r*.49;
    float ao=occlude(a,d)+occlude(-a,d)+occlude(b,d)+occlude(-b,d);
    ao+=occlude(c,d)+occlude(-c,d)+occlude(e,d)+occlude(-e,d);
    return 1.-.045*ao;
  }
  vec3 rolloff(vec3 x){
    vec3 s=max(vec3(0.),x-.823);
    return min(x,vec3(.823))+.195*(1.-exp(s*(-5.72)));
  }
  void main(){
    vec3 col=texture2D(colorTex,v).rgb;
    if(quality>.5)col*=occlusion();
    vec3 glow=texture2D(bloomMap,v).rgb*.55+texture2D(blurMap,v).rgb*.75;
    col+=glow*(.125+.26*night+.035*dusk);
    vec4 fog=texture2D(clouds,v);
    col=col*(1.-fog.a)+fog.rgb;
    float luma=dot(col,vec3(.239,.675,.086));
    col=mix(vec3(luma),col,1.098);
    col=max(vec3(0.),(col-.4)*1.068+.398+.017*night);
    col=rolloff(col);
    col*=1.034-.17*dot(v-.5,v-.5);
    float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
    gl_FragColor=vec4(col+(grain-.5)*.008,1.);
  }`
const noMip={minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false}
const vp=c=>new T.Matrix4().multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
const empty=new T.Vector2()
export class Renderer {
  constructor(canvas,compact=false){
    this.canvas=canvas
    this.gpu=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false,antialias:false,stencil:false,depth:true,preserveDrawingBuffer:false})
    this.gpu.info.autoReset=false
    this.compact=compact
    this.hdr=this.gpu.extensions.has('EXT_color_buffer_float')
    this.gpu.outputColorSpace=T.LinearSRGBColorSpace
    this.scene=new T.Scene()
    this.camera=new T.PerspectiveCamera(61,1,.43,7800)
    this.camera.layers.enableAll()
    this.mirror=new T.PerspectiveCamera()
    this.mirror.layers.set(0);this.mirror.layers.enable(2)
    this.sunCam=new T.OrthographicCamera(-2240,2240,2240,-2240,10,8900)
    this.sunCam.layers.set(0)
    this.sunCam.layers.enable(1)

    this.frames=0
    this.timeIndex=0
    this.force=true
    this.ratio=1
    this.pixelCap=compact?1460000:2720000
    this.gpu.setPixelRatio(1)
  }
  async init(){
    this.u=await resources()
    const u=this.u
    const shadowSide=this.compact?2048:4096
    this.shadowTarget=new T.WebGLRenderTarget(shadowSide,shadowSide,{
      depthTexture:new T.DepthTexture(shadowSide,shadowSide,T.UnsignedIntType),
      format:T.RedFormat, minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
    const nearSide=this.compact?896:1536
    this.fineTarget=new T.WebGLRenderTarget(nearSide,nearSide,{
      depthTexture:new T.DepthTexture(nearSide,nearSide,T.UnsignedIntType),
      format:T.RedFormat,minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
    for(const t of [this.shadowTarget,this.fineTarget]){
      t.depthTexture.compareFunction=T.LessEqualCompare
      t.depthTexture.minFilter=t.depthTexture.magFilter=T.LinearFilter
    }
    this.fineCam=new T.OrthographicCamera(-138,138,138,-138,1,4500)
    this.fineCam.layers.set(0)
    this.fineCam.layers.enable(1)
    this.fineCam.layers.enable(5)
    const hdrFormat=this.hdr?T.HalfFloatType:T.UnsignedByteType
    this.hdrTarget=new T.WebGLRenderTarget(4,4,{
      depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType),
      type:hdrFormat,samples:this.compact?0:Math.min(4,this.gpu.capabilities.maxSamples)
    })
    this.refTarget=new T.WebGLRenderTarget(4,4)
    this.bloom=new T.WebGLRenderTarget(4,4,{...noMip,type:hdrFormat})
    this.cloudTarget=new T.WebGLRenderTarget(4,4,noMip)
    this.blur=new T.WebGLRenderTarget(4,4,{...noMip,type:hdrFormat})
    this.cube=new T.WebGLCubeRenderTarget(this.compact?96:192,{minFilter:T.LinearFilter,generateMipmaps:false})
    this.probe=new T.CubeCamera(2.4,5300,this.cube)
    for(const cam of this.probe.children){
      cam.layers.set(0)
      cam.layers.enable(2)
    }
    Object.assign(u,{
      blast:{value:new T.Vector4(0,0,0,0)},envOrigin:{value:V()},envReady:{value:0},localEnvironment:{value:this.cube.texture},
      resolution:{value:new T.Vector2(1,1)},reflection:{value:this.refTarget.texture},
      shadowTex:{value:this.shadowTarget.depthTexture},shadowTexel:{value:1/shadowSide},
      nearShadow:{value:this.shadowTarget.depthTexture},nearTexel:{value:1/nearSide},fineMatrix:{value:new T.Matrix4()},
      sunMatrix:{value:new T.Matrix4()},atlas:{value:null},reflectMatrix:{value:new T.Matrix4()}
    })
    u.quality.value=this.compact?0:1
    this.scene.add(createSky(u),sea(u))
    this.surface=worldMaterial(u)
    this.shadowMat=new T.ShaderMaterial({
      side:T.DoubleSide,colorWrite:false,uniforms:u,
      vertexShader:`
        attribute vec4 spec;
        varying vec3 f;
        void main(){
          f=spec.xyz;
          vec4 v=vec4(position,1.);
          #ifdef USE_INSTANCING
            v=instanceMatrix*v;
          #endif
          gl_Position=projectionMatrix*modelViewMatrix*v;
        }`,
      fragmentShader:`
        uniform sampler2D leafAtlas;
        varying vec3 f;
        void main(){
          if(abs(f.z-22.)<.1 && texture2D(leafAtlas,f.xy).a<.44)discard;
          gl_FragColor=vec4(1.);
        }`
    })
    this.screen=new T.Scene()
    this.quadCam=new T.OrthographicCamera(-1,1,1,-1,0,2)
    const pass=(fragmentShader,uniforms)=>new T.ShaderMaterial({uniforms,vertexShader:screenVertex,fragmentShader,depthWrite:false,depthTest:false})
    const tone=u.night
    this.extract=pass(bloomFragment,{colorTex:{value:this.hdrTarget.texture},stepSize:{value:new T.Vector2()},threshold:{value:.884}})
    this.fog=pass(mistPass,{
      ...u,volume:{value:cloudVolume()},zNear:{value:this.camera.near},zFar:{value:this.camera.far},
      zBuffer:{value:this.hdrTarget.depthTexture},observer:{value:this.camera.matrixWorld},focal:{value:new T.Vector2()}
    })
    this.finish=pass(finishFragment,{
      clouds:{value:this.cloudTarget.texture},
      quality:u.quality,night:tone,dusk:u.dusk,resolution:u.resolution,zNear:{value:this.camera.near},zFar:{value:this.camera.far},
      colorTex:{value:this.hdrTarget.texture},zBuffer:{value:this.hdrTarget.depthTexture},
      bloomMap:{value:this.bloom.texture},blurMap:{value:this.blur.texture}
    })
    this.quad=new T.Mesh(new T.PlaneGeometry(2,2),this.finish)
    this.quad.frustumCulled=false
    this.screen.add(this.quad)
    this.resize()
  }
  resize(width=innerWidth,height=innerHeight,exact=false){
    this.width=width;this.height=height
    const scale=exact?1:Math.min(Math.sqrt(this.pixelCap/(width*height)),devicePixelRatio||1)*this.ratio
    const w=Math.max(2,Math.round(width*scale)),h=Math.max(2,Math.round(height*scale))
    this.camera.aspect=width/height
    this.camera.updateProjectionMatrix()
    this.u.resolution.value.set(w,h)
    this.gpu.setSize(w,h,false)
    this.hdrTarget.setSize(w,h)
    const s=this.compact?.33:.49
    this.refTarget.setSize(Math.round(w*s),Math.round(h*s))
    this.cloudTarget.setSize(Math.ceil(w/(this.compact?4.4:2.95)),Math.ceil(h/(this.compact?4.4:2.95)))
    this.bloom.setSize(Math.ceil(w/3.5),Math.ceil(h/3.5))
    this.blur.setSize(Math.ceil(w/11),Math.ceil(h/11))
    this.force=true
  }
  shadows(){
    const {scene,gpu,u,sunCam,shadowTarget}=this
    sunCam.position.copy(u.sun.value).multiplyScalar(4400)
    sunCam.position.y+=170
    sunCam.lookAt(0,170,0)
    sunCam.updateMatrixWorld(true)
    scene.overrideMaterial=this.shadowMat
    gpu.setRenderTarget(shadowTarget)
    gpu.render(scene,sunCam)
    scene.overrideMaterial=null
    u.sunMatrix.value.copy(vp(sunCam))
    this.bakedSun=u.sun.value.clone()
  }
  fineShadows(){
    const {gpu,u,scene,camera,fineCam:c,fineTarget}=this
    const center=camera.position.clone().addScaledVector(camera.getWorldDirection(V()),56)
    c.position.copy(center).addScaledVector(u.sun.value,2210)
    c.lookAt(center)
    c.updateMatrixWorld(true)
    scene.overrideMaterial=this.shadowMat
    gpu.setRenderTarget(fineTarget)
    gpu.render(scene,c)
    scene.overrideMaterial=null
    u.fineMatrix.value.copy(vp(c))
  }
  time(index,instant=false){
    this.timeIndex=index
    this.transition=instant?0:1.64
    if(instant) {
      skyTime(this.u,index,0,true)
      this.force=true
      this.bakedSun=null
    }
  }
  reflect(camera){
    const r=this.mirror
    if(camera.position.y<193&&!this.compact)r.layers.enable(5)
    else r.layers.disable(5)
    if(camera.position.y<82&&!this.compact&&this.u.quality.value>.5)r.layers.enable(6)
    else r.layers.disable(6)
    r.position.copy(camera.position)
    r.position.y*=-1
    const d=camera.getWorldDirection(V())
    d.y*=-1
    r.up.set(0,1,0).applyQuaternion(camera.quaternion)
    r.up.y*=-1
    r.lookAt(r.position.clone().add(d))
    r.projectionMatrix.copy(camera.projectionMatrix)
    r.projectionMatrix.elements[0]*=.951
    r.projectionMatrix.elements[5]*=.951
    r.projectionMatrixInverse.copy(r.projectionMatrix).invert()
    r.updateMatrixWorld(true)
    this.u.reflectMatrix.value.copy(vp(r))
    this.gpu.setRenderTarget(this.refTarget)
    this.gpu.render(this.scene,r)
  }
  captureEnvironment(p){
    // The player craft and express use a local reflection probe. Mesh layer 4
    // excludes them from the probe so the aircraft never reflects itself.
    const {probe,scene,u,gpu}=this
    u.envOrigin.value.copy(p)
    probe.position.copy(p)
    probe.updateMatrixWorld(true)
    u.envReady.value=0
    u.localEnvironment.value=null
    probe.update(gpu,scene)
    u.localEnvironment.value=this.cube.texture
    u.envReady.value=1
    this.probeTime=u.clock.value
  }
  render(t,dt,refresh=false){
    const {u,gpu,scene,camera,screen,quad,quadCam,hdrTarget,extract,finish,bloom,blur}=this
    u.clock.value=t
    skyTime(u,this.timeIndex,dt,false)
    if(this.transition>0){
      this.transition-=dt
      if(this.transition<=0){
        skyTime(u,this.timeIndex,0,true)
        this.force=true;this.bakedSun=null
      }
    }
    this.fog.uniforms.zNear.value=camera.near
    this.fog.uniforms.zFar.value=camera.far
    gpu.info.reset()
    if(!this.bakedSun||this.bakedSun.dot(u.sun.value)<.982)this.shadows()
    camera.updateMatrixWorld(true)
    // Even if the shader branch is inactive, WebGL validates every linked
    // comparison sampler. Always bind an allocated depth attachment on mobile.
    const nearPass=u.quality.value>.5&&u.night.value<.985
    if(nearPass)this.fineShadows()
    u.nearShadow.value=nearPass?this.fineTarget.depthTexture:this.shadowTarget.depthTexture
    if(!this.compact&&(this.force||refresh||camera.position.distanceToSquared(u.envOrigin.value)>110**2||Math.abs(t-this.probeTime)>11)){
      this.captureEnvironment(camera.position)
    }
    if(this.force||refresh||this.frames%(this.compact?3:2)===0)this.reflect(camera)
    this.force=false
    gpu.setRenderTarget(hdrTarget)
    gpu.render(scene,camera)
    const {x:w,y:h}=u.resolution.value
    quad.material=extract
    extract.uniforms.colorTex.value=hdrTarget.texture
    extract.uniforms.threshold.value=this.hdr?.90-.22*u.night.value:.745-.13*u.night.value
    extract.uniforms.stepSize.value.set(1.37/w,1.37/h)
    gpu.setRenderTarget(bloom)
    gpu.render(screen,quadCam)
    extract.uniforms.colorTex.value=bloom.texture
    extract.uniforms.threshold.value=-1.
    extract.uniforms.stepSize.value.set(1.7/bloom.width,1.7/bloom.height)
    gpu.setRenderTarget(blur)
    gpu.render(screen,quadCam)
    const projection=camera.projectionMatrix.elements
    this.fog.uniforms.focal.value.set(1/projection[0],1/projection[5])
    quad.material=this.fog
    gpu.setRenderTarget(this.cloudTarget)
    gpu.render(screen,quadCam)
    quad.material=finish
    finish.uniforms.zNear.value=camera.near
    finish.uniforms.zFar.value=camera.far
    gpu.setRenderTarget(null)
    gpu.render(screen,quadCam)
    this.frames++
  }
}
