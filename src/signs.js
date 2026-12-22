// All station signs, livery and painted markings share one alpha atlas.
import * as T from '../lib/three.module.js'
import {V,rng} from './math.js'
import {DISPLAY} from './mesh.js'
export const STOPS=[
  ['潮汐港','TIDAL QUAY'],['白帆湾','SAIL BAY'],['云庭','CLOUD GARDEN'],['星桥','NOVA BRIDGE'],['镜湖','MIRROR LAKE'],['望月台','LUNA POINT']
]
export function signAtlas(u){
  const c=document.createElement('canvas')
  c.width=3072;c.height=2048
  const g=c.getContext('2d')
  const font=(px,w=650)=>w+' '+px+'px "Helvetica Neue", "PingFang SC", system-ui, sans-serif'
  function word(t,x,y,px,col='#fff',al='center',weight=650){
    g.fillStyle=col
    g.font=font(px,weight)
    g.textAlign=al;g.textBaseline='middle'
    g.fillText(t,x,y)
  }
  const cell=(i,fn)=>{
    g.save()
    g.translate((i%3)*1024,Math.floor(i/3)*256)
    fn()
    g.restore()
  }
  STOPS.forEach(([name,en],i)=>cell(i,()=>{
    g.fillStyle='#0a1721'
    g.fillRect(0,0,1024,256)
    g.fillStyle='#77ecf4'
    g.fillRect(0,0,1024,8)
    g.fillStyle='#f5b24a'
    g.fillRect(14,22,14,206)
    word('0'+(i+1),150,132,114,'#ffca78')
    g.fillStyle='#5b798e'
    g.fillRect(269,50,3,153)
    word(name,320,107,95,'#f2f4f6','left')
    word(en,328,187,36,'#a1e4ee','left')
    word('➜',912,130,105)
  }))
  cell(6,()=>{
    word('A U R E L I A',512,113,130,'#fff','center',830)
    word('A I R    T R A N S I T     /     0 7',512,208,47,'#fff','center',550)
  })
  cell(7,()=>{
    word('A X    /    0 7',512,130,185,'#101e2d','center',860)
  })
  cell(8,()=>{
    word('L U N A    E X P R E S S',512,78,74,'#0a1621','center',690)
    word('弦 月 湾   ·   环 城 线',512,173,78,'#0b1d2e')
  })
  cell(9,()=>{
    g.fillStyle='#081a29';g.fillRect(0,0,1024,256)
    word('01    ←     环 城 线     →    02',512,109,75)
    word('O U T E R                         I N N E R',512,191,39,'#7cd9f4')
  })
  cell(10,()=>{
    g.fillStyle='#112735';g.fillRect(0,0,1024,256)
    g.fillStyle='#ffa136';g.fillRect(0,234,1024,22)
    word('天 空 之 城',508,103,107)
    word('A U R E L I A    /    S K Y P O R T',512,199,42,'#7ee7ff')
  })
  cell(11,()=>{
    word('A E R O   —   0 7',512,137,112,'#fff','center',770)
  })
  cell(12,()=>{
    g.fillStyle='#082437';g.fillRect(0,0,1024,256)
    word('↑    中 央 区       ↗    星 港',512,95,78)
    word('C E N T R A L                  H A R B O U R',522,189,38,'#aae5f4')
  })
  cell(13,()=>{
    g.fillStyle='#082437';g.fillRect(0,0,1024,256)
    word('⇧    弦 月 湾        ↗    空 港',512,95,78)
    word('L U N A   B A Y                  S K Y P O R T',522,189,36,'#aae5f4')
  })
  cell(14,()=>{
    word('H     /     01',512,130,180,'#ffffff','center',850)
  })
  cell(15,()=>{
    word('0   7',512,128,224,'#fff','center',900)
  })
  cell(16,()=>{
    g.fillStyle='#071e2a';g.fillRect(0,0,1024,256)
    g.fillStyle='#ffb23a';g.fillRect(0,0,18,256)
    word('↗',137,136,128,'#ffbf49')
    word('出 站',296,101,87,'#fff','left')
    word('EXIT    /    LIFT',300,193,37,'#bce2ec','left')
    word('A1',847,140,123,'#ffbf49')
  })
  cell(17,()=>{
    g.fillStyle='#0b2331';g.fillRect(0,0,1024,256)
    g.fillStyle='#91edf8';g.fillRect(0,0,1024,8)
    word('01',109,128,107,'#ffb94a')
    word('环城快线',264,96,69,'#fff','left')
    word('LUNA EXPRESS',267,184,36,'#a2e6ed','left')
    word('即将到站',821,131,61,'#96f1db')
  })
  cell(18,()=>{
    g.fillStyle='#0a1726';g.fillRect(0,0,1024,256)
    word('A U R E L I A',512,77,51,'#edf9ff','center',720)
    g.fillStyle='#fd9454';g.fillRect(57,143,911,4)
    for(let k=0;k<6;k++){
      const x=98+k*165.6
      g.beginPath();g.arc(x,145,14,0,Math.PI*2)
      g.fillStyle='#ffe6a2';g.fill()
      word(STOPS[k][0],x,203,34)
    }
  })
  cell(19,()=>{
    g.fillStyle='#0b2331';g.fillRect(0,0,1024,256)
    g.fillStyle='#fed992';g.fillRect(0,0,1024,8)
    word('02',109,128,107,'#8aebff')
    word('环城快线',264,96,69,'#fff','left')
    word('LUNA EXPRESS',267,184,36,'#a2e6ed','left')
    word('内环方向',821,131,61,'#96f1db')
  })
  for(const [i,title,subtitle] of [
    [20,'潮 汐 音 乐 厅','T I D A L    C O N C E R T    H A L L'],
    [21,'云 庭 植 物 园','C L O U D    C O N S E R V A T O R Y'],
    [22,'镜 湖 公 园','M I R R O R    L A K E    P A R K'],
    [23,'望 月 台','L U N A    O B S E R V A T O R Y']
  ])cell(i,()=>{
    g.fillStyle='#081c2b';g.fillRect(0,0,1024,256)
    g.fillStyle='#eab362';g.fillRect(0,0,1024,8)
    word(title,511,103,89,'#ffefce','center',640)
    word(subtitle,511,198,32,'#b8eeec')
  })
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.NoColorSpace
  tex.anisotropy=4
  u.atlas.value=tex
}
// x and y are half vectors, so the painted panel can sit on any inclined face.
export function sign(b,id,p,x,y) {
  const a=p.clone().sub(x).sub(y),c=p.clone().add(x).add(y)
  const l=p.clone().add(x).sub(y),r=p.clone().sub(x).add(y)
  b.face(a,l,c,r,0xffffff,DISPLAY,1/3-.001,.124,0,(id%3)/3+.0005,1-(Math.floor(id/3)+1)*.125+.0005)
}

