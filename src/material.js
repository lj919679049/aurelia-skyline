import * as T from '../lib/three.module.js'
import {skyHeader} from './sky.js'
export const worldVertex=`
  uniform float clock;
  attribute vec4 spec;
  attribute vec4 pigment;
  varying vec4 data;
  varying vec3 normalW, base, wPos;
  void main(){
    data=spec; base=pigment.rgb;
    mat4 mv=modelMatrix;
    #ifdef USE_INSTANCING
      mv=mv*instanceMatrix;
    #endif
    wPos=(mv*vec4(position,1.)).xyz;
    #ifdef USE_INSTANCING
      if(abs(spec.z-22.5)<.61 || abs(spec.z-8.)<.01 || spec.z==34.){
        float t=clock*1.71+dot(mv[3].xz,vec2(.188,.113));
        float sway=.59*sin(t+position.y*.38)+.244*sin(1.93*t+position.z);
        float k=spec.z==23.?spec.y*.141:spec.z==34.?(.028+.146*spec.y):.103;
        if(spec.z==34.)wPos.y+=.061*spec.y*sin(t*2.02+position.x*1.43+position.z*.58);
        wPos.xz+=vec2(sway,sin(t*.93))*(k*smoothstep(.33,5.24,position.y));
        base*=.987+.092*sin(dot(mv[3].xz,vec2(.943,.359)));
      }
    #endif
    normalW=normalize(mat3(mv)*normal);
    gl_Position=projectionMatrix*viewMatrix*vec4(wPos,1.);
  }
`
export const sunShadow=`
  uniform mat4 sunMatrix,fineMatrix;
  uniform highp sampler2DShadow shadowTex,nearShadow;
  uniform float shadowTexel,nearTexel;
  float pcf4(highp sampler2DShadow tex,vec3 p,float stepSize){
    vec2 s=vec2(.826*stepSize,.299*stepSize);
    vec3 a=vec3(s,0.),b=vec3(-s.y,s.x,0.);
    return .25*(texture(tex,p+a)+texture(tex,p-a)+texture(tex,p+b)+texture(tex,p-b));
  }
  float shadowAt(vec3 p,vec3 n){
    if(night>.984)return .941;
    vec3 t=(sunMatrix*vec4(p+n*.39,1.)).xyz*.5+.5;
    float bound=max(abs(t.x-.5),abs(t.y-.5));
    if(bound>.498||t.z<=.001||t.z>.999)return 1.;
    t.z-=.000138;
    float v=texture(shadowTex,t);
    if(quality>.5){
      vec3 fine=(fineMatrix*vec4(p+n*.064,1.)).xyz*.5+.5;
      float s=max(abs(fine.x-.5),abs(fine.y-.5));
      if(s<.498){
        fine.z-=.000041;
        float precise=pcf4(nearShadow,fine,nearTexel*1.23);
        v=mix(precise,v,smoothstep(.396,.496,s));
      }else if(distance(cameraPosition,p)<610.){
        v=pcf4(shadowTex,t,shadowTexel*.805);
      }
    }
    return mix(v,1.,smoothstep(.47,.499,bound));
  }
`
const surfaceCode=`
  varying vec4 data;
  varying vec3 normalW, base, wPos;
  uniform sampler2D atlas,leafAtlas,rooms;
  uniform samplerCube localEnvironment;
  uniform float envReady;
  uniform vec3 envOrigin;
  uniform vec4 blast;
  float edge(float v,float h){
    float f=max(.0001,fwidth(v));
    return 1.-smoothstep(h-f*.5,h+f*.5,abs(fract(v+.5)-.5));
  }
  float stripe(float x,float center,float halfWidth){
    return 1.-smoothstep(.65*halfWidth,halfWidth,abs(fract(x)-center));
  }
  vec3 skyReflect(vec3 R){
    float t=R.y;
    vec3 env=air(R);
    if(t>0.){
      vec3 w=texture2DLodEXT(weather,sphereUV(R),2.65).rgb;
      env=mix(env,cloudColor(w,R),w.r*smoothstep(.04,.22,t)*.88);
    }else{
      // An environment proxy below the skyline, shaded as recessed blocks.
      float ang=atan(R.x,R.z);
      vec2 q=vec2(ang*19.,R.y*12.);
      float city=hash(floor(q*vec2(1.,2.1)));
      float highrise=hash(vec2(floor(q.x),.725));
      vec3 ground=mix(vec3(.12,.21,.27),vec3(.41,.47,.53),city);
      ground*=1.-.74*night;
      ground+=vec3(1.,.805,.452)*step(.947,city)*night;
      env=mix(ground,rim,.23*exp(3.*t));
    }
    return env;
  }
  vec3 reflectSkyline(vec3 R){
    if(envReady>.5){
      vec3 dir=R+(wPos-envOrigin)*.00175;
      return textureCube(localEnvironment,dir).rgb;
    }
    return skyReflect(R);
  }
  vec3 sunSpec(vec3 R,float sharp,float vis){
    float l=sat(dot(R,sun));
    return (light+.14*vec3(.7,.87,1.))*vis*(2.5*pow(l,sharp)+.33*pow(l,sharp*.12));
  }
  vec3 lights(float tint){
    return mix(mix(vec3(1.25,.821,.382),vec3(1.13,.997,.754),smoothstep(.18,.65,tint)),
               vec3(.38,.876,1.2),smoothstep(.7,.93,tint));
  }
  float softPanel(float d){
    float w=clamp(fwidth(d)*.54,.001,.073);
    return smoothstep(-w,w,d);
  }
  vec3 express(vec3 shell,vec3 n,vec3 R,vec3 V,vec3 energy,float vis,float fr){
    float a=abs(data.x);
    float z=data.y;
    float cab=abs(data.w);
    float taper=1.-smoothstep(-11.43,.25,z);
    float y=a+.074*cab*taper;
    vec3 dark=vec3(.034,.076,.132)*(.35+energy);
    vec3 alloy=vec3(.249,.322,.392)*energy;
    float shade=softPanel(y-2.47);
    shell=mix(shell,dark+alloy*.36,shade);
    shell=mix(shell,alloy,softPanel(.021-abs(y-2.404)));
    shell=mix(shell,dark*1.48,softPanel(.046-abs(y-2.073)));
    shell=mix(shell,vec3(1.,.487,.112)*(.35+.74*energy),softPanel(.021-abs(y-2.146)));
    shell*=1.-.361*softPanel(.009-abs(y-1.322));
    if(cab>.5 && z<.53){
      // Rounded wraparound windscreen and the recessed rubber seal.
      float crown=pow(a*.855,3.84);
      float nose=z+9.284-crown;
      float back=-z-1.565+1.334*smoothstep(.48,1.56,a);
      float side=(1.691-a)*2.-.112*smoothstep(-5.,-1.,z);
      float inside=min(back,min(side,nose));
      inside-=.156*exp(-abs(side-back)*2.35);
      float reflectance=.31+.41*fr;
      vec3 horizon=reflectSkyline(R)*vec3(.77,.872,.972);
      vec3 glass=vec3(.02,.074,.098)*(.26+.91*ambient)+horizon*reflectance;
      glass+=sunSpec(R,385.,vis)*.78;
      float pillar=abs(z+5.37+.97*cos(a*1.649));
      float midpost=1.-smoothstep(.007,.019,a);
      float brace=softPanel(.061-pillar);
      glass=mix(glass,vec3(.013,.037,.053)+.184*horizon,.91*max(brace,midpost));
      float pane=smoothstep(.09,1.39,nose)*smoothstep(.07,1.58,back);
      glass+=vec3(.025,.092,.104)*pane*(1.-smoothstep(.56,1.044,abs(a-.649)))*(.2+.8*night);
      shell=mix(shell,alloy,softPanel(inside+.101));
      shell=mix(shell,vec3(.028,.048,.063),softPanel(inside+.061));
      shell=mix(shell,glass,softPanel(inside-.07));
      // Wing insignia on the hood.
      float mark=abs(z+10.432-1.512*a);
      float logo=softPanel(min(.109-mark,.349-a));
      shell=mix(shell,vec3(0.,.58,.639)*(.42+energy*.681),logo);
      // Two continuous pairs of tapered running lights.
      float u=clamp((z+11.59)/4.05,0.,1.);
      float track=abs(a-(1.49-.173*u+.081*sin(6.283*u)));
      float band=.168*(1.-u)+.046;
      float end=min(z+11.603,-7.59-z);
      shell=mix(shell,dark,softPanel(min(end,band-track)));
      float lens=softPanel(min(end-.067,.42*band-track));
      vec3 lamp=data.w<0.?vec3(1.875,.069,.021):vec3(1.79,1.663,1.29);
      shell=mix(shell,lamp*(.84+.31*night),lens);
    }
    return shell;
  }
  // Recess a slab of interior space behind the curtain wall. Intersect the
  // viewing ray with its floor, walls or back wall using the first positive hit.
  float apartment(vec3 n,vec3 V,vec2 f,vec2 key,float lod){
    vec3 side=vec3(n.z,0.,-n.x);
    side/=max(.01,length(side));
    float z=max(.083,dot(n,V));
    vec2 ray=-vec2(dot(V,side),V.y)/z;
    vec2 t=(step(vec2(0.),ray)-f)/(ray+vec2(.000001));
    float recess=.716;
    float d=max(.0,min(recess,min(t.x,t.y)));
    vec2 hit=clamp(f+ray*d,.022,.978);
    vec2 baseKey=floor(vec2(hash(key+.61),hash(key*1.27+.73))*8.);
    vec2 uv=(baseKey+hit)*.125;
    float back=textureLod(rooms,uv,clamp(lod,0.,6.)).r;
    if(t.x<recess||t.y<recess){
      float light=.52;
      float side=abs(hit.y-.5);
      if(t.x<t.y){
        float wallDivider=step(.56,hash(key*1.011+.185));
        float tall=step(.7,smoothstep(.038,.43,hit.y));
        light*=.782-.216*side;
        if(d>.28 && d<.61)light*=1.-wallDivider*(.14+.25*(1.-tall));
      }else{
        float fixture=1.-smoothstep(.022,.055,abs(hit.x-.5));
        float sky=step(.51,hit.y);
        light=.216+sky*(.48+.41*fixture);
      }
      back=light*(.77+.22*d);
    }
    return back;
  }
  vec3 curtainWall(vec3 n,vec3 R,vec3 V,float exposure,float fr,float dist){
    vec2 w=data.xy;
    vec2 deriv=fwidth(w);
    vec2 p=floor(w);
    float a=hash(p+data.w*23.);
    float row=hash(vec2(p.y,13.43+data.w*31.));
    float pair=hash(floor(w*vec2(.35,1.))+data.w);
    float b=hash(vec2(floor(w.x*.54),.564));
    float occupancy=mix(a,pair,.62);
    vec3 tint=base*mix(.68,1.05,row);
    vec3 r=R;
    r.xz+=(b-.48)*.016;
    r.y+=(row-.5)*.021;
    vec3 env=skyReflect(r);
    // Slight rolling distortion of reflected towers in multi-pane glass.
    float facet=sin(19.*r.x+11.*r.z+.43*w.y);
    float scale=.418+.41*fr+.05*facet;
    float towerMask=1.-smoothstep(.02,.24,r.y-.16*sin(20.*r.x+17.*r.z));
    float tower=hash(vec2(floor(atan(r.x,r.z)*7.),.224));
    env*=1.-.56*towerMask*step(.38,tower);
    vec3 s=tint*(.66-.34*night)*(.66+.34*exposure)+scale*env*(.71+.26*b);
    s*=.742+.162*pair+.089*a;
    vec3 spec=sunSpec(r,390.,exposure);
    // Broad specular lobes from vertical mullions catch the sun at street level.
    float gleam=pow(sat(dot(normalize(r.xz),normalize(sun.xz))),132.);
    s+=gleam*light*.246*exposure*(.62+.38*b);
    s+=smoothstep(.974,.995,dot(r,sun))*light*.167*exposure;
    vec2 f=fract(w);
    // Drop ceiling, mullions, lightly striped interior blinds and lit rooms.
    float blinds=step(.7,a)*smoothstep(.24,.39,f.y)*(.5+.5*cos(f.y*40.));
    float show=1.-smoothstep(.35,1.2,max(deriv.x,deriv.y));
    float room=smoothstep(.594,.679,occupancy)*(1.-smoothstep(.944,.967,occupancy));
    float belt=smoothstep(.878,.917,f.y)-smoothstep(.941,.971,f.y);
    float lamp=room*(.54+.47*row)*(.538+.197*f.y+blinds*.237+belt*.454);
    if(dist<538. && show>.004){
      float depth=1.-smoothstep(204.,535.,dist);
      float detail=apartment(n,V,f,p+data.w*52.,log2(.1+116.*max(deriv.x,deriv.y)));
      float office=.134+1.133*detail;
      float windowLit=(.142+.146*blinds+.61*office+belt*.366)*room*(.63+.492*row);
      lamp=mix(lamp,windowLit,depth*show);
      s*=1.+depth*show*(detail-.46)*.436;
      s+=vec3(.124,.081,.045)*detail*room*depth*show*(1.-night);
    }
    lamp=mix(.077,lamp,show);
    float glow=smoothstep(.012,.77,night);
    s=s*(1.-.14*blinds*show)+lamp*lights(hash(p+vec2(.1,2.9)))*(.031+glow*.979);
    s+=spec*mix(.41,.92,row);
    float slender=fract(data.w);
    float fx=edge(w.x,.019+.013*slender)*show;
    float fy=edge(w.y,.038+.027*slender);
    float fins=edge(w.x*.25,.017)*smoothstep(.45,.71,slender);
    float showLine=1.-smoothstep(.32,.85,deriv.y);
    float trim=max(max(fx,fy*showLine),fins*(1.-smoothstep(.81,2.45,deriv.x)));
    vec3 metal=mix(vec3(.52,.64,.73),vec3(.991,.893,.738),.7*slender);
    vec3 bars=metal*(.68*ambient+light*(.18+.54*sat(dot(n,sun)))*exposure)+spec*.33;
    s=mix(s,bars,trim*.87);
    float band=edge(w.y*.2,.0154)*(1.-smoothstep(1.,3.4,deriv.y));
    s=mix(s,bars*(1.+.2*slender)+vec3(.54,.419,.303)*glow,band*.752);
    // Four architectural glazing families. Recessed apartment loggias,
    // ribbed bronze bays, cool prisms and plaster infill have different
    // proportions as well as independent spectral responses.
    if(data.w>=1.){
      float open=1.-smoothstep(.66,1.3,max(deriv.x,deriv.y));
      if(data.w<2.){
        vec3 brass=vec3(.943,.698,.386)*(.7*ambient+.8*sat(dot(n,sun))*exposure*light+.18*glow);
        float beam=edge(w.x*.5,.067)*open;
        s=mix(s*vec3(1.,.916,.83)+vec3(.03,.018,.006),brass,beam*.93);
        s+=vec3(.094,.062,.028)*smoothstep(.71,.93,f.y)*lamp*show;
      }else if(data.w<3.){
        s*=vec3(.752,1.091,1.017);
        s=mix(s,vec3(.071,.117,.112)+.176*ambient,smoothstep(.77,.879,f.y)*open*.61);
      }else if(data.w<4.){
        s=mix(s,base*(.631-.28*night)+env*(.494+.351*fr),.411);
        s+=sunSpec(r,91.,exposure)*.36;
      }else{
        vec3 stucco=mix(vec3(.981,.634,.465),vec3(.981,.89,.681),fract(41.*data.w));
        float panel=max(edge(w.x,.103),edge(w.y,.134));
        s=mix(s,stucco*(.832*ambient+light*(.13+.77*sat(dot(n,sun)))*exposure+.069*glow),mix(.309,panel,open));
      }
    }
    float reflection=pow(sat(dot(vec3(-.384,.325,-.864),R)),224.);
    s+=vec3(.334,.42,.473)*reflection*(.236+.369*fr);
    s*=mix(.74,1.,smoothstep(0.,2.,w.y));
    return s;
  }
  vec3 streetColour(){
    float u=noise(wPos.xz*.00432+vec2(113.45,9.87));
    return mix(vec3(1.104,.611,.295),vec3(.502,.792,1.02),smoothstep(.341,.727,u));
  }
  void main(){
    vec3 delta=cameraPosition-wPos;
    float dist=length(delta);
    vec3 V=delta/max(dist,.001);
    vec3 n=normalize(normalW);
    if(dot(n,V)<0.)n=-n;
    vec3 R=reflect(-V,n);
    float NdotL=dot(n,sun);
    float direct=sat(NdotL);
    float fresnel=pow(sat(1.-dot(n,V)),4.);
    vec2 uv=data.xy;float alt=wPos.y;
    float vis=shadowAt(wPos,n);
    int m=int(data.z+.5);
    float factor=data.w;
    // Ambient shading separates recessed soffits, shaded streets and roofs.
    float ao=(.69+.27*smoothstep(-2.,26.,alt)+.04*smoothstep(65.,200.,alt));
    ao*=.82+.19*n.y;
    vec3 irradiance=ambient*ao*(.81+.19*vis)+light*(.81*direct*vis+.07*sat(.48+.51*NdotL));
    irradiance+=vec3(.05,.044,.035)*(1.-night)*sat(-n.y);
    vec3 color=base*irradiance;
    if(m==1 || m==15 || m==24) {
      float w=m!=1?.18:.31;
      vec3 env=m!=1?reflectSkyline(R):skyReflect(R);
      color=mix(color,base*env*(1.11+.28*fresnel),w+.23*fresnel);
      color+=sunSpec(R,m!=1?195.:104.,vis)*(.2+.33*fresnel);
      color+=.12*ambient*fresnel;
      if(m!=1)color+=base*vec3(.08,.1,.135)*night;
      if(m==24)color=express(color,n,R,V,irradiance,vis,fresnel);
    }else if(m==2 || m==16){
      vec3 env=m==16?reflectSkyline(R):skyReflect(R);
      color=(.39+.46*fresnel)*env+base*(ambient+.18)*(.83-.42*fresnel);
      color+=sunSpec(R,410.,vis)*.83;
      if(m==16)color*=vec3(.761,.88,.99);
    }else if(m==3){
      color=curtainWall(n,R,V,vis,fresnel,dist);
    }else if(m==4||m==29){
      float x=abs(uv.x);
      float lane=abs(x-3.6);
      float k=1.-smoothstep(0.,.14,abs(x-7.09));
      float stripes=(1.-smoothstep(.056,.123,lane))*smoothstep(.4,.52,fract(uv.y/6.6));
      vec3 yellow=vec3(1.,.74,.27)*(1.-smoothstep(.09,.135,x));
      float skids=.016*(sin(x*2.7)+sin(x*4.22+.6));
      color=base*(irradiance+.085)+skids+(.044*hash(floor(wPos.xz*14.))-.02);
      vec3 paint=max(k,stripes)*vec3(.827,.87,.856)+yellow;
      if(m==29)paint=vec3(0.);
      if(factor>.5){
        float grid=abs(mod(uv.y-139.+78.,156.)-78.);
        float crossing=softPanel(min(grid-8.856,12.46-grid));
        float stripe=softPanel(.261-abs(fract(x*.983)-.5))*softPanel(7.147-x);
        float stopLine=softPanel(.115-abs(grid-13.287))*step(x,7.07);
        paint=mix(paint,vec3(.811,.851,.841)*(crossing*stripe+stopLine),1.-smoothstep(13.44,14.236,grid));
        float lit=abs(fract((uv.y-139.)/52.)-.5);
        color+=vec3(.226,.171,.107)*night*exp(-lit*lit*37.)*(.47+x*.067);
      }
      if(night>.25){
        // Recessed amber lights at each crossing and cooler light pools
        // halfway down each block. Use world space to join perpendicular lanes.
        vec2 g=abs(mod(abs(wPos.xz)-61.,156.)-78.);
        float a=min(g.x,g.y),b=max(g.x,g.y);
        float pads=exp(-.032*sqr(b-10.)-.033*sqr(a-7.));
        float nodes=pow(abs(cos((b-26.)*.060415)),6.);
        float shoulder=exp(-abs(a-7.633)*.533);
        float gate=exp(-.014*dot(g,g))*.074;
        float spreadK=.67+.513*noise(wPos.xz*.048);
        vec3 pools=streetColour()*(.064+gate+.76*pads+nodes*.148+.71*shoulder*(.132+nodes));
        color+=pools*spreadK*smoothstep(.25,.974,night)*(.563+.51*smoothstep(110.,524.,dist));
      }
      color+=paint*(.24+.76*irradiance);
      color+=fresnel*.19*air(R)+smoothstep(.85,1.,night)*.019;
    }else if(m==5){
      float mixGrass=.70+.34*noise(wPos.xz*.17)+.11*hash(floor(wPos.xz*16.));
      color*=mixGrass;
    }else if(m==6){
      color=base*(1.22+.35*night)*max(1.,factor);
    }else if(m==7){
      color=mix(base*irradiance,base*(1.42+max(0.,factor)),.16+.84*smoothstep(.02,.75,night));
    }else if(m==8){
      float canopy=.88+.17*n.y;
      color=base*((.83+.14*n.y)*ambient+light*(direct*.6+.14)*vis)*canopy;
      color+=.13*light*base*(1.-direct)*vis;
    }else if(m==9){
      float x=abs(uv.x);
      float ties=1.-smoothstep(.124,.174,abs(fract(uv.y/.755)-.5)*.755);
      float show=1.-smoothstep(.41,.86,fwidth(uv.y));
      color=mix(base,vec3(.852,.851,.795),step(x,1.425)*mix(.32,ties,show));
      color*=irradiance;
      color*=1.-.32*step(abs(x-.89),.16);
    }else if(m==10||m==11){
      vec2 p=wPos.xz/(m==10?3.1:4.85);
      float fade=1.-smoothstep(.21,.65,max(fwidth(p.x),fwidth(p.y)));
      float l=max(edge(p.x,.005),edge(p.y,.005));
      color*=.944+hash(floor(p))*.084-.252*l*fade;
      color+=sunSpec(R,96.,vis)*.056;
      if(night>.25&&m==10&&wPos.y<7.){
        vec2 g=abs(mod(abs(wPos.xz)-61.,156.)-78.);
        float a=min(g.x,g.y),b=max(g.x,g.y);
        float shoulder=exp(-abs(a-9.18)*.223);
        vec3 lamp=streetColour();
        float zebra=exp(-.028*sqr(b-10.));
        color+=lamp*shoulder*(.065+.365*zebra+.39*pow(abs(cos((b-26.)*.060415)),6.))*smoothstep(.25,.94,night);
      }
    }else if(m==12){
      float seams=edge(uv.x,.02);
      vec3 env=reflectSkyline(R);
      float id=hash(vec2(floor(uv.x),factor));
      float blind=step(.76,id)*.17;
      color=(base*vec3(.52,.59,.63)+env*(.26+.292*fresnel))*(1.-.43*night);
      color+=sunSpec(R,370.,vis)*.56;
      vec3 interior=lights(.43+factor*.04)*(.086+.791*night);
      float x=fract(uv.x);
      float chair=abs(fract(2.*uv.x)-.5);
      float seat=(1.-smoothstep(.31,.401,chair))*(1.-smoothstep(.21,.29,uv.y));
      float passenger=hash(floor(vec2(uv.x*2.,factor)));
      float head=1.-smoothstep(.092,.116,length(vec2(chair*.643,uv.y-.384-.074*passenger)));
      float coat=1.-smoothstep(.161,.203,length(vec2(chair*.611,uv.y-.186)));
      seat+=step(.39,passenger)*max(coat,head);
      float cabin=1.-smoothstep(.018,.043,abs(uv.y-.89));
      color+=interior*(.414+id*.163+.39*uv.y-blind-.397*min(1.,seat)+.543*cabin);
      color+=vec3(.038,.073,.094)*(1.-night)*(.689+.55*id)*(1.-min(1.,seat));
      color+=.082*cabin*vec3(.87,.912,1.);
      color=mix(color,vec3(.059,.082,.109),seams*.96);
    }else if(m==13){
      color=base*(.4+step(.62,fract(clock*.78+factor))*2.3);
    }else if(m==17){
      vec2 coord=wPos.xz+vec2(.65,.32)*alt;
      float rock=.5*noise(coord*.014)+.288*noise(coord*.0336)+.212*noise(coord*.113);
      float frost=smoothstep(380.,690.,alt+rock*126.-77.)*smoothstep(.206,.772,n.y+.32*rock);
      vec3 earth=mix(vec3(.162,.323,.327),vec3(.354,.404,.476),smoothstep(5.,378.,alt));
      earth=mix(earth,vec3(.815,.889,.936),frost*.823);
      color=earth*(ambient*.847+light*(.571*direct+.084))*(.72+rock*.443);
      vec3 mist=mix(rim,mid,.243);
      float airMass=.412+.451*smoothstep(750.,5250.,dist)-.144*smoothstep(-13.,426.,alt);
      airMass+=.071*smoothstep(240.,510.,cameraPosition.y);
      color=mix(color,mist,airMass);
      gl_FragColor=vec4(color,1.);
      return;
    }else if(m==18){
      vec4 a=texture2D(atlas,uv);
      if(a.a<.44)discard;
      color=a.rgb*(1.+night*.46);
    }else if(m==19){
      color=base*(.84*irradiance+.29);
    }else if(m==21){
      vec3 rr=R+vec3(.09*noise(wPos.xz+clock),.02,.01);
      color=base*(irradiance+.05)*.805+.23*skyReflect(rr)+sunSpec(rr,244.,vis)*.48;
    }else if(m==22){
      vec4 brush=texture2D(leafAtlas,uv);
      float cutoff=.445-.296*smoothstep(85.,396.,dist);
      if(brush.a<cutoff)discard;
      float sprig=clamp(brush.r/max(brush.a,.355),0.,1.18);
      vec3 bounce=vec3(.41,.51,.28)*(1.-night);
      vec3 area=ambient*.81+light*(.24+.76*vis)*(.251+.243*sprig)+bounce*.257;
      color=base*(.147+1.136*sprig)*area*factor;
      color+=night*vec3(.096,.069,.035)*(.45+.55*sin(wPos.y*.3+2.));
      color+=vec3(.187,.17,.103)*sat((brush.r-.84)*5.)*vis*(1.-night);
    }else if(m==30){
      vec3 interiorLight=vec3(.75,.713,.66)*(.81+.191*n.y);
      color=base*(interiorLight+.258*ambient+.12*direct*vis*light);
      color+=vec3(.077,.091,.112)*fresnel+.061*sunSpec(R,221.,vis);
    }else if(m==27){
      vec2 q=vec2(uv.x*3.25+.3*cos(uv.y*16.),uv.y*1.32+.231*sin(uv.x*32.));
      vec4 leaves=texture2D(leafAtlas,vec2(.25,.25)+.351*(fract(q)-.5));
      float rough=leaves.r/max(.27,leaves.a);
      vec2 wp=wPos.xz+vec2(.78,-.82)*wPos.y;
      float spray=noise(wp*3.831);
      float fleck=hash(floor(wp*13.21));
      float horizon=sat(dot(n,V));
      if(horizon<.56 && dist<337. && horizon+.45*rough+.19*spray+.205*fleck<.702)discard;
      vec3 area=ambient*(.933+.219*n.y)+light*(.131+.421*direct*vis+.093*vis);
      float bounce=.18+.88*rough+.16*spray+.416*fleck;
      color=base*area*factor*bounce*(.743+.39*uv.y);
      color+=vec3(.213,.195,.106)*smoothstep(.825,1.,rough)*vis*(1.-night)*(.446+.52*fleck);
    }else if(m==28){
      float across=abs(uv.x+data.w);
      float along=uv.y-data.w;
      vec2 tiles=vec2(across*.413,along*.415);
      float cut=max(edge(tiles.x,.004),edge(tiles.y,.004));
      color*=.974+.063*hash(floor(tiles))-.217*cut;
      float lamps=pow(abs(cos(along*PI/12.)),2.);
      float pool=exp(-.038*pow(abs(across-12.),2.));
      color+=vec3(.504,.388,.243)*pool*(.54+.46*lamps)*night;
      color+=vec3(.34,.209,.087)*exp(-abs(across-8.6)*1.14)*night;
      color+=vec3(.107,.143,.17)*lamps*fresnel;
    }else if(m==26){
      vec2 q=vec2((abs(uv.x)-8.32)*6.6,uv.y*6.53);
      float dots=1.-smoothstep(.18,.321,length(fract(q)-.5));
      color=base*(.28+irradiance*.776);
      color*=1.-(1.-smoothstep(.22,.78,fwidth(q.y)))*.243*dots;
      color*=1.-.419*edge(uv.y,.0086);
    }else if(m==31){
      float d=hash(floor(wPos.xz*14.24));
      float foam=noise(wPos.xz*.44);
      float high=smoothstep(0.,.864,wPos.y-.212*foam);
      color=base*(irradiance+.097)*(.8+.11*d+.22*foam)*(.82+.18*high);
      color+=mix(.13*vec3(.31,.47,.54),vec3(0.),high)*vis;
    }else if(m==32){
      float roll=sin(uv.y*.442+clock*2.9);
      float foam=noise(wPos.xz*4.341+clock*.65);
      if((abs(uv.x-.311)+.13*roll+foam*.584)>.657)discard;
      color=vec3(.86,.962,.98)*(ambient+vis*light*.371)*(.7+foam*.55);
    }else if(m==33){
      float spark=hash(floor(uv*vec2(14.,82.)-vec2(0.,clock*21.)));
      color=base*(.731+.621*night+.47*direct)+spark*.426;
    }else if(m==23){
      float split=abs(uv.x-.5)*2.;
      float leaflets=sin((uv.y-split*.11)*162.);
      float translucency=.37+.24*max(0.,dot(V,-sun));
      color=base*(irradiance+translucency*light*(.4+.6*vis)+ambient*.22)*(.867+.064*leaflets)*factor;
      color+=vec3(.063,.073,.033)*night+.062*light*vis*(1.-smoothstep(.01,.061,split));
    }else if(m==34){
      float edge=abs(uv.x-.5)*2.;
      float rib=1.-smoothstep(.01,.123,edge);
      float translucency=.32+.39*sat(dot(V,-sun))+.11*sat(-NdotL);
      vec3 airLight=ambient*(.31+.08*n.y)+light*vec3(1.12,1.,.52)*translucency*(.32+.68*vis);
      color=base*(irradiance+airLight)*(.813+.22*uv.y+.115*edge+.169*rib)*factor;
      color+=vec3(.032,.077,.022)*night+.035*light*vis*rib;
    }
    // At oblique aerial angles the coloured roof strips and warning
    // lamps are subpixel. Preserve their contribution to the bloom pass.
    if(night>.25&&(m==6||m==7||m==13)&&alt>65.){
      color*=1.+smoothstep(.25,.962,night)*smoothstep(.29,.818,V.y)*smoothstep(74.,402.,dist)*1.34;
    }
    if(night>.25&&m==11&&alt>45.){
      vec2 panels=wPos.xz*.127;
      float marks=step(.78,hash(floor(panels)+vec2(15.,7.)));
      float spot=exp(-dot(fract(panels)-.465,fract(panels)-.465)*16.);
      color+=(vec3(.041,.102,.147)+vec3(.126,.097,.073)*marks*spot)*smoothstep(.25,.965,night)*sat(n.y);
    }
    if(night>.25&&m==3){
      // Reflected storefront lighting at the foot of towers, falling off
      // over several storeys. Rescue the foreshortened windows from above.
      float h=max(wPos.y-4.,0.);
      float foot=exp(-h*.066);
      vec3 tint=mix(vec3(.182,.388,.503),vec3(.587,.293,.117),hash(floor((abs(wPos.xz)+17.)/156.)));
      float top=smoothstep(.36,.882,V.y)*smoothstep(80.,433.,dist);
      color+=(color*(.417*top+.73*foot)+tint*.347*foot)*smoothstep(.25,.923,night);
    }
    if(blast.w>0.){
      vec3 deltaFlash=blast.xyz-wPos;
      float d2=dot(deltaFlash,deltaFlash);
      float face=.282+.837*max(0.,dot(n,deltaFlash)*inversesqrt(d2+1.));
      color+=vec3(2.138,.687,.134)*blast.w*face/(1.+d2*.000626);
    }
    color=atmosphere(color,-V,dist);
    gl_FragColor=vec4(color,1.);
  }
`
export function worldMaterial(uniforms){
  return new T.ShaderMaterial({
    name:'Architecture, vehicles and gardens',uniforms,
    vertexShader:worldVertex,fragmentShader:skyHeader+sunShadow+surfaceCode.replaceAll('texture2DLodEXT','textureLod'),side:T.DoubleSide
  })
}
