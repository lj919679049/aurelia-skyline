// 白隼 K-09. Dimensions in metres. Rest pose looks along -Z, origin at hips.
// Rigid plates are attached to the underlying articulated frame. Each animated
// joint costs one draw call regardless of how many panels and insets it holds.
import * as T from '../lib/three.module.js'
import {V,TAU,PI,range,cos,sin,clamp,max,min,lerp,smooth,forward,angleDiff,heading} from './math.js'
import {Batch} from './mesh.js'

const ceramic=0xf6faff,ash=0xb6c6d3,titanium=0x738597,night=0x142138,
  navy=0x20376c,cobalt=0x234fcc,marine=0x0a237c,deep=0x081427,
  carbon=0x101924,chrome=0xb5d1de,aqua=0x38ebff,orange=0xff701c,amber=0xffbb4c
const enamel=0,alloy=1,rubber=2,glass=3,glow=4,vent=5,core=6
const sides=[-1,1]
const Z=V(0,0,1),Y=V(0,1,0),X=V(1,0,0)
function coating(r){
  return new T.ShaderMaterial({
    name:'K-09 · pearlescent ceramic, machined alloy, smoked polycarbonate',
    side:T.DoubleSide,uniforms:{...r.u,charge:{value:0},throttle:{value:0},surge:{value:0}},
    vertexShader:`
      attribute vec4 pigment,spec;
      varying vec3 normalW,base,wp,localP;
      varying vec2 info;
      void main(){
        localP=position;
        vec4 pos=modelMatrix*vec4(position,1.);
        normalW=mat3(modelMatrix)*normal;
        wp=pos.xyz; base=pigment.rgb; info=spec.zw;
        gl_Position=projectionMatrix*viewMatrix*pos;
      }`,
    fragmentShader:`
      varying vec3 normalW,base,wp,localP;
      varying vec2 info;
      uniform samplerCube localEnvironment;
      uniform vec3 ambient,light,sun;
      uniform float clock,envReady,night,dusk,charge,throttle,surge;
      uniform vec4 blast;
      float sat(float x){return clamp(x,0.,1.);}
      float band(float f,float r,float w){return 1.-smoothstep(r,r+w,abs(f));}
      void main(){
        int m=int(info.x+.5);
        vec3 v=normalize(cameraPosition-wp);
        vec3 n=normalize(normalW);if(dot(n,v)<0.)n=-n;
        vec3 r=reflect(-v,n);
        float rim=pow(sat(1.-dot(v,n)),3.2);
        float fill=.17+.5*sat(.44+.56*n.y);
        float sunlit=sat(dot(sun,n));
        vec3 env=mix(vec3(.16,.23,.31),vec3(.66,.839,1.),smoothstep(-.34,.62,r.y))*(1.-.76*night);
        if(envReady>.5)env=mix(env,textureCube(localEnvironment,r).rgb,.69);
        vec3 paint=pow(base,vec3(1.51));
        vec3 bounce=(vec3(.113,.169,.245)+ambient)*fill+light*(.035+.825*sunlit);
        float wear=1.-smoothstep(.0006,.0035,length(fwidth(localP)));
        float brushing=.5+.5*sin(dot(localP,vec3(147.,8709.,232.)));
        float seam=sin(localP.y*2312.);
        float spec=pow(sat(dot(sun,r)),208.);
        // A narrow pair of cool reflections from the sky and a warm city rim.
        float top=band(dot(r,normalize(vec3(.316,.931,.231)))-.683,.066,.135);
        float rail=band(dot(r,normalize(vec3(.9,-.19,.23)))+.58,.022,.081);
        vec3 soft=vec3(.667,.839,1.)*top*.63+vec3(1.,.769,.526)*rail*.42;
        vec3 col;
        if(m==4||m==6){
          float k=m==6?1.5+charge*3.6:info.y>0.?info.y:1.7;
          col=base*(k+.088*sin(6.9*clock+11.*localP.y)+surge*.28);
        }else if(m==3){
          col=mix(paint*.72,env*vec3(.425,.66,.888),.21+.56*rim);
          col+=.33*soft+.67*spec*light+vec3(.026,.101,.12)*sat(n.y);
          col*=.97+.03*seam*wear;
        }else if(m==2||m==5){
          float a=sin((localP.x+localP.y+localP.z)*1051.)*sin((localP.y-localP.z-localP.x)*819.);
          col=paint*(bounce+.17)*(.868+.172*wear*a)+env*.045*rim+soft*.047;
          if(m==5)col*=.62+.38*sat(.5+.5*sin(519.*localP.y));
        }else{
          float metal=m==1?1.:.25;
          vec3 coat=mix(vec3(.528,.702,.924),vec3(1.,.796,.536),sat(.5+1.8*r.x));
          col=paint*(bounce+.046+night*.096);
          col=mix(col,env*paint+paint*.124,.26*metal+rim*.27);
          col+=(soft*(.138+.38*metal)+spec*light*1.37)*(.53+.7*rim);
          col+=(.111+.075*metal)*rim*coat+env*(.031+.103*rim)*metal;
          col*=1.+wear*(brushing-.5)*.134*metal;
          col+=vec3(.02,.43,.72)*surge*(.061+rim*.92);
        }
        if(blast.w>.01)col+=vec3(1.92,.73,.31)*blast.w/(1.+dot(wp-blast.xyz,wp-blast.xyz)*.00075);
        gl_FragColor=vec4(col,1.);
      }`
  })
}
// Extrude a contoured face, bevel the cut and add a dark return underneath.
// Outline points need not be coplanar, allowing the panel to follow a joint.
function plate(b,outline,normal,color,depth=.012,lip=.09,type=enamel,edge=null){
  const loop=outline.map(p=>V(...p)),step=V(...normal).normalize()
  const center=loop.reduce((p,v)=>p.add(v),V()).multiplyScalar(1/loop.length)
  const rim=loop.map(p=>p.clone().lerp(center,lip).addScaledVector(step,depth*.39))
  const rear=loop.map(p=>p.clone().addScaledVector(step,-depth))
  const e=edge??(color===ceramic?ash:color===cobalt?marine:color===navy?night:color)
  for(let i=0;i<loop.length;i++){
    const j=(i+1)%loop.length
    b.face(rear[i],rear[j],loop[j],loop[i],e,type)
    b.face(loop[i],loop[j],rim[j],rim[i],color,type)
    b.tri(rim[i],rim[j],center.clone().addScaledVector(step,depth*.411),color,type)
    b.tri(rear[j],rear[i],center.clone().addScaledVector(step,-depth),e,type)
  }
}
function panel(b,face,col,z=-1,d=.012,lip=.09,k=enamel){plate(b,face,[0,0,z],col,d,lip,k)}
function side(b,face,col,d=.012,lip=.09,k=enamel){plate(b,face,[1,0,0],col,d,lip,k)}
function pipe(b,arr,r,c,k=alloy,n=7){b.tube(arr.map(p=>V(...p)),r,c,k,n)}
function pod(b,x,y,z,r,w,color,k=alloy,sides=20){
  b.hull([[z-w*.5,r,r,y,x],[z+w*.5,r,r,y,x]],color,k,sides)
}
function disc(b,x,y,z,r,w,color,k=alloy,n=24){
  const p=V(x-w*.5,y,z),q=V(x+w*.5,y,z)
  b.line(p,q,r,color,k,n)
  const pts=range(n+1,i=>V(x+w*.5,y+r*cos(TAU*i/n),z+r*sin(TAU*i/n)))
  b.cap(pts,q,color,k)
}
function perSide(b,build){
  for(const s of sides){
    b.transform=new T.Matrix4().makeScale(s,1,1)
    build(s)
  }
  b.transform=null
}
function shell(b,rows,col,k=enamel,n=18,power=.71,x=0,z=0){b.tower(x,z,rows,col,k,n,power)}
function collar(b,y,rx,rz,h,col,k=alloy){
  shell(b,[[y-h*.5,rx*.955,rz*.96],[y-.31*h,rx,rz],[y+h*.41,rx,rz],[y+h*.5,rx*.95,rz*.95]],col,k,26,.82)
}
function helmet(b){
  // Panoramic smoked shield with an inset continuous optical sweep. Vents
  // beneath the side fins are open channels between two independent shells.
  b.ell(0,.124,.008,.145,.18,.164,night,rubber,32,22)
  shell(b,[[-.014,.08,.078,0,-.053],[.01,.105,.108,0,-.037],[.062,.135,.148,0,-.017],
    [.129,.154,.178,0,-.006],[.207,.152,.176],[.265,.123,.138,0,.012],[.297,.074,.101,0,.035],[.305,.036,.053,0,.049]],marine,alloy,32,.85)
  shell(b,[[.034,.067,.099,0,-.078,0,0,.022],[.069,.111,.122,0,-.063,0,0,.029],[.136,.147,.146,0,-.055,0,0,.028],
    [.176,.151,.145,0,-.048,0,0,.029],[.219,.132,.148,0,-.018,0,0,.02]],deep,glass,32,.76)
  // Crown, raised spine and the split blade nape.
  b.hull([[-.189,.018,.008,.221],[-.144,.032,.022,.253],[-.041,.036,.027,.284],[.083,.035,.024,.291],[.167,.026,.025,.243],[.207,.013,.014,.166]],titanium,alloy,14,.6)
  pipe(b,[[0,.25,-.169],[0,.282,-.12],[0,.31,-.029],[0,.317,.038],[0,.308,.106],[0,.278,.155]],.006,marine)
  perSide(b,()=>{
    plate(b,[[.009,.218,-.199],[.063,.216,-.174],[.119,.222,-.132],[.153,.231,-.041],[.127,.286,.071],[.079,.299,.156],[.013,.28,.177],[.022,.304,.062],[.025,.29,-.055]],[.35,1,-.15],ceramic,.012,.075)
    panel(b,[[.003,.203,-.202],[.015,.23,-.192],[.103,.242,-.146],[.147,.207,-.095],[.138,.191,-.123],[.065,.184,-.18]],ceramic,-1,.011)
    panel(b,[[.016,.198,-.207],[.077,.188,-.18],[.148,.209,-.113],[.158,.199,-.098],[.12,.181,-.139],[.043,.18,-.204]],night,-1,.005)
    // The optical line follows the actual visor surface around both temples.
    pipe(b,[[0,.13,-.204],[.048,.141,-.202],[.097,.162,-.186],[.132,.18,-.148],[.149,.186,-.101]],.0072,aqua,glow,9)
    pipe(b,[[.034,.124,-.204],[.073,.138,-.198],[.101,.151,-.183]],.0023,0x43afff,glow)
    for(let j=0;j<3;j++)pod(b,.105+j*.009,.139+j*.004,-.175+j*.008,.0038,.006,j===2?orange:aqua,glow,8)
    side(b,[[.095,.261,-.128],[.15,.224,-.074],[.157,.195,.012],[.135,.189,.159],[.087,.24,.204],[.066,.29,.126],[.081,.297,.042]],ceramic,.017,.094)
    side(b,[[.164,.201,.007],[.145,.224,.122],[.09,.221,.206],[.129,.147,.182],[.159,.117,.091]],cobalt,.014,.084)
    side(b,[[.161,.24,.073],[.128,.272,.22],[.119,.257,.234],[.151,.213,.181],[.153,.198,.101]],navy,.009)
    pipe(b,[[.163,.238,.094],[.144,.254,.192],[.13,.266,.226]],.0037,aqua,glow)
    for(const [x,r,c,k] of [[.155,.073,night,rubber],[.17,.061,titanium,alloy],[.176,.052,deep,alloy],[.182,.044,navy,alloy],[.188,.03,steelBlue,alloy],[.191,.019,aqua,glow]])disc(b,x,.136,.032,r,.012,c,k)
    side(b,[[.158,.119,-.036],[.164,.119,.07],[.132,.064,.126],[.102,.018,.068],[.096,.028,-.034],[.107,.041,-.126],[.137,.094,-.11]],ceramic,.012)
    panel(b,[[.055,.081,-.187],[.126,.104,-.145],[.153,.136,-.069],[.135,.065,-.089],[.071,.006,-.145],[.038,-.013,-.144]],cobalt,-1,.01)
    pipe(b,[[.126,.096,-.144],[.073,.057,-.169],[.064,.02,-.161]],.005,chrome)
    for(let j=0;j<3;j++)b.beam(V(.103,.059-j*.009,-.15+j*.009),V(.144,.086-j*.009,-.11+j*.009),.005,.009,deep,rubber)
    panel(b,[[.043,.185,.18],[.128,.195,.141],[.131,.088,.114],[.064,.051,.144],[.029,.08,.17]],ceramic,1,.01)
    b.line(V(.059,.119,.176),V(.116,.141,.151),.005,aqua,glow,8)
    panel(b,[[.11,.203,.196],[.165,.179,.117],[.164,.163,.115],[.095,.19,.194]],orange,1,.0054)
  })
  panel(b,[[-.056,.068,-.181],[0,.08,-.197],[.056,.068,-.181],[.041,.004,-.165],[0,-.011,-.159],[-.041,.004,-.165]],night,-1,.009,.12,rubber)
  for(let j=0;j<3;j++)b.box(0,.006+.013*j,-.174-.006*j,.054+.009*j,.006,.007,titanium,alloy)
  panel(b,[[-.04,.059,.179],[0,.035,.158],[.04,.059,.179],[.033,.187,.197],[0,.19,.206],[-.033,.187,.197]],night,1,.01)
  for(let i=0;i<3;i++)b.box(0,.098+i*.022,.193+i*.004,.043,.009,.015,i===2?amber:aqua,glow)
}
const steelBlue=0x4261a5
// Torso axes remain aligned to the spine. Separate left and right breast
// plates slide aside during the charge and expose the emitter's focus rails.
function chest(b){
  shell(b,[[.151,.156,.116],[.258,.177,.142],[.388,.218,.153],[.513,.288,.173,0,-.009],[.61,.273,.158],[.682,.182,.124],[.699,.115,.119]],night,rubber,28,.728)
  collar(b,.671,.212,.142,.053,navy)
  collar(b,.698,.147,.123,.023,chrome)
  for(let i=0;i<5;i++)collar(b,.691+i*.021,.098,.091,.018,i===2?titanium:carbon)
  for(let i=0;i<4;i++){
    const k=i*.068,w=.143+.013*i,h=.131+.012*i
    shell(b,[[.134+k,w-.02,h-.017,0,-.006,0,0,-.037],[.153+k,w,h,0,-.011,0,0,-.044],
      [.177+k,w+.012,h+.008,0,-.009,0,0,-.045],[.219+k,w+.017,h+.002,0,-.002,0,0,-.044]],i===3?navy:marine,alloy,18,.754)
    for(const s of sides){
      const row=(x,y,z)=>V(s*x,y+.068*i+.124,z)
      b.beam(row(.012,.067,-h-.021),row(w*.74,.037,-h*.936),.009,.011,i===1?aqua:titanium,i===1?glow:alloy)
      b.beam(row(.019,.087,-h-.024),row(w*.85,.052,-h*.829),.027,.012,i===3?marine:navy,alloy)
      b.line(row(.018,.038,h+.008),row(w*.619,.009,h*.973),.013,titanium,alloy)
    }
  }
  perSide(b,()=>{
    pipe(b,[[.223,.493,.096],[.211,.39,.094],[.168,.24,.082],[.13,.13,.057]],.021,titanium)
    pipe(b,[[.227,.461,.122],[.193,.384,.141],[.167,.294,.119],[.111,.15,.119]],.014,night,rubber)
    side(b,[[.272,.603,-.084],[.287,.553,.09],[.212,.348,.13],[.17,.299,.04],[.183,.342,-.128]],navy)
    for(let i=0;i<3;i++){
      const x=.204-i*.018,y=.422-i*.067
      side(b,[[x+.027,y,-.107],[x+.041,y,.014],[x+.025,y-.043,.101],[x+.007,y-.074,.072],[x,y-.059,-.067]],i===0?ash:ceramic,.016)
      pipe(b,[[x+.02,y-.027,-.075],[x+.033,y-.026,.031],[x+.019,y-.049,.077]],.005,deep)
    }
    b.ell(.29,.549,0,.095,.128,.119,carbon,rubber,18,12)
    disc(b,.308,.568,-.002,.107,.083,titanium)
    pipe(b,[[.072,.69,.098],[.176,.658,.089],[.257,.663,.058],[.327,.627,.008]],.021,chrome)
    panel(b,[[.011,.681,.131],[.191,.706,.111],[.286,.646,.09],[.207,.574,.175],[.123,.369,.186],[.02,.323,.161]],navy,1,.023)
    panel(b,[[.013,.684,.145],[.133,.69,.147],[.228,.658,.129],[.129,.58,.192],[.019,.548,.198]],ceramic,1,.024)
    panel(b,[[.057,.353,.183],[.222,.495,.157],[.185,.387,.149],[.09,.264,.144],[.043,.29,.146]],titanium,1,.014)
    pipe(b,[[.051,.361,.185],[.164,.49,.18],[.207,.537,.163]],.008,aqua,glow)
    panel(b,[[.008,.382,-.189],[.196,.414,-.166],[.262,.548,-.131],[.228,.601,-.136],[.041,.616,-.18]],deep,-1,.014,.086,vent)
    b.beam(V(.048,.62,-.157),V(.135,.658,-.108),.042,.052,titanium,alloy)
  })
  // Back turbine spine, nested shutters and illuminated diagnostics.
  shell(b,[[.281,.039,.041,0,.144],[.367,.087,.072,0,.163],[.598,.091,.063,0,.174],[.683,.057,.042,0,.15]],night,alloy,12,.51)
  for(let i=0;i<6;i++){
    const y=.344+.049*i,z=.245-.021*(i<2?2-i:0),w=.042+.011*sin(i*.62)
    panel(b,[[-w,y+.027,z-.013],[-w-.012,y+.043,z-.006],[0,y+.036,z],[w+.012,y+.043,z-.006],[w,y+.027,z-.013],[0,y+.005,z]],i===4?ceramic:titanium,1,.009)
    b.box(0,y+.007,z+.004,w*1.36,.011,.014,i===5?amber:aqua,glow)
  }
  panel(b,[[-.056,.627,-.181],[0,.668,-.17],[.056,.627,-.181],[.104,.533,-.214],[.064,.405,-.216],[0,.325,-.205],[-.064,.405,-.216],[-.104,.533,-.214]],titanium,-1,.016)
  panel(b,[[0,.62,-.204],[.088,.531,-.236],[.055,.425,-.24],[0,.347,-.215],[-.055,.425,-.24],[-.088,.531,-.236]],deep,-1,.016,.132,glass)
  for(let i=-1;i<=1;i++){
    const x=i*.033,y=.486+Math.abs(i)*.019,l=i?.069:.102
    panel(b,[[x-.012,y+l-.007,-.26],[x+.003,y+l,-.26],[x+.012,y+.029,-.264],[x+.011,y-l*.42,-.262],[x,y-l,-.255],[x-.012,y-.023,-.26]],aqua,-1,.008,.1,core)
  }
}
function breast(b){
  panel(b,[[.04,.64,-.172],[.153,.69,-.119],[.281,.629,-.123],[.293,.541,-.142],[.191,.451,-.197],[.105,.424,-.226],[.06,.524,-.234]],ceramic,-1,.032,.097)
  panel(b,[[.042,.625,-.187],[.163,.666,-.149],[.248,.624,-.131],[.15,.61,-.21],[.078,.576,-.226]],cobalt,-1,.011)
  panel(b,[[.067,.56,-.237],[.253,.598,-.173],[.272,.549,-.17],[.172,.51,-.214],[.104,.5,-.24]],navy,-1,.009,.09)
  pipe(b,[[.082,.569,-.241],[.184,.595,-.212],[.242,.603,-.178]],.004,aqua,glow)
  for(let j=0;j<3;j++){
    const x=.163+.019*j
    pipe(b,[[x,.526+j*.005,-.225+j*.009],[x+.014,.559+j*.004,-.221+j*.009]],.004,orange)
  }
  panel(b,[[.065,.476,-.239],[.172,.47,-.211],[.248,.5,-.167],[.147,.397,-.203],[.061,.367,-.217]],cobalt,-1,.017)
  pipe(b,[[.074,.445,-.242],[.127,.434,-.216],[.193,.465,-.196]],.0052,chrome)
  panel(b,[[.076,.516,-.245],[.108,.427,-.237],[.053,.359,-.233],[.031,.344,-.224]],ceramic,-1,.008)
}
function belt(b){
  shell(b,[[-.131,.136,.098],[-.066,.204,.143],[.059,.203,.157],[.177,.144,.123]],carbon,rubber,20,.683)
  collar(b,.089,.192,.153,.065,navy)
  collar(b,.122,.175,.133,.016,titanium)
  panel(b,[[-.124,.099,-.151],[0,.063,-.18],[.124,.099,-.151],[.086,-.047,-.144],[.048,-.143,-.118],[-.048,-.143,-.118],[-.086,-.047,-.144]],marine,-1,.017)
  panel(b,[[-.081,.107,-.16],[.081,.107,-.16],[.05,.032,-.183],[0,.011,-.198],[-.05,.032,-.183]],ceramic,-1,.016)
  b.box(0,.061,-.196,.064,.017,.017,night)
  b.box(0,.061,-.208,.039,.007,.006,amber,glow)
  perSide(b,()=>{
    side(b,[[.189,.134,-.095],[.185,.126,.095],[.229,.023,.107],[.217,-.076,.089],[.225,-.12,-.064],[.211,.012,-.108]],ceramic,.028)
    panel(b,[[.106,.158,-.103],[.175,.132,-.094],[.22,.067,-.071],[.194,-.027,-.096],[.101,.034,-.147]],ash,-1)
    side(b,[[.216,.087,-.075],[.221,.061,.088],[.245,.015,.074],[.239,-.031,-.028],[.232,-.011,-.094]],cobalt,.013)
    disc(b,.248,.026,-.011,.025,.018,deep)
    disc(b,.259,.026,-.011,.014,.007,chrome)
    panel(b,[[.012,.107,.16],[.164,.139,.1],[.197,.034,.097],[.082,-.083,.134],[.017,-.037,.156]],navy,1,.013)
    b.line(V(.013,.085,.171),V(.118,.111,.144),.006,orange,alloy)
  })
}
function upper(b){
  b.ell(0,0,0,.107,.123,.12,night,rubber,20,14)
  shell(b,[[-.34,.07,.07],[-.261,.083,.09],[-.153,.106,.104],[-.057,.102,.114]],carbon,vent)
  shell(b,[[-.275,.072,.078],[-.232,.089,.1],[-.158,.1,.112],[-.028,.109,.114]],navy,alloy)
  panel(b,[[-.061,-.081,-.091],[.082,-.09,-.088],[.101,-.132,-.069],[.06,-.255,-.079],[0,-.26,-.095],[-.065,-.218,-.078]],ash,-1,.013)
  side(b,[[.114,-.076,-.092],[.117,-.093,.075],[.089,-.235,.065],[.067,-.272,-.038],[.097,-.186,-.081]],ceramic,.017)
  panel(b,[[-.077,-.11,.083],[.089,-.113,.084],[.089,-.224,.065],[.02,-.294,.064],[-.046,-.264,.078]],cobalt,1,.017)
  for(const x of [-.044,0,.044]){
    b.beam(V(x,-.296,.071),V(x,-.175,.119),.015,.012,titanium,alloy)
  }
  collar(b,-.267,.083,.085,.027,titanium)
  collar(b,-.282,.076,.083,.012,night)
  disc(b,.036,-.325,0,.08,.117,night,rubber)
  disc(b,.093,-.325,0,.064,.018,chrome)
  disc(b,.103,-.325,0,.047,.01,navy)
  disc(b,.109,-.325,0,.027,.008,titanium)
}
function shoulder(b){
  shell(b,[[-.142,.117,.129,.029,0,0,-.045],[-.068,.156,.157,.018],[.042,.157,.159,.014],[.112,.121,.124],[.142,.078,.091,-.011]],navy,alloy,18,.71)
  shell(b,[[-.071,.16,.159,.018,0,0,-.053],[.051,.175,.169,.021],[.118,.119,.143],[.153,.086,.091,-.017],[.167,.047,.042,-.024]],ceramic,enamel,16,.617)
  side(b,[[.139,.14,-.104],[.16,.122,.095],[.204,-.037,.14],[.172,-.158,.102],[.133,-.164,-.063],[.198,.018,-.128]],ceramic,.019)
  side(b,[[.19,.09,-.065],[.196,.041,.087],[.212,.003,.087],[.198,-.092,.032],[.194,-.031,-.116]],cobalt,.017)
  side(b,[[.206,.038,-.078],[.218,.008,.069],[.217,-.028,.05],[.202,-.004,-.064]],night,.008)
  pipe(b,[[.219,.022,-.062],[.226,.002,.041]],.0046,aqua,glow)
  for(const s of sides){
    const z=x=>s*x
    panel(b,[[-.039,.126,z(.128)],[.093,.102,z(.14)],[.168,.056,z(.124)],[.119,-.021,z(.153)],[-.042,-.051,z(.159)],[-.075,.037,z(.156)]],s>0?marine:ceramic,s,.012)
    panel(b,[[.022,.088,z(.168)],[.061,.081,z(.166)],[.127,.016,z(.158)],[.091,.017,z(.171)]],orange,s,.007)
    b.line(V(-.029,-.067,z(.163)),V(.074,-.028,z(.168)),.006,aqua,glow,7)
    for(let i=0;i<3;i++)b.box(-.021+i*.015,.036,z(.179),.006,.031-i*.004,.006,s>0?ceramic:navy)
  }
}
function gauntlet(b){
  shell(b,[[-.308,.058,.067],[-.251,.071,.078],[-.143,.089,.101],[.012,.063,.079]],night,rubber)
  shell(b,[[-.275,.067,.075],[-.208,.076,.091],[-.09,.104,.111],[-.026,.095,.109]],marine,alloy,14,.671)
  side(b,[[.091,.004,.078],[.088,-.051,-.079],[.071,-.197,-.081],[.064,-.286,-.031],[.095,-.263,.047],[.114,-.116,.094]],ceramic,.022)
  panel(b,[[.012,.033,.093],[.088,-.054,.099],[.079,-.19,.082],[.044,-.276,.072],[-.032,-.222,.093],[-.063,-.084,.108]],ceramic,1,.019)
  panel(b,[[.018,.017,.114],[.06,-.067,.118],[.044,-.146,.109],[.009,-.226,.099],[-.021,-.098,.123]],cobalt,1,.014)
  panel(b,[[.01,-.033,.129],[.027,-.067,.125],[.01,-.172,.12],[-.006,-.078,.13]],aqua,1,.004,.16,glow)
  panel(b,[[-.079,-.048,-.085],[.083,-.048,-.092],[.05,-.24,-.075],[0,-.276,-.071],[-.055,-.215,-.083]],navy,-1,.012)
  for(let j=0;j<4;j++)b.beam(V(.125-j*.005,-.096-j*.027,-.049),V(.121-j*.005,-.119-j*.027,.05),.012,.006,night,vent)
  collar(b,-.268,.083,.085,.027,deep)
  collar(b,-.282,.079,.083,.012,aqua,glow)
  collar(b,-.297,.068,.071,.025,titanium)
  b.ell(0,-.32,0,.052,.059,.052,night,rubber)
}
function hand(b){
  shell(b,[[0,.043,.044],[.035,.062,.047],[.09,.079,.047],[.134,.074,.036]],carbon,rubber,14,.666)
  panel(b,[[-.054,.044,.044],[-.012,.012,.045],[.051,.025,.04],[.071,.12,.033],[.026,.147,.034],[-.063,.127,.04]],ceramic,1,.011)
  panel(b,[[-.035,.043,.056],[.039,.04,.055],[.046,.086,.051],[0,.11,.055],[-.026,.077,.054]],marine,1,.006)
  b.line(V(0,.053,.062),V(.006,.082,.059),.005,aqua,glow)
  for(const [z,r,col,k] of [[-.037,.062,navy,alloy],[-.049,.052,titanium,alloy],[-.057,.045,deep,rubber],[-.061,.036,aqua,glow],[-.067,.026,0xe4ffff,core]])pod(b,0,.079,z,r,.011,col,k)
  for(let i=0;i<8;i++){
    const a=TAU*i/8
    pod(b,.046*cos(a),.079+.046*sin(a),-.064,.004,.008,chrome,alloy,7)
  }
}
function finger(b,l,w,thumb=false){
  b.ell(0,0,0,w,w,w,night,rubber,10,6)
  shell(b,[[.004,w*.87,w*.92],[.012,w,w],[l*.814,w*.86,w*.9],[l,w*.741,w*.81]],thumb?navy:ceramic,alloy,9,.69)
  b.box(0,l*.482,w*.905,w*1.52,l*.371,.008,cobalt)
  b.ell(0,l,0,w*.84,w*.91,w*.85,deep,rubber,10,6)
}
function nail(b,l,w){
  shell(b,[[.002,w*.81,w*.89],[.019,w,w],[l*.47,w*.931,w*.91],[l*.51,w*.704,w*.791],[l*.551,w*.91,w*.932],[l*.88,w*.799,w*.829],[l,w*.4,w*.465]],titanium,alloy,10,.74)
  b.box(0,l*.314,w*.84,w*1.4,l*.27,.006,ceramic)
  b.box(0,l*.706,w*.775,w*1.34,l*.29,.006,navy)
  b.box(0,l*.715,-w*.854,w*1.24,l*.303,.006,carbon,rubber)
}
function thigh(b){
  b.ell(0,-.024,0,.099,.124,.111,night,rubber,18,11)
  shell(b,[[-.474,.08,.09],[-.367,.097,.101],[-.163,.123,.145],[-.071,.112,.122],[-.01,.097,.119]],carbon,vent)
  shell(b,[[-.355,.107,.105],[-.21,.119,.144],[-.136,.129,.146],[-.091,.114,.134]],marine,alloy,18,.73)
  panel(b,[[-.074,-.077,-.12],[.073,-.073,-.119],[.092,-.143,-.119],[.076,-.298,-.104],[.002,-.393,-.113],[-.062,-.336,-.093],[-.092,-.206,-.103]],ceramic,-1,.021)
  panel(b,[[-.034,-.08,-.141],[.047,-.09,-.142],[.067,-.174,-.151],[.031,-.307,-.132],[-.017,-.335,-.12],[-.049,-.2,-.152]],navy,-1,.014)
  panel(b,[[.022,-.14,-.158],[.044,-.164,-.159],[.021,-.28,-.146],[-.004,-.294,-.142]],cobalt,-1,.008)
  side(b,[[.119,-.049,-.023],[.104,-.071,.093],[.118,-.182,.109],[.091,-.327,.072],[.101,-.387,-.02],[.115,-.269,-.107],[.124,-.146,-.087]],ceramic,.023)
  side(b,[[.141,-.106,.047],[.141,-.217,.077],[.122,-.318,.029],[.13,-.237,-.033],[.143,-.142,-.051]],cobalt,.012)
  pipe(b,[[.153,-.161,-.021],[.147,-.246,.011],[.132,-.279,.023]],.005,aqua,glow)
  panel(b,[[-.082,-.066,.109],[.055,-.037,.101],[.105,-.184,.096],[.095,-.292,.089],[.003,-.352,.113],[-.071,-.26,.108]],ash,1,.015)
  panel(b,[[.008,-.068,.144],[.076,-.124,.128],[.064,-.241,.133],[.02,-.318,.128],[-.031,-.265,.14],[-.042,-.176,.143]],marine,1,.018)
  for(let i=0;i<5;i++)b.box(.018,-.152-i*.025,.158-i*.002,.071-i*.005,.013,.013,deep,vent)
  for(const s of sides){
    b.line(V(s*.067,-.247,.115),V(s*.047,-.429,.069),.019,night,alloy,10)
    b.line(V(s*.058,-.339,.094),V(s*.036,-.478,.061),.014,chrome,alloy,10)
  }
  collar(b,-.36,.103,.109,.026,navy)
  collar(b,-.381,.097,.099,.017,titanium)
  disc(b,.01,-.474,0,.098,.165,carbon,rubber)
  disc(b,.1,-.474,0,.081,.037,titanium)
  disc(b,.123,-.474,0,.063,.011,marine)
  disc(b,.13,-.474,0,.036,.009,chrome)
  disc(b,.138,-.474,0,.017,.005,orange)
}
function shin(b){
  shell(b,[[-.464,.063,.069],[-.328,.08,.09,0,.021],[-.166,.108,.124,0,.027],[-.078,.093,.099],[.005,.077,.079]],navy,alloy)
  panel(b,[[-.076,.019,-.063],[0,.122,-.105],[.081,.028,-.076],[.087,-.046,-.078],[0,-.147,-.129],[-.071,-.068,-.095]],ceramic,-1,.029)
  panel(b,[[-.044,.01,-.113],[0,.069,-.126],[.054,.009,-.106],[0,-.081,-.151]],cobalt,-1,.012)
  panel(b,[[-.074,-.09,-.089],[0,-.147,-.128],[.092,-.066,-.073],[.064,-.344,-.069],[0,-.481,-.114],[-.058,-.38,-.08]],ceramic,-1,.022)
  pipe(b,[[.071,-.155,-.098],[.048,-.335,-.097],[.009,-.437,-.115]],.0062,titanium)
  side(b,[[.085,-.065,-.074],[.099,-.071,.121],[.116,-.217,.143],[.089,-.306,.066],[.067,-.449,-.042],[.071,-.396,-.071]],ceramic,.018)
  side(b,[[.118,-.143,-.02],[.122,-.113,.103],[.126,-.189,.106],[.083,-.384,.016],[.103,-.277,-.018]],navy,.011)
  pipe(b,[[.134,-.18,.056],[.119,-.238,.061],[.094,-.328,.021]],.006,aqua,glow)
  panel(b,[[-.084,-.112,.107],[-.014,-.047,.113],[.091,-.1,.129],[.103,-.199,.139],[.062,-.352,.111],[-.067,-.305,.117]],cobalt,1,.019)
  panel(b,[[-.058,-.123,.136],[-.01,-.089,.134],[.072,-.129,.144],[.055,-.259,.15],[.016,-.337,.133],[-.049,-.283,.132]],carbon,1,.011,.11,vent)
  for(let i=0;i<5;i++)b.box(.008,-.144-i*.024,.157,.094-.006*i,.012,.012,titanium,alloy)
  b.box(.009,-.274,.157,.039,.013,.014,aqua,glow)
  for(const s of sides)b.line(V(s*.046,-.295,.09),V(s*.043,-.437,.069),.012,chrome,alloy,10)
  collar(b,-.404,.074,.095,.036,titanium)
  collar(b,-.43,.074,.088,.018,marine)
  b.ell(0,-.461,0,.07,.081,.077,deep,rubber)
}
function boot(b){
  b.hull([[-.251,.054,.024,-.096],[-.215,.081,.052,-.081],[-.123,.086,.069,-.062],[-.039,.081,.1,-.025],[.06,.077,.099,-.025],[.116,.068,.072,-.056]],navy,rubber,16,.56)
  b.hull([[-.259,.059,.03,-.094],[-.206,.088,.045,-.082],[-.167,.09,.057,-.068],[-.133,.084,.049,-.058]],ceramic,enamel,14,.61)
  b.hull([[-.127,.085,.024,-.033],[-.073,.084,.032,-.005],[-.059,.078,.03,.003]],ash,alloy,14,.632)
  disc(b,.073,.004,0,.056,.031,titanium)
  disc(b,.092,.004,0,.039,.009,cobalt)
  disc(b,.1,.004,0,.016,.01,aqua,glow)
  b.hull([[.061,.08,.082,-.04],[.119,.081,.071,-.051],[.145,.069,.048,-.063]],ceramic,enamel,14,.58)
  b.box(0,-.069,.15,.086,.021,.009,night)
  b.box(0,-.066,.157,.048,.009,.006,orange,glow)
  for(let i=0;i<4;i++)b.box(0,-.126,-.224+i*.033,.153,.023,.022,deep,rubber)
  for(const [y,r,c,k] of [[-.12,.09,night,alloy],[-.134,.074,chrome,alloy],[-.141,.065,deep,alloy],[-.149,.055,aqua,glow],[-.153,.034,0xd9feff,glow]])b.drum(0,y,.018,r,.014,c,k,22,r*1.138)
}
function nacelle(b){
  // Shoulder pod, recessed missile well and gimballed thruster.
  shell(b,[[-.211,.043,.069],[-.13,.082,.077],[.096,.085,.086],[.17,.067,.061]],deep,alloy,16,.55)
  shell(b,[[-.141,.082,.084],[-.015,.096,.095],[.088,.091,.091],[.152,.081,.072]],navy,enamel,12,.48)
  side(b,[[.061,.172,-.066],[.096,.113,.081],[.094,-.075,.082],[.063,-.177,.013],[.091,-.083,-.076]],ceramic)
  panel(b,[[-.06,.155,.083],[.052,.165,.083],[.09,.043,.095],[.056,-.125,.088],[.011,-.174,.082],[-.068,-.134,.077]],ceramic,1,.011)
  panel(b,[[-.05,.116,.099],[.05,.135,.101],[.042,-.053,.108],[.012,-.129,.105],[-.049,-.08,.104]],navy,1,.012)
  for(let j=0;j<7;j++){
    const y=.089-j*.024
    b.beam(V(-.028,y,.114),V(.033,y+.011,.114),.012,.014,j===5?amber:titanium,j===5?glow:alloy)
  }
  for(const x of [-.034,0,.034]){
    b.drum(x,.164,.001,.015,.048,titanium,alloy,10,.037)
    b.drum(x,.191,.001,.012,.011,orange,glow,10,.029)
  }
  collar(b,-.154,.078,.079,.027,deep)
  collar(b,-.178,.066,.069,.019,chrome)
  collar(b,-.197,.07,.074,.019,marine)
  collar(b,-.211,.056,.058,.009,aqua,glow)
  b.drum(0,-.216,0,.036,.01,0xddffff,core)
}
function lid(b){
  shell(b,[[0,.083,.083],[.032,.081,.084],[.074,.066,.053,0,-.017,0,0,.02]],ceramic,enamel,12,.51)
  b.box(0,.021,.081,.113,.02,.011,marine)
  b.box(0,.021,.09,.072,.008,.006,aqua,glow)
  b.line(V(-.061,.057,.048),V(.061,.057,.048),.008,orange)
}
function vane(b){
  // Fold-out kestrel blades. A negative space channel runs between the
  // upper edge and the hollow swept spar.
  for(const direction of [-1,1]){
    const p=(outline,c,z=.02,k=enamel,d=.012)=>panel(b,outline.map(([x,y,h=0])=>[x,y,(z+h)*direction]),c,direction,d,.065,k)
    p([[-.035,.007],[.188,.186],[.447,.317],[.641,.323],[.296,.122],[.107,-.049]],navy,.018,alloy,.024)
    p([[.074,.158],[.319,.403],[.747,.591],[.508,.383],[.212,.25],[.123,.112]],ceramic,.034)
    p([[.219,.298],[.335,.389],[.677,.546],[.473,.406],[.341,.371]],cobalt,.042)
    p([[.135,.091],[.436,.224],[.591,.26],[.40,.094],[.12,.01]],ceramic,.037)
    p([[.285,.13],[.504,.228],[.57,.237],[.427,.15],[.348,.117]],marine,.049)
    p([[.075,.004],[.14,.125],[.323,.229],[.219,.071]],cobalt,.049)
    p([[.115,.069],[.213,.166],[.269,.193],[.205,.113]],aqua,.063,glow,.005)
    p([[.543,.448],[.628,.503],[.661,.543],[.604,.51]],orange,.047)
    for(let j=0;j<5;j++){
      const x=.179+j*.021,y=.231+j*.019
      b.beam(V(x,y,.048*direction),V(x-.018,y-.043,.048*direction),.009,.009,navy,alloy)
    }
    pipe(b,[[.236,.269,direction*.041],[.423,.345,direction*.042],[.589,.443,direction*.035]],.0066,aqua,glow)
    pipe(b,[[.187,.037,direction*.031],[.401,.099,direction*.034],[.504,.174,direction*.045]],.0053,aqua,glow)
    pod(b,.059,.061,.053*direction,.069,.045,titanium)
    pod(b,.059,.061,.082*direction,.047,.024,night)
    pod(b,.059,.061,.096*direction,.03,.014,aqua,glow)
    pod(b,.059,.061,.106*direction,.018,.008,navy)
  }
  pipe(b,[[.081,.132,0],[.311,.381,0],[.724,.585,0]],[.02,.016,.004],chrome)
}
function rudder(b){
  panel(b,[[.012,.015,.018],[.103,.022,.037],[.327,-.18,.01],[.546,-.524,.018],[.271,-.392,.034],[.082,-.19,.02]],navy,1,.042)
  for(const q of [-1,1]){
    const face=(pts,c,z)=>panel(b,pts.map(([x,y])=>[x,y,z*q]),c,q,.01)
    face([[.051,-.063],[.12,-.027],[.307,-.206],[.509,-.482],[.301,-.347],[.219,-.23]],ceramic,.049)
    face([[.14,-.18],[.22,-.203],[.332,-.391],[.27,-.361]],cobalt,.055)
    face([[.327,-.271],[.397,-.365],[.419,-.404],[.366,-.36]],orange,.061)
    pipe(b,[[.149,-.214,.065*q],[.229,-.319,.063*q],[.416,-.462,.047*q]],.0052,aqua,glow)
  }
}
const nozzleVertex=`
  varying vec2 st;
  void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`
