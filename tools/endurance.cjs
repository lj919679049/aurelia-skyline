// Repeat live missions, then rebuild the world inside the same tab. Account
// for lazily uploaded scenery by distinguishing world objects from transient
// geometries. Fixed ticks and periodic draws use the ordinary render path.
const {shoot}=require('./lens.cjs')
const {writeFileSync}=require('node:fs')
const assert=require('node:assert/strict')
const cycles=Number(process.env.CYCLES||16)
assert(Number.isInteger(cycles)&&cycles>1&&cycles<=100)
shoot({manual:true,hud:true,width:960,height:540},async page=>{
  const {steer}=await import('./service.mjs')
  await page.evaluate('window.duelSteer=('+steer.toString()+');void 0')
  await page.evaluate(()=>{
    ui.action('suit');advance(1/30)
    ui.action('air');advance(1/30)
  })
  const rounds=[]
  for(let i=0;i<cycles;i++){
    const row=await page.evaluate(()=>{
      const gpu=renderer.gpu,steps=[]
      const actions=ui.activities
      const info=()=>({
        objects:w.scene.children.length,...gpu.info.memory,programs:gpu.info.programs.length,
        changed:w.structures.changed.size,pieces:systems.damage.active.length,
        shotsFlying:systems.active.length,gl:gpu.getContext().getError()
      })
      for(const id of ['clear','intercept','convoy','arena']){
        ui.startJob(id)
        systems.fireHeld=id!=='arena'
        let ticks=0,visible=0
        while(!actions.results&&ticks<63*30){
          if(id==='convoy'&&ticks%60===0&&ticks)ui.action('pulse')
          advance(1/30,id==='arena'?duelSteer(actions):undefined,ticks%9===0)
          visible=Math.max(visible,systems.damage.active.length)
          ticks++
        }
        advance(1/30)
        const value=actions.results?.value
        if(!(value>0))throw Error(id+' failed after '+ticks+' ticks')
        const shots=systems.fired,damage=w.structures.changed.size
        const produced=systems.damage.totalBodies
        for(let t=0;t<56;t++)advance(1/30,undefined,t%10===0)
        if(ui.layer!=='achieved')throw Error('unresolved result '+id)
        ui.action('repair')
        if(pilot.armored)ui.action('air')
        ui.action('reset')
        advance(1/30)
        steps.push({id,ticks,shots,damage,produced,visible,value,...info()})
      }
      return steps
    })
    rounds.push(row)
  }
  const all=rounds.flat()
  const report={cycles,missions:all.length,shots:all.reduce((s,r)=>s+r.shots,0),
    simulatedSeconds:+(all.reduce((s,r)=>s+r.ticks+58,0)/30).toFixed(2),
    affected:all.reduce((s,r)=>s+r.damage,0),fragments:all.reduce((s,r)=>s+r.produced,0),
    maxFragments:Math.max(...all.map(r=>r.visible)),
    restoration:rounds.map(r=>r.map(({objects,geometries,textures,programs})=>[objects,geometries,textures,programs])),
    columns:['scene children','geometries','textures','programs'],
    lingering:all.filter(r=>r.shotsFlying||r.changed||r.pieces||r.gl).length}
  const output=JSON.stringify(report,null,2)+'\n'
  process.stdout.write(output)
  for(const row of all){
    assert(row.shots>0&&row.shots<=100)
    assert(row.id!=='clear'||row.damage>=3)
    assert(row.visible<=159)
    assert.equal(row.gl,0)
    assert.equal(row.changed+row.pieces+row.shotsFlying,0)
  }
  assert(report.fragments>=cycles*24)
  assert.equal(new Set(all.map(r=>r.objects)).size,1)
  const last=rounds.map(r=>r.at(-1))
  for(const key of ['programs','textures'])assert.equal(new Set(last.map(r=>r[key])).size,1)
  if(cycles>=12)assert(last.at(-1).geometries-last[Math.floor(cycles/2)].geometries<16)
  if(process.env.REPORT)writeFileSync(process.env.REPORT,output)
}).catch(err=>{console.error(err);process.exitCode=1})
