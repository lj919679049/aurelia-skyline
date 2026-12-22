import {waterfront} from './waterfront.js'
import {Structures} from './structures.js'
import {lounge} from './saloon.js'
import {harbours} from './marina.js'
import {cockpit} from './cockpit.js'
import {Transit} from './life.js'
import {connections} from './bridges.js'
import {skyCity} from './citadel.js'
import * as T from '../lib/three.module.js'
import {V} from './math.js'
import {RingRoute} from './route.js'
import {signAtlas,interiorAtlas} from './signs.js'
import {RailTraffic} from './train.js'
import {buildRail} from './infrastructure.js'
import {playerModel} from './craft.js'
import {Gardens,botanicalTexture} from './gardens.js'
import {citySector,outerCity} from './city.js'
import {Barriers} from './barriers.js'

export function baseWorld(r){
  if(typeof document!=='undefined'){signAtlas(r.u);interiorAtlas(r.u)}
  botanicalTexture(r.u)
  const roof=new T.MeshBasicMaterial({color:new T.Color(.53,.724,.818),side:T.DoubleSide,transparent:true,opacity:.231,depthWrite:false})
  const w={mechanisms:[],flora:new Gardens(),details:[],r,u:r.u,scene:r.scene,mat:r.surface,route:new RingRoute(),walls:new Barriers(),roof}
  w.structures=new Structures(w)
  w.rail=new RailTraffic(r,w.route)
  w.ship=playerModel(r)
  w.cockpit=cockpit(r)
  w.lounge=lounge(r)
  return w
}
export async function buildWorld(r,step=async()=>{}){
  const w=baseWorld(r)
  await step(26,'铺设环城轨道')
  w.walls.region='rail'
  buildRail(w)
  w.walls.region='city'
  for(const x of [-1,1])for(const z of [1,-1]){
    citySector(w,x,z)
    await step(32+w.details.length*.36,'建造地面城区')
  }
  outerCity(w)
  harbours(w)
  await step(63,'正在升起天空之城')
  w.walls.region='sky'
  skyCity(w)
  w.walls.region='road'
  connections(w)
  waterfront(w)
  w.life=new Transit(w)
  w.life.update(0,V(0,126,1500))
  w.flora.build(w)
  w.detailAt=p=>{
    w.flora.update(p)
    for(const {mesh,center,r} of w.details)mesh.visible=p.distanceTo(center)-r<1392
  }
  return w
}
