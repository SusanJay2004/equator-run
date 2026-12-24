import {inspection} from './inspect.mjs'
const [,,name='drive',script='intro',width='1366']=process.argv
const w=+width,hand=script==='mobile'
await inspection(name,async(p,shot,base)=>{
 const key=k=>p.keyboard.press(k)
 const cmd=s=>p.locator('[data-cmd="'+s+'"]:visible').first().click()
 const frames=async(n=10)=>p.evaluate(n=>new Promise(r=>{let iter=()=>--n<=0?r():requestAnimationFrame(iter);requestAnimationFrame(iter)}),n)
 const snap=async(tag,n=17)=>{await frames(n);await shot(tag)}
 const city=async()=>p.waitForFunction(()=>window.er?.crashed||window.er?.playing)
 const keyStart=async()=>{await key('Enter');await city()}
 const scan=()=>p.evaluate(()=>({
  screen:er.panel,title:er.title,load:er.r?.loadedMs,crash:er.crashed,
  place:er.point?.pose?.(),meta:er.r?.metrics,
  sky:er.i.sky.snap,api:[er.i.sky.feed.gauges.length,er.i.sky.feed.areas.length],
  stats:er.r?.d.stats
 }))
 const mark=async tag=>console.log(tag,JSON.stringify(await scan()))
 const visit=async id=>{
  await p.evaluate(id=>{location.hash='#'+id},id)
  await p.waitForFunction(()=>!location.hash&&!er.busy||er.crashed)
  await city()
 }
 await p.goto(base)
 await p.waitForFunction(()=>window.er?.ready||!document.getElementById('fault').hidden,undefined,{timeout:135000})
 if(!await p.evaluate(()=>er.ready)){await shot('fault');throw Error('Launch failed')}
 await snap('welcome',23)
 if(script==='intro'){
  await keyStart()
  await snap('street',33);await mark('first')
  await key('f')
  await snap('foot',29)
  await key('m')
  await snap('map',10)
  await p.locator('#mx-search').fill('ntu')
  await cmd('geo|select|0')
  await snap('route',15)
  await cmd('geo|route')
  await snap('guide',20);await mark('planned')
  await visit('ntu')
  await snap('hive',29);await mark('hive')
  await visit('merlion')
  await snap('merlion',28);await mark('bay')
  await key('v');await key('v')
  await snap('eyes',19)
 }else if(script==='sky'){
  await cmd('settings');await snap('setup')
  await cmd('sky');await snap('clock')
  await cmd('day|set');await cmd('wx|storm');await snap('storm')
  await key('Escape');await cmd('level|3')
  await cmd('flag|counter');await cmd('prefs|1');await snap('control')
  await cmd('prefs|2');await snap('progress')
  await key('Escape');await keyStart();await snap('heavy',32);await mark('storm')
  await key('t');await cmd('day|up');await cmd('wx|mist');await snap('dawn')
  await key('t');await snap('direction',21)
  await key('t');await cmd('day|lights');await cmd('wx|after');await cmd('close')
  await visit('robinson');await snap('lights',24)
  await key('t');await cmd('sync');await frames(62);await snap('sync');await mark('real')
  await key('Escape');await key('Escape');await snap('pause')

 }else if(script==='gallery'||script==='collector'){
  await keyStart()
  await key('c')
  for(let id=0;id<(script==='gallery'?4:1);id++){
   await key(''+(id+1))
   await snap('actor'+id,20)
   await key('Space')
   await snap('face'+id,23)
   await key('Space')
  }
  await key('Enter');await key('f')
  await snap('back',24)
  await key('g')
  for(let id=0;id<(script==='collector'?14:4);id++){
   await cmd('shop|car|'+id)
   await snap('ride'+id,16)
  }
  if(script==='gallery'){
   await cmd('shop|car|0');await cmd('shop|tab|1');await cmd('shop|color|4');await cmd('shop|coat|2');await cmd('shop|rim|2')
   await snap('body',17)
   await cmd('shop|tab|2');await cmd('shop|decal|6');await cmd('shop|accent|2');await cmd('flag|neon');await snap('kit',17)
   await cmd('shop|accept')
   await snap('applied');await mark('applied')
  }

 }else if(script==='photo'){
  await keyStart()
  await visit('merlion')
  await key('p');await snap('open')
  await key('t');await cmd('lens|tab|0');await key('f');await snap('iris',28)
  await cmd('lens|tab|1');await cmd('lens|sky|after');await cmd('lens|stock|1');await snap('film',21)
  await cmd('lens|tab|2');await cmd('lens|size|2');await cmd('lens|print|2');await snap('letterbox')
  await cmd('lens|tab|2')
  const filename=p.waitForEvent('download')
  await key('Enter')
  const file=await filename
  await file.saveAs('output/sg2070/'+name+'/card.png')
  console.log('saved',file.suggestedFilename(),await p.evaluate(()=>er.db.pictures.map(p=>p.length)))
  await key('p')
  await city();await snap('return',32)
  await key('Tab');await cmd('album');await snap('album');await cmd('print|see|7')
  await snap('stored');await key('ArrowRight');await snap('next');await key('Escape');await key('Escape');await key('Escape')
  await visit('robinson')
  await key('p');await key('f');await key('v');await key('v');await key('v');await key('h')
  await snap('mono');await key('h')
  await cmd('lens|tab|0');await cmd('lens|angle|1')
  await key('h')
  await p.keyboard.down('e');await frames(16);await p.keyboard.up('e')
  await snap('elevated');await key('Escape');await city();await mark('after')

 }else if(script==='tour'||script==='angles'){
  const points=JSON.parse(process.env.SG_SURVEY||'[]')
  const refs=(await p.evaluate(()=>er.map.pins))
  const destinations=points.map(([id,x,z,head,tilt,baseId,hour,weather,y])=>{
   const source=refs.find(t=>t.id===(baseId||id))
   if(!source)throw Error('No such point '+id)
   const t=x===undefined?source:{...source,x,z,y:y??source.y,yaw:head*Math.PI/180,tilt:tilt*Math.PI/180}
   return {id,t,hour:hour??18.68,weather:weather||'after'}
  })
  await p.evaluate(()=>{er.g.screen.hud=false;er.g.level=2;er.changed()})
  for(const dest of destinations){
   const {id}=dest
   const delta=await p.evaluate(async({t,hour,weather})=>{
    const start=performance.now()
    er.g.hour=hour;er.g.clock='hold';er.g.weather=weather
    await er.go(t)
    const p=er.point
    return [Math.round(performance.now()-start),Math.hypot(p.x-t.x,p.z-t.z).toFixed(1),p.mode,p.y.toFixed(1),Math.round(performance.memory.usedJSHeapSize/1048576),p.x.toFixed(2),p.z.toFixed(2)]
   },dest)
   console.log('landing',id,...delta)
   await snap(id,17)
   if(await p.evaluate(()=>er.crashed||!er.playing))throw Error(id)
  }

 }else if(script==='lightTest'){
  await p.evaluate(async()=>{
   er.g.clock='hold';er.g.hour=16.2;er.g.weather='after';er.g.screen.hud=false;er.g.level=2
   er.changed()
   await er.go({...er.map.pins.find(a=>a.id==='flight'),x:385,z:353,yaw:49*Math.PI/180})
  })
  await snap('shadow',28)
  await p.evaluate(()=>{
   const d=er.r.d
   d.u.shadows.value.set=function(){this.x=0;this.y=0;return this}
  })
  await snap('flat',25)
  await p.evaluate(()=>{delete er.r.d.u.shadows.value.set})
  await snap('restored',25)
  for(const name of ['flight','nus','ntu','adm','esplanade','lotus','palawan','sentosa','jewel','flyer','gardens']){
   await visit(name)
   await snap(name,20)
  }
 }else if(script==='read'){
  await p.evaluate(async()=>{
   er.g.screen.hud=false;er.g.level=2;er.g.clock='hold';er.g.hour=19.49;er.g.weather='after';er.changed()
   await er.go({...er.map.pins.find(p=>p.id==='haji'),x:-766,z:-352,yaw:.927,tilt:.142})
  })
  await snap('deck',25)
  const check=async boat=>p.evaluate(boat=>{
   const i=er.i,r=i.r
   const s=r.a.streets.find(s=>s.kind===6&&s.flags&16&&s.left>=-772&&s.right<=-761&&s.top>=-390&&s.bottom<=-319)
   if(!s)throw Error('Read Bridge not found')
   const len=r.length(s)
   const a=r.at(s,.416),b=r.at(s,len-.55),yaw=Math.atan2(b.x-a.x,a.z-b.z)
   const result=[]
   for(const reverse of [false,true]){
    const x=boat?reverse?-744:-791:reverse?b.x:a.x,z=boat?-352:reverse?b.z:a.z
    const angle=(boat?Math.PI/2:yaw)+(reverse?Math.PI:0)
    const ok=i.visit({point:{x,z},mode:boat?'boat':'foot',yaw:angle})
    const p=i.p,from=p.pose()
    const ctrl={...i.input,view:angle,gas:1,boost:!boat}
    let maxY=-50,minY=100,swim=0,impact=0
    const log=[]
    const limit=boat?251:841
    for(let j=0;j<limit;j++){
     p.travel(ctrl,0,1/60,[])
     maxY=Math.max(maxY,p.y);minY=Math.min(minY,p.y)
     swim=Math.max(swim,p.swim);impact=Math.max(impact,p.impact)
     if(j%50===0)log.push([p.x,p.y,p.z].map(v=>+v.toFixed(2)))
     if(Math.hypot(x-p.x,z-p.z)>(boat?46:len+1.74))break
    }
    result.push({ok,from,end:p.pose(),swim,impact,minY,maxY,journey:Math.hypot(x-p.x,z-p.z),log})
   }
   i.sync()
   return {len,mode:boat?'boat':'foot',result}
  },boat)
  const f=await check(false),a=await check(true)
  console.log(JSON.stringify(f));console.log(JSON.stringify(a))
  await p.evaluate(()=>er.go({...er.map.pins.find(p=>p.id==='bay'),x:-783,z:-352,yaw:Math.PI/2,tilt:.116}))
  await snap('turn',15)
  await p.evaluate(()=>er.go({...er.map.pins.find(p=>p.id==='bay'),x:-766,z:-352,yaw:Math.PI/2,tilt:.126}))
  await snap('pass',17)
  await p.evaluate(()=>er.go({...er.map.pins.find(p=>p.id==='bay'),x:-745,z:-352,yaw:-Math.PI/2,tilt:.085}))
  await snap('look',15)
  if(f.result.some(t=>!t.ok||t.swim>.1||t.journey<f.len-1)||a.result.some(t=>!t.ok||t.journey<45))throw Error('Crossing failed')
 }else if(script==='roof'){
  await p.evaluate(async()=>{
   er.g.screen.hud=false;er.g.level=2;er.g.hour=15.56;er.g.clock='hold';er.g.weather='clear';er.changed()
   await er.go({...er.map.pins.find(t=>t.id==='flight'),x:2416,z:-1917,y:272,yaw:.413,tilt:-.786})
  })
  const angle=()=>p.evaluate(()=>{
   let pair=[]
   er.r.d.scene.traverse(o=>{if(o.isGroup&&Math.abs(o.position.x-2481.2)<.2)pair.push(o.children.map(m=>m.rotation.z))})
   return {pair,rain:er.i.sky.rain,sheltered:er.r.v.monsoon.sheltered,drops:er.r.d.glassWet}
  })
  const rain=async weather=>p.evaluate(weather=>{er.g.weather=weather;er.changed(true)},weather)
  const awaitMotion=()=>p.waitForFunction(()=>er.i.clock-er.startCheck>8.83,undefined,{timeout:61000})
  const log=async label=>{await snap(label,9);let g=await angle();console.log(label,g);return g.pair[0]?.[0]}
  const tick=()=>p.evaluate(()=>{er.startCheck=er.i.clock})
  const open=await log('open')
  await rain('storm');await tick();await frames(33)
  await log('transition');await awaitMotion()
  await p.evaluate(()=>er.i.follow.look(0,.822,false))
  const closed=await log('closed')
  await p.evaluate(async()=>{await er.go({...er.map.pins.find(t=>t.id==='blue'),x:2481,z:-2038,yaw:.822,tilt:.914})})
  await log('roof')
  if(!(await angle()).sheltered)throw Error('Lens catching rain through the closed roof')
  await rain('clear');await tick();await awaitMotion()
  const again=await log('blue')
  if(!(open>.32&&closed<.01&&again>.32))throw Error('Retractable roof did not reach both endpoints.')
 }else if(script==='story'||script==='baycheck'){
  const restart=(j,h)=>p.evaluate(async([chapter,stage])=>{
   er.db.chapter=chapter;er.db.stage=stage
   await er.go(er.career.prepare().at,false,undefined,'story')
   if(!er.playing||!er.career.playing)throw Error('Failed restoration '+[chapter,stage])
  },[j,h])
  const state=async tag=>{
   const q=await p.evaluate(()=>{
    const c=er.career
    return [c.db.chapter,c.db.stage,c.page,c.stage?.title,c.nearby,er.point.mode,er.point.pose(),c.nav.left,er.r.metrics]
   })
   console.log(tag,JSON.stringify(q))
  }
  await p.evaluate(()=>{
   er.g.clock='hold';er.g.hour=18.779;er.g.weather='after';er.g.level=2;er.changed()
  })
  if(script==='story'){
   await cmd('story');await snap('menu')
   await cmd('drive-story');await city();await snap('begin');await state('start')
   await p.keyboard.down('w');await frames(84);await p.keyboard.up('w')
   await snap('startline',8);await state('motion')
   await key('m');await snap('map');await key('m')
   await restart(1,3);await snap('temple');await state('temple')
   await key('f');await snap('foot',16);await state('foot')
   await restart(2,1);await snap('clock');await state('clock')
  }
  await restart(3,0);await snap('quay');await state('shore')
  await key('e');await snap('boarding',20);await state('boarding')
  const ride=async(stage,limit=3910)=>{
   const path=await p.evaluate(([stage,limit])=>{
    const c=er.career,i=er.i,d=i.p,s=c.stage
    if(!s||c.db.stage!==stage||d.mode!=='boat')throw Error('wrong stage '+JSON.stringify(s))
    let log=[],prev=d.pose(),max=0
    for(let j=0;j<limit&&c.stage===s;j++){
     if(s.trigger==='dock'&&c.nearby)break
     const a=Math.atan2(s.x-d.x,d.z-s.z)-d.yaw
     const steer=Math.min(1,Math.max(-1,2.36*Math.atan2(Math.sin(a),Math.cos(a))))
     d.travel({...i.input,gas:.84,steer},0,1/60,[])
     max=Math.max(max,d.impact)
     if(Math.hypot(d.x-prev.x,d.z-prev.z)>77){
      i.stage(d);i.mesh.update(d)
      prev=d.pose()
     }
     if(j%300===0)log.push([d.x,d.z,d.speed].map(v=>+v.toFixed(2)))
     c.update(1/60)
    }
    i.sync();i.populate();er.r.d.invalidate()
    return {log,max,next:c.db.stage,near:c.nearby,pose:d.pose()}
   },[stage,limit])
   console.log('cross',stage,JSON.stringify(path))
   if(path.max>.001||stage<4&&path.next!==stage+1||stage===4&&!path.near)throw Error('Collision in the bay')
  }
  for(let k=1;k<=4;k++){
   await ride(k)
   await snap('wet'+k,17)
  }
  await key('e');await snap('flyer');await state('landed')
  if(script==='story'){
   await restart(4,1)
   await key('z')
   await p.keyboard.down('z');await snap('patrol',45);await p.keyboard.up('z');await state('heat')
   await restart(5,0);await key('e');await snap('lifted');await state('lifted')
   await restart(6,1);await snap('sheares');await state('express')
   await restart(7,3);await snap('choiceRoad')
   await p.evaluate(()=>{
    const s=er.career.stage
    er.i.visit({point:s,yaw:s.yaw,y:s.y,mode:'car'})
   })
   await snap('choice')
   await cmd('ending|0');await snap('final')
   await cmd('leave-story');await snap('free');await state('end')
   if(!await p.evaluate(()=>er.playing&&er.db.ending===0&&!er.career.playing&&!er.nav.goal))throw Error('Story left active')
  }
 }else if(script==='sweep'){
  await keyStart()
  await key('Escape')
  const rows=await p.evaluate(()=>{
   const i=er.i,d=i.p
   er.g.level=1;er.changed()
   const hits=[],safe=[]
   const min=-260,max=-92,span=2
   const cols=[]
   for(let x=728;x<=1176;x+=span){
    if(x===728||x%42===0){const pos={x,z:-171};i.stage(pos);i.mesh.update(pos)}
    let open=0,prev=false,ranges=[]
    for(let z=min;z<=max;z+=span){
     const danger=!i.pavement.wet(x,z,-1.35,true)||i.mesh.bump(x,-1.35,z,2.5,-.41,3.22,false).push>.0001
     if(danger&&!prev)open=z
     if(!danger&&prev||danger&&z===max)ranges.push([open,danger?z:z-span])
     prev=danger
    }
    if(ranges.length)hits.push([x,...ranges])
    cols.push(ranges)
   }
   for(let v=-224;v<=-91;v++){
    for(let u=-161;u<=-67;u++){
     let clearance=100,hit
     for(let x=728,j=0;x<=1176;x+=span,j++){
      const z=x<1027?u+(v-u)*(x-537)/490:v+(-228-v)*(x-1027)/278
      for(const [lo,hi] of cols[j]){
       const d=Math.max(z-hi,lo-z)
       if(d<clearance){clearance=d;hit=[x,z,lo,hi]}
      }
     }
     if(clearance>3)safe.push([+clearance.toFixed(1),v,u,hit])
    }
   }
   safe.sort((a,b)=>b[0]-a[0])
   return {hits,best:safe.slice(0,15)}
  })
  console.log('bank',JSON.stringify(rows.hits.filter(r=>r[0]>915)));console.log('passes',JSON.stringify(rows.best))
 }else if(script==='helix'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=18.667;er.g.weather='after';er.g.level=2;er.changed()})
  await cmd('story')
  await cmd('drive-story');await city();await snap('drive',22)
  const target=async(chapter,stage)=>p.evaluate(async([chapter,stage])=>{
   er.db.chapter=chapter;er.db.stage=stage
   await er.go(er.career.prepare().at,false,undefined,'story')
  },[chapter,stage])
  await target(1,3);await key('f');await snap('temple',16)
  await target(6,3);await snap('sheares',21)
  await p.evaluate(()=>{er.g.screen.hud=false;er.changed()})
  for(const [x,z,yaw,tilt,id,name,hour] of [
    [757,-136,89,7,'bay','bow',19.63],
    [895,-91,26,12,'bay','pods',18.72],
    [958,-187,174,7,'blue','deck',18.98],
    [980,-48,-134,13,'bay','side',19.54],
    [830,-100,62,-21,'flight','aerial',17.36]
  ]){
   const q=await p.evaluate(async([x,z,yaw,tilt,id,hour])=>{
    er.g.hour=hour;er.changed()
    await er.go({...er.map.pins.find(p=>p.id===id),x,z,yaw:yaw*Math.PI/180,tilt:tilt*Math.PI/180})
    return er.point.pose()
   },[x,z,yaw,tilt,id,hour])
   console.log(name,JSON.stringify(q));await snap(name,21)
  }
 }else if(hand){
  await cmd('go');await city()
  await snap('street',31)
  await cmd('map');await snap('map')
  await cmd('geo|select|7');await snap('route',18)
  await cmd('geo|start');await city();await snap('ntu')
  await p.setViewportSize({width:844,height:390})
  await snap('hand')
  await cmd('recall');await snap('ride')
  await cmd('map');await snap('mx')
 }
},hand?{w:390,h:844,touch:true}:{w,h:Math.round(w*9/16)})