// Back walls for a small parallax volume behind each facade pane. Monochrome
// luminance is coloured per unit at render time, so a suite can be lit or dark.
export function interiorAtlas(u){
  const canvas=document.createElement('canvas')
  const row=8,W=128
  canvas.width=canvas.height=W*row
  const g=canvas.getContext('2d'),random=rng(25538)
  const c=v=>'rgb('+v+','+v+','+v+')'
  function rect(x,y,w,h,v){
    g.fillStyle=c(Math.round(v));g.fillRect(x,y,w,h)
  }
  for(let i=0;i<64;i++){
    g.save()
    g.translate((i%row)*W,Math.floor(i/row)*W)
    const base=random(128,182)
    rect(0,0,W,W,base)
    rect(0,0,W,11,base*.74)
    rect(0,107,W,21,base*.37)
    const window=random()<.56
    if(window){
      const pos=random(10,62)
      rect(pos,14,54,71,base*.57)
      rect(pos+3,17,22,65,base*.38);rect(pos+29,17,22,65,base*.38)
      if(i%4===0)for(let k=0;k<18;k++)rect(pos+3,18+k*3,48,1,base*.68)
    }else{
      const pos=random(5,66)
      rect(pos,29,42,37,base*.49)
      rect(pos+3,32,36,31,base*.78)
      rect(pos+6,35,30,25,base*.57)
    }
    const lamp=random(24,96)
    const glow=g.createRadialGradient(lamp,17,2,lamp,17,79)
    glow.addColorStop(0,'rgba(255,255,255,.72)');glow.addColorStop(1,'rgba(255,255,255,0)')
    g.fillStyle=glow;g.fillRect(0,0,W,W)
    rect(lamp-17,10,34,4,255)
    if(i%5===0){
      for(let k=0;k<3;k++){
        rect(83,38+21*k,35,3,61)
        for(let j=0;j<6;j++)rect(84+j*5,26+21*k,4,12,random(44,107))
      }
    }
    if(i%3===0){
      const bx=random(6,49)
      rect(bx,79,83,7,68);rect(bx+5,84,4,24,58);rect(bx+74,84,4,24,58)
      rect(bx+6,62,31,15,43)
      rect(bx+8,64,27,11,random(70,185))
      rect(bx+47,79,19,28,36)
    }else{
      const bx=random(7,42)
      rect(bx,83,71,25,69);rect(bx+4,83,63,7,86)
      rect(bx-2,92,76,11,55)
      rect(bx+46,83,12,5,120)
    }
    if(i%4!==1){
      const bx=random()<.5?15:104
      rect(bx-6,91,13,18,51)
      rect(bx-1,66,2,28,50)
      for(let j=0;j<10;j++){
        g.fillStyle=c(random.int(41,81));g.beginPath()
        g.ellipse(bx+random(-6,6),random(59,85),random(2.5,6),random(5.7,12.3),random(-1.2,1.2),0,Math.PI*2)
        g.fill()
      }
    }
    if(random()<.61){
      const x=random(28,107),h=random(17,35)
      rect(x-1,12,2,h,44);rect(x-6,h+8,12,8,236)
      rect(x-7,h+14,14,3,255)
    }
    g.restore()
  }
  const t=new T.CanvasTexture(canvas)
  t.colorSpace=T.NoColorSpace
  u.rooms={value:t}
}
