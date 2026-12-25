import {inspection} from './inspect.mjs'
import {writeFile} from 'node:fs/promises'
const [,,name='sample',level='2',width='1366',count='180',where='robinson',mode='city,logic']=process.argv
const quality=+level,w=+width,n=+count
await inspection(name,async(p,shot,url)=>{
 await p.addInitScript(q=>{
  localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({level:q,resolution:1,hour:17.82,weather:'after',clock:'hold'}))
 },quality)
 await p.goto(url+'#'+where,{timeout:136000})
 await p.waitForFunction(()=>er?.ready&&er.playing,undefined,{timeout:194000})
 const profiler=await p.context().newCDPSession(p)
 await profiler.send('Profiler.enable')
 await profiler.send('Profiler.setSamplingInterval',{interval:250})
 await p.evaluate(async()=>{
  const {i,d,v}=er.r
  const tick=er.play,draw=d.render
  window.probe=(mode)=>{
   er.play=function(now,t){tick.call(this,now,1/30)}
   d.render=mode==='logic'?()=>{}:draw
  }
 })
 const watch=times=>p.evaluate(async n=>{
  const mark=performance.now()
  for(let j=0;j<n;j++)await new Promise(requestAnimationFrame)
  if(er.crashed)throw Error('Scene halted')
  return Math.round(performance.now()-mark)
 },times)
 for(const key of mode.split(',')){
  await p.evaluate(k=>probe(k),key)
  await watch(34)
  await profiler.send('Profiler.start')
  const elapsed=await watch(n)
  const {profile}=await profiler.send('Profiler.stop')
  await writeFile('output/sg2070/'+name+'/'+key+'.cpuprofile',JSON.stringify(profile))
  const graph=new Map(profile.nodes.map(node=>[node.id,node]))
  for(const u of profile.nodes)for(const k of u.children??[])graph.get(k).parent=u.id
  const sum={},tree={}
  for(let i=0;i<profile.samples.length;i++){
   let u=graph.get(profile.samples[i])
   const ms=profile.timeDeltas[i]/(1e3*n)
   const name=u=>u.callFrame.functionName||'line_'+u.callFrame.lineNumber
   const leaf=name(u)
   sum[leaf]=(sum[leaf]||0)+ms
   const path=new Set()
   while(u){path.add(name(u));u=graph.get(u.parent)}
   for(const k of path)tree[k]=(tree[k]||0)+ms
  }
  const rank=(o)=>Object.entries(o).sort((a,b)=>b[1]-a[1]).slice(0,50).map(([k,v])=>[k,Math.round(1000*v)/1000])
  console.log('Measured',key,n,elapsed)
  console.log('Self',key,JSON.stringify(rank(sum)))
  console.log('Tree',key,JSON.stringify(rank(tree)))
 }
 await profiler.detach()
},{w,h:Math.round(w*9/16),dpr:1})
