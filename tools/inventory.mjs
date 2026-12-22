// Count placed instances, not duplicate distance levels or visibility per frame.
import * as T from '../lib/three.module.js'
import {buildWorld} from '../src/world.js'
import {SPOTS} from '../src/pilot.js'
import {challenges,colors} from '../src/activities.js'
import {itinerary} from '../src/tour.js'
import assert from 'node:assert/strict'
const r={u:{clock:{value:0}},camera:new T.PerspectiveCamera(60,1.78,.43,7800),scene:new T.Scene(),surface:new T.MeshBasicMaterial()}
const w=await buildWorld(r)
const tally={}
for(const q of w.structures.list)if(q.kind==='building')tally[q.name]=(tally[q.name]||0)+1
const props={}
for(const {key,trees} of w.flora.lods){
  const k=key.startsWith('human')?'pedestrian':key
  props[k]=(props[k]||0)+trees.length
}
const result={
  namedBuildings:tally,
  plantAndStreetInstances:props,
  aircraftPaths:w.life.skyRoutes.length,liners:w.life.fleet.vessels.length,
  streets:w.life.roads.length,railUnits:w.rail.units.length,carsPerTrain:w.rail.hero.cars.length,
  airSpots:SPOTS.length,trainStops:w.route.stops.length,activities:challenges.map(q=>q.name),paints:colors.length,
  tours:[false,true].map(portrait=>{
    let offset=0
    const names=itinerary(null,portrait).map(shot=>{const start=offset;offset+=shot.seconds;return [start,shot.name]})
    return {portrait,seconds:offset,names}
  })
}
assert.equal(result.paints,challenges.length+1)
assert.equal(new Set(challenges.map(q=>q.id)).size,challenges.length)
assert.equal(new Set(SPOTS.map(q=>q.name)).size,SPOTS.length)
assert(Object.values(tally).reduce((s,n)=>s+n,0)===499)
console.log(JSON.stringify(result,null,2))
