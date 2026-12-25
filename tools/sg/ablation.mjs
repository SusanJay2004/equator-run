import {inspection} from './inspect.mjs'
import {writeFile} from 'node:fs/promises'
const [,,name='layers',level='2',width='1366',count='93',where='robinson',selected='live,standard,noMirror,noShadows,noSim,view,viewNoCar,viewNoTrees,viewNoFloor,viewNoCrowd,viewNoSolid,viewNoSky,viewNoLeaves,viewNoGrade,viewNoActor,viewLite,gameCPU,static,lowRes,live']=process.argv
const quality=+level,w=+width,n=+count
await inspection(name,async(p,shot,url)=>{
 await p.addInitScript(q=>{
  localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({level:q,resolution:1,hour:17.82,weather:'after',clock:'hold'}))
 },quality)
 await p.goto(url+'#'+where,{timeout:128000})
 await p.waitForFunction(()=>er?.ready&&er.playing,undefined,{timeout:194000})
 const results=[]
 await p.evaluate(()=>{
  const {i,d,v}=er.r,{r}=d
  const shadow=d.occlusion,mirror=d.reflect,probe=d.surround.render,animate=i.advance
  const render=d.render,view=r.render,assemble=v.assemble
  const base=d.camera.layers.mask
  const idle=()=>{}
  window.setup=mode=>{
   d.occlusion=shadow;d.reflect=mirror;d.surround.render=probe
   i.advance=animate;d.render=render;r.render=view;v.assemble=assemble
   d.camera.layers.mask=base
   const aspect=d.camera.aspect
   if(mode==='lowRes')d.resize(d.quality,.51)
   if(mode==='live'&&d.scale!==1)d.resize(d.quality,1)
   const one=mode.startsWith('view')
   if(mode==='noMirror'||one)d.reflect=idle
   if(mode==='noShadows'||one)d.occlusion=idle
   if(mode!=='live'&&mode!=='lowRes'&&mode!=='static')d.surround.render=idle
   if(mode==='noSim'||mode==='static'||one)i.advance=idle
   if(mode==='gameCPU')d.render=idle
   if(mode==='static'||one)v.assemble=()=>.137
   const mask={viewNoCar:[6,17],viewNoTrees:[10,12],viewNoFloor:[1,2,11],viewNoSolid:[0,7,8],viewNoCrowd:[15],viewNoSky:[5],viewNoLeaves:[12],viewNoActor:[17]}
   for(const layer of mask[mode]||[])d.camera.layers.disable(layer)
   if(mode==='viewNoGrade')r.render=function(a,b,c){if(a===d.scene)return view.call(this,a,b,c)}
   if(mode==='viewLite'){
    for(const k of [6,10,12,15,17,0,8,7])d.camera.layers.disable(k)
   }
  }
  const play=er.play
  window.spans=[]
  er.play=function(now,dt){
   const start=performance.now()
   play.call(this,now,dt)
   if(window.measuring)window.spans.push([now,performance.now()-start,d.stats.tris,d.stats.calls])
  }
 })
 for(const mode of selected.split(',')){
  const result=await p.evaluate(async([mode,n])=>{
   const frame=()=>new Promise(requestAnimationFrame)
   window.setup(mode)
   for(let j=0;j<19;j++)await frame()
   const t=await frame()
   window.spans=[];window.measuring=true
   for(let j=0;j<n;j++)await frame()
   window.measuring=false
   const rows=window.spans
   if(er.crashed||!rows.length)throw Error(mode+' failed')
   const avg=j=>Math.round(rows.reduce((s,r)=>s+r[j],0)/rows.length*100)/100
   const times=rows.map(r=>r[1]).sort((a,b)=>a-b)
   const hz=1000*rows.length/(rows.at(-1)[0]-t)
   return {mode,fps:+hz.toFixed(2),work:avg(1),med:+times[n>>1].toFixed(2),p95:+times[Math.floor(.95*n)].toFixed(2),tri:Math.round(avg(2)/1e3),calls:Math.round(avg(3))}
  },[mode,n])
  console.log('Mode',JSON.stringify(result))
  results.push(result)
  await writeFile('output/sg2070/'+name+'/layers.json',JSON.stringify(results))
 }
},{w,h:Math.round(w*9/16),dpr:1})
