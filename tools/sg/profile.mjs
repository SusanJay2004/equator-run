import {inspection} from './inspect.mjs'
import {writeFile} from 'node:fs/promises'
const [,,name='measure',level='3',width='1600',count='140',scene='robinson',actions='stop,drive',sky='after',time='17.82']=process.argv
const w=Number(width),n=Number(count)
const quality=Number(level)
const path='output/sg2070/'+name
const data={name,quality,w,scene,sky,time:Number(time),rows:[]}
const note=(k,v)=>console.log(k,JSON.stringify(v))
await inspection(name,async(p,shot,base)=>{
 await p.addInitScript(({quality,sky,time})=>{
  localStorage.setItem('equator.run.sg.4.visuals',JSON.stringify({level:quality,resolution:1,hour:time,weather:sky,clock:'hold'}))
  const rec=window.early=[],init=performance.now()
  let last=''
  new MutationObserver(()=>{
   const s=document.getElementById('phase')?.textContent
   if(!s||last===s)return
   last=s
   rec.push([s.slice(0,14),Math.round(performance.now()-init)])
  }).observe(document,{childList:true,subtree:true,characterData:true})
 },{quality,sky,time:Number(time)})
 await p.goto(base+(scene==='start'?'':'#'+scene),{timeout:112000})
 await p.waitForFunction(()=>er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:172000})
 if(scene==='start')await p.keyboard.press('Enter')
 await p.waitForFunction(()=>er.crashed||er.playing)
 data.start=await p.evaluate(()=>{
  const {i,d,v}=er.r,gl=d.r.getContext()
  const info=gl.getExtension('WEBGL_debug_renderer_info')
  return {loaded:er.r.loadedMs,play:Math.floor(performance.now()),events:window.early.filter(([s])=>!s.startsWith('载入场景')&&!s.startsWith('读取地形')),
   timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2'),gpu:info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'',
   program:d.r.info.programs?.length,heap:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),size:[d.stats.width,d.stats.height],
   layers:v.stream.list.map(L=>L.side+':'+L.range[d.quality])}
 })
 note('LOAD',data.start)
 await p.evaluate(()=>{
  const {i,d,v}=er.r,r=d.r,g=r.getContext()
  const ext=g.getExtension('EXT_disjoint_timer_query_webgl2')
  const perf=window.perf={measuring:false,frames:[],rolling:null,batches:{},queries:[],summaries:0,category:''}
  const clock=()=>performance.now()
  function tap(obj,k,tag){
   const fn=obj[k]
   if(!fn)return
   obj[k]=function(...a){
    const f=perf.rolling
    if(!f)return fn.apply(this,a)
    const t=clock(),v=fn.apply(this,a)
    f.step[tag]=(f.step[tag]||0)+clock()-t
    return v
   }
  }
  for(const [a,k,q] of [
   [er,'play','total'],[er.hud,'update','hud'],[i,'advance','sim'],[i.p,'travel','physics'],
   [i.traffic,'update','traffic'],[i.crowd,'update','pedestrians'],[v,'assemble','scene'],
   [d.visibility,'prepare','frustum'],[d.visibility,'before','mask'],[d.visibility.horizon,'build','horizon'],
   [v,'residency','stream'],[v.landmarks,'update','landmarks'],[v.forest,'update','trees'],
   [v.pedestrian,'show','people'],[v.highway,'update','farCars'],[v.cars,'add','cars'],
   [v.cast,'show','hero'],[v.lights,'update','lights'],[d,'render','renderer'],[d,'occlusion','shadows'],
   [d,'reflect','reflect'],[d.surround,'render','probes'],[d.history,'resolve','resolve']
  ])tap(a,k,q)
  const get=target=>target===d.shadowCache?'static':target===d.near.map?'near':target===d.far.map?'far':target===d.reflected?'mirror':
   target===d.colour?'view':target===d.medium||target===d.small||target===d.haze?'bloom':
   !target?'screen':target.isWebGLCubeRenderTarget?'probe':'other'
  const main=r.render
  r.render=function(...a){
   const row=perf.rolling
   if(!row)return main.apply(this,a)
   const name=perf.category=get(this.getRenderTarget())
   const group=row.passes[name]??={calls:0,tri:0,cpu:0,gpu:0,n:0}
   const info=this.info.render,calls=info.calls,tri=info.triangles
   const q=ext&&row.sequence%5<=1?g.createQuery():null
   const begin=clock()
   if(q)g.beginQuery(ext.TIME_ELAPSED_EXT,q)
   main.apply(this,a)
   if(q){g.endQuery(ext.TIME_ELAPSED_EXT);perf.queries.push({q,group})}
   group.calls+=info.calls-calls;group.tri+=info.triangles-tri
   group.cpu+=clock()-begin
  }
  perf.read=()=>{
   if(!ext||!perf.queries.length)return
   const lost=g.getParameter(ext.GPU_DISJOINT_EXT)
   while(perf.queries.length){
    const {q,group}=perf.queries[0]
    if(!lost&&!g.getQueryParameter(q,g.QUERY_RESULT_AVAILABLE))return
    if(!lost){group.gpu+=g.getQueryParameter(q,g.QUERY_RESULT)/1e6;group.n++}
    g.deleteQuery(q);perf.queries.shift()
   }
  }
  const byObject=new Map(),byMaterial=new Map()
  const catalogue=()=>{
   byObject.clear();byMaterial.clear()
   function index(c,name){
    if(!c)return
    for(const o of c.items)o.traverse(n=>byObject.set(n.id,name))
   }
   v.stream.list.forEach((layer,j)=>{
    for(const entry of layer.live.values())index(entry.c,'L'+j)
   })
   v.landmarks.acts.forEach(({chunk,x,z})=>index(chunk,'@'+Math.round(x)+','+Math.round(z)))
   for(const [key,val] of Object.entries(v.f))if(val?.isMaterial)byMaterial.set(val.id,key)
  }
  function record(o,k,fn){
   const before=o[k]
   o[k]=function(...a){
    const start=clock(),result=before.apply(this,a),elapsed=clock()-start
    if(elapsed>=5&&perf.rolling)console.log('Waited',perf.rolling.sequence,elapsed.toFixed(2),k,fn.apply(this,a))
    return result
   }
  }
  for(const [i,map] of v.stream.list.entries())record(map,'build',(_c,s)=>[i,s.x,s.z].join('/'))
  for(const item of v.landmarks.acts)record(item,'draw',()=>[item.x,item.z,item.r].join('/'))
  record(d.pavement,'update',()=>'colliders')
  record(v.pedestrian,'load',k=>'pedestrian '+k)
  record(v.cars,'group',(m,l)=>[m,l].join('/'))
  record(v.terrain,'update',()=>'ground')
  record(v.highway.grid,'collect',()=>'through')
  const raw=r.renderBufferDirect
  r.renderBufferDirect=function(cam,scene,g,mat,o,group){
   if(!perf.audit){
    const t=clock()
    raw.call(this,cam,scene,g,mat,o,group)
    const elapsed=clock()-t
    if(elapsed>22&&perf.rolling)console.log('Draw',perf.rolling.sequence,perf.category,elapsed.toFixed(2),mat.fragmentShader?.length||0,g.id,o.id,g.index?.count||0,mat.fragmentShader?.slice(-424)?.replace(/\s+/g,' '))
    return
   }
   const {render}=this.info,n=render.triangles
   raw.call(this,cam,scene,g,mat,o,group)
   const layer=Math.floor(Math.log2(o.layers.mask))
   const id=byObject.get(o.id)??('M'+layer)
   const kind=byMaterial.get(o.material?.id)??('s'+(o.material?.fragmentShader?.length||0))
   const s=perf.batches[perf.category]??={}
   const q=s[id+'.'+kind]??=[0,0]
   q[0]+=render.triangles-n;q[1]++
  }
  perf.run=async(action,n)=>{
   const frames=perf.frames=[]
   const slots=perf.batches={}
   const frame=()=>new Promise(requestAnimationFrame)
   perf.rolling=null
   for(let j=0;j<27;j++)await frame()
   if(action==='drive')er.controls.keys.add('KeyW')
   const p=i.p,base=p.pose()
   const play=er.play,travel=p.travel
   if(action==='rail'){
    // Identical visual workload at each frame index, regardless of how
    // fast it rendered. 'drive' still uses the unmodified physics loop.
    er.run=0
    er.play=now=>play.call(er,now,1/30)
    p.travel=()=>{
     const distance=((perf.rolling?.sequence??-1)+1)*.667
     p.x=base.x+Math.sin(base.yaw)*distance
     p.z=base.z-Math.cos(base.yaw)*distance
     p.y=i.atlas.height.y(p.x,p.z)+.137
     p.vx=Math.sin(base.yaw)*20;p.vz=-Math.cos(base.yaw)*20
     p.yaw=base.yaw
    }
   }
   const scale=/^level[0-3]$/.test(action)
   const chunks=()=>new Set(v.stream.list.flatMap(k=>Array.from(k.live.values(),a=>a.c)))
   const start=scale&&chunks()
   const begin=clock()
   let t=await frame()
   for(let j=0;j<n+20;j++){
    if(j===1&&scale)v.resize(+action.at(-1))
    if(action==='pan')i.follow.pan+=.008
    if(j===n)catalogue()
    perf.audit=j>=n
    const row=perf.rolling={step:{},passes:{},sequence:j,ms:0}
    const at=await frame()
    perf.rolling=null
    if(er.crashed||!row.step.total||!row.passes.view)throw Error('No world frame at '+action+':'+j)
    const programs=r.info.programs.length
    if(programs!==perf.programs){console.log('Programs',j,programs);perf.programs=programs}
    row.ms=at-t;t=at
    row.speed=i.p.kmh;row.cars=i.traffic.cars.length;row.peds=i.crowd.people.length
    row.tris=d.stats.tris;row.calls=d.stats.calls
    if(j<n)frames.push(row)
    perf.read()
   }
   if(start){
    const end=chunks(),shared=Array.from(end).filter(c=>start.has(c)).length
    console.log('Changed quality',action,JSON.stringify({before:start.size,after:end.size,shared,pending:v.stream.pending}))
    if(shared<.94*Math.min(start.size,end.size))throw Error('Shared environment was rebuilt')
   }
   er.play=play;p.travel=travel
   if(action==='rail'&&Math.hypot(p.x-base.x,p.z-base.z)<n*.657)throw Error('Camera stopped before route ended')
   er.controls.keys.delete('KeyW')
   perf.audit=false;perf.rolling=null
   for(let j=0;j<11&&perf.queries.length;j++){await frame();perf.read()}
   const average=(items,f)=>Math.round(100*items.reduce((n,v)=>n+(f(v)||0),0)/Math.max(1,items.length))/100
   const averageBy=(keys,fn)=>Object.fromEntries(keys.map(key=>[key,fn(key)]))
   const keys=f=>[...new Set(frames.flatMap(row=>Object.keys(f(row))))]
   const dts=frames.map(f=>f.ms).sort((a,b)=>a-b)
   const stat=[.05,.5,.9,.95,.99,1].map(k=>Math.round(dts[Math.floor((dts.length-1)*k)]*100)/100)
   const passes=averageBy(keys(f=>f.passes),k=>{
    const found=frames.filter(f=>f.passes[k]),gp=found.filter(f=>f.passes[k].n)
    return [found.length,average(frames,f=>f.passes[k]?.cpu),average(gp,f=>f.passes[k].gpu),
     Math.round(average(frames,f=>f.passes[k]?.tri)),Math.round(average(frames,f=>f.passes[k]?.calls))]
   })
   const bg=v.stream.background
   if(bg)console.log('Districts',JSON.stringify({served:bg.served,delivered:bg.delivered,closed:bg.closed,ready:bg.ready,bytes:bg.bytes}))
   const batches=averageBy(Object.keys(slots),k=>Object.entries(slots[k]).map(([s,[tri,num]])=>[s,Math.round(tri/20),Math.round(num*10/20)/10]).sort((a,b)=>b[1]-a[1]))
   return {action,hz:Math.round(1e5/average(frames,f=>f.ms))/100,ms:stat,
    meta:averageBy(['speed','cars','peds','tris','calls'],k=>average(frames,f=>f[k])),
    step:averageBy(keys(f=>f.step),k=>average(frames,f=>f.step[k])),passes,batches,base,end:i.p.pose(),
    memory:r.info.memory,heapMB:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),
    view:d.quality,sky:[i.sky.hour,i.sky.wet],elapsed:Math.round(clock()-begin),frames}
  }
 })
 for(const action of actions.split(',')){
  const row=await p.evaluate(([a,n])=>perf.run(a,n),[action,n])
  data.rows.push(row)
  const {frames,batches,...out}=row
  note('METRIC',out)
  note('GEOMETRY',Object.fromEntries(Object.entries(batches).filter(([key])=>['view','mirror','near','far'].includes(key)).map(([key,items])=>[key,items.slice(0,10)])))
  await shot(action)
  await writeFile(path+'/profile.json',JSON.stringify(data))
 }
},{w,h:Math.round(w*9/16),dpr:1})
