import * as T from '../lib/three.module.js'
import {V,UP,PI,TAU,rad,arc,curve,range,lerp,rng,sin,cos,smooth,min,max} from './math.js'
import {Batch,GLASS,FACADE,SKIN,TRIM,METAL,ROOF,LAWN,LIGHT,TILE,LED,MARK,POOL,jet,steel,ice,milk,white,pearl,gold,brass,night,shadow} from './mesh.js'
import {tower,pavilion,towerWall} from './towers.js'
import {sign} from './signs.js'
import {skyHeader} from './sky.js'
const y0=382
const cloudBlue=0x1c6076,green=0x4b9039,copper=0xc28337,champagne=0xf1d4a3
const R=(r,a,y)=>V(cos(a)*r,y,sin(a)*r)
function levitator(w,b,details){
  const spoke=(angle,profile)=>profile.map(([r,h])=>R(r,angle,h))
  // The inverted keel never touches the surface. Deep recesses and axial
  // turbine stages give the hovering district a legible underside from the bay.
  b.lathe(0,0,[[247,.28],[251,20],[263,34],[268,41],[275,47],[281,48],[291,57],
    [306,101],[319,139],[324,166],[341,208],[349,242],[356,264],[361,280],[363,291],
    [380,301],[381,302]],0x384c63,METAL,96)
  w.walls.disc(0,0,249,293,59)
  w.walls.disc(0,0,293,320,144)
  w.walls.disc(0,0,319,343,214)
  w.walls.disc(0,0,340,358,272)
  w.walls.disc(0,0,354,383,305)
  const ring=(h,r,t,col,k=METAL)=>b.ring(0,h,0,r,t,col,k,92,6)
  const segment=(h,r1,r2,h2,col,k)=>b.lathe(0,0,[[h,r1],[h2,r2]],col,k,96)
  segment(247.5,.1,18.33,250,ice,LIGHT)
  ring(251.48,21.44,2.92,pearl)
  ring(255.06,25.74,1.44,0x49dbff,LIGHT)
  segment(255.9,26.6,36.33,264,jet,GLASS)
  ring(264.5,36.18,2.5,champagne)
  ring(269.15,42.82,1.15,ice,LIGHT)
  ring(278.61,50.93,2.125,milk)
  ring(299.21,85.25,3.318,milk)
  ring(308.95,111.11,2.127,gold)
  ring(313.83,128.59,2.448,ice,LIGHT)
  segment(316.2,126.39,162.11,320.21,pearl,METAL)
  ring(321.6,161.92,3.518,pearl)
  ring(329.81,179.85,1.9,0xffd790,LIGHT)
  segment(334.,187.1,201.21,340.94,0x3b687c,GLASS)
  ring(341.9,210.65,2.658,0xffd086,TRIM)
  segment(348,237,267,354.5,milk,METAL)
  ring(354.5,266.395,3.23,milk)
  ring(358.71,279.58,1.732,0x79f8ff,LIGHT)
  segment(359,278.11,299.05,364.09,steel,METAL)
  const rim=arc(0,366.83,0,300,0,TAU,128)
  const upper=rim.map(p=>V(p.x,377.818,p.z))
  towerWall(b,[rim,upper],0x135269,.55,[0,2.32],375)
  ring(365,300,2.75,pearl)
  ring(366.34,302.1,.865,0xfac56a,TRIM)
  ring(378.9,302.6,2.221,milk)
  ring(381.67,304.4,.851,gold)
  b.drum(0,380.24,0,304.2,3.558,0xe6dfce,TILE,112)
  for(let j=0;j<40;j++){
    const a=TAU*j/40
    const edge=spoke(a,[[46.3,274.24],[67.1,294.13],[127.42,312.24],[171.14,324.2],[213.9,341.89],[301,367.22],[305,380]])
    details.tube(edge,[2.252,3.88,5.139,4.016,3.542,2.32,1.91],j%3===0?champagne:pearl,METAL,6)
    details.tube(spoke(a,[[71,291.4],[131,308.05],[175,321.18],[214,338.27]]),.487,j%2?gold:ice,TRIM,5)
    if(j%2===0){
      b.lathe(0,0,[[293.32,74],[315.48,157],[321.17,171.22]],j%4===0?0x4c7085:0x1b3942,GLASS,4,0,a+.028,a+.121)
      b.tube(spoke(a+.103,[[174.24,322.296],[213.7,339.32],[274,354.578]]),3.062,steel,METAL,6)
    }
    const P=R(300,a,371.52)
    details.box(P.x,371.52,P.z,4.46,10.47,1.777,pearl,METAL,a)
  }
  // Thin separated orbit with moving inductors. Its centre remains visibly hollow.
  const rotor=new Batch('潮汐 · 悬浮环')
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const z=new T.Vector3()
    rotor.lathe(0,0,[[295.85,142],[295.9,154],[298.8,157.31],[301.15,154.1],[301.17,145.02],[295.85,142]],pearl,METAL,14,0,a,a+.709)
    rotor.ring(0,298.75,0,157.79,1.19,ice,LIGHT,12,5,157.79,a+.012,a+.668)
    rotor.ring(0,298.45,0,149.68,1.1,0xf8b245,LIGHT,6,5,149.68,a+.707,a+.768)
  }
  w.rotor=rotor.bake(w.scene,w.mat,4)
}
function promenade(w,b,D,rand){
  const road=(r1,r2,h,col,k)=>b.lathe(0,0,[[h,r1],[h,r2]],col,k,112)
  // Concentric city boulevards and parterres are interrupted by four water gates.
  road(276.9,296.7,y0+.13,0x749c37,LAWN)
  road(247.18,267.78,y0+.176,0x465062,0)
  for(const r of [247,249,258,267,299])b.ring(0,y0+.318,0,r,.266,r===258?gold:milk,TRIM,96,5)
  road(140.3,179.4,y0+.075,0x66a13b,LAWN)
  road(118.89,124.21,y0+.158,0x35abc3,POOL)
  for(let j=0;j<95;j++){
    const a=j*TAU/95
    const bb=R(287.3,a,y0+.14)
    if(Math.abs(sin(a*2-.961))>.135)w.flora.tree(bb.x,bb.y,bb.z,rand(1.041,1.431),j%5===0?'rose':j%3?'green':'palm')
    if(j%2===0){
      const p=R(271.5,a,y0+.09)
      w.flora.lamp(p.x,p.y,p.z,-a-PI*.5)
    }
    if(j%3===0){
      const p=R(302.35,a,383.4)
      D.drum(p.x,p.y,p.z,.354,2.673,steel,METAL,5)
      D.ell(p.x,p.y+1.313,p.z,.51,.433,.51,ice,LIGHT,6,4)
    }
    const q=R(137.94,a,y0+.236)
    w.flora.tree(q.x,q.y,q.z,rand(.861,1.057),j%4===1?'rose':'jade')
  }
  D.ring(0,384.04,0,302.31,.175,gold,METAL,120,4)
  for(let i=0;i<4;i++){
    const a=.478+i*PI*.5
    const p=R(269.4,a,y0+.257)
    b.drum(p.x,p.y,p.z,28.65,.722,0x259eb4,POOL,24)
    b.lathe(0,0,[[382.711,259],[382.711,306.5],[380,307.8]],0x42bcc9,POOL,8,0,a-.047,a+.047)
  }
  // Towers in two arcs leave a south-facing plaza open in the primary approach.
  const crowns=[
    [-192,102,34,131,1],[-209,-43,31,108,4],[-135,-139,40,196,0],
    [109,-182,33,166,1],[183,-107,36,120,3],[220,12,27,79,5],
    [145,131,30,131,0],[-102,181,27,74,2],[35,196,30,51,1],
    [-106,38,27,181,1],[98,26,26,165,4],[-41,-98,22,119,5],[58,-112,21,82,3]
  ]
  crowns.forEach(([x,z,r,h,form],i)=>{
    tower(w,b,D,{x,z,r,h,form,base:382.19,seed:1193+i*672,aspect:.847,tier:2,hero:h>140,spin:rand(-.58,.61),shell:i%2?milk:champagne,tint:i%3===0?0x125276:0x25436b})
  })
  for(const [x,z,a] of [[-159,-69,.87],[198,74,-.167],[85,177,.28],[3,-199,.144],[-153,153,-.776]]){
    pavilion(w,b,D,x,382.113,z,26,17,rand(17,33),a,rand.int(68,72813),true)
  }
}
function palace(w,b,D){
  const Y=382
  // The central needle has a slender stepped core and a pair of twisted
  // exoskeleton arches. Their tips separate at the apex to hold a suspended light.
  b.drum(0,Y+4.98,0,84,9.96,0xd3cfba,TILE,72)
  b.drum(0,Y+12.48,0,78,6,0x355278,GLASS,64)
  b.ring(0,Y+15.48,0,78.83,1.64,gold,TRIM,74)
  tower(w,b,D,{x:0,z:0,r:53,h:310,base:397,seed:978578,form:0,tier:2,hero:true,spin:.338,power:.788,tint:0x18476d,shell:0xfff5d8})
  const n=4
  for(let i=0;i<n;i++){
    const a=TAU*i/n+.514
    const bend=(t,off=0)=>{
      let h=385+356*t
      let r=86.5+16*sin(PI*t)-77.6*t+off
      return R(r,a+.92*t-.23*sin(PI*t),h)
    }
    const path=range(25,j=>bend(j/24))
    b.tube(path,t=>9.981-8.4*t,pearl,METAL,10)
    D.tube(range(25,j=>bend(j/24,10.1-8.4*j/24)),t=>1.45-.96*t,0xffd17d,TRIM,6)
    for(const t of [.14,.335,.519,.696,.866]){
      b.tube([bend(t),bend(t+.076,-24.7)],t<.6?3.581:1.745,champagne,METAL,7)
    }
    const toe=bend(0)
    w.walls.disc(toe.x,toe.z,378,435,12.42)
    for(let j=0;j<12;j++){
      const p=bend((j+.5)/12)
      w.walls.disc(p.x,p.z,p.y-16,p.y+16,15.5-8*j/12)
    }
  }
  b.tower(0,0,[[694,13.82],[712,13.3],[739,3.338],[781.22,.545]],champagne,METAL,24)
  b.ring(0,715.2,0,19.8,1.47,ice,LIGHT,44,6)
  b.ell(0,752,0,4.567,7.664,4.567,0xf4e7cc,LIGHT,14,8)
  b.ell(0,781,0,1.233,1.191,1.233,0xff5f16,LED,8,4)
  w.walls.disc(0,0,381,400,85.1)
  w.walls.disc(0,0,700,782,9.78)
  for(let i=0;i<3;i++){
    const r=99.41+i*2.57,y=518.8+i*2.57
    D.ring(0,y,0,r,i===1?1.506:.677,i===1?champagne:ice,i===1?METAL:LIGHT,96,6)
  }
  // The two high parabolic sails form the city's distinctive open silhouette.
  for(const s of [-1,1]){
    const path=curve([[s*212,385,-38],[s*183,501,-54],[s*121,606,-37],[s*52,697,-19],[s*16,734,-4]],36)
    b.tube(path,t=>8.063-6.67*t,milk,METAL,9)
    b.tube(path.map((p,i)=>p.clone().add(V(4.8*s*(1-i/42),.6,4.187*(1-i/42)))),1.34,gold,TRIM,6)
    for(let j=0;j<36;j++){
      let p=path[j]
      w.walls.disc(p.x,p.z,p.y-7,p.y+7,10.2-5.2*j/36)
    }
  }
}
function skyport(w,b,D,x,y,z,s){
  const rand=rng(19541+s)
  const g=V(x,y+3,z+25)
  // The circular markings and the twelve approach lights share a deck datum.
  b.drum(g.x,g.y,g.z,24.535,4.97,0x293c51,METAL,56)
  b.ring(g.x,g.y+2.598,g.z,23.217,.397,0xffbd54,LIGHT,52,7)
  b.ring(g.x,g.y+2.533,g.z,16.416,.368,milk,MARK,44,5)
  sign(D,14,g.clone().add(V(0,2.529,0)),V(14.18,0,0),V(0,0,-4.57))
  for(let j=0;j<48;j++){
    const a=j*TAU/48
    const p=V(g.x+20.81*cos(a),g.y+2.514,g.z+20.81*sin(a))
    D.box(p.x,p.y,p.z,j%4?.981:2.007,.113,j%4?.212:.462,j%4?pearl:gold,MARK,a)
    if(j%4===0){
      const v=p.clone().add(V(3.28*cos(a),0,3.28*sin(a)))
      D.drum(v.x,v.y+.261,v.z,.231,.57,steel,METAL,7)
      D.ell(v.x,v.y+.678,v.z,.311,.356,.311,j%8?ice:gold,LED,7,4,j*.037)
    }
  }
  // Cantilevered concourse between the two connecting spans and the deck.
  const X=x-32*s
  b.box(X,y+.776,z+4,14.667,.653,53.247,pearl,TILE)
  b.box(X,y+4.787,z-5,13.688,7.913,26.91,darkPort,GLASS)
  b.box(X,y+9.014,z-5,15.639,1.167,28.528,milk,METAL)
  b.box(X,y+8.508,z+9.231,15.642,.231,.278,0xffdd93,LIGHT)
  for(let j=-2;j<=2;j++){
    D.box(X+3.238*j,y+4.84,z+8.548,.165,7.652,.383,steel,METAL)
  }
  sign(D,10,V(X,y+6.411,z+8.897),V(6.425,0,0),V(0,1.533,0))
  for(let i=0;i<13;i++){
    D.box(X+s*(-1.23+.874*i),y+1.191+.349*i,z+25,.899,.316+i*.347,5.997,0xf6ead7,TILE)
    if(i%3===0)D.box(X+s*(-1.34+.874*i),y+1.342+.349*i,z+25,.148,.061,5.921,0xffcd7d,TRIM)
  }
  for(const l of [-1,1]){
    const a=V(X-s*1.591,y+2.269,z+25+l*3.042),e=V(X+s*9.647,y+6.699,z+25+l*3.042)
    D.line(a,e,.092,pearl,METAL)
    for(let k=0;k<11;k++){
      const p=a.clone().lerp(e,k*.1)
      D.line(p.clone().add(V(0,-1.138,0)),p,.032,steel,METAL,5)
    }
  }
  for(let i=0;i<16;i++)w.flora.person(X-s*rand(.3,5.4),y+1.169,z+rand(10.849,26.244),rand(.913,1.046),rand(0,TAU))
  w.walls.box(X,z-5,y,y+9.84,7.716,14.277)
}
const darkPort=0x214660
function orbitalPorts(w,b,D,rand){
  for(const s of [-1,1]){
    const x=s*364,z=s*28+21,y=397+s*12
    // Small cantilevered islands connected by split pedestrian bridges.
    const ring=(r,h,t,c,k)=>b.ring(x,y+h,z,r,t,c,k,44,6)
    b.lathe(x,z,[[y-47,.6],[y-33,22],[y-28,32],[y-13,56],[y-3,63],[y,63]],steel,METAL,42)
    b.drum(x,y-2.43,z,63,4.83,pearl,TILE,48)
    ring(62.87,-4.88,1.853,pearl,METAL)
    ring(62.23,-7.234,.849,ice,LIGHT)
    ring(52.55,-15.84,1.241,gold,TRIM)
    ring(26.13,-31.838,1.97,0x54f8ff,LIGHT)
    b.drum(x,y+.29,z,56,.49,0x5b922b,LAWN,44)
    for(const t of [-1,1]){
      const p=V(277*s,382,z+15*t),q=V(319*s,y,z+15*t)
      b.beam(p,q,13.648,2.484,pearl,METAL)
      D.beam(p.clone().add(V(0,1.28,0)),q.clone().add(V(0,1.28,0)),9.58,.12,jet,METAL)
      b.tube(curve([p,V(298*s,y+24,z+15*t),q],14),1.56,champagne,METAL,7)
      for(const f of [-1,1])D.line(p.clone().add(V(0,1.84,f*6)),q.clone().add(V(0,1.84,f*6)),.315,ice,TRIM,4)
    }
    skyport(w,b,D,x,y,z,s)
    tower(w,b,D,{x:x+4*s,z:z-24,r:22.373,base:y+.32,h:s<0?78:115,tier:2,form:s<0?1:3,aspect:1.107,spin:s*.322,seed:s+6441})
    for(let j=0;j<28;j++){
      const a=j*TAU/28
      w.flora.tree(x+52*cos(a),y+.487,z+52*sin(a),rand(.785,1.28),j%5===0?'rose':'green')
    }
    w.walls.disc(x,z,y-43,y+5.82,63.61)
    w.walls.box(s*298,z,380,y+22.86,23,21)
  }
}
// Parabolic droplets and drifting mist. The particles start on the actual
// intersection between each sheet and the bay, then rise and fall in metres.
function sprayVolume(w){
  const rand=rng(63846),xyz=[],life=[]
  for(let i=0;i<4;i++){
    const a=.478+i*PI*.5
    for(let j=0;j<566;j++){
      const mist=j<65
      const r=320+rand(-5.17,6.22)
      const p=R(r,a+rand(-.046,.051),.262)
      xyz.push(p.x,p.y,p.z)
      life.push(rand(),rand(0,TAU),rand(0,1),mist?1:0)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geometry.setAttribute('life',new T.Float32BufferAttribute(life,4))
  const material=new T.ShaderMaterial({
    uniforms:w.u,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock;
      uniform vec2 resolution;
      attribute vec4 life;
      varying vec4 v;
      varying vec3 q;
      void main(){
        float t=fract(life.x+clock*mix(.686,.237,life.w)*(.79+.437*life.z));
        float age=t*(1.-t);
        vec3 p=position;
        float r=mix(t*(3.9+14.*life.z),t*16.,life.w);
        p.xz+=vec2(cos(life.y),sin(life.y))*r;
        p.y+=mix(age*(3.52+21.65*life.z),t*(5.78+14.44*life.z),life.w);
        p.x+=3.4*life.w*t*t;
        vec4 mv=viewMatrix*vec4(p,1.);
        q=p-cameraPosition;
        gl_Position=projectionMatrix*mv;
        float size=mix(.048+.15*life.z,6.78+t*17.28,life.w);
        gl_PointSize=clamp(resolution.y*.5*size*projectionMatrix[1][1]/max(.01,-mv.z),1.08,211.);
        v=vec4(t,age*4.,life.z,life.w);
      }`,
    fragmentShader:skyHeader+`
      varying vec4 v;
      varying vec3 q;
      void main(){
        vec2 face=2.*gl_PointCoord-1.;
        float rr=dot(face,face);
        if(rr>1.)discard;
        float puff=noise(face*3.165+v.z*6.65+clock*.31);
        float fade=1.-smoothstep(.06,1.,rr);
        float a=v.y*fade*mix(.819,(.118+.108*puff)*fade,v.w);
        a*=smoothstep(1.,6.,length(q));
        vec3 tint=mix(vec3(.886,.989,1.078),vec3(.169,.682,.948),night);
        gl_FragColor=vec4(atmosphere(tint,normalize(q),length(q)),a);
      }`
  })
  const m=new T.Points(geometry,material)
  m.layers.set(4);m.renderOrder=3
  m.name='浪花与薄雾'
  w.scene.add(m)
}
function waterCurtains(w){
  const b=new Batch('四道瀑布 · 落潮')
  const rand=rng(25700)
  for(let k=0;k<4;k++){
    const a=.478+k*PI*.5
    for(let i=0;i<4;i++){
      const center=a+rand(-.018,.018),radius=306.556+i*.775
      const width=.044-i*.0061
      const rows=range(16,j=>range(17,n=>{
        const f=j/15
        return R(radius+1.75*smooth(f*18)+8.994*f*(1.08+.2*i)+f*f*rand(.16,3.5),
          center+width*((n/8)-1)*(1.+.78*f),382.86-f*384)
      }))
      b.grid(rows,white,0,1,1,k+i*.178,false)
    }
  }
  const mat=new T.ShaderMaterial({
    uniforms:w.u,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:`
    attribute vec4 spec;
    varying vec3 vUv,vP;
    void main(){vP=position;vUv=spec.xyw;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
    fragmentShader:skyHeader+`
      varying vec3 vUv,vP;
      void main(){
        // Slender triangles can cover an MSAA sample without covering its
        // pixel centre. Clamp extrapolated UVs before the free-fall square root.
        float x=clamp(vUv.x,0.,1.),y=clamp(vUv.y,0.,1.);
        vec2 p=vec2(x*24.+vUv.z*83.,sqrt(.016+y)*21.19-clock*2.41);
        p.x+=.392*sin(vP.y*.093+clock+y*3.93);
        float veins=.64*noise(p*vec2(.92,.24))+.36*noise(p*vec2(2.34,1.21));
        float fade=1.-smoothstep(.19,.48,abs(x-.5)+.07*sin(y*8.+clock*.78+p.x*.088));
        float thin=1.-smoothstep(.04,.95,y);
        float coverage=smoothstep(.269,.691,veins+.067*thin)*fade;
        float a=coverage*(.196+.40*thin+.457*smoothstep(.83,1.,y));
        vec3 tint=mix(vec3(.194,.775,.921),vec3(1.15,1.16,1.15),veins+.19*thin);
        tint*=mix(vec3(1.),vec3(.17,.661,.847),night);
        vec3 eye=vP-cameraPosition;
        gl_FragColor=vec4(atmosphere(tint,normalize(eye),length(eye)),a);
      }`
  })
  b.bake(w.scene,mat,4)
  const spray=new Batch('潮雾')
  for(let i=0;i<4;i++){
    const p=R(317,.478+i*PI*.5,.2)
    for(let j=0;j<11;j++){
      const x=p.x+rand(-17.5,17.5),z=p.z+rand(-17.5,17.5),r=rand(11,32)
      spray.face(V(x-r,.149,z+r),V(x+r,.149,z+r),V(x+r,.149,z-r),V(x-r,.149,z-r),milk,0,1,1,rand(0,7))
    }
  }
  const mist=new T.ShaderMaterial({
    uniforms:w.u,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:mat.vertexShader,fragmentShader:skyHeader+`
    varying vec3 vUv,vP;
    void main(){
      float r=length(vUv.xy-.5)*2.;
      float density=noise(vP.xz*.63+clock*.55)*.54+.46*noise(vP.xz*.18-clock*.13);
      float ripples=.5+.5*cos(r*34.-clock*3.8+vUv.z);
      gl_FragColor=vec4(mix(vec3(.855,1.,1.08),vec3(.19,.635,.81),night),(.88+.12*ripples)*density*(1.-smoothstep(.11,1.,r)));
    }`
  })
  spray.bake(w.scene,mist,4).renderOrder=2
  sprayVolume(w)
}
export function skyCity(w){
  const b=new Batch('天空之城 · 悬岛'),D=new Batch('云上花园与宫殿')
  const rand=rng(339182)
  levitator(w,b,D)
  promenade(w,b,D,rand)
  const palacePiece=w.structures.begin([b,D],'天穹之巅',{base:382.17})
  palace(w,b,D)
  w.structures.end(palacePiece)
  orbitalPorts(w,b,D,rand)
  w.structures.solid('天空之城基座',b,b.bake(w.scene,w.mat))
  w.structures.solid('云上花园',D,D.bake(w.scene,w.mat,1))
  waterCurtains(w)
}