const nozzleFragment=`
  varying vec2 st;
  uniform float clock,rush;
  void main(){
    float y=st.y, x=st.x;
    float ripple=.38+.37*cos(x*50.2655+3.*y+clock*2.4)+.25*sin(x*125.6637-y*3.+clock*6.27);
    float taper=pow(max(.001,1.-y),1.7);
    float thrust=pow(.5+.5*sin(42.*y-clock*30.),4.);
    vec3 color=mix(vec3(.09,.32,2.1),vec3(.125,1.88,2.44),taper);
    color+=vec3(1.7,1.41,1.)*pow(taper,4.);
    gl_FragColor=vec4(color,(.43+.27*ripple+.19*thrust+rush*.18)*taper);
  }`
function loc(parent,x=0,y=0,z=0){
  const v=new T.Group()
  parent.add(v);v.position.set(x,y,z)
  return v
}
const rotX=a=>new T.Quaternion().setFromAxisAngle(X,a)
const inv=new T.Quaternion()
const aimMatrix=new T.Matrix4()
const zero=V()
function turn(joint,target,factor){
  joint.parent.getWorldQuaternion(inv).invert()
  joint.quaternion.slerp(inv.multiply(target),factor)
  joint.updateMatrix()
}
function aimAt(d){
  aimMatrix.lookAt(zero,d,Math.abs(d.y)>.996?Z:Y)
  return new T.Quaternion().setFromRotationMatrix(aimMatrix)
}
export function buildSuit(r){
  const root=loc(r.scene)
  root.name='白隼 · K-09'
  root.visible=false
  const mat=coating(r)
  const nozzles=[]
  const nozzleMat=new T.ShaderMaterial({uniforms:{clock:r.u.clock,rush:{value:0}},
    vertexShader:nozzleVertex,fragmentShader:nozzleFragment,transparent:true,
    depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending})
  const plume=new T.CylinderGeometry(.0335,1,1,22,8,true)
  plume.rotateZ(PI);plume.translate(0,-.5,0)
  function jet(parent,x,y,z,size,kind){
    const item=new T.Mesh(plume,nozzleMat)
    item.name=kind+' · 离子尾焰'
    item.layers.set(4)
    item.position.set(x,y,z)
    parent.add(item)
    nozzles.push({item,kind,size})
    return item
  }
  function joint(parent,name,x,y,z,make,s=1,...args){
    const b=new Batch('K-09 · '+name)
    make(b,...args)
    const obj=b.bake(parent,mat,4)
    if(s<0)obj.geometry.scale(-1,1,1)
    obj.position.set(x*s,y,z)
    obj.layers.enable(5)
    return obj
  }
  const pelvis=joint(root,'骨盆',0,0,0,belt)
  const spine=joint(pelvis,'柔性脊柱',0,0,0,chest)
  const head=joint(spine,'光学目镜',0,.746,-.016,helmet)
  const heart=loc(spine,0,.489,-.267)
  const limbs=sides.map(s=>{
    const slide=joint(spine,'聚焦舱盖',0,0,0,breast,s)
    const thighNode=joint(pelvis,'髋',.124,-.027,0,thigh,s)
    const knee=joint(thighNode,'膝',0,-.474,0,shin,s)
    const foot=joint(knee,'踝',0,-.461,0,boot,s)
    const arm=joint(spine,'肩',.351,.555,-.004,upper,s)
    const paul=joint(spine,'浮动肩甲',.352,.576,-.001,shoulder,s)
    const elbow=joint(arm,'前臂',0,-.325,0,gauntlet,s)
    const wrist=joint(elbow,'手掌',0,-.321,0,hand,s)
    const palm=loc(wrist,0,.079,-.072)
    const digits=[[-.055,.067,.021,.058,.067],[-.049,.13,.017,.054,.064],[-.016,.133,.0178,.059,.068],[.019,.132,.017,.054,.063],[.051,.126,.015,.047,.054]].map(([x,y,w,l,d],i)=>{
      const knuckle=joint(wrist,'指根 '+i,x,y,-.008,finger,s,l,w,i===0)
      const tip=joint(knuckle,'指尖 '+i,0,l,0,nail,s,d,w*.922)
      return {knuckle,tip,i}
    })
    const pod=joint(spine,'矢量推进器',.157,.514,.229,nacelle,s)
    const podLid=joint(pod,'弹仓',0,.159,0,lid,s)
    const rail=loc(pod,0,.193,0)
    const wing=joint(pod,'展翼',.075,.02,.055,vane,s)
    const feather=joint(pod,'折叠尾翼',.036,-.029,.05,rudder,s)
    const wtip=loc(wing,s*.723,.572,0)
    const bootJet=jet(foot,0,-.152,.019,.065,'足底')
    const packJet=jet(pod,0,-.215,0,.062,'背部')
    const palmJet=jet(wrist,0,.079,-.065,.038,'掌心')
    palmJet.rotation.x=PI*.5
    return {s,slide,thigh:thighNode,knee,foot,arm,paul,elbow,wrist,palm,digits,pod,podLid,rail,wing,feather,wtip,bootJet,packJet,palmJet}
  })
  // First-person arms share the gauntlet, wrist and phalange buffers with
  // the full rig. Their own camera-space skeleton prevents head clipping.
  const sleeves=loc(r.scene)
  sleeves.name='白隼 · 面罩内视角'
  sleeves.visible=false
  const hands=limbs.map(l=>{
    const forearm=l.elbow.clone(false),palm=l.wrist.clone(false)
    for(const mesh of [forearm,palm]){
      mesh.layers.set(4)
      sleeves.add(mesh)
    }
    const digits=l.digits.map(d=>{
      const knuckle=d.knuckle.clone(false),tip=d.tip.clone(false)
      knuckle.layers.set(4);tip.layers.set(4)
      palm.add(knuckle);knuckle.add(tip)
      return {knuckle,tip,i:d.i}
    })
    return {forearm,palm,digits,origin:loc(palm,0,.079,-.073)}
  })
  function visor(p,f={}){
    sleeves.visible=p.armored&&p.view===2&&!p.landscape
    if(!sleeves.visible)return
    const c=p.r.camera,t=p.clock,zoom=Math.tan(c.fov*PI/360)
    sleeves.position.copy(c.position)
    sleeves.quaternion.copy(c.quaternion)
    const tall=clamp((1.27-c.aspect)/.882,0,1)
    const power=f.beamPower||0,coat=f.guarding||0
    for(const [index,{palm,forearm,digits}] of hands.entries()){
      const s=index?1:-1,h=f.hands?.[index]
      const fire=h?.amount||0,kick=h?.kick||0
      const punch=index?(f.strike||0)*(1-fire):0
      const open=clamp(fire+coat*.63+power*.88,0,1)
      const speed=p.speedBlend,spread=.682+.049*speed+.036*power-(.312-tall*.114)*fire-.401*punch
      const z=.549+.118*fire+.088*punch-.071*kick-.046*coat
      const y=-.816+.463*fire+.127*coat+.02*power+.361*punch-.06*speed
      const stride=Math.sin((f.gait||0)+index*PI)*(f.stride||0)
      const size=(1-.509*tall)*zoom/.71
      palm.scale.setScalar(size)
      forearm.scale.setScalar(size)
      palm.position.set(s*spread*zoom*z*c.aspect+.012*p.roll,
        y*zoom*z+.008*Math.sin(t*2.78+index)+.017*stride,-z)
      palm.rotation.set(-.884+.963*fire+.357*coat-.504*punch-.109*speed+.127*kick,
        s*(.344-.221*fire+power*.212),s*(.358-.432*fire+.19*coat+.193*power),'YXZ')
      forearm.rotation.set(1.937+.211*fire-.05*coat,s*(.37+.176*fire),s*.062,'YXZ')
      forearm.position.copy(palm.position).add(V(0,.321*size,0).applyQuaternion(forearm.quaternion))
      for(const {knuckle,tip,i} of digits){
        const flex=lerp(1.429+.16*speed,.081,open*(1-punch))
        knuckle.rotation.set(-flex*(i?.84:.492),i?.052:.296*s,s*(i===0?1.002:(2.52-i)*(.093+.11*open)))
        tip.rotation.x=-(i?.776:.562)*flex
      }
    }
    sleeves.updateMatrixWorld(true)
  }
  const mids=[0x224bca,0x00bcee,0xc49847,0x0ab593,0x914ef0,0xadc2d1,0x31415a,0x0ad7cc]
  const paints=[]
  root.traverse(m=>{
    const attr=m.geometry?.getAttribute('pigment')
    if(!attr)return
    const ar=attr.array,list=[]
    for(let i=0;i<ar.length;i+=4){
      const c=(ar[i]<<16)+(ar[i+1]<<8)+ar[i+2]
      if(c===cobalt||c===ceramic||c===marine)list.push(i,c)
    }
    if(list.length)paints.push({attr,list})
  })
  let cur=-1
  function paint(id){
    if(cur===id)return
    cur=id
    const c=mids[id]||mids[0]
    for(const {attr,list} of paints){
      const ar=attr.array
      for(let i=0;i<list.length;i+=2){
        const j=list[i],part=list[i+1],scale=part===marine?.59:1
        const v=part===ceramic?(id===6?0x243248:id===5?0xe9f1fd:ceramic):id?c:part
        const k=id?scale:1
        ar[j]=(v>>16)*k;ar[j+1]=((v>>8)&255)*k;ar[j+2]=(v&255)*k
      }
      attr.needsUpdate=true
    }
  }
  function pose(p,f={}){
    const t=p.clock,lift=clamp(p.motion.y/40,-1,1)
    const speed=clamp(p.speed/119,0,1)
    const zspeed=forward(p.yaw).dot(p.motion)
    const glide=clamp(zspeed/96,0,1),rush=f.rush||0
    const beam=f.beamPower||0,guard=f.guarding||0,launch=f.launching||0
    const drawing=max(f.hands?.[0]?.amount||0,f.hands?.[1]?.amount||0)
    const firing=max(beam,drawing),aim=f.look
    const settle=f.ground||0,land=f.landing||0
    const extra=f.deploy||0,stride=f.stride||0
    const unfold=smooth(((f.intro||0)-1.48)/1.25)
    const lean=clamp(glide*1.24+.126*rush,.0,1.386)*(1-.85*beam-.21*drawing)
    const yaw=aim?heading(aim):p.yaw
    const turnY=angleDiff(yaw,p.yaw)*firing
    const breath=.015*sin(t*2.2)
    const suitPitch=p.pitch*.88*(1-firing*.95)-lean+.055*lift+.038*sin(1.46*t)*(1-settle)-land*.22
    root.position.copy(p.p).y+=(.056*sin(t*1.97)+.012*sin(t*4.3))*(1-settle)*(1-speed)-land*.239
    root.rotation.set(suitPitch,-p.yaw-turnY*.87+(f.reveal||0)*2.43,p.roll*.92+.018*sin(t*1.59)*(1-settle),'YXZ')
    pelvis.rotation.set(.023*cos(t*2.6),.073*(1-glide),0)
    spine.rotation.set(-.026+breath+.21*beam-.224*land,-.092-turnY*.13,.015*sin(1.79*t)-.079*p.spin)
    head.rotation.set(min(1.116,lean*.843)+.039*sin(t*1.53)-.018-.112*beam+.12*land-.257*unfold,
      .07*sin(t*.972)-.167*p.spin,.075*p.roll+.021*sin(t*1.28),'YXZ')
    mat.uniforms.charge.value=beam
    mat.uniforms.throttle.value=rush
    mat.uniforms.surge.value=guard
    nozzleMat.uniforms.rush.value=rush
    const liftPower=clamp(lift,0,1)
    const charge=(f.strike||0)*(1-firing)
    const fist=p.motion.lengthSq()>.49?p.motion.clone().normalize():forward(p.yaw)
    for(const [index,a] of limbs.entries()){
      const s=a.s,idle=1-glide
      const hand=f.hands?.[index]
      const reach=hand?.amount||0
      const weight=settle*stride,walk=sin((f.gait||0)+index*PI)
      a.slide.position.set(s*beam*.047,beam*.019,-.013*beam)
      a.slide.rotation.z=-s*.016*beam
      const bend=(.36-.176*s)*idle*(1-settle)+.028+.19*lean+.072*liftPower
      const knees=land*(1.12+.34*s)+weight*(.54+.39*max(0,walk))
      a.thigh.rotation.set(bend+.046*(1-settle)+.54*knees+.426*weight*walk+.081*(1-settle)*sin(t*2.37+s),
        -.083*s,s*(.104+.109*idle+.185*beam+.145*guard+.075*land-.101*settle))
      a.knee.rotation.x=-(1.35*bend+.208*(1-settle)+knees+.121*beam)
      a.foot.rotation.set(.073+.196*idle-.052*glide+lift*.13+.42*knees-.374*weight*walk-.181*settle,.03*s,-s*.076)
      a.pod.rotation.set(-.056+.073*lift,.092*s,-s*(.109+.144*guard))
      a.podLid.position.set(0,.159,.091*launch)
      a.podLid.rotation.x=1.109*launch
      a.wing.rotation.set(.367-.2*glide-.24*launch,s*(-.136-.255*glide-.773*unfold),s*(.218-1.75*unfold-.674*glide-.167*drawing+.118*beam-.293*launch+.038*sin(t*2.7)),'YXZ')
      a.feather.rotation.set(-.184+.128*glide,s*(-.382-.03*glide),s*(-.318-.64*unfold+.938*glide+.42*guard))
      a.paul.rotation.set(-.272*glide+.246*reach,-s*.2*reach,s*(.05+.325*reach+.295*beam+.244*guard))
      a.arm.rotation.set(-.21-.18*glide-.28*beam-.056*lift+.009*s-.218*weight*walk+.03*sin(t*1.85+s),
        -.07*s,s*(.237+.146*idle+.341*guard+.216*beam+.041*sin(t*1.7)+.03*s))
      a.elbow.rotation.set(.287-.17*glide+.325*guard+.07*s+.049*sin(t*2.15+s)+.213*weight,.168*s,.081*s)
      a.wrist.rotation.set(-1.682-.069*s+.121*sin(t*2.19)-settle*.82,.029*s,.074*s)
      const punch=s>0?charge:0
      if(punch>.001){
        const q=aimAt(fist)
        const recoil=f.knockback||0
        turn(a.arm,q.clone().multiply(rotX(1.461-.79*recoil)),punch)
        turn(a.elbow,q.clone().multiply(rotX(1.682+.66*recoil)),punch)
        turn(a.wrist,q.clone().multiply(rotX(-1.56)),punch)
      }
      if(reach>.001&&hand?.dir){
        const q=aimAt(hand.dir)
        turn(a.arm,q.clone().multiply(rotX(1.303-.236*hand.kick)),reach)
        turn(a.elbow,q.clone().multiply(rotX(1.751+.233*hand.kick)),reach)
        turn(a.wrist,q,reach)
      }
      for(const {knuckle,tip,i} of a.digits){
        const curl=.25+.71*glide+.23*settle+.23*guard
        const flex=lerp(lerp(curl,1.744,punch),.107,reach)
        knuckle.rotation.set(-flex*(i?.744:.521),i?0:.341*s,s*(i===0?1.129:(2.5-i)*(.077+.096*reach)))
        tip.rotation.x=-(i?.7:.51)*flex
      }
      const pump=1+.073*sin(52*t+s)+.051*cos(73*t+.4*s)
      const thrust=(.487+liftPower*.59+glide*.885+rush*1.31)*pump*(1-.989*settle)
      a.bootJet.scale.set(.076,thrust,.082)
      a.packJet.scale.set(.076,.719*thrust+.166*extra,.082)
      a.palmJet.scale.set(.044,(.248+glide*.852+.141*guard+.239*liftPower)*pump*(1-reach)*(1-settle),.041)
      a.palmJet.visible=reach<.356&&settle<.78&&punch<.142
      a.bootJet.visible=a.packJet.visible=settle<.98
    }
    root.updateMatrixWorld(true)
  }
  return {root,pelvis,spine,head,limbs,heart,pose,paint,mat,nozzles,visor,sleeves,hands}
}
