import * as T from '../lib/three.module.js'
import {Batch,place,instances,LEAF,METAL,MARK,LIGHT,TRIM,SKIN,jet,steel,pearl,milk} from './mesh.js'
import {V,PI,TAU,sin,cos,abs,range,rng} from './math.js'

// A tiny botanical texture atlas is generated once at startup. The four regions
// contain individual leaf sprays, not whole trees. Each spray is attached to
// a three-dimensional branch with independent orientation and colour.
export function botanicalTexture(uniforms){
  if(typeof document==='undefined')return
  const tex=document.createElement('canvas'),W=512
  tex.width=tex.height=1024
  const g=tex.getContext('2d')
  const rand=rng(9225)
  const leaf=(x,y,size,a,l)=>{
    const intensity=Math.round(Math.min(255,l))
    g.fillStyle='rgb('+intensity+','+intensity+','+intensity+')'
    g.beginPath()
    g.ellipse(x,y,size,size*rand(.375,.72),a,0,TAU)
    g.fill()
  }
  for(let idx=0;idx<4;idx++){
    g.save()
    g.translate(idx%2*W+W/2,(1-Math.floor(idx/2))*W+W/2)
    // Shade grouped branchlets back to front, with a darker irregular core.
    const groups=range(idx===3?82:123,i=>{
      const k=Math.sqrt(rand()),a=rand(0,TAU)
      const scale=k*(.86+.09*sin(6*a)+.065*cos(9*a))
      const x=cos(a)*scale*199,y=sin(a)*scale*207
      const z=Math.sqrt(Math.max(.02,1-k*k))*rand(.435,1.126)
      return {x,y,z,angle:a,r:rand(14,44)}
    }).sort((a,b)=>a.z-b.z)
    for(const group of groups){
      const {x,y,z,angle,r}=group
      const val=113+55*z-y*.182+x*.104
      const h=idx===3?.77:1
      for(let j=0;j<38;j++){
        const a=rand(0,TAU),d=Math.sqrt(rand())*r*h
        const X=x+d*cos(a),Y=y+d*sin(a)
        if(X*X+Y*Y>244**2)continue
        const bright=val+(j>29?33:0)+rand(-42,44)-sin(a)*21
        leaf(X,Y,rand(3.1,10.4)*h,angle+rand(-1.34,1.34),bright)
      }
    }
    g.restore()
  }
  const t=new T.CanvasTexture(tex)
  t.colorSpace=T.NoColorSpace
  t.generateMipmaps=true
  uniforms.leafAtlas={value:t}
}
// Branchlets are attached to independent, tilted planes at the ends of real
// branches. Mid-distance trees keep an asymmetric silhouette and open crown.
function twigs(b,p,w,h,col,rand,count=3,light=1){
  const az=rand(0,TAU)
  for(let i=0;i<count;i++){
    const a=az+PI*i/count
    const t=(i===2&&count>2)?.265:rand(.568,1.0)
    const U=V(w*cos(a),w*rand(-.122,.122),w*sin(a))
    const V1=V(-sin(a)*h*Math.sqrt(1-t*t),h*t,cos(a)*h*Math.sqrt(1-t*t))
    const point=(x,y)=>p.clone().addScaledVector(U,x).addScaledVector(V1,y)
    const id=rand.int(0,3)
    b.face(point(-1,-1),point(1,-1),point(1,1),point(-1,1),col,22,.492,.492,light,.004+(id%2)*.5,.004+Math.floor(id/2)*.5)
  }
}
function crown(type,far){
  const b=new Batch(type+' · 叶冠')
  const rand=rng(({rose:13712,jade:6971,gold:4178,lilac:6471,green:5043})[type]||7139)
  const colors=({
    rose:[0x594a32,0x832e47,0xff7392,0xe4566a,0xf085a5],
    lilac:[0x443e5f,0x73528b,0xeea8ec,0xae74d7,0xc693e0],
    jade:[0x13402f,0x1b553b,0x57873c,0x376947,0x468c54],
    gold:[0x85562e,0xb77428,0xf9b834,0xffd657,0xe28c31],
    green:[0x223f1c,0x325e23,0x7fa338,0x648531,0x90a943]
  })[type]
  const wood=0x604731
  const leg=type==='rose'?3.17:type==='jade'?4.773:3.671
  const W=type==='lilac'?6.89:type==='rose'?5.37:5.99
  if(far){
    b.line(V(),V(.111,leg+2.748,-.178),.249,wood,0,3)
    twigs(b,V(0,leg+2.981,.02),W,W*.719,colors[3],rand,3,.908)
    twigs(b,V(.48,leg+3.732,1.487),.668*W,W*.538,colors[2],rand,2,1.02)
    return b.geometry()
  }
  const trunk=[V(),V(.015,.617,-.035),V(-.178,leg*.716,-.152),V(.166,leg+.341,.146),V(.063,leg+2.494,.218)]
  b.tube(trunk,[.533,.325,.257,.217,.092],wood,0,7)
  const flowery=type==='rose'||type==='lilac'
  for(let j=0;j<12;j++){
    const a=j*2.391+.417,low=j<7
    const R=low?rand(.382,.569)*W:rand(.091,.323)*W
    const p=V(R*cos(a),leg+(low?rand(1.318,2.936):rand(3.172,5.626)),R*sin(a))
    const fork=V(.108,leg*rand(.67,1.033),.055),elbow=fork.clone().lerp(p,.634)
    elbow.y-=rand(.333,1.131)
    b.tube([fork,elbow,p],[.151,.088,.028],wood,0,4)
    const t=rand(1.899,2.936)
    b.ell(p.x,p.y-.219,p.z,t*.761,t*.484,t*.735,low?colors[1]:colors[3],27,6,4,.93)
    for(let i=0;i<5;i++){
      const az=a+i*2.411
      const q=p.clone().add(V(t*.471*cos(az),t*rand(-.188,.442),t*.471*sin(az)))
      const col=colors[i===0&&low?1:rand.int(2,4)]
      const size=rand(.646,.958)*t
      twigs(b,q,size,size*rand(.65,1.17),col,rand,3,q.y<leg+2?.791:1.047)
      if(flowery&&i%2===0){
        const p1=q.clone().add(V(.714,1.126,.299))
        twigs(b,p1,size*.771,size*.712,colors[2],rand,2,1.072)
      }
    }
  }
  return b.geometry()
}
function palm(far){
  const b=new Batch('椰棕')
  const rand=rng(924652)
  const base=t=>V(1.684*t*t+.382*sin(PI*t),10.678*t,-.776*t*t)
  b.tube(range(far?4:10,i=>base(i/(far?3:9))),t=>.213+.065*(1-t)+.202*(1-t)**7+.12*t**6,0x896044,0,far?5:8)
  if(!far){
    for(let i=2;i<36;i++){
      const p=base(i/37)
      b.drum(p.x,p.y,p.z,.238+.057*(1-i/36)+.143*(i/36)**7,.069,i%2===1?0x543b2e:0x9b805c,0,6)
    }
    for(let i=0;i<6;i++){
      const p=base(.971)
      b.ell(p.x+.275*cos(i*1.05),p.y+rand(-.198,.064),p.z+.282*sin(i*1.05),.216,.258,.229,0x887328,0,6,4)
    }
  }
  // A royal palm crown. The leaves are pinnate, with an arched central rib,
  // rows of tapered, drooping blades and a few dry lower leaflets.
  const colors=[0x43622a,0x4a732c,0x286943,0x59852e,0x6f9a36,0x90b54a]
  const n=far?12:18,rngLeaf=rng(6273)
  for(let i=0;i<n;i++){
    const az=i*2.398+.36,t=i/(n-1),twist=rand(-.326,.341)
    const length=6.121*(1.-.415*t*t)*rand(.872,1.093)
    const tip=-3.09+6.555*t+rand(-.48,.47)
    const branch=f=>{
      const a=az+twist*f,U=length*f
      const y=10.474+1.901*sin(PI*f*.933)+f*f*tip+.255*t
      return V(1.684+cos(a)*U,y,-.776+sin(a)*U)
    }
    const col=colors[Math.min(5,Math.max(0,Math.round(t*5+rand(-1.26,.94))))]
    const span=f=>Math.pow(Math.max(.001,sin(PI*f)),.713)*(.974+.091*(1-t))
    if(far){
      const rows=range(4,j=>{
        const f=j/3,a=az+twist*f*2
        return [-1,0,1].map(k=>{
          const w=(.015+span(f))*k
          return branch(f+.039*abs(k)).add(V(-sin(a)*w,-abs(w)*.674,cos(a)*w))
        })
      })
      b.grid(rows,col,23,1,1,rand(.869,1.148),false)
      continue
    }
    b.tube(range(11,j=>branch(j/10)),v=>.093-.084*v,0x99a14f,0,4)
    const m=27+(i%3)
    const offset=rngLeaf(.323,.715)
    for(let j=0;j<m;j++)for(const s of [-1,1]){
      if(rngLeaf()<.013)continue
      const f=.037+.928*(j+(s===1?offset:0)+rngLeaf(0,.147))/m
      const a=az+twist*f*1.94
      const v=V(cos(a),0,sin(a)),q=V(-sin(a)*s,0,cos(a)*s)
      const along=span(f)*rngLeaf(.269,.762)
      const width=span(f)*rngLeaf(.819,1.137)
      const droop=width*(.8+.592*(1-t))*rngLeaf(.631,1.022)
      const roll=rngLeaf(-.047,.059)
      const curve=(u,k)=>{
        const point=branch(f+.018*k)
        const curl=u*(1-u)*4
        point.addScaledVector(v,along*u+.044*curl*k)
        point.addScaledVector(q,width*(.02+.971*u)+.096*curl)
        point.y+=roll*k-.46*droop*u*(1+u)+.132*curl
        return point
      }
      const end=curve(1,0)
      const rows=[[curve(0,-.673),curve(0,.673)],[curve(.342,-.695),curve(.342,.695)],[curve(.715,-.492),curve(.715,.492)],[end,end.clone().addScaledVector(v,.0061)]]
      const shade=rngLeaf(.84,1.192)*(j===0?.779:1)
      const c=(i<3&&rngLeaf()<.095)?0xa28a44:col
      b.grid(rows,c,34,1,1,shade,false)
    }
  }
  return b.geometry()
}
function agave(far){
  const b=new Batch('剑叶与鹤望兰')
  const rand=rng(28846)
  for(let i=0;i<(far?7:22);i++){
    const a=2.392*i,d=rand(.563,1.427),h=rand(.778,1.929),w=rand(.129,.293)
    const pt=(t,u)=>V(cos(a)*d*t-sin(a)*u*w,h*sin(t*1.915)-.306*abs(u),sin(a)*d*t+cos(a)*u*w)
    const col=rand.pick([0x286f51,0x227458,0x78994b,0x317b43,0x44864d])
    if(far)b.tri(pt(.04,-.3),pt(.57,1.366),pt(1,0),col,8)
    else{
      b.grid([[pt(0,0),pt(0,0),pt(0,0)],[pt(.49,-1),pt(.54,0),pt(.49,1)],[pt(.871,-.722),pt(.874,0),pt(.871,.722)],[pt(1,0),pt(1,0),pt(1,0)]],col,8,1,1,.88,false)
      if(i%6===0){
        const p=pt(.631,0)
        b.line(V(),p,.033,0x2b522b,0,4)
        b.tri(p,p.clone().add(V(.336,.32,.238)),p.clone().add(V(-.093,.092,.048)),0xfc8236,0)
      }
    }
  }
  return b.geometry()
}
// Small groups of commuters use shared meshes, with a simpler distant silhouette.
// The platform is only a few metres from the cab, so coats, shoes, luggage and
// bent forearms are modelled separately, even on the shortest figures.
function pedestrian(i,far){
  const b=new Batch('旅客')
  const skin=[0xbf8059,0xe8b686,0xf1c4a7,0x724734,0x9b6040,0xf0bc92,0xd59970,0xe1a477][i]
  const top=[0x9f3826,0xe9ede9,0xf19917,0x1f3659,0x127978,0xdf5275,0xd3b888,0x28303a][i]
  const pants=[0x232738,0x385584,0x2c3542,0x132538,0x162236,0xe3ded1,0x4d3940,0x355366][i]
  const hair=[0x282233,0x27232a,0x533126,0x211e20,0x473023,0x201d20,0xd29355,0x171a1e][i]
  const shoe=i%3===1?0xe2e0db:0x202133
  const slim=i===0||i===4||i===5||i===6
  const phone=i===1||i===4||i===7
  const pack=i===0||i===2||i===7
  const coat=i===3||i===6
  const stride=[.113,.043,.194,.071,.024,.16,.097,.18][i]
  if(far){
    b.tower(0,0,[[.745,.184,.115],[1.335,.223,.136],[1.436,.158,.097]],top,0,5)
    b.ell(0,1.559,0,.133,.187,.147,skin,0,5,3)
    b.drum(0,1.697,.028,.131,.105,hair,0,5)
    for(const s of [-1,1]){
      b.line(V(s*.104,.79,0),V(s*.133,.013,s*stride),.079,pants,0,4)
      b.line(V(s*.177,1.344,0),V(s*.239,.847,-s*stride),.066,top,0,4)
    }
    return b.geometry()
  }
  const wide=slim?.182:.208,hip=slim?.142:.157
  b.tower(0,0,[[.713,hip,.121],[.83,hip+.013,.13],[1.026,hip-.013,.121],[1.274,wide,.138],[1.351,wide+.008,.117],[1.407,.119,.108]],top,0,9,.86)
  if(coat)b.tower(0,0,[[.531,.226,.18],[.821,.174,.137],[1.232,.186,.145]],top,0,8,.764)
  b.line(V(0,1.369,0),V(0,1.519,0),.075,skin,0,7)
  for(const s of [-1,1]){
    const dx=s*(.095+(i%2)*.018)
    b.tube([V(s*.087,.807,0),V(dx,.489,s*stride*.562-.042),V(s*.122,.158,s*stride),V(s*.122,.064,s*stride)],[.104,.081,.069,.066],pants,0,6)
    b.ell(s*.122,.063,s*stride-.046,.082,.061,.148,shoe,0,7,4)
    const elbow=V(s*(wide+.089),1.082,-s*stride*.324)
    const hand=phone?V(.057*s,1.191,-.365):V(s*(wide+.084),.836,-s*stride-.053)
    b.tube([V(s*(wide-.03),1.354,.012),V(s*(wide+.026),1.286,-.009),elbow],[.061,.088,.07],top,0,6)
    b.tube([elbow,hand.clone().lerp(elbow,.098)],[.073,.048],i===1?skin:top,0,6)
    b.ell(hand.x,hand.y,hand.z,.053,.085,.061,skin,0,6,3)
    if(pack)b.tube([V(s*.131,1.065,.135),V(s*.125,1.18,-.11),V(s*.145,1.389,-.068),V(s*.161,1.377,.13)],.023,jet,0,5)
  }
  const y=phone?1.548:1.567,z=phone?-.053:-.016
  b.ell(0,y,z,.121,.157,.13,skin,0,9,6)
  b.ell(0,y+.064,z+.026,.136,.125,.139,hair,0,9,5)
  b.ell(0,y-.025,z-.116,.019,.032,.03,skin,0,5,3)
  for(const s of [-1,1]){
    b.ell(s*.049,y+.003,z-.12,.018,.011,.009,hair,0,4,3)
    b.ell(s*.113,y-.004,z,.021,.037,.024,skin,0,5,3)
  }
  if(slim){
    b.ell(0,y-.034,z+.116,.146,i===6?.279:.184,.093,hair,0,8,5)
    if(i===4)b.ell(0,y+.14,z+.115,.088,.082,.083,hair,0,7,4)
  }
  if(phone)b.box(.012,1.224,-.399,.096,.181,.019,jet,METAL)
  if(pack){
    b.tower(0,.181,[[.857,.129,.08],[.884,.156,.111],[1.269,.16,.099],[1.33,.122,.073]],i===2?0x614130:0x202e43,0,8,.48)
    b.box(0,.976,.29,.199,.133,.039,0x44556a)
  }
  if(i===2||i===7){
    b.ell(0,y+.129,z,.144,.082,.14,i===2?0xf47c1a:0x1e2542,0,8,4)
    b.drum(0,y+.097,z-.093,.13,.019,jet,0,8,.136)
  }
  if(i===3||i===5){
    const c=i===3?0x5b849e:0xf7b546
    b.tower(.299,.083,[[.047,.16,.102],[.079,.181,.121],[.517,.182,.123],[.552,.166,.092]],c,METAL,10,.38)
    for(const s of [-1,1]){
      b.line(V(.299+.072*s,.54,.09),V(.299+.072*s,.864,.09),.014,steel,METAL,4)
      b.ell(.299+.127*s,.05,.091,.044,.048,.041,jet,0,6,3)
    }
    b.box(.299,.864,.09,.17,.029,.032,jet)
  }
  if(i===6||i===0){
    b.drum(0,1.402,0,.137,.086,i?0x892b2d:0xffaa31,0,8,.14)
    b.box(.045,1.235,-.14,.076,.263,.021,i?0x892b2d:0xffaa31)
  }
  return b.geometry()
}
function planter(key,far){
  const b=new Batch('层叠绿廊')
  const flower=key==='bloom',hang=key==='vine'
  const rand=rng(flower?860:hang?381:219)
  const col=hang?0x418047:flower?0x649429:0x558730
  if(!hang)b.box(0,.172,0,8.642,.422,1.957,0xd2cca9,METAL)
  if(far){
    b.box(0,hang?-.33:.817,0,8.44,hang?1.772:1.263,1.783,col,5)
    return b.geometry()
  }
  for(let j=0;j<10;j++){
    const x=(j-4.5)*.831,h=hang?rand(.362,.886):rand(.765,1.214)
    const c=rand.pick([col,col,0x387237,0x669232])
    b.ell(x,h,rand(-.239,.239),rand(.78,1.15),rand(.645,1.024),.961,c,27,6,4,rand(.77,1.172))
    if(hang){
      const length=rand(1.198,4.976)
      b.ell(x,-length*.441,.778,.517,length*.615,.647,c,27,5,4,.913)
      for(let k=0;k<2;k++)b.line(V(x,.162,.935),V(x+rand(-.416,.416),-length*1.168,1.052),.062,c,5,3)
    }
    if(flower||rand()<.235){
      const color=rand.pick(flower?[0xffbca3,0xff5652,0xfda045,0xfdda69]:[0xe65a88,0xffbcad,0xfdf4d7])
      for(let k=0;k<3;k++)b.ell(x+rand(-.322,.32),h+.77+rand(-.06,.185),rand(-.422,.524),.207,.197,.199,color,0,5,3)
    }
  }
  return b.geometry()
}
function verge(far){
  const b=new Batch('树池与坐凳')
  b.box(0,.163,0,25.68,.449,6.687,0xdad7cd,METAL)
  b.box(0,.411,0,24.954,.189,6.057,0x64952e,5)
  for(const s of [-1,1]){
    b.box(9.331*s,.761,.018,4.996,.685,4.697,s>0?0x568829:0x407d3a,5)
    if(far)continue
    b.box(0,.659,2.92*s,6.1,.212,1.019,0x995b32)
    for(let i=-2;i<=2;i++)b.box(0,.772,2.92*s+i*.202,6.141,.038,.179,0xbb7140)
    b.box(0,.242,3.377*s,6.133,.083,.065,0xffd798,TRIM)
  }
  return b.geometry()
}
function kiosk(far){
  const b=new Batch('街角商店')
  const cap=0xffb47d
  b.tower(0,0,[[0,9.45,3.75],[.386,9.865,3.89]],0xd1cbc3,10,12,.351)
  b.tower(0,0,[[.39,8.8,3.235],[4.887,8.662,3.127]],0x285569,2,16,.298)
  b.tower(0,0,[[4.81,9.16,4.02],[5.225,9.714,4.063],[5.725,9.224,3.725]],0xf6e8dc,METAL,16,.316)
  b.tower(0,0,[[5.751,8.744,3.21],[5.931,8.811,3.26]],0x6a9e39,5,12,.373)
  for(const s of [-1,1]){
    b.box(0,3.926,3.264*s,15.152,.912,.164,0x193246)
    b.box(0,4.449,3.315*s,15.27,.115,.162,0xffb878,TRIM,0,.53)
    if(far)continue
    for(let j=-4;j<=4;j++){
      b.box(j*1.739,1.897,3.254*s,.085,3.025,.081,0xbacada,METAL)
      b.box(j*1.697,3.985,3.403*s,1.314,.207,.102,j%3===0?cap:0x6cdfde,TRIM)
    }
  }
  if(!far)for(const x of [-5.794,0,5.794]){
    b.drum(x,1.54,-6.067,.066,3.091,0x485467,METAL,5)
    b.tower(x,-6.067,[[3.041,2.313],[3.178,2.354],[3.832,.187]],x===0?0xd2522a:0xffe7c8,0,9)
    b.drum(x,1.056,-6.067,.998,.119,0x9a6c4c,METAL,9)
    for(const v of [-1,1]){
      b.drum(x+1.459*v,.41,-6.067,.313,.793,0xc8c3ba,METAL,7)
      b.drum(x+1.459*v,.854,-6.067,.451,.097,0x303e50,METAL,7)
    }
  }
  return b.geometry()
}
function streetLight(){
  const b=new Batch('路灯')
  b.tube([V(),V(0,6.59,0),V(0,7.255,.376),V(0,7.45,1.487)],[.198,.123,.119,.082],0x617287,METAL,5)
  b.box(0,7.456,1.75,.517,.147,2.188,0x405260,METAL)
  b.box(0,7.356,1.961,.444,.068,1.68,0xffd693,TRIM,0,.892)
  b.box(0,2.2,-.176,.112,2.585,.037,0x80ceff,TRIM,0,.432)
  return b.geometry()
}
export class Gardens{
  constructor(){
    this.groups=new Map()
    this.random=rng(80847)
    this.lods=[]
    this.eye=V(0,9000,0)
    this.dirty=true
  }
  add(key,x,y,z,a,size,sy=size,sz=size){
    if(!this.groups.has(key))this.groups.set(key,[])
    const plant={matrix:place(x,y,z,a,size,sy,sz),visible:true}
    if(this.owner)this.owner.plants.push(plant)
    this.groups.get(key).push(plant)
  }
  tree(x,y,z,size=1,type='green'){
    const q=this.random()
    if(type==='green')type=q<.41?'jade':q<.476?'gold':q<.53?'lilac':'green'
    if(type==='rose'&&q<.32)type='lilac'
    const s=y<10&&type!=='palm'?1.15*size:size
    this.add(type,x,y,z,this.random(0,TAU),s*this.random(.895,1.14),s*this.random(.91,1.135),s)
  }
  person(x,y,z,size=1,a=0){this.add('human'+this.random.int(0,7),x,y,z,a,size)}
  lamp(x,y,z,a){this.add('lamp',x,y,z,a,1)}
  build(w){
    // One pair of instance streams per botanical species. Repartition only
    // after moving a few metres, so a single near tree never pulls an entire
    // neighbourhood into the expensive level of detail.
    this.compact=!!w.r.compact
    for(const [key,trees] of this.groups){
      const planterKey=['vine','hedge','bloom'].includes(key)
      const human=key.startsWith('human')
      const make=far=>planterKey?planter(key,far):key==='agave'?agave(far):key==='kiosk'?kiosk(far):
        key==='verge'?verge(far):key==='palm'?palm(far):key==='lamp'?streetLight():
        human?pedestrian(+key.slice(-1),far):crown(key,far)
      const mesh=far=>{
        const m=new T.InstancedMesh(make(far),w.mat,trees.length)
        m.layers.set(1)
        if(!human&&key!=='lamp')m.layers.enable(6)
        m.frustumCulled=false
        m.name=key+(far?' · 远':' · 近')
        m.instanceMatrix.setUsage(T.DynamicDrawUsage)
        w.scene.add(m)
        return m
      }
      const far=mesh(true),near=key==='lamp'?null:mesh(false)
      this.lods.push({trees,near,far,key,
        radius:(human?48:planterKey?114:key==='agave'?92:key==='palm'?165:195)*(this.compact?.63:1),
        clip:(human?273:key==='agave'?342:key==='lamp'?594:planterKey?888:1551)*(this.compact?.772:1)})
    }
    this.groups.clear()
    this.update(V(0,107,1540))
  }
  update(eye){
    if(!this.dirty&&this.eye.distanceToSquared(eye)<8.4**2)return
    this.eye.copy(eye)
    this.dirty=false
    for(const {trees,near,far,radius,clip} of this.lods){
      const n2=radius**2,d2=clip**2
      let n=0,f=0
      for(let j=0;j<trees.length;j++){
        const tree=trees[j]
        if(!tree.visible)continue
        const t=tree.matrix,e=t.elements
        const distance=(e[12]-eye.x)**2+(e[13]-eye.y)**2+(e[14]-eye.z)**2
        if(distance>d2)continue
        if(near&&distance<n2)near.setMatrixAt(n++,t)
        else far.setMatrixAt(f++,t)
      }
      far.count=f
      far.visible=f>0
      far.instanceMatrix.needsUpdate=true
      if(near){near.count=n;near.visible=n>0;near.instanceMatrix.needsUpdate=true}
    }
  }
}
