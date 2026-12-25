import {inspection} from './inspect.mjs'
const [,,name='drive',script='intro',width='1366']=process.argv
const w=+width,hand=script.endsWith('-hand')||script==='mobile'||script==='fs-mobile'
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
  // Sample the actual WebGL camera at the P keypress. For an outdoor
  // third-person view, P and reset should preserve the same optical frame.
  const sameView=async name=>{
   await p.evaluate(()=>{
    window.inspectCamera=()=>{
     const c=er.r.d.camera
     return [...c.position.toArray(),...c.quaternion.toArray(),c.fov,c.aspect]
    }
    window.beforeP=null
    addEventListener('keydown',()=>{window.beforeP=window.inspectCamera()},{once:true,capture:true})
   })
   await key('p');await frames(12)
   const verify=async stage=>{
    const [a,b]=await p.evaluate(()=>[window.beforeP,window.inspectCamera()])
    if(!a||!b.every(Number.isFinite))throw Error('Invalid photo frame')
    const delta=Math.max(...b.map((v,j)=>Math.abs(v-a[j])))
    console.log('Camera continuity',name,stage,delta)
    if(!(delta<1e-6))throw Error('Changed optical frame '+JSON.stringify({a,b}))
   }
   await verify('open')
   await p.evaluate(()=>er.photo.drag(133,-61))
   await frames(6)
   await key('r');await frames(9)
   await verify('reset')
  }
  await visit('street')
  await p.evaluate(()=>er.i.follow.look(.12,-.67,true));await frames(21)
  if(!await p.evaluate(()=>er.r.d.camera.rotation.x>.55))throw Error('Missing upward camera angle')
  await sameView('uphill');await snap('uphill',6)
  await key('p');await city()
  await visit('merlion');await frames(23)
  // Toggle the actual control and observe the resolved contact pass. A completely
  // hidden subject must leave neither a projected shadow nor a moving light.
  const checkRemoval=async mode=>{
   await cmd('lens|tab|0')
   const states=[]
   for(const hidden of [false,true,false]){
    if(states.length)await cmd('flag|hide')
    await frames(5)
    const actual=await p.evaluate(()=>{
     const v=er.r.v,foot=er.i.p.mode==='foot'
     const body=foot?v.cast.actor():v.cast.driver
     const method=foot?'contact':'floor'
     const orig=body[method]
     let marks=0,lamps=0
     const trace=function(...args){
      const g=v.spots.mesh,l=v.lights.moving
      const low=g.count,start=l.length
      const value=orig.apply(this,args)
      marks+=g.count-low
      lamps+=l.length-start
      return value
     }
     body[method]=trace
     try{er.photo.render()}finally{delete body[method]}
     return {mode:er.i.p.mode,visible:body.group.visible,marks,lamps}
    })
    if(actual.mode!==mode||actual.visible===hidden||
       (hidden?(actual.marks!==0||actual.lamps!==0):actual.marks<1))
      throw Error('Ghost subject '+JSON.stringify(actual))
    states.push(actual)
   }
   if(states[0].marks!==states[2].marks||states[0].lamps!==states[2].lamps)throw Error('Incomplete photo restore '+mode)
   console.log('Photo subject',mode,JSON.stringify(states))
   await cmd('lens|tab|0')
  }
  await sameView('merlion');await snap('open');await checkRemoval('foot')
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
  await visit('robinson');await frames(24)
  await sameView('car');await checkRemoval('car');await key('f');await key('v');await key('v');await key('v');await key('h')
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
 }else if(script==='jobs'||script==='bus'){
  await p.evaluate(()=>{er.g.level=1;er.g.weather='clear';er.g.clock='hold';er.g.hour=16.3;er.changed()})
  await cmd('more');await cmd('jobs')
  await snap('jobs',8)
  const ongoing=async kind=>{
   await city()
   if(!await p.evaluate(kind=>er.agenda.run?.ticket.kind===kind&&!er.crashed,kind))throw Error('Activity failed: '+kind)
  }
  const position=async(k,back=0)=>{
   const d=await p.evaluate(([k,back])=>{
    const a=er.agenda.run,q=a.stops[k],i=er.i
    const x=q.x-Math.sin(q.yaw)*back,z=q.z+Math.cos(q.yaw)*back
    const ok=i.visit({point:{x,z},yaw:q.yaw,y:q.y,model:i.p.model,mode:i.p.mode})
    i.populate()
    return [ok,a.gate,a.close,+Math.hypot(q.x-er.point.x,q.z-er.point.z).toFixed(2),i.p.y.toFixed(2)]
   },[k,back]);console.log('place',d)
   return d
  }
  const live=async()=>{await key('Escape');await cmd('jobs');await cmd('desk|all')}
  if(script==='jobs'){
   await cmd('desk|race|0');await snap('info',7)
   await cmd('event|race|0');await ongoing('race')
   await snap('start',21)
   await p.keyboard.down('w');await p.waitForFunction(()=>er.agenda.run.elapsed>2.4);await p.keyboard.up('w')
   await snap('race',16)
   await p.evaluate(()=>{
    const r=er.agenda.run,i=er.i
    r.gate=0;r.elapsed=0;r.trace.frames=[];r.trace.add(r.start,0)
    for(let j=0;j<48000&&!r.report;j++){
     r.line.sample(j*32/60,i.p)
     er.agenda.step(1/60,i.input)
    }
   })
   await snap('result',8)
   const code=await p.evaluate(()=>er.agenda.run.report.code)
   if(!code)throw Error('Missing lap')
   await cmd('desk|exit');await city()
   await p.evaluate(code=>{location.hash='#lap='+code},code)
   await p.waitForFunction(()=>er.panel==='jobs')
   await snap('trial',6)
   await cmd('desk|store');await snap('inbox',6)
   await cmd('desk|in|0');await cmd('desk|try');await ongoing('race')
   await p.waitForFunction(()=>er.agenda.run.elapsed>2.35)
   await snap('ghost',6)
   await live()
  }
  await cmd('event|bus|0');await ongoing('bus')
  await snap('bus',18)
  for(let j=0;j<8;j++){
   if(j<2||script==='bus'){
    await position(j,30);await snap(j===0?'pullOver':'approach'+j,13)
   }
   const [ok,n,close]=await position(j)
   if(!ok||n!==j||!close){await snap('badStop',9);throw Error('Inaccessible stop '+j)}
   if(j<2)await p.evaluate(()=>{er.i.follow.look(1.223,-.255,false)})
   await key('e')
   if(j<2){
    await p.waitForFunction(()=>er.i.boarding>1.2);await snap(j?'exchange':'open',3)
   }
   const state=await p.evaluate(()=>{
    const r=er.agenda.run
    for(let j=0;j<260&&r.freeze;j++)er.agenda.step(1/60,er.i.input)
    return [r.gate,er.i.door,r.passengers]
   });console.log('called',state)
  }
  await snap('shift',8);await cmd('desk|exit');await city()
  await key('Tab');await cmd('jobs');await cmd('desk|hunt');await snap('chases',9)
  await cmd('event|heat|1');await ongoing('heat')
  await snap('hdb',20)
  await position(0);await key('e');await snap('keys',14)
  await key('e');await position(1);await key('f');await snap('bike',12)
  const ok=await p.evaluate(()=>er.point.model===9&&er.point.mode==='car')
  if(!ok)throw Error('Pickup failed')
 }else if(script==='log'){
  await p.evaluate(()=>{er.g.level=1;er.g.clock='hold';er.g.weather='after';er.g.hour=17.612;er.changed()})
  await cmd('more');await cmd('records');await snap('records',4)
  await cmd('locate|tape-4');await snap('find',6)
  await cmd('geo|start');await city();await snap('neon',17)
  const stats=await p.evaluate(async()=>{
   const a=er,r=a.log,i=a.i,pts=r.pins().filter(t=>t.group==='磁带'||t.group==='测速'),issues=[],all=[]
   for(const t of pts){
    const tape=t.group==='磁带',label=t.id,y=t.y
    const ok=i.visit({point:t,y,yaw:t.yaw,mode:t.mode})
    if(!ok){issues.push([t.id,'visit']);continue}
    const p=i.p
    const j=Math.hypot(t.x-p.x,t.z-p.z)
    if(!tape){
     p.vx=44.125*Math.sin(p.yaw);p.vz=-44.125*Math.cos(p.yaw)
     p.y=y-7;r.cooldown=0;r.step(1/60,0)
     if(a.db.traps[t.key])issues.push([t.id,'lower'])
     p.y=y
    }
    r.step(1/60,0)
    all.push([label,j.toFixed(1),p.y.toFixed(1),p.kmh])
    if(tape?!a.db.found.includes(t.key):!a.db.traps[t.key])issues.push([label,j,p.y,y,p.kmh])
   }
   r.check();a.save()
   return {all,issues,awards:a.db.awards,found:a.db.found.length,traps:a.db.traps}
  })
  console.log(JSON.stringify(stats))
  if(stats.issues.length)throw Error('Log site unreachable')
  await key('Tab');await cmd('records')
  await p.locator('[data-cmd="locate|trap-1"]').scrollIntoViewIfNeeded()
  await snap('best',7)
  await cmd('locate|trap-1');await cmd('geo|start');await city()
  await snap('readout',24)
  await p.keyboard.down('w')
  await p.waitForFunction(()=>er.point.kmh>54)
  await snap('moving',2)
  await p.keyboard.up('w');await snap('clear',9)
 }else if(script==='pits'){
  await p.evaluate(()=>{er.g.level=2;er.g.clock='hold';er.g.weather='after';er.g.hour=18.689;er.changed()})
  await cmd('more');await cmd('records')
  await cmd('locate|trap-1');await cmd('geo|start');await city()
  await p.keyboard.down('w');await p.waitForFunction(()=>er.point.kmh>48)
  await p.keyboard.up('w')
  await snap('matched',6)
  await key('m')
  const pitErrors=[]
  for(let j=0;j<4;j++){
   if(j)await key('m')
   await cmd('geo|type|检修');await cmd('geo|select|'+j);await cmd('geo|start');await city()
   await snap('approach'+j,11)
   const result=await p.evaluate(()=>{
    const i=er.i,d=er.log,goal=er.nav.goal,p=i.p
    p.boost=12;p.durability=64
    const ret=()=>[+(Math.hypot(p.x-goal.x,p.z-goal.z)).toFixed(2),+p.y.toFixed(2),Math.round(p.yaw*180/Math.PI)]
    const from=ret()
    let touched=0
    const q={...i.input,gas:.48,steer:0,brake:false}
    for(let j=0;j<265&&Math.hypot(p.x-goal.x,p.z-goal.z)>1.61;j++){
     p.travel(q,0,.016,[])
     touched=Math.max(p.impact,touched)
    }
    q.gas=0;p.speed=p.vx=p.vz=0
    d.step(.016,0);const line=d.garage
    return {from,to:ret(),touched,line}
   })
   console.log('pit',j,JSON.stringify(result))
   await snap('garage'+j,8)
   if(!result.line||result.touched>1.1){await snap('problem'+j,5);pitErrors.push(j);continue}
   await p.waitForFunction(()=>er.point.durability===100&&er.point.boost>=99.8,null,{timeout:9000})
   if(!j)await snap('fixed',9)
  }
  if(pitErrors.length)throw Error('Unable to enter repair bay '+pitErrors)
 }else if(script==='ocean'||script==='winch'){
  await p.evaluate(()=>{er.g.level=2;er.g.hour=17.128;er.g.clock='hold';er.g.weather='clear';er.changed()})
  await cmd('more');await cmd('jobs')
  if(script==='ocean'){
   await cmd('event|sea|0');await city()
   await snap('course',14)
   await p.keyboard.down('w')
   await p.waitForFunction(()=>er.agenda.run.elapsed>=4.5)
   await snap('race',9)
   await p.keyboard.up('w')
   await p.evaluate(()=>er.i.follow.look(1.154,.119,false))
   await snap('spray',13)
   for(let j of [0,4,7,11,14,17]){
    const v=await p.evaluate(j=>{
     const r=er.agenda.run,line=r.line,t=r.stops[j],i=er.i
     const a=line.sample(line.stations[j]-45)
     if(!i.visit({point:a,mode:'boat',yaw:a.yaw}))return false
     r.gate=j;r.rivals.forEach((z,n)=>{z.at=line.stations[j]-28-n*7;z.speed=22;z.tick(.022)})
     er.nav.set(t);i.populate()
     i.p.speed=25;i.p.vx=Math.sin(a.yaw)*25;i.p.vz=-Math.cos(a.yaw)*25
     return true
    },j)
    if(!v)throw Error('stranded on turn '+j)
    await snap('buoy'+j,14)
   }
   await key('Escape');await cmd('jobs');await cmd('desk|all')
  }
  await cmd('event|rescue|0');await city()
  await snap('lift',13)
  for(let j=0;j<3;j++){
   await p.evaluate(j=>{
    const r=er.agenda.run,t=r.stops[j],i=er.i,a=t.yaw
    const d=j===0?99:14
    i.visit({point:{x:t.x-Math.sin(a)*d,z:t.z+Math.cos(a)*d},mode:'heli',y:22,yaw:a})
    i.populate()
   },j)
   await snap('raft'+j,14)
   if(!j)await p.evaluate(()=>{
    const i=er.i,t=er.agenda.run.goal
    i.visit({point:t,mode:'heli',yaw:t.yaw,y:18})
   })
   await key('e')
   if(j===0){
    await p.waitForFunction(()=>er.agenda.run.rig.phase==='lower')
    await snap('aim',5)
    if(script==='ocean')await p.evaluate(()=>er.i.follow.look(.284,.039,false))
    await snap('drop',8)
    await p.waitForFunction(()=>er.agenda.run.rig.phase==='secure'||er.agenda.run.rig.phase==='lift')
    await snap('hook',4)
   }
   await p.waitForFunction(j=>er.agenda.run.gate>j||er.agenda.run.report||er.crashed,j,{timeout:42000})
   console.log('rescued',j,await p.evaluate(()=>[er.agenda.run.gate,er.point.y,er.agenda.run.rig.saved,er.db.rescues]))
  }
  await snap('safe')
  if(!await p.evaluate(()=>er.agenda.run.report?.win&&er.db.rescues===2))throw Error('handover failed')
 }else if(script==='ramp'){
  await p.evaluate(()=>{er.g.level=2;er.g.hour=18.61;er.g.clock='hold';er.g.weather='after';er.changed()})
  await cmd('more');await cmd('jobs');await cmd('event|bike|0');await city()
  await snap('start',11)
  await p.evaluate(()=>{
   er.i.trafficScale=0;er.i.population=0;er.i.traffic.clear();er.i.crowd.clear()
   er.controls.sample=()=>{
    const i=er.i,p=i.p,r=er.agenda.run,b=r.round
    const track=b.road.nearest(p,window.at||0)
    window.at=track.at
    const a=b.road.sample(track.at+8+Math.abs(p.speed)*.51)
    const angle=Math.atan2(a.x-p.x,p.z-a.z)-p.yaw
    const steer=Math.max(-1,Math.min(1,Math.atan2(Math.sin(angle),Math.cos(angle))*4.8))
    return {...i.input,gas:p.speed>47?.317:1,lift:p.air||r.elapsed<1.99?-1:0,steer}
   }
  })
  await p.waitForFunction(()=>er.agenda.run.elapsed>1.02)
  await snap('lift',3)
  await p.waitForFunction(()=>window.at>234)
  await snap('approach',3)
  await p.evaluate(()=>er.i.follow.look(1.11,.021,false))
  await p.waitForFunction(()=>er.point.air||window.at>382)
  await snap('stunt',5)
  console.log('air',await p.evaluate(()=>[window.at,er.point.air,er.point.y,er.point.trick,er.point.durability]))
  for(const step of [738,1980,2168,2320,2490,2660,2870,3020,3234,3390,3590,3780,3924,4100,4260]){
   try{await p.waitForFunction(v=>window.at>v||er.agenda.run.report||er.crashed,step,{timeout:51000})}
   catch(e){await shot('stuck');await mark('stuck');console.log(await p.evaluate(()=>[window.at,er.agenda.run.round.road.nearest(er.point,window.at),er.point.speed,er.point.durability,er.agenda.run.gate,er.agenda.run.elapsed]));throw e}
   if(await p.evaluate(()=>er.agenda.run.report||er.crashed))break
   await snap('km'+step,2)
   console.log('ride',step,await p.evaluate(()=>[window.at,er.point.y,er.point.durability,er.agenda.run.gate,er.agenda.run.round.stunts,er.point.speed,er.point.x,er.point.z]))
  }
  await p.waitForFunction(()=>er.agenda.run.report||er.crashed,null,{timeout:47000})
  await snap('grade')
  const ok=await p.evaluate(()=>er.agenda.run.report.win&&er.db.airTricks===3)
  if(!ok)throw Error('Freestyle run failed')
 }else if(script==='fares'||script==='curbs'){
  await p.evaluate(()=>{er.g.level=2;er.g.clock='hold';er.g.weather='after';er.g.hour=17.7;er.changed()})
  await cmd('more');await cmd('jobs');await cmd('desk|cab');await snap('fares',4)
  const along=(d=0)=>p.evaluate(d=>{
   const i=er.i,p=i.p,q=er.agenda.run.trip.target,c=Math.cos(q.yaw),s=Math.sin(q.yaw)
   const to={x:q.x-d*s,z:q.z+d*c}
   const ok=i.visit({point:to,y:q.y,yaw:q.yaw,mode:'car',model:5})
   p.color=10
   return [ok,i.access.clear(q,5),Math.hypot(p.x-q.x,p.z-q.z),p.y,q.y,q.name]
  },d)
  const first=script==='fares'
  const issues=[]
  for(let j=0;j<(first?1:6);j++){
   await cmd('event|cab|'+j);await city()
   await snap('kerb'+j,11)
   for(let k=0;k<3;k++){
    let report=await along(k===0&&first?2.4:.52)
    console.log('visit',j,k,report)
    if(!report[0]||!report[1]||report[2]>6.8)issues.push([j,k,report])
    await frames(3);await key('e')
    if(!await p.evaluate(()=>er.agenda.run.freeze)){
     await snap('fail'+j+'_'+k,3)
     throw Error('Stop '+j+' / '+k+' failed')
    }
    if(first&&k===0){
     await p.waitForFunction(()=>er.agenda.run.trip.phase==='board'&&er.agenda.run.trip.t>.21)
     await snap('passenger',2)
     await p.waitForFunction(()=>er.i.door>.87)
     await snap('hinge',2)
     await p.waitForFunction(()=>er.agenda.run.trip.t>2.53)
     await snap('seat',2)
    }
    if(!first||k===1)await p.evaluate(()=>{
     const r=er.agenda.run
     for(let u=0;u<451&&r.freeze&&!r.report&&!r.trip.choosing;u++)er.agenda.step(1/30,er.i.input)
    })
    if(k===0){
     await p.waitForFunction(()=>er.panel==='jobs')
     if(first)await snap('conversation',4)
     await cmd('desk|route|1');await city()
     if(first)await snap('quote',15)
    }else if(k===1){
     await p.waitForFunction(()=>!er.agenda.run.freeze)
     if(first)await snap('bakery',12)
    }else{
     if(first){
      await p.waitForFunction(()=>er.agenda.run.trip.phase==='leave'&&er.agenda.run.trip.t>2.35)
      await snap('alight',2)
      await p.waitForFunction(()=>er.agenda.run.trip.phase==='bye')
      await snap('farewell',3)
     }
     await p.waitForFunction(()=>er.agenda.run.report)
     await snap('ticket'+j,5)
     if(!await p.evaluate(j=>er.db.cabs[j*2+1]>0&&er.agenda.run.receipt.aligned===3,j))throw Error('No ticket')
     if(first||j===5){await cmd('desk|exit');await city();break}
     await cmd('desk|cab')
    }
   }
  }
  console.log('Bays',JSON.stringify(issues))
  if(issues.length)throw Error('Unclear parking position')
  await snap('out',7)
 }else if(script==='passengers'){
  await p.evaluate(()=>{er.g.level=2;er.g.clock='hold';er.g.weather='after';er.g.hour=15.9;er.changed()})
  await cmd('more');await cmd('jobs');await cmd('desk|cab')
  for(let j=0;j<6;j++){
   await cmd('event|cab|'+j);await city()
   await frames(5)
   await p.evaluate(()=>{
    const a=er,n=a.agenda.run.trip,q=n.target
    a.i.visit({point:q,y:q.y,yaw:q.yaw,mode:'car',model:5});a.point.color=10
    const c=n.passenger(a.point)
    const angle=c.yaw-.349,dist=1.68
    a.i.clock=56.12
    a.i.crowd.clear();a.i.population=0
    window.priorPlay=a.play
    a.play=(_,dt)=>{
     const pose={x:c.x+dist*Math.sin(angle),z:c.z-dist*Math.cos(angle),y:c.y+1.548,yaw:angle+Math.PI,pitch:-.078,roll:0,fov:33}
     a.r.v.render(dt,{pose,steady:true})
    }
    document.getElementById('play').hidden=true
   })
   await snap('guest'+j,9)
   await p.evaluate(()=>{er.play=window.priorPlay;document.getElementById('play').hidden=false})
   await key('e')
   await p.waitForFunction(()=>er.i.door>.74,null,{timeout:11900})
   await snap('door'+j,1)
   await p.waitForFunction(()=>er.agenda.run.trip.t>2.51||er.panel==='jobs')
   await snap('duck'+j,2)
   await p.waitForFunction(()=>er.panel==='jobs')
   await cmd('desk|exit');await city()
   await key('Tab');await cmd('jobs');await cmd('desk|cab')
  }
 }else if(script==='boarding'){
  await p.evaluate(()=>{er.g.level=2;er.g.clock='hold';er.g.weather='after';er.g.hour=17.7;er.changed()})
  await cmd('more');await cmd('jobs');await cmd('desk|cab');await cmd('event|cab|0');await city()
  await p.evaluate(()=>{
   const a=er,n=a.agenda.run.trip,q=n.target
   a.i.visit({point:q,y:q.y,yaw:q.yaw,mode:'car',model:5})
   a.point.color=10;a.i.crowd.clear();a.i.population=0
   a.agenda.run.act('use')
   const v=a.r.v
   a.play=(_,dt)=>{v.render(.0333,{steady:true})}
   n.phase='board';n.t=.1;a.nav.set();a.trace.run(false)
   a.i.follow.kerb=true
   document.getElementById('play').hidden=true
  })
  await frames(35)
  for(const t of [.1,1.14,1.58,1.94,2.23,2.47,2.62,2.8,3.24,3.87]){
   await p.evaluate(t=>{
    const a=er.agenda.run.trip;a.t=t;er.i.clock=t+21;er.i.door=a.door
   },t)
   await snap('f'+Math.round(t*100),7)
  }
  await p.evaluate(()=>{
   const a=er.i.follow;a.pull=.98;a.kerb=true
   a.mode=2
   a.look(-1.51,.164,false)
  })
  await snap('front',16)
 }else if(script==='home'||script==='flat'){
  await p.evaluate(()=>{er.g.hour=16.48;er.g.clock='hold';er.g.weather='clear';er.changed(true)})
  if(script==='home'){
   await key('Tab');await cmd('rooms');await snap('selection',4)
   await cmd('door|home')
   await city()
  }else await visit('home')
  await snap('rise',3)
  const house=id=>p.locator('#home [data-action="house-'+id+'"]:visible').last().click({timeout:7055})
  await p.waitForFunction(()=>er.crashed||er.rooms.active?.home.intro<=0)
  if(await p.evaluate(()=>er.crashed))throw Error('home crash')
  await snap('roof',8)
  await key('v');await snap('arch',7)
  await key('v')
  const guide=async(index,name)=>{
   await key('f')
   if(index===1)await snap('plan',3)
   await house('go'+index)
   const reached=await p.evaluate(()=>{
    const r=er.rooms.active
    for(let j=0;j<1300&&r.home.steering;j++)r.tick(er.controls.sample('foot',r.yaw),1/60)
    return r.home.page
   })
   console.log('105',name,reached)
   if(reached!==name)throw Error('Failed door')
   await snap(name,10)
  }
  for(const [id,n] of [[1,'salon'],[2,'desk'],[3,'cabinet'],[4,'kitchen'],[5,'wardrobe'],[6,'bed'],[7,'vinyl'],[8,'couch'],[9,'cat'],[10,'scope'],[11,'garden'],[12,'bench'],[13,'toy']]){
   await guide(id,n)
   if(id===4)await house('kopi')
   if(id===6){
    await house('hour2')
    if(!await p.evaluate(()=>er.g.hour===18.567))throw Error('clock')
   }
   if(id===8){await key('v');await snap('seat',6);await key('v')}
   if(id===10){await key('e');await snap('eye',6)}
   if(id===12){await house('hour3');await snap('late',18)}
   await key('Escape')
  }
  await key('r');await snap('street',13);await mark('street')
  await key('v');await key('v');await snap('lobby',12)
  await key('e');await snap('lift',8)
  await p.waitForFunction(()=>er.rooms.active?.home.intro<=0)
  await snap('nightWalk',11)
  await house('leave');await snap('back',11)
  console.log('Home',await p.evaluate(()=>[er.db.flat.visits,er.g.hour,!!er.rooms.active,er.rooms.nourished]))

 }else if(script==='looks'){
  await keyStart();await key('c')
  const fits=()=>p.evaluate(()=>[er.i.active,er.db.kit,er.db.money,er.db.closet.slice(),er.r.v.cast.actor().outfit])
  const base=await fits()
  await snap('actors',10)
  await cmd('shop|tab|1')
  for(let j=0;j<8;j++){
   if(j%2===0)await key(String(1+j/2))
   await cmd('shop|kit|'+j);await snap('kit'+j,6)
  }
  await cmd('shop|kit|3');await key('Escape');await frames(6)
  if(JSON.stringify(base)!==JSON.stringify(await fits()))throw Error('Preview modified save')
  await key('c');await key('2');await key('Tab');await cmd('shop|kit|4');await cmd('shop|accept');await frames(8)
  const bill=await fits()
  if(bill[0]!==1||bill[1]!==4||base[2]-bill[2]!==920||!bill[3].includes(4)||bill[4]!==4)throw Error('kit cost '+JSON.stringify(bill))
  await key('f');await snap('road',9)
  await visit('home')
  await p.waitForFunction(()=>er.rooms.active?.home.intro<=0)
  await snap('porch',11)
  const go=async id=>{await key('f');await p.locator('#home [data-action="house-go'+id+'"]').last().click()
   await p.evaluate(()=>{const r=er.rooms.active;for(let j=0;j<1000&&r.home.steering;j++)r.tick(er.controls.sample('foot',r.yaw),1/60)})}
  await go(5);await snap('wardrobe',11)
  await p.locator('[data-action="house-kit1"]').click();await snap('wardrobe1',9)
  await p.locator('[data-action="house-wear"]').click();await key('Escape');await go(12);await snap('bench',10)
  await key('Escape');await go(8);await snap('sofa',6);await key('r');await snap('outside',8)
  const paid=await fits()
  if(paid[1]!==1||paid[2]!==bill[2]||paid[4]!==1)throw Error('outfit change')
  console.log('Kits',base,bill,paid)
  await p.reload()
  await p.waitForFunction(()=>window.er?.ready,undefined,{timeout:135000});await keyStart();await snap('save',8)
  const saved=await fits()
  if(JSON.stringify(paid)!==JSON.stringify(saved))throw Error('kit save '+JSON.stringify(saved))
  console.log('Restored',saved)

 }else if(script==='neighbours'||script==='dragon'){
  await p.evaluate(()=>{er.g.hour=17.91;er.g.clock='hold';er.g.weather='after';er.changed(true)})
  if(script!=='dragon'){
   await visit('chess');await snap('tables',10)
   await p.locator('[data-action="tea-join1"]').click()
   await p.waitForFunction(()=>er.rooms.active.chess.open)
   await snap('view',13)
   const tap=async square=>{
    const [x,y,s]=await p.evaluate(n=>{
     const v=er.rooms.active.view
     const pt=v.root.position.clone().set((n%9-4)*.0875,.012,(Math.floor(n/9)-4.5)*.0875)
     v.root.localToWorld(pt).project(v.d.camera)
     const x=(1+pt.x)*innerWidth/2,y=(1-pt.y)*innerHeight/2
     return [x,y,v.hit(x,y)]
    },square)
    if(s!==square)throw Error('Chess square '+square+' => '+s)
    await p.mouse.click(x,y)
   }
   await tap(58);await snap('picked',7)
   await tap(49)
   await p.waitForFunction(()=>er.rooms.active.chess.match.history.length>=2&&er.rooms.active.chess.open,undefined,{timeout:11999})
   await snap('replied',9)
   console.log('Chess reply',await p.evaluate(()=>er.rooms.active.chess.match.history.map(m=>m.word)))
   await key('v');await snap('plan',12);await key('v');await snap('side',18);await key('v')
   await key('l');await snap('replay',10);await key('Escape');await key('Escape');await snap('tableside',9)
   await key('e');await frames(6);await p.locator('[data-action="tea-join1"]').click()
   if(await p.evaluate(()=>er.rooms.active.chess.match.moves.length)!==2)throw Error('chess save')
   await key('Escape')
   for(const i of [2,3]){
    await visit('chess='+i)
    await p.waitForFunction(()=>er.rooms.active.chess.open)
    await key('v');await key('v');await snap('chess'+i,17)
    await key('Escape');await key('Escape')
   }
  }
  await visit('dragon')
  await snap('park',13)
  await key('Space')
  await p.evaluate(()=>{
   const j=er.rooms.active,advance=j.tick.bind(j)
   j.tick=(k,dt)=>{
    advance(k,dt)
    const q=j.dragon,n=q.next
    if(n>=0&&q.t>=2.072+[2,6,12,18,22][n]*.4715/2.061)er.key('Space')
   }
  })
  for(const [name,t]of [['tail',2.36],['rings',4.602],['head',8.12],['drop',11.314],['land',12.48]]){
   await p.waitForFunction(t=>er.rooms.active.dragon.t>=t,t)
   await shot(name)
  }
  await p.waitForFunction(()=>er.rooms.active.dragon.done)
  await snap('strip',15)
  const results=await p.evaluate(()=>[er.rooms.active.dragon.score,er.db.slide.visits,er.rooms.active.ui.photos.length])
  console.log('Park',results)
  if(results.join('/')!=='1500/1/3')throw Error('Slide score')
  await key('Escape');await snap('parkSide',14)
  await key('e');await snap('park2',11)
  if(!await p.evaluate(()=>er.rooms.active?.dragon?.ready))throw Error('Park re-entry blocked')

 }else if(script==='shells'){
  await p.evaluate(()=>{er.g.hour=17.2;er.g.clock='hold';er.g.weather='clear';er.changed(true)})
  const board=async(id,hand)=>{
   await visit(id)
   await snap('entrance'+id,9)
   await cmd('desk-go|3')
   await snap('board'+id,13)
   const slot=await p.evaluate(()=>{
    const a=er.rooms.active,j=a.match.goal.best
    const pos=a.table.project(j)
    return [j,pos.x*innerWidth/100,pos.y*innerHeight/100]
   })
   const [j,x,y]=slot
   const hit=await p.evaluate(([x,y])=>document.elementFromPoint(x,y)?.closest('[data-action]')?.dataset.action,[x,y])
   if('ck-pit'+j!==hit)throw Error('Hit '+hit+' expected '+j+' at '+x+' '+y)
   if(hand)await p.touchscreen.tap(x,y)
   else await p.mouse.click(x,y)
   await snap('seed'+id,5)
   await key('v');await key('v')
   await p.waitForFunction(()=>er.rooms.active.match.score,undefined,{timeout:12750})
   await snap('score'+id,10)
   const report=await p.evaluate(()=>er.rooms.active.match.score)
   console.log('Shells',id,JSON.stringify(report))
   if(report.winner||report.reward!==(hand?0:270))throw Error('Puzzle settlement')
   await p.locator('[data-action="ck-club"]:visible').click()
   await cmd('desk-go|4')
   await snap('local'+id,11)
   await key('Escape');await snap('break'+id,3)
   await cmd('desk-resume');await key('f')
   await snap('back'+id,8)
  }
  await board('jade',false)
  await p.setViewportSize({width:390,height:844})
  await board('tides',true)
  await visit('home');await p.waitForFunction(()=>er.rooms.active.home.intro<=0);await snap('flat',10)
  await p.locator('[data-action="house-map"]').tap();await snap('touch',6)
  await p.locator('[data-action="house-leave"]').tap()
  await p.setViewportSize({width:1296,height:729})
  await visit('dragon');await key('Space')
  await p.waitForFunction(()=>er.rooms.active.dragon.t>2.158)
  await shot('under')

 }else if(script==='pearl'){
  const hour=async h=>p.evaluate(h=>{er.g.hour=h;er.g.clock='hold';er.g.weather=h<18?'clear':'after';er.changed(true)},h)
  await hour(14);await visit('pearl');await snap('marquee',10)
  await cmd('desk-go|6');await snap('launch',16)
  await key('Space');await key('q');await snap('scales',24)
  await hour(18.874);await key('v');await snap('dusk',19)
  await hour(21.57);await key('v');await snap('sweep',34)
  await key('Escape');await cmd('desk-back');await cmd('desk-go|3')
  await snap('dual',8);await key('Space')
  await p.waitForFunction(()=>er.rooms.active.play.clock>=-.2)
  await snap('bead',12)
  const result=await p.evaluate(()=>{
   const r=er.rooms.active,v=r.play,k=er.controls.sample('foot',0)
   for(let j=0;j<7000&&v.mode!=='done';j++){
    const goal=v.pending
    if(goal){v.gesture(goal.x,goal.y);if(v.clock>=goal.t)v.hit(goal.voice)}
    r.advance(k,1/60)
   }
   return [v.mode,v.perfect,v.longest,er.db.bill.count[0],er.db.bill.best[0]]
  })
  console.log('Pearl',result)
  if(!result[1]||result[3]!==1)throw Error('Show did not complete')
  await snap('result',11);await cmd('desk-leave');await snap('public',16)
  await key('e');await snap('repeat',8)

 }else if(script==='pool'){
  const hour=h=>p.evaluate(h=>{er.g.hour=h;er.g.clock='hold';er.g.weather=h<18?'clear':'after';er.changed(true)},h)
  const swim=(par,frozen=true)=>p.evaluate(({par,frozen})=>{
   const r=er.rooms.active,v=r.play,k=er.controls.sample('foot',0)
   if(!v)return
   r.tick=Object.getPrototypeOf(Object.getPrototypeOf(r)).tick.bind(r)
   for(let j=0;j<18000&&v.mode!=='over'&&v.time<par;j++){
    const s=v.me
    if(v.mode==='stand')v.start()
    if(v.mode==='race'&&!s.ready&&v.time>=.075)v.hit('push')
    if(v.atWall&&v.wallIn<.277&&!s.push)v.hit('push')
    else if(s.catching&&s.ready&&v.next<=.003)v.hit(v.side)
    r.advance(k,1/90)
   }
   if(frozen&&v.mode!=='over')r.tick=()=>{}
   return [v.mode,v.me.finish,v.place,v.walls,v.perfect,er.db.aquatic.starts[v.course]]
  },{par,frozen})
  const camera=async j=>p.evaluate(j=>er.rooms.active.play.camera=j,j)
  await hour(13.8);await visit('pool');await snap('entry',17)
  await cmd('desk-go|0')
  await snap('block',18)
  await key('v');await snap('sides',13);await key('Space');await snap('count',14)
  await swim(.486);await snap('air',7)
  await swim(3.306);await snap('side',9)
  await camera(0);await snap('front',9)
  await camera(2);await snap('top',7)
  await camera(3);await snap('eyes',7)
  await camera(0);await swim(4.972,false);await snap('normal',18)
  for(const j of [0,1,2]){
   if(j){
    await hour(j===1?18.93:21.21);await cmd('desk-back');await cmd('desk-go|'+j);await key('Space')
    await swim(4.094);await snap('evening'+j,13)
    await swim(10.937);await snap('wall'+j,8)
   }
   const r=await swim(142)
   console.log('SWIM',JSON.stringify(r))
   if(r[0]!=='over'||r[5]!==1||r[3]!==[0,1,3][j])throw Error('No pool score')
   await snap('result'+j,13)
  }
  await cmd('desk-leave');await snap('ground',11);await key('e');await snap('again',8)
  await key('Escape');await p.keyboard.down('w');await frames(146);await p.keyboard.up('w')
  await mark('steps');await snap('stairs',4)
 }else if(script==='bath'){
  await p.evaluate(()=>{er.g.hour=16.1;er.g.clock='hold';er.g.weather='cloud';er.changed(true)})
  await visit('pool');await key('Escape')
  const move=async (to,go=1)=>p.evaluate(([z,go])=>{
   const k={...er.controls.sample('foot',0),view:0,gas:go},b=er.i.p
   for(let j=0;j<1311&&(b.z-z)*go>0;j++)er.i.advance(k,1/90,true)
   return [b.x,b.y,b.z,b.swim,b.mode]
  },[to,go])
  console.log('Gate',await move(-1722));await snap('portico',17)
  console.log('Block',await move(-1725));await snap('rim',14)
  const a=await move(-1739)
  console.log('Wet',a);await snap('wet',21)
  const line=await p.evaluate(()=>er.r.d.camera.position.y)
  if(line<1.731)throw Error('Pool camera submerged')
  await key('v');await snap('far',8);await key('v');await snap('goggles',9);await key('v');await key('v')
  const c=await move(-1755)
  console.log('Exit',c);await snap('cafe',15)
  if(a[3]<.9||c[3]>.09)throw Error('Not swimming at expected depth')
 }else if(script==='court'){
  const hour=h=>p.evaluate(h=>{er.g.hour=h;er.g.clock='hold';er.g.weather=h<18?'cloud':'after';er.changed(true)},h)
  const volley=async (point=false)=>p.evaluate(point=>{
   const r=er.rooms.active,v=r.play,k=er.controls.sample('foot',0)
   r.tick=Object.getPrototypeOf(Object.getPrototypeOf(r)).tick.bind(r)
   for(let j=0;j<27102&&v.phase!=='done';j++){
    if(v.phase==='point'&&point)break
    if(v.phase==='point')v.next()
    const who=v.receiver
    if((!who||v.pair)&&v.phase==='serve'&&!v.orders[who])v.queue(who,'clear',.481,0)
    if(v.phase==='play'&&(!who||v.pair)&&!v.orders[who]){
     const kind=v.count%3===1?'smash':v.count%3===0?'clear':'drop'
     if(v.plan.contact(kind)-v.age<=.024)v.queue(who,kind,Math.sign(Math.sin(v.count))* .76,.28)
    }
    r.advance(k,1/90)
   }
   return [v.phase,v.count,v.velocity,v.score,er.db.swings.games,er.db.swings.pair,v.best]
  },point)
  let i=0
  for(const id of ['shuttle','delta','marine']){
   await hour([15.36,18.734,21.9][i]);await visit(id)
   await snap('hall'+i,14)
   await cmd('desk-go|0');await snap('serve'+i,12)
   await key('j');await snap('serveUp'+i,15)
   await key('v');await snap('return'+i,11)
   console.log('Point',await volley(true))
   await key('t');await snap('replay'+i,9)
   await key('v');await snap('change'+i,14)
   const card=await volley()
   if(card[0]!=='done'||card[4][i]!==1)throw Error('Badminton score')
   console.log('Match',JSON.stringify(card));await snap('result'+i,6)
   if(i===0){
    await cmd('desk-back');await cmd('desk-go|1')
    await p.keyboard.down('d');await p.keyboard.down('ArrowLeft');await snap('two',9)
    const aim=await p.evaluate(()=>er.rooms.active.play.aims.map(t=>t.x))
    console.log('Human axes',aim)
    if(aim[0]!==1||aim[1]!==-1)throw Error('Shared aim')
    await p.keyboard.up('ArrowLeft');await p.keyboard.up('d')
    const pair=await volley();console.log('Pair',pair)
    if(pair[5]!==1)throw Error('No pair recorded')
   }
   await cmd('desk-leave')
   await snap('court'+i,13);i++
  }
 }else if(script==='movie'||script==='printing'){
  const hour=h=>p.evaluate(h=>{er.g.hour=h;er.g.clock='hold';er.g.weather=h<18?'clear':'after';er.changed(true)},h)
  const skip=async (t=200)=>p.evaluate(t=>{
   const r=er.rooms.active,v=r.play,k=er.controls.sample('foot',0)
   r.tick=Object.getPrototypeOf(Object.getPrototypeOf(r)).tick.bind(r)
   for(let j=0;j<17200&&v.clock<t&&r.lobby==='play';j++){
    const q=v.current
    k.brake=false;k.gas=k.steer=0
    if(q){
     v.aim=q.lane
     if(q.hold&&v.clock>q.t-q.hold-.11)k.brake=true
     if(!q.hold&&v.clock>=q.t)v.tap(q.slot)
    }
    r.tick(k,1/90)
   }
   r.tick=()=>{}
   return [r.lobby,v.id,v.clock,v.cursor,v.earned,er.db.marquee.best,v.results.length,er.rooms.reels.size]
  },t)
  await hour(18.81);await visit('rivoli')
  if(script==='printing'){
   await cmd('desk-go|2');console.log('Print perf',await skip())
   const download=p.waitForEvent('download',{timeout:620000})
   await cmd('rv-save|2|trail')
   await snap('waiting',24)
   const d=await download
   await d.saveAs('output/sg2070/'+name+'/'+d.suggestedFilename())
   console.log('Local print',d.suggestedFilename(),await d.failure())
   await snap('exported',6)
   await cmd('rv-save|2|film');await frames(18);await key('f');await snap('cancel',9)
  }else{
   await snap('theatre',12)
   for(const i of [0,1,2]){
    await hour([16.025,18.787,20.758][i]);await cmd('desk-go|'+i);await snap('live'+i,13)
    const j=[9.868,13.286,26.863][i]
    console.log('Take',await skip(j));await snap('action'+i,15)
    await key('v');await snap('view'+i,8)
    if(i===1){
     for(const t of [23.726,41.381,63.658,74.53,95.83]){
      console.log('Stunt',await skip(t));await snap('road'+Math.floor(t),7)
     }
    }
    const mark=await skip()
    console.log('Film',mark)
    if(mark[0]!=='result'||!mark[5][i]||mark[7]!==i+1)throw Error('No film result')
    await snap('print'+i,6)
    await cmd('rv-view|'+i+'|trail')
    await p.evaluate(()=>{const r=er.rooms.active;r.tick=Object.getPrototypeOf(Object.getPrototypeOf(r)).tick.bind(r);r.play.stepClip(2);r.play.paused=true})
    await key('h');await snap('replay'+i,16);await key('v');await snap('director'+i,9);await key('Escape')
    await cmd('rv-view|'+i+'|film');await frames(3);await key('ArrowRight');await key('v');await snap('rerun'+i,9);await key('f')
   }
   await cmd('rv-car');await city()
   await p.waitForFunction(()=>!er.busy&&!er.rooms.active)
   await snap('vintage',28)
   const check=await p.evaluate(()=>[er.point.mode,er.point.model,er.db.marquee.best])
   console.log('Vintage car',check)
   if(check[0]!=='car'||check[1]!==12)throw Error('Car not at exit')
   await visit('rivoli');await cmd('desk-leave');await snap('marquee',15)
  }
 }else if(script==='meal'||script==='tile'||script==='hall'){
  const hour=(h,m=false)=>p.evaluate(([h,m])=>{er.g.hour=h;er.g.clock='hold';er.g.weather=h>=19?'rain':h<17?'clear':'after';er.g.screen.touch=m;er.changed(true)},[h,m])
  const tap=op=>p.locator('#counter [data-action="ee-'+op+'"]:visible').last().click({timeout:9500})
  if(script==='hall'){
   await hour(18.857);await visit('hawker')
   await tap('back');await snap('doors',21)
   const walk=seconds=>p.evaluate(seconds=>{
    const i=er.i,b=er.point,k=er.controls.sample('foot',-.4328)
    k.view=-.4328;k.steer=0;k.gas=1;k.boost=false
    const before=[b.x,b.z],measure=[]
    for(let j=0;j<seconds*90;j++){
     i.advance(k,1/90)
     if(j%90===0)measure.push([b.x,b.y,b.z].map(n=>+n.toFixed(1)))
    }
    const travel=Math.hypot(b.x-before[0],b.z-before[1])
    return [travel,measure]
   },seconds)
   const result=await walk(3.26)
   console.log('Door',JSON.stringify(result))
   if(result[0]<6)throw Error('Entrance closed')
   await snap('entry',21)
   const more=await walk(2.43)
   console.log('Passage',JSON.stringify(more))
   await p.evaluate(()=>er.i.follow.yaw=1.132)
   await snap('aisle',17)
   await hour(21.76);await snap('late',20)
   const out=await walk(9.89)
   console.log('North',JSON.stringify(out))
   await snap('exit',18)
   if(out[0]+more[0]+result[0]<44)throw Error('Aisle blocked')
  }else if(script==='meal'){
   await hour(19.304);await visit('hawker');await snap('list',9)
   const baseCash=await p.evaluate(()=>er.db.money)
   for(const i of [0,1,2,3,4,5]){
    await tap('find'+i);await p.waitForFunction(()=>!er.busy)
    await p.waitForFunction(i=>er.rooms.active?.row.dish===i&&er.rooms.active?.page==='meal',i,{timeout:11993})
    if(!i)await snap('opening',11)
    await tap('eat')
    console.log('Meal',i,await p.evaluate(()=>[er.db.night.tastes,er.db.money,er.rooms.active.row.i,er.point.y]))
    if(i!==5)await tap('menu')
   }
   await snap('six',11)
   const value=await p.evaluate(()=>er.db.money)
   console.log('Bill',baseCash,value)
   if(value-baseCash!==809)throw Error('Bill')
   await tap('menu');await tap('find5');await p.waitForFunction(()=>!er.busy)
   await tap('eat')
   if(await p.evaluate(()=>er.db.money)!==value-28)throw Error('Repeated reward')
   await tap('begin');await snap('kitchen',22);await key('Space');await snap('wait',4);await tap('pause')
   const result=await p.evaluate(()=>{
    const r=er.rooms.active,s=r.service,k=er.controls.sample('foot',r.yaw)
    for(let j=0;j<5000&&!s.finished;j++){
     for(const h of s.stations)if(h.center)s.hit(h.lane)
     r.tick(k,1/90)
    }
    return [s.served,s.perfect,s.score,s.stars,s.pay]
   })
   console.log('Kitchen',result)
   if(result[0]<14||result[3]!==3)throw Error('Kitchen')
   await snap('dinner',8);await key('f');await snap('stall',14)
   await key('e');await snap('again',9)
   await p.setViewportSize({width:398,height:844});await hour(2.296,true)
   await tap('menu');await snap('menuSmall',7);await tap('find4')
   await p.waitForFunction(()=>!er.busy);await snap('orderSmall',11);await tap('begin')
   await snap('small',12)
  }else{
   await hour(16.51);await visit('peony');await snap('lobby',7)
   await key('Escape');await snap('street',14)
   await key('e');await tap('art0');await snap('tile',8)
   await tap('pos0');await tap('undo');await key('h');await snap('help',6)
   for(const i of [0,1,2]){
    const result=await p.evaluate(i=>{
     const r=er.rooms.active,t=r.inlay
     if(i!==t.index)return [-1,0]
     for(let j=0;j<340&&!t.done;j++){
      const k=t.cells.findIndex((q,v)=>q!==4*v),b=t.cells.findIndex(q=>q>>2===k)
      if(k!==b){r.submit('pos'+k);r.submit('pos'+b)}
      else {t.cursor=k;r.submit('right')}
     }
     r.paint()
     return [t.index,t.q.solved,t.q.moves,t.payout]
    },i)
    console.log('Tile',result)
    if(!result[1])throw Error('Tile puzzle could not finish')
    await snap('ready'+i,6)
    if(i!==2)await tap('art'+(i+1))
   }
   await tap('wall');await p.waitForFunction(()=>er.rooms.active?.id==='home')
   await snap('hanging',21)
   await p.setViewportSize({width:390,height:844});await hour(18.904,true);await visit('peony');await snap('menuSmall',11)
   await tap('art1');await tap('restart');await tap('restart');await snap('studySmall',6)
  }
 }else if(script==='katong'){
  await p.evaluate(()=>{er.g.hour=10.535;er.g.clock='hold';er.g.weather='clear';er.changed(true)})
  await visit('koon');await snap('heritage',27)
  await visit('peony');await key('Escape');await snap('gate',17)
  await key('v');await key('v');await snap('close',14)
  await p.evaluate(()=>{er.g.hour=18.68;er.g.weather='after';er.changed(true)})
  await visit('koon');await snap('street',29)
  const check=await p.evaluate(()=>{
   const i=er.i,k=er.controls.sample('foot',er.point.yaw)
   let u=0
   for(let j=0;j<270;j++){
    k.view=er.point.yaw;k.gas=1
    const {x,z}=er.point;i.advance(k,1/90);u+=Math.hypot(x-er.point.x,z-er.point.z)
   }
   return [u,er.point.pose(),er.crashed]
  })
  console.log('Koon',check)
  await snap('croft',7)
  await visit('peony')
  await key('Escape');await key('e')
  await p.waitForFunction(()=>er.rooms.active?.id==='peony')
  await snap('courtyard',9)
  await visit('hawker');await key('Escape');await p.evaluate(()=>er.i.follow.yaw-=.96)
  await snap('wings',17)
 }else if(script==='mall'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=13.47;er.g.weather='after';er.changed(true)})
  for(const s of ['amber','atrium','seconds','skygarden','twinclocks','flipper','express']){
   await visit(s)
   await p.evaluate(()=>{if(er.rooms.active)er.rooms.exit()})
   await snap(s,17)
   console.log(s,await p.evaluate(()=>[er.point.pose(),er.r.d.stats.tris,er.r.d.stats.calls,er.r.d.stats.fps]))
   if(s==='atrium'){await key('v');await snap('watch',11);await key('v');await key('v')}
   if(s==='skygarden')await p.evaluate(()=>{er.g.hour=21.31;er.changed(true)})
  }
 }else if(script==='mile'||script==='flippers'){
  const click=op=>p.locator('[data-action="'+op+'"]:visible').first().click({timeout:3000})
  const next=async()=>{await p.waitForFunction(()=>!er.busy);await frames(3)}
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=17.637;er.g.weather='clear';er.changed(true)})
  if(script==='mile'){
   await visit('amber');await snap('floor',12)
   await click('am-go2');await next();await snap('menu',7)
   const cash=()=>p.evaluate(()=>[er.db.money,er.rooms.nourished,er.rooms.active?.directory])
   const before=await cash();await key('Enter');await frames(8)
   const after=await cash()
   console.log('Dinner',before,after)
   if(after[0]!==before[0]-6||after[1]<230)throw Error('Dinner')
   await snap('lime',12)
   await key('e');await click('am-guide');await click('am-go4');await next();await click('am-night')
   await snap('time',14)
   console.log('Time',await p.evaluate(()=>[er.i.sky.hour,er.i.sky.mode]))
   await visit('iris');await click('am-lens8');await next();await snap('lens',15);await key('Escape')
   await visit('express');await key('Escape');await snap('bus',10)
   const data=await p.evaluate(()=>{
    const i=er.i,p=i.p,r=er.r,res=[]
    const a=Math.atan2(-71.2,94.2),c=Math.cos(a)*.908,s=Math.sin(a)*.908
    for(const b of [-34,-24,24,34])for(const up of [1,-1]){
     const l=Math.abs(b)===34?0:1
     const dir=(l===0?-1:1)*up,u=b+dir*1.18,v=-8.48*dir
     const y=(.215+6.4*(up===1?l:l+1))*.847
     const q={x:1455.7+u*c-v*s,z:-1849.3+v*c+u*s,y,yaw:a+(dir<0?0:Math.PI)}
     p.place(q)
     const k={gas:0,steer:0,strafe:0,lift:0,brake:false,boost:false,jump:false,view:q.yaw}
     let air=0
     for(let j=0;j<810;j++){
      p.travel(k,1,1/60,[],[])
      if(p.air)air++
     }
     res.push([b,up,Math.abs(p.y-y-up*6.4*.847).toFixed(3),Math.hypot(p.x-q.x,p.z-q.z).toFixed(2),air])
    }
    return res
   })
   console.log('Belts',JSON.stringify(data))
   await snap('belts',14)
   await visit('robinson');await p.evaluate(()=>{er.point.boost=10})
   await frames(20)
   console.log('Boost',await p.evaluate(()=>[er.point.boost,er.rooms.nourished,er.db.money,er.book.run.last?.mode]))
   if(data.some(q=>+q[2]>.16||+q[3]<15||+q[4]>2))throw Error('Belt failed')
  }else{
   await visit('flipper');await snap('play',13);await click('am-game');await snap('serve',11)
   await p.keyboard.down('Space');await frames(40);await snap('pull',3);await p.keyboard.up('Space')
   await frames(10);await p.keyboard.down('d');await snap('flip',6);await p.keyboard.up('d')
   await key('v');await snap('view',8);await key('Escape');await snap('pause',5)
   await p.setViewportSize({width:390,height:844});await click('pin-Escape');await snap('phone',8)
   const score=await p.evaluate(()=>{
    const r=er.rooms.active,t=r.pins,k=er.controls.keys,b=r.profile.money
    for(let i=0;i<18000&&!t.over;i++){
     if(i%88<69)k.add('Space');else k.delete('Space')
     r.tick({},1/60)
    }
    const cost=r.profile.money-b
    for(let i=0;i<9;i++)r.tick({},1/60)
    return [t.over,t.score,cost,r.profile.money-b,er.db.pins]
   })
   console.log('Pin',score)
   if(!score[0]||score[2]!==score[3])throw Error('Pinball')
   await snap('result',6);await click('pin-KeyR');await snap('replay',5)
   await key('f');await key('e');await snap('round2',8)
  }
 }else if(script==='bridge'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=17.27;er.g.weather='after';er.changed(true)})
  await visit('merlion')
  for(const [id,x,z,dx,dz,r,lateral] of [['cable',38.89,-63.24,30.59,53.94,30.995,0],['steel',111.84,-143.39,54.62,43.81,34.325,4],['esplanade',-300.103,-339.06,-35.5,55.69,33.05,-4.2]]){
   const result=await p.evaluate(([x,z,dx,dz,r,u])=>{
    const i=er.i,b=i.p,walk=[]
    i.stage({x,z})
    const n=Math.hypot(dx,dz)
    dx/=n;dz/=n
    for(const sign of [-1,1]){
     const yaw=Math.atan2(dx*sign,-dz*sign)
     const q={x:x-dx*sign*(r+3)+dz*u,z:z-dz*sign*(r+3)-dx*u,yaw}
     const spot=i.access.stand(q)||{...q,y:0}
     b.place({...spot,yaw})
     let y=0,air=0
     const k={gas:1,steer:0,strafe:0,lift:0,brake:false,boost:true,jump:false,view:yaw}
     for(let j=0;j<3000;j++){
      b.travel(k,0,1/60)
      y=Math.max(y,b.y)
      if(b.air)air++
      if(((b.x-x)*dx+(b.z-z)*dz)*sign>r+2)break
     }
     walk.push([sign,(((b.x-x)*dx+(b.z-z)*dz)*sign).toFixed(1),y.toFixed(1),air,b.x.toFixed(2),b.z.toFixed(2)])
    }
    return walk
   },[x,z,dx,dz,r,lateral])
   console.log(id,result)
   await p.evaluate(([x,z,dx,dz,r,u])=>{
    const i=er.i,b=i.p,n=Math.hypot(dx,dz)
    const yaw=Math.atan2(dx,-dz)
    const q={x:x-dx*(r+2.8)/n+dz*u/n,z:z-dz*(r+2.8)/n-dx*u/n,yaw}
    b.place({...q,y:i.pavement.at(q.x,q.z)})
    i.sync()
   },[x,z,dx,dz,r,lateral])
   await snap(id,20)
  }
  await visit('express');await key('Escape');await snap('booth',18)
  await visit('twinclocks');await key('Escape');await snap('dials',15)
 }else if(script==='cruise'||script==='sunset'||script==='sample-cruise'){
  await visit('boat')
  await snap('pier',11)
  const raw=script==='sample-cruise'
  for(const reel of script==='sunset'?[1]:[0,1]){
   if(reel===1&&!raw)await p.setViewportSize({width:390,height:844})
   await cmd('desk-go|'+reel)
   await p.evaluate(()=>{const c=er.rooms.active;c.tick=()=>{}})
   const jump=async t=>p.evaluate(t=>{
    const c=er.rooms.active,v=c.film
    v.moveTo(t,t)
    v.flash=0;v.guide()
    return [v.shot,Math.round(v.boat.x),Math.round(v.boat.z),v.estimate]
   },t)
   if(reel===0&&!raw){
    for(const [i,t] of [9,20.1,34.1,60.1,65.4,67.7,69.8,71.6,74.6,77.2].entries()){
     console.log('span',await jump(t))
     await snap('under'+i,9)
    }
    await key('u');await key('v');await key('c');await snap('another',7)
    await key('Escape');await snap('pause',8);await key('Escape')
   }
   const times=reel?[5.736,18.441,28.687,44.144,58.415,73.561]:[5.18,15.956,27.571,42.618,57.668,71.713]
   for(const j of times.keys()){
    const result=await jump(times[j])
    const tag='roll'+reel+j
    if(result[3]!==100)throw Error('Cant aim '+result)
    await snap(tag,11)
    await key('Space')
    const pic=await p.evaluate(j=>er.rooms.active.film.large[j],j)
    if(pic.length<3000)throw Error('Still not saved')
    const fs=await import('node:fs/promises')
    await fs.writeFile('output/sg2070/'+name+'/'+tag+'.jpg',Buffer.from(pic.split(',')[1],'base64'))
    console.log('Photo',result,pic.length)
   }
   const points=await p.evaluate(()=>{
    const c=er.rooms.active,v=c.film
    v.moveTo(79.31,80)
    c.advance({},.05)
    return [c.lobby,v.score,er.db.river.sheets,er.db.river.photos.filter(Boolean).length,er.db.money]
   })
   console.log('Album',points)
   if(points[1]!==600||points[0]!=='result')throw Error('Album points')
   await snap('menu'+reel,6)
   await cmd('album-roll');await snap('lab'+reel,8)
   if(!raw){
    await cmd('proof|pick'+(6*reel+4));await cmd('proof|grade1')
    await cmd('proof|hang')
    await p.waitForFunction(()=>er.db.river.window.length>1024)
    const ready=p.waitForEvent('download',{timeout:40000})
    await cmd('proof|card')
    const photo=await ready
    await photo.saveAs('output/sg2070/'+name+'/card'+reel+'.png')
    console.log('Save',photo.suggestedFilename())
   }
   await key('Escape');await frames(7)
  }
  await cmd('desk-go|2')
  await snap('tour',15)
  await key('f');await frames(5)
  console.log('Back on land',await p.evaluate(()=>[er.i.sky.mode,er.g.clock,er.i.sky.weather,er.g.weather,er.db.river.pick,er.point.mode]))
  await visit('prints');await snap('best',13)
  await cmd('desk-leave');await snap('window',15)
 }else if(script==='wild'||script==='hide'){
  const sample=script==='hide',activity=async k=>p.locator('[data-action="lens-'+k+'"]:visible').first().click()
  await visit('wild=1')
  const at=async i=>p.evaluate(([t,index])=>{
   const n=er.rooms.active,w=n.wild
   w.frozen=false
   w.time=t;w.cooldown=0;w.reveal=0
   w.update(0);w.frozen=true
   const v=w.evaluate()
   if(v.index!==index)throw Error('wrong assignment '+JSON.stringify([w.time,w.site.id,v]))
   return [index,v.score,...[er.point.x,er.point.y,er.point.z].map(x=>+x.toFixed(2))]
  },[[3.43,11.141,3.26,9.39,3.316,9.519,3.171,12.01,4.361,9.36,3.13,11.457][i],i])
  for(let id=0;id<6;id++){
   if(id)await key(String(id+1))
   await frames(6)
   for(const j of [0,1]){
    const n=id*2+j
    const label='proof'+n
    console.log('Wild',await at(n))
    await snap(label,6)
    if(sample||id===0){
     await key('v');await snap('high'+n,7)
     if(!id&&await p.evaluate(()=>sight(er.r.d,6.8).some(h=>h[1]===4)))throw Error('Footbridge obscures the otter frame')
     await key('v')
     if(sample)continue
    }
    await key('Space')
    const img=await p.evaluate(()=>er.rooms.active.finder.recent?.toDataURL('image/jpeg',.97))
    if(!img)throw Error('no still')
    const fs=await import('node:fs/promises')
    await fs.writeFile('output/sg2070/'+name+'/'+label+'.jpg',Buffer.from(img.split(',')[1],'base64'))
    await frames(6)
   }
  }
  if(!sample){
   await snap('published',5)
   await key('j');await snap('book',7)
   const ready=p.waitForEvent('download',{timeout:27000})
   await key('l')
   const dl=await ready
   await dl.saveAs('output/sg2070/'+name+'/book-export.png')
   console.log('Wild journal',dl.suggestedFilename(),await p.evaluate(()=>[er.db.money,er.db.fieldbook.map(p=>p?.score)]))
   await p.setViewportSize({width:390,height:844})
   await activity('slot6')
   await snap('page',5)
   await activity('back')
   await snap('small-book',6)
   await activity('back')
   await snap('small',8)
   await activity('view')
   await activity('iris')
   await activity('film')
   await snap('alt',8)
   await activity('back')
  }else await key('Escape')
  await snap('walk',18)
  await key('e')
  await frames(12)
  console.log('Back to',await p.evaluate(()=>[er.rooms.active?.id,er.db.fieldbook.filter(Boolean).length,er.r.metrics]))
  await key('Escape');await frames(4)
 }else if(script==='lens-probe'){
  await visit('wild=1')
  await frames(10)
  for(const [j,q] of [[0,[0,0]],[1,[0,-3]],[2,[0,-6]],[3,[3,-4]],[4,[0,-9]],[5,[-3,-4]],[6,[-5,0]],[7,[5,0]]]){
   const t=await p.evaluate(([dx,dz])=>{
    const w=er.rooms.active.wild
    window.last??=w.lens.bind(w)
    w.view=1;w.frozen=false;w.time=3.43;w.update(0);w.frozen=true
    w.lens=()=>{const lens=last();lens.eye.x+=dx;lens.eye.z+=dz;return lens}
    return [w.lens().eye,w.lens().target]
   },q)
   await snap('test'+j,9)
   console.log('block',j,JSON.stringify([t,await p.evaluate(()=>sight(er.r.d,19))]))
  }
 }else if(script==='aerial'||script==='fly-line'){
  const full=script==='fly-line'
  const keys=['cable-sentosa','cable','faber','sensory','imbiah','siloso']
  const port=async(sec,tag,view=0)=>{
   const loc=await p.evaluate(([sec,view])=>{
    const r=er.rooms.active,t=r.ride
    t.elapsed=sec<0?t.wait+.5:sec===0?t.wait*.36:t.wait+2.785+t.link.duration*sec
    t.view=view
    const q=t.car
    return [t.from,t.to,t.phase,Math.round(q.x),Math.round(q.z),+q.y.toFixed(2),Math.round(t.progress*100),er.r.metrics]
   },[sec,view])
   await snap(tag,7)
   console.log('Car',loc.join('/'))
  }
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=17.88;er.g.weather='after';er.changed(true)})
  for(const [id,from,to] of [[0,1,0],[1,0,1],[2,1,2],[3,2,1],[4,3,4],[5,4,5],[6,5,4],[7,4,3]]){
   if(id===4)await p.evaluate(()=>{er.g.hour=19.44;er.g.weather='clear';er.changed(true)})
   if(id===6)await p.setViewportSize({width:390,height:844})
   await visit(keys[from])
   const pick=await p.evaluate(to=>er.rooms.active.next.indexOf(to),to)
   if(pick<0)throw Error('No option at stop '+keys[from])
   if(!id||id===4||id===6)await snap('line'+id,8)
   await cmd('desk-go|'+pick)
   await p.evaluate(()=>{er.rooms.active.tick=()=>{}})
   if(!id||id===4||id===6){
    await port(0,'que'+id);await port(-1,'doors'+id)
    await port(.052,'out'+id)
    if(!id){
     await key('Escape');await snap('paused');await key('Escape')
     await key('v');await snap('leaving',6)
    }
   }
   await port(.34,'glass'+id,1)
   await port(.49,'vista'+id)
   if(full)for(let k=1;k<14;k++)await port(k/14,'track'+id+'-'+k,k%3)
   await port(.689,'pano'+id,2)
   if(!id||id===4||id===6)await port(.981,'station'+id)
   if(id===3||!id){
    await p.evaluate(()=>{
     const v=er.rooms.active
     v.ride.elapsed=v.ride.duration+.364
     v.advance({gas:0},.028)
    })
   }else await key('e')
   await frames(10)
   const spot=await p.evaluate(()=>[er.rooms.active?.id,er.rooms.near?.id,er.point.pose()])
   console.log('Station',JSON.stringify(spot))
   if(spot[0]||spot[1]!==keys[to])throw Error('Invalid cable door '+keys[to])
   await snap('exit'+id,6)
   if(!id){
    await key('e');await frames(6)
    await cmd('desk-go|0');await snap('trip',7)
    await key('r');await frames(8)
    if(!await p.evaluate(()=>er.rooms.near?.id==='cable-sentosa'&&!er.rooms.active))throw Error('No return station')
   }
  }
 }else if(script==='soaring'||script==='breeze'){
  const mat=async(n,view,tag,clear=false)=>{
   const info=await p.evaluate(([n,view,clear])=>{
    const r=er.rooms.active,a=r.flight
    if(!a.go&&n>0)a.takeoff(r.p)
    const k={gas:0,boost:false,brake:false,jump:false,steer:0}
    while(a.time<n&&!a.finished)r.advance(k,1/90)
    a.view=view;r.clean=r.hidden=clear;r.shot.view=-1
    return [a.score,a.perfect,a.error||a.win||'flight',Math.round(r.p.x),Math.round(r.p.z),Math.round(r.p.y),er.r.metrics]
   },[n,view,clear])
   await snap(tag,11)
   console.log(tag,info.join('/'))
  }
  for(const [id,time] of [[0,49.42],[1,52.08],[2,90.68]]){
   await p.evaluate(id=>{er.g.hour=[16.64,12.73,18.92][id];er.g.weather=['after','clear','clear'][id];er.g.clock='hold';er.changed(true)},id)
   await visit('monsoon'+(id?'='+id:''))
   await snap('lodge'+id,8)
   await cmd('desk-go|0')
   if(!id){
    await frames(6);await key('e');await key('v');await frames(6);await key('Escape');await snap('pause',7)
    await key('Escape');await key('r');await frames(10)
   }
   await p.evaluate(()=>{er.rooms.active.tick=()=>{}})
   await mat(0,0,'pad'+id)
   await mat(0,2,'side'+id)
   for(const [j,x,v] of [[0,1.43,0],[1,.116*time,2],[2,.197*time,1],[3,.283*time,0],[4,.475*time,2],[5,.707*time,0],[6,time-4.814,1],[7,time-.824,0]]){
    if(j===4&&id===2)await p.setViewportSize({width:390,height:844})
    await mat(x,v,'wing'+id+j,j===4||j===5)
   }
   await mat(time+.37,2,'touch'+id)
   const won=await p.evaluate(()=>{
    const r=er.rooms.active
    for(let i=0;i<150&&r.lobby==='play';i++)r.advance({},1/90)
    return [r.flight.win,r.flight.all,r.flight.score,r.lobby,er.db.skies[r.n]]
   })
   console.log('Flight complete',JSON.stringify(won))
   await snap('award'+id,6)
   if(!won[0]||won[1]!==[8,10,14][id])throw Error('Incomplete flight')
   await cmd('wing-stay')
   await snap('walk'+id)
   if(await p.evaluate(()=>er.rooms.active||er.point.mode!=='foot'||er.point.swim>.66))throw Error('Bad touchdown')
   if(id===2)await p.setViewportSize({width:w,height:Math.round(w*9/16)})
  }
  if(script==='soaring'){
   await visit('monsoon=2')
   await cmd('desk-go|2')
   await cmd('soar-go');await snap('free-start')
   await p.keyboard.down('a');await snap('free-turn',28);await p.keyboard.up('a')
   if(!await p.evaluate(()=>er.rooms.active.flight.free))throw Error('Not free flight')
   await key('f')
   await snap('tower')
   await visit('monsoon');await key('f');await snap('launch0')
   await visit('monsoon=1');await key('f');await snap('launch1')
   await visit('imbiah');await key('f');await snap('steps')
  }
 }else if(script==='beaches'){
  for(const [j,id] of ['island',...Array.from({length:8},(_,i)=>'taste='+(i+1)),...Array.from({length:9},(_,i)=>'post='+(i+1))].entries()){
   if(j===0||j===5||j===10||j===15)await p.evaluate(j=>{er.g.weather='after';er.g.clock='hold';er.g.hour=[18.868,13.32,19.621,17.6][j/5];er.changed(true)},j)
   await visit(id)
   if(await p.evaluate(()=>!!er.rooms.active))await key('f')
   await snap(id.replace('=',''),14)
   console.log(id,await p.evaluate(()=>[er.point.x,er.point.z,er.point.y,er.rooms.near?.id,er.r.metrics].join(' / ')))
  }
 }else if(script==='passport'){
  await visit('island')
  const details=()=>p.evaluate(()=>[er.rooms.active?.id||'-',er.rooms.near?.id||'-',er.db.passport,er.db.flavors,er.db.money,er.rooms.nourished>0])
  const initial=await details()
  await snap('open')
  await cmd('is-tab|1')
  await cmd('is-see|3')
  await snap('selected')
  await cmd('is-tab|2')
  await snap('journeys')
  await cmd('is-tab|0')
  await cmd('is-see|1')
  await cmd('is-map|post=2')
  await frames()
  await snap('route')
  await visit('island')
  let paid=0,start=initial[4]
  const use=async id=>{
   await cmd('is-go|'+id)
   await p.waitForFunction(()=>!er.busy&&!er.rooms.active)
   await frames(4)
   const near=await details()
   if(near[1]!==id)throw Error('Landing '+id+' '+near)
   if(id==='post=1'||id==='taste=7')await snap('near'+id.split('=')[0])
   await key('e')
   await frames(6)
   const next=await details()
   console.log(id,next.join(' '))
   if(next[0]!=='island')throw Error('Guide '+id+' '+next)
   return next
  }
  for(let j=1;j<=9;j++){
   if(j===8)await p.setViewportSize({width:390,height:844})
   const s=await use('post='+j)
   if(s[2]!==2**j-1||s[4]!==start+Math.min(8,j)*90+(j===9?1280:0))throw Error('Wrong stamp')
   if([1,7,9].includes(j))await snap('marks'+j,35)
  }
  await cmd('is-see|4')
  const dup=await use('post=5')
  if(dup[4]!==start+2000)throw Error('Duplicate stamp')
  await cmd('is-tab|1')
  await snap('cuisine')
  for(let j=1;j<=8;j++){
   if(j===3)await p.setViewportSize({width:w,height:748})
   const s=await use('taste='+j)
   if(s[3]!==2**j-1||!s[5])throw Error('Wrong meal')
   if([1,7,8].includes(j))await snap('supper'+j,26)
   paid=s[4]
  }
  await key('f')
  await frames()
  const saved=await p.evaluate(()=>{er.save();return JSON.parse(localStorage.getItem('equator.run.sg.4')).profile})
  if(saved.money!==paid||saved.passport!==511||saved.flavors!==255)throw Error('Save')
  console.log('All 17 saved. Net S$ '+(paid-start))
  await p.setViewportSize({width:844,height:390})
  await visit('island')
  await snap('wide')
  await cmd('is-tab|2')
  await cmd('is-go|monsoon=1')
  await frames()
  await snap('jump')
  console.log('Transfer',await details())
 }else if(script==='balconies'){
  const it=()=>p.evaluate(()=>[er.point.x,er.point.y,er.point.z,er.point.yaw,er.point.swim,er.rooms.near?.id,er.rooms.active?.id].join(' / '))
  await p.evaluate(()=>{er.g.weather='after';er.g.hour=17.73;er.g.clock='hold';er.changed(true)})
  const hop=async()=>{
   await cmd('lift-hop')
   await p.waitForFunction(()=>!er.busy&&!er.rooms.active)
   await frames()
  }
  for(const [n,id] of ['monsoon','monsoon=1','monsoon=2'].entries()){
   await visit(id)
   await snap('desk'+n)
   await hop()
   console.log('raised',n,await it())
   await snap('terrace'+n)
   if(n===1){
    await p.keyboard.down('w')
    try{await p.waitForFunction(()=>er.point.swim>.79,undefined,{timeout:6600})}catch{}
    await p.keyboard.up('w')
    await snap('swim',25)
    console.log('swimming',await it())
    await p.evaluate(()=>{er.g.weather='after';er.g.hour=19.477;er.changed(true);er.i.follow.look(2.227,-.083,true)})
    await snap('reflections',32)
    await p.evaluate(()=>{er.i.follow.set(-.444+Math.PI)})
    await p.keyboard.down('w')
    try{await p.waitForFunction(()=>er.point.swim<.25,undefined,{timeout:6600})}catch{}
    await p.keyboard.up('w')
    await snap('rim',25);console.log('out',await it())
   }
   await key('e')
   if(await p.evaluate(()=>er.rooms.active?.lobby==='list')){
    await hop()
    await snap('foot'+n)
    console.log('down',n,await it())
   }
  }
  await visit('oria')
  await snap('deck')
  console.log('from link',await it())
  await p.evaluate(()=>{er.g.hour=11.69;er.g.weather='after';er.changed(true);er.i.follow.look(1.113,-.088,true)})
  await snap('pavilion')
  await visit('pool')
  await snap('katong')
 }else if(script==='telescope'){
  const report=tag=>p.evaluate(tag=>[tag,er.point.x,er.point.y,er.point.z,er.rooms.near?.id,er.panel,er.photo.scope?.name,document.getElementById('glass-read')?.innerText].join(' / '),tag)
  await p.evaluate(()=>{er.g.weather='after';er.g.clock='hold';er.g.hour=14.918;er.changed(true)})
  await visit('imbiah')
  console.log('Cable',await report(0),await p.evaluate(()=>er.rooms.active?.id))
  await visit('rainbell');await snap('ridge')
  await visit('chime');await snap('bell')
  console.log('Deck',await report(0))
  await key('e')
  await snap('startle',8)
  await snap('birds',42)
  console.log('Struck',await p.evaluate(()=>[er.r.v.landmarks.bellAt,er.r.d.time,er.r.v.habitats.struck]))
  for(let j=1;j<=5;j++){
   await visit('scope='+j)
   await snap('instrument'+j,10)
   await key('e');await frames()
   console.log(await report(j))
   if(!await p.evaluate(()=>er.panel==='camera'))continue
   await snap('frame'+j)
   await cmd('lens|in')
   await cmd('lens|in')
   await snap('detail'+j)
   if(j===4){
    await key('t');await key('h');await snap('clean')
    await key('h')
    await p.setViewportSize({width:390,height:844});await snap('mobile')
    await p.setViewportSize({width:w,height:756})
    await cmd('lens|tab|0')
    await snap('tools')
   }
   await key('p')
  }
  await visit('oria')
  await key('p');await snap('normal')
  console.log('Restored',await report(0))
  if(await p.evaluate(()=>!!er.photo.scope))throw Error('View not reset')
 }else if(script==='wave'||script==='wavecheck'){
  const advance=async x=>p.evaluate(x=>{
   const s=er.rooms.active,g=s.race,k=er.controls.sample('foot',0)
   let n=0
   const waiting=()=>x==='ramp'?g.bike.air<.32:x==='finish'?s.lobby==='play':x==='boat'?g.rider.s<666:x==='bridge'?g.rider.s<8748:x==='under'?g.rider.s<8891:g.rider.s<x
   while(waiting()&&n++<47000)s.advance({...k,gas:1},1/90)
   return [n,g.time,g.rider.s,g.rider.gate,g.rider.recovered,g.bike.x,g.bike.y,g.bike.z,g.bike.clearance,s.lobby].join(' / ')
  },x)
  const setup=async(hour,w='after')=>p.evaluate(([hour,w])=>{er.g.clock='hold';er.g.hour=hour;er.g.weather=w;er.changed(true)},[hour,w])
  await setup(17.71)
  await visit('wake')
  await snap('club')
  await key('Enter')
  await snap('boats',31)
  await key('v');await snap('seat')
  await key('v');await snap('low')
  await key('v');await frames()
  await p.keyboard.down('w')
  await p.waitForFunction(()=>er.rooms.active?.race?.go)
  await snap('start',29);await p.keyboard.up('w')
  console.log('ramp',await advance('ramp'))
  await snap('jump',2);await snap('splash',18)
  await p.keyboard.down('w');await snap('follow',40);await p.keyboard.up('w')
  if(script==='wave'){
   console.log('run',await advance('finish'))
   await snap('won')
   const code=await p.evaluate(()=>er.rooms.active.race.reel)
   if(!code)throw Error('Missing ski recording')
   await visit('ride='+code)
   await snap('invite')
   await key('Enter')
   await frames(12)
   console.log('ghost',await advance(194))
   await snap('comparison',24)
   console.log('echo end',await advance('finish'))
   await snap('split')
  }
  await setup(18.919)
  await visit('wake=1')
  await key('Enter')
  await snap('sails',17)
  console.log('fleet',await advance(251))
  await key('v');await snap('fleet')
  await key('v');await snap('fleet-side')
  await setup(19.32)
  await visit('wake=2')
  await key('Enter')
  await snap('dusk',16)
  console.log('before bridge',await advance('bridge'))
  await snap('bridge',30)
  console.log('under bridge',await advance('under'))
  await snap('under')
  await key('v');await snap('under-seat')
  console.log('gateway',await advance(9023))
  await p.keyboard.down('c');await snap('gateway',20);await p.keyboard.up('c')
  await setup(19.845)
  await visit('wake=3')
  await key('Enter');await snap('stunts')
  await key('e');await key('e')
  if(script==='wave'){
   await p.keyboard.down('x');console.log('flip',await advance('ramp'));await p.keyboard.up('x')
   await snap('flip',4)
   console.log('score',await advance('finish'))
   await snap('score')
  }
  await key('f')
  await setup(10.167)
  await visit('wake=4')
  await key('Enter');await snap('free')
  await key('f');await snap('quay')
  await p.evaluate(()=>{er.g.screen.touch=true;er.changed()})
  await p.setViewportSize({width:390,height:844})
  await visit('wake');await key('Enter');await snap('touch')
  await cmd('surf-start');await p.waitForFunction(()=>er.rooms.active?.race?.go)
  await snap('joy',35)
  await p.setViewportSize({width:844,height:390});await snap('landscape',25)
  await key('f');await snap('return')
  console.log('back',await p.evaluate(()=>[er.rooms.near?.id,er.rooms.active,er.db.wakes.map(w=>[w.time,w.trace.length]),er.crashed]))
 }else if(script==='boardwalk'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=18.862;er.g.weather='after';er.changed(true)})
  await visit('gateway')
  await snap('landing',27)
  const foot=async(x,z,sky=false)=>p.evaluate(([x,z,sky])=>{
   const i=er.i,p=i.p,c=er.controls.sample('foot',0),r=i.pavement.r
   let j=0,swim=0
   for(;j<4200&&Math.hypot(x-p.x,z-p.z)>1.19;j++){
    const next=sky&&p.z<2992?r.at(i.atlas.streets[198853],Math.max(0,r.section(i.atlas.streets[198853],p.x,p.z).s-6.9)):{x,z}
    p.travel({...c,gas:1,view:Math.atan2(next.x-p.x,p.z-next.z),boost:true},i.sky.wet,1/73)
    if(p.swim||p.y<-.51)swim++
   }
   i.follow.reset?.(p)
   return [swim,j,p.x,p.z,p.y]
  },[x,z,sky])
  console.log('ramp',await foot(-3193,3021,true))
  await snap('ramp',18)
  console.log('shore',await foot(-3198,3054,true))
  await snap('shore',18)
  await visit('wake')
  await key('f')
  await snap('wharf',18)
  console.log('pontoon',await foot(-4095,3744))
  await snap('quay',18)
 }else if(script==='lift'){
  const pose=()=>p.evaluate(()=>[er.point.pose(),er.rooms.near?.id,er.point.mode,er.point.swim,er.crashed])
  for(const [lobby,deck] of [['skypark-lift','skypark'],['grove-lift','canopy'],['grove-lift-n','canopy-north']]){
   await visit(lobby)
   await frames(11)
   const [a,near]=await pose()
   if(near!==lobby||a.y>2)throw Error('Missing lobby '+lobby+' '+JSON.stringify([near,a]))
   const target=await p.evaluate(id=>er.map.pins.find(t=>t.id===id),deck)
   if(!target||target.y<12)throw Error('Missing roof pin '+deck)
   await key('e');await city()
   await p.waitForFunction(()=>er.crashed||!er.busy&&er.point.y>10)
   await snap(deck,19)
   const [b,top,mode,swim,fail]=await pose()
   if(fail||mode!=='foot'||swim>.4||Math.hypot(b.x-target.x,b.z-target.z,b.y-target.y)>2.2)
    throw Error('Incorrect landing '+deck+' '+JSON.stringify([target,b,top]))
   await key(deck==='skypark'?'r':'e')
   await p.waitForFunction(()=>er.crashed||!er.busy&&er.point.y<2)
   await snap(lobby,15)
   const [c,back,foot,,bad]=await pose()
   if(bad||back!==lobby||foot!=='foot'||Math.hypot(c.x-a.x,c.z-a.z)>1.2)throw Error('Wrong exit '+lobby)
   console.log(lobby,deck,a.y,b.y,c.y,'m')
  }
 }else if(script==='resort'){
  const hour=hour=>p.evaluate(hour=>{er.g.clock='hold';er.g.hour=hour;er.g.weather='after';er.changed(true)},hour)
  await hour(19.379)
  await visit('beacon')
  await snap('beacon',28)
  await hour(11.214)
  await visit('trail')
  await snap('hills',26)
  const path=async(points,label)=>{
   let issue=false
   for(let j=0;j<points.length;j++){
    const [x,z,yaw,tilt]=points[j]
    const test=await p.evaluate(([x,z,yaw,tilt])=>{
     const i=er.i,p=i.p,c=er.controls.sample('foot',0)
     let j=0,swim=0
     for(;j<1850&&Math.hypot(x-p.x,z-p.z)>1.314;j++){
      p.travel({...c,gas:1,view:Math.atan2(x-p.x,p.z-z),boost:true},i.sky.wet,1/81)
      if(p.swim>.11||p.y<-.51)swim++
     }
     i.follow.set(yaw===undefined?p.yaw:yaw*Math.PI/180)
     if(tilt!==undefined)i.follow.tilt=tilt*Math.PI/180
     return [swim,j,p.x,p.z,p.y].map(x=>+x.toFixed(2))
    },points[j])
    if(test[0]!==0||test[1]>=1850){
     console.log('BLOCKED',label,j,test)
     issue=true
     await snap('stuck'+label,21)
     break
    }
    if(yaw!==undefined)await snap(label+j,18)
    else await frames(7)
   }
   console.log('Walk',label,!issue)
   if(issue)throw Error('Pedestrian route failed at '+label)
  }
  await hour(17.848)
  await visit('gateway')
  await path([[-3184,2993],[-3197.89,3048.62,-139],[-3206,3063],[-3233,3069],[-3277.75,3068,181],[-3316,3065.8],[-3349.8,3067.41,-19],[-3361.72,3086.59],[-3370.89,3118],[-3374.38,3150.81],[-3384.41,3185.22,-159],[-3401.2,3208.472],[-3416.1,3229,-148]],'trail')
  await visit('oceanarium');await snap('ocean',37)
  await hour(19.342);await snap('oceanlight',79)
  await path([[-3454,3172],[-3459,3164,-25],[-3463,3150],[-3463,3147,144]],'ray')
  await hour(16.448);await visit('weave');await snap('weave',22)
  await path([[-3496.571,3193,200],[-3506.62,3221],[-3509.58,3252,179],[-3508,3272]],'arcade')
  if(await p.evaluate(()=>!!er.crashed))throw Error('Waterfront failed')
 }else if(['ember','embers','ember-storm','fs-mobile'].includes(script)){
  const handheld=script==='fs-mobile'
  if(handheld)await p.setViewportSize({width:844,height:390})
  const choose=async id=>{
   await visit('ember='+id)
   await p.waitForFunction(()=>!!er.rooms.active?.work)
  }
  const go=async (to,frames=150000)=>p.evaluate(([to,frames])=>{
   const room=er.rooms.active,a=room.work,g=a.shift,who=er.i.p
   const k=er.controls.sample('foot',0)
   let j=0
   for(;j<frames&&!g.ready;j++){
    if(g.stage===to||typeof to==='number'&&a.at>to)break
    if(g.working){
     if(g.stage==='lift'?!g.aligned:g.highlight<0)g.seek()
     if(!g.aimHold)g.use(who)
    }
    room.tick(k,1/90)
    er.i.clock+=1/90
   }
   if(to==='wash'||to==='board'||to==='set')er.i.sync()
   return [g.stage,g.cooled,g.saved,Math.round(a.at),g.call.building,Math.round(g.elapsed),j,room.lobby,who.model]
  },[to,frames])
  const record=async (to,tag,n=18)=>{
   const v=await go(to)
   console.log('Shift',tag,v.join('/'))
   if(typeof to==='string'&&to!==v[0])throw Error('shift '+tag+' '+v)
   await snap(tag,n)
  }
  if(script==='ember'||handheld){
   await visit('ember');await snap('shift')
   await cmd('ember-sky|1');await snap('duty')
   await key('ArrowLeft');await key('Digit1')
   await snap('cab',32)
   await key('v');await snap('eyes',23)
   await key('v');await key('v')
   await key('e');await record(33,'escape')
   await key('u');await key('r');await key('e')
   await record(914,'travel')
   await key('m');await snap('area',14);await key('m')
   await record('park','cones',11)
   await record('wash','hose',26)
   const point=await p.evaluate(()=>{
    const a=er.rooms.active,g=a.work.shift,m=g.mark,c=er.r.d.camera
    const t=c.position.clone().set(m.x,m.y,m.z).project(c)
    return [innerWidth*(.5+t.x*.5),innerHeight*(.5-t.y*.5)]
   })
   const touch=handheld?await p.context().newCDPSession(p):undefined
   if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(point[0]),y:Math.round(point[1])}]})
   else {await p.mouse.move(...point);await p.mouse.down()}
   await frames(12)
   console.log('Touch target',point,await p.evaluate(()=>[er.rooms.active.finger,er.rooms.active.work.shift.primed]))
   await snap('jet',13)
   if(touch)await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   else await p.mouse.up()
   await record('lift','reach',27)
   await record('board','board',14)
   await record('down','descend',24)
   await record('street','safe',11)
   await record('done','return',15)
   await cmd('desk-leave');await snap('bay',21)
  }else{
   for(const id of (script==='embers'?[2,3,4,5]:[6,7,8,9,10])){
    await choose(id);await snap('truck'+id)
    await key('e')
    await record('wash','water'+id,23)
    await record('board','basket'+id,14)
    if(id%5>=3||!(id%5)){
     await go('down')
     await record('board','second'+id,13)
    }
    await record('done','win'+id,17)
    await cmd('desk-leave')
   }
  }
  const end=await p.evaluate(()=>[!!er.crashed,er.db.dispatch.scores,er.i.p.mode,er.r.v.props?.constructor.name,!!er.i.traffic.closure,er.i.sky.mode===er.g.clock&&er.i.sky.weather===er.g.weather])
  console.log('Complete',end)
  if(end[0]||end[2]!=='foot'||end[3]||end[4]||!end[5])throw Error('dispatch cleanup')
 }else if(['spiral','club','motor','spiral-hand'].includes(script)){
  const touch=script==='spiral-hand'
  if(touch)await p.setViewportSize({width:844,height:390})
  const data=()=>p.evaluate(()=>[er.rooms.active?.lobby||'free',er.rooms.active?.page,er.rooms.active?.practice?.time,er.point.model,er.point.y,er.point.mode,er.r.v.landmarks.routine,er.i.follow.mode,er.r.d.glassWet])
  const practice=async(target,park=false)=>{
   const q=await p.evaluate(([target,park])=>{
    const room=er.rooms.active,r=room.practice
    if(!r)return ['missing']
    const k=er.controls.sample('car',0)
    let n=0
    let coast=false
    while(n++<10800&&r.enabled&&(park?r.proximity>target:r.passed<target)){
     if(!r.race&&r.proximity<(er.point.bus?.932:.532))coast=true
     k.gas=coast?0:r.direction
     k.brake=coast
     room.tick(k,1/60)
     er.i.clock+=1/60
     if(!r.race&&r.time>25&&!r.steady)break
    }
    er.i.sync(false)
    return [r.title,r.time.toFixed(2),r.proximity.toFixed(2),r.passed,r.grade,r.pay,r.score,r.bumped,n,room.lobby]
   },[target,park])
   console.log('Trial',q.join(' / '))
   return q
  }
  const floor=async n=>{
   await visit('spiral')
   await cmd('bay-go|'+n)
   await snap('floor'+n,24)
   console.log('Floor',n,await data())
  }
  await visit('spiral');await snap('lobby',22)
  if(script==='spiral'||touch){
   await key('Enter');await snap('begin',27)
   console.log('Start',await data())
   await key('e');await cmd('bay-page|times');await snap('times')
   await cmd('desk-go|0');await snap('ready',18)
   await p.keyboard.down('w')
   await practice(3)
   await snap('apex',12)
   await key('v');await snap('wide',10)
   await key('v');await snap('eyes',17)
   await key('v')
   await practice(18);await snap('exit',11)
   await p.keyboard.up('w')
   const q=await practice(25);await snap('receipt')
   if(!q[5])throw Error('climb')
   await cmd('desk-restart');await p.keyboard.down('w')
   await practice(5);await snap('ghost',10)
   await p.keyboard.up('w');await key('f')
   console.log('Return',await data())
   await key('e');await cmd('bay-page|lab');await snap('school')
   await cmd('desk-go|9');await snap('bus',26)
   await practice(7.4,true);await snap('arc',16)
   await key('v');await snap('high',19)
   await key('v');await snap('coach',17);await key('v')
   const z=await practice(-1,true)
   await snap('decker',19)
   if(!z[5])throw Error('coach')
   await key('f')
  }else if(script==='motor'){
   for(const j of [1,2,3,4,5,6,7,8,9]){
    await cmd('bay-page|'+(j===1?'times':'lab'))
    await cmd('desk-go|'+j)
    await snap('start'+j,7)
    const q=await practice(j===1?25:-1,j!==1)
    await snap('end'+j,9)
    if(!q[5]||q[7])throw Error('practice '+j)
    await key('f');await key('e')
   }
   await key('f')
  }else{
   await key('Enter')
   for(const n of [0,1,2,3]){
    await floor(n)
    await key('e');await snap('list'+n)
    await key('f')
   }
   await key('e')
   await cmd('bay-after');await snap('party',52)
   await key('e');await cmd('bay-dance|3');await snap('crowd',47)
   await key('r');await snap('recall',23)
   console.log('Roof',await data())
   await floor(1)
   const stand=async(x,z,y,yaw)=>{
    await p.evaluate(([x,z,y,yaw])=>{
     const a=-124.437*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
     const q={x:899+(x-398.69)*c-(z-567.5)*s,z:1796.84+(x-398.69)*s+(z-567.5)*c,y,yaw:yaw+a}
     const p=er.point
     p.mode='foot';p.place(q);er.i.sync();er.i.follow.set(q.yaw,0)
    },[x,z,y,yaw])
    await frames(12)
   }
   await stand(295.2,548.2,6.988,-.1)
   await key('e');await snap('shop',24)
   await cmd('bay-watch|5');await snap('turntable',24)
   await key('e');await cmd('bay-shop|5');await snap('gallery',24)
   await key('Escape')
   await stand(301.01,611.31,6.988,-1.57)
   await key('e');await snap('lift')
   for(const floor of [2,3,1,0]){
    await cmd('bay-lift|'+floor)
    await snap(floor?'landing-'+floor:'hall',17)
    const exit=await p.evaluate(()=>{
     const {x,z}=er.r.d.camera.position,angle=-124.437*Math.PI/180
     return [398.69+Math.cos(angle)*(x-899)+Math.sin(angle)*(z-1796.84),er.point.y,er.i.follow.hide]
    })
    console.log('Lift view',floor,exit)
    if(exit[0]<299.395||Math.abs(exit[1]-(.188+6.8*floor))>.07||exit[2])throw Error('Lift view obstructed')
    if(floor){await key('e');await frames(7)}
   }
   await stand(309.13,517.921,.188,0)
   await key('e');await snap('food')
   await cmd('bay-eat|1');await snap('kopi')
   console.log('Kopi',await p.evaluate(()=>[er.rooms.nourished,er.db.spiral.snacks]))
  }
  console.log('Last',await data(),await p.evaluate(()=>[er.crashed,!!er.rooms.active,!!er.r.v.landmarks.practice]))
  if(await p.evaluate(()=>er.crashed||!!er.rooms.active||!!er.r.v.landmarks.practice))throw Error('leave')
 }else if(script==='dash'||script==='dash-hand'){
  const touch=script==='dash-hand'
  const describe=()=>p.evaluate(()=>{const {rooms:{active:v},point:u}=er,q=v.race
   return [q.phase,q.view,q.track,q.gold,u.model,u.finish,u.color,+u.y.toFixed(3),+q.a.distance.toFixed(2),q.a.time,+q.a.error.toFixed(2),q.invite]
  })
  const sweep=async (to,n=5)=>{const result=await p.evaluate(to=>{
   const v=er.rooms.active,q=v.race
   q.paused=false
   if(q.phase==='stage')q.click(.381)
   for(let j=0;j<5100&&!q.completed;j++){
    if(q.a.distance>=to)break
    if(q.phase==='launch'||q.phase==='pull'&&q.a.optimum&&q.a.ratio>.897||q.phase==='stop'&&q.a.error>-.6)q.click()
    q.update(1/120)
   }
   return q.phase
  },to);await frames(n);return result}
  const back=()=>p.evaluate(()=>{const {point:v,i,db}=er
   return [v.model,v.color,v.finish,v.power,v.durability,v.mode,...[v.x,v.y,v.z,v.yaw].map(t=>+t.toFixed(3)),i.parked.length,db.money,db.tune[v.model],db.unlocked.length,i.sky.mode,i.sky.weather]})
  if(touch){
   await visit('dash');await snap('start')
   await p.locator('#qs-action').tap();await snap('ready',9)
   await p.setViewportSize({width:844,height:390})
   await sweep(201);await snap('wide',6)
   await sweep(800);await snap('race',17)
   await p.setViewportSize({width:390,height:844});await snap('receipt')
   await cmd('dash|Escape')
  }else{
   await keyStart();await frames(8)
   await p.evaluate(()=>{er.point.durability=74})
   const before=await back()
   await key('g');await snap('dealer')
   await cmd('shop|tab|1');await cmd('shop|power|3');await snap('trim')
   await key('j');await snap('sunset',29)
   console.log('Before',before,'order',await describe())
   await key('v');await snap('flyby')
   await key('v');await snap('wheel')
   await p.evaluate(()=>er.r.markResize())
   await key('v');await key('Space');await snap('lamp',9)
   if(!await p.evaluate(()=>er.i.sky.mode==='hold'&&er.i.sky.weather==='after'))throw Error('lights changed')
   await sweep(103);await snap('pull',5)
   await sweep(302);await snap('end',6)
   await sweep(518);await snap('braking',4)
   await sweep(800);await snap('result',17)
   const state=await describe();console.log('Marina',state)
   const download=p.waitForEvent('download',{timeout:38000})
   await key('p')
   const d=await download;await d.saveAs('output/sg2070/'+name+'/poster.png')
   await key('Escape');await frames(8)
   const after=await back();console.log('After',after)
   if(before.some((v,j)=>j===11?v>after[j]:v!==after[j]))throw Error('loan lost')
   if(!state[11])throw Error('missing duel')
   await visit(state[11].slice(1));await snap('duel',21)
   console.log('Challenge',await p.evaluate(()=>er.rooms.active.race.tape?.time))
   if(!await p.evaluate(t=>Math.abs(er.rooms.active.race.tape?.time-t)<1e-5,state[9]))throw Error('share')
   for(const n of [2,3]){
    await key(''+n);await snap('venue'+n,25)
    await sweep(6);await snap('track'+n,7)
    await sweep(283);await snap('flash'+n,7)
    await sweep(800);await snap('finish'+n,16)
    console.log('Venue',await describe())
   }
   await key('Escape');await snap('return')
  }
  if(await p.evaluate(()=>er.crashed||!!er.rooms.active||!!er.r.v.props||!!er.i.traffic.closure||!!er.i.crowd.closure))throw Error('exit')
 }else if(script==='quay-diagnosis'){
  await visit('dash')
  const move=async d=>p.evaluate(d=>{
   const a=er.rooms.active,b=a.race
   b.phase='pull';b.t=5;b.a.distance=d;b.b.distance=0;b.a.speed=47
   b.paused=true
   document.getElementById('qs-pause').style.opacity=0
  },d)
  const analyse=()=>p.evaluate(()=>{
   const v=er.r.v,t=v.terrain,m=t.centre,c=m.c
   const at=(x,z)=>Array.from(c.getImageData((x-t.maskX)*2+1024,(z-t.maskZ)*2+1024,1,1).data)
   const near=er.rooms.active.scene.lane
   if(t.ocean.mesh.position.y!==-1.37)throw Error('ocean is not below street level')
   return {p:er.point.pose(),y:t.ocean.mesh.position.y,origin:[t.maskX,t.maskZ],sample:[-36,-24,-17,16,24,35].map(o=>{const {x,z}=near.sample(185,o);return [x,z,er.i.atlas.water(x,z),at(x,z).join('/')]}),q:v.d.quality,dim:v.d.stats}
  })
  await move(155)
  await snap('one',31);console.log('one',await analyse())
  await p.evaluate(()=>{const v=er.r.v;v.terrain.ocean.mesh.visible=false;v.d.invalidate()})
  await snap('seaOff');console.log('two',await analyse())
  await p.evaluate(()=>{const v=er.r.v;v.terrain.ocean.mesh.visible=true;v.terrain.maskX=-9999;v.d.invalidate()})
  await snap('move');console.log('three',await analyse())
  await p.evaluate(()=>{const v=er.r.v;v.terrain.maskX=-9999;v.d.invalidate();er.g.level=3;er.r.apply(true,false,true)})
  await snap('level');console.log('four',await analyse())
 }else if(script==='liner'||script==='liner-boats'||script==='liner-hand'){
  const night=script==='liner-boats',hand=script==='liner-hand'
  await p.evaluate(night=>{er.g.clock='hold';er.g.hour=night?20.5:18.16;er.g.weather=night?'after':'mist';er.r.apply(false,true)},night)
  await visit('liner');await snap('gate',27);await mark('gate')
  const guide=async(n,t=false)=>{
   await key('t');await frames(3)
   if(n===0)await shot('deck')
   if(n<10&&!hand)await key(''+(n+1)%10)
   else await p.locator('[data-dest="'+n+'"]').click()
   await frames(4)
   if(hand)await p.locator('#deckPilot').tap()
   else await key('u')
   await frames(4)
   for(let i=0;i<12;i++){
    const a=await p.evaluate(()=>{
     const u=er.rooms.active,p=u.p
     for(let j=0;j<352&&u.guide.active;j++){const dt=1/60;er.i.clock+=dt;u.tick(er.controls.sample('foot',u.yaw),dt)}
     return [u.guide.active,p.x,p.y,p.z,p.yaw,u.deckPin]
    })
    if(t&&i===0)await snap('ramp',17)
    if(!a[0]){console.log('arrive',n,...a);break}
    await frames(2)
   }
   await frames(18)
  }
  if(hand){
   await guide(0);await snap('destination',14)
   await p.locator('#port-prompt').tap();await snap('seen',12)
   await p.setViewportSize({width:844,height:390})
   await snap('wide',12);await p.locator('#deckCompass').tap();await snap('chart',10)
  }else if(!night){
   const before=await p.evaluate(()=>er.db.money)
   for(let i=0;i<6;i++){
    await guide(i,!i)
    await key('e');await snap('sleeve'+i,8)
   }
   await guide(6);await key('e');await snap('dance',19)
   await key('v');await key('v');await snap('crown',19)
   await guide(7);await snap('swimmer',15)
   await key('v');await key('v');await snap('pool',22)
   const done=await p.evaluate(()=>[er.db.money,er.db.sleeves])
   console.log('collected',before,done)
   await key('Escape');await snap('jetty',24)
   if(done[0]-before!==1680||done[1].length!==6)throw Error('incomplete vinyl')
  }else{
   for(const [n,id] of [[8,'heli'],[9,'boat']]){
    await guide(n)
    await snap('door'+id,12);await key('f');await snap(id,25)
    const aboard=await p.evaluate(()=>[er.point.mode,er.rooms.near?.id,er.i.parked.length,er.point.pose()])
    console.log('off',id,...aboard)
    if(aboard[0]!==id||aboard[1]!=='liner')throw Error('unable to transfer')
    await key('f');await snap('return'+id,11)
    if(!await p.evaluate(()=>er.rooms.active?.id==='liner'))throw Error('unable to return')
   }
   await guide(13);await key('e');await snap('back',13)
  }
 }else if(script==='tide'||script==='tide-hand'){
  const mobile=script==='tide-hand'
  await visit('tide');await snap('welcome-aboard',12)
  const phase=()=>p.evaluate(()=>{const v=er.rooms.active
   return [v.id,v.tide.phase,v.tide.age,v.p.pose(),v.lens.cam.yaw,v.lens.display.camera.fov,er.r.metrics]
  })
  const jump=async (dest,age=0)=>{
   const a=await p.evaluate(({dest,age})=>{
    const v=er.rooms.active,a=v.tide,tap=k=>v.key(k)
    const step=1/60
    for(let i=0;i<14000&&!a.stopped;i++){
     if(a.phase===dest&&a.age>=age)break
     const k=er.controls.sample(v.p.mode,v.p.yaw)
     if(a.phase==='wire'){
      if(!v.p.crouch)tap('KeyX')
      else if(a.age>.346)k.gas=1
      if(a.near(v.p))tap('KeyE')
     }else if(a.goal){
      if(a.near(v.p)&&!a.pilot.active)tap('KeyE')
      else if(!a.pilot.active&&a.age>.48)tap('KeyU')
      k.boost=true
     }else if(a.phase==='groove'){
      const b=a.dance
      if(b.lead<.047&&b.index<12)tap('Key'+'ADWS DASW AWDS'.replaceAll(' ','')[b.index])
     }else if(a.phase==='tune'&&a.dial.caught&&a.dial.moving)tap('KeyE')
     else if(a.phase==='fight'){
      er.controls.keys.add('KeyJ')
      k.view=Math.PI*.5
      if(a.fight.nearBolt<.241)tap('KeyK')
     }else if(a.phase==='chase'){
      if(!a.chase.coPilot)tap('KeyU')
      if(a.chase.window)tap('KeyK')
      k.gas=1;k.boost=true
     }else if(a.card)break
     er.i.clock+=step;v.tick(k,step)
    }
    er.controls.keys.delete('KeyJ')
    return [a.phase,a.hour,a.fight?.kills,a.fight?.hp,a.alarm,a.chase?.i,a.resets,er.i.parked.length]
   },{dest,age})
   console.log(dest,age,a)
   if(a[0]!==dest)throw Error('stopped in '+JSON.stringify(await phase()))
  }
  await jump('prologue',4.2);await snap('intro2',7)
  await jump('prologue',9.1);await snap('intro3',7)
  await jump('prologue',13.4);await snap('intro4',7)
  await key('e');await snap('invite',9)
  if(mobile){
   for(const [w,h] of [[390,844],[320,568],[844,390],[720,342]]){
    await p.setViewportSize({width:w,height:h});await snap('invite'+w,6)
    if(!await p.evaluate(()=>[...document.querySelectorAll('.rDecision')].every(n=>{
     const a=n.parentNode.getBoundingClientRect(),b=n.getBoundingClientRect()
     return b.top>0&&b.bottom<innerHeight&&b.top>a.top-1&&b.bottom<=a.bottom+1&&b.left>0&&b.right<innerWidth+1
    })))throw Error('hidden card on '+w+'x'+h)
   }
   await p.setViewportSize({width:390,height:844})
   await p.locator('#raidOpt1').tap();await snap('start',16)
   await p.locator('#rPilot').tap();await snap('guide',18)
   await p.setViewportSize({width:844,height:390})
   await jump('groove',2.5);await snap('dance',11)
   await jump('fight',2.2);await snap('fight',9)
   await p.locator('.rHold').tap();await snap('stop',10)
   await p.locator('#wake-pause [data-key="Tab"]').tap()
  }else{
   await key('2');await snap('start',10)
   await key('t');await snap('map',7);await key('t')
   await jump('wire');await snap('alarm',16);await jump('tune');await snap('lock',13)
   await jump('fight',1.91);await snap('boss',14)
   await key('v');await key('v');await snap('gun',12);await key('v');await key('v')
   await jump('needle',.37);await snap('player',8)
   await jump('needle',3.23);await snap('master',8)
   await jump('choice');await snap('route',9);await key('2')
   await jump('chase',3.32);await snap('heli',20)
   await jump('chase',17.75);await snap('city',15)
   await jump('chase',34.35);await snap('bay',14)
   await jump('finale',2);await snap('flyby',18)
   await key('e');await snap('receipt',15)
   const take=await p.evaluate(()=>[er.db.money,...er.db.tideBest])
   await key('Enter');await snap('back',22)
   console.log('awarded',take,'restored',await p.evaluate(()=>[er.point.mode,er.i.sky.mode,er.i.sky.weather,er.point.pose(),er.i.parked.length]))
   if(!take[4]||await p.evaluate(()=>!!er.rooms.active||er.i.sky.weather!==er.g.weather||er.i.sky.mode!==er.g.clock))throw Error('mission settlement failed')
  }
 }else if(script==='letters'){
  await visit('letters');await snap('dawn',15);await mark('open')
  const moment=async(t,label)=>{
   const n=await p.evaluate(t=>{
    const v=er.rooms.active
    v.b.seek(t);v.b.paused=true;er.r.d.invalidate()
    return v.b.view
   },t)
   await snap(label,13);console.log('Camera',n,t)
  }
  await moment(8.93,'bloom')
  await key('v');await moment(25.32,'manta')
  await key('v');await moment(40.21,'skyline')
  await key('t')
  await p.locator('#bayMessage').fill('你好 新加坡')
  await snap('letter',9);await p.locator('[data-action="bay-apply"]').click()
  await key('v');await moment(56.34,'hello')
  await key('3');await key('h');await moment(57.911,'heart')
  await key('h');await frames(3)
  const dl=p.waitForEvent('download')
  await key('p')
  const photo=await dl
  console.log('Photo',photo.suggestedFilename())
  await key('v');await moment(75.251,'finale')
  console.log('Snapshot',await p.evaluate(()=>{const q=er.rooms.active.b;return [q.message,q.cues]}))
  await p.setViewportSize({width:390,height:844})
  await moment(8.76,'phone')
  await key('v');await key('v');await key('h');await moment(55.9,'hand')
  await key('Escape')
  await p.setViewportSize({width:1280,height:720})
  await visit('bay='+encodeURIComponent('你好 新加坡')+'~00d0d4')
  await frames(10)
  if(!await p.evaluate(()=>er.rooms.active?.b.message==='你好 新加坡'&&er.rooms.active.b.cues.length===2))throw Error('letter not opened')
  await key('Escape');await snap('back');await mark('exit')

 }else if(script==='drinks'){
  await p.evaluate(()=>{er.g.weather='after';er.g.clock='hold';er.g.hour=18.65;er.r.apply(false,true)})
  const before=await p.evaluate(()=>er.db.money)
  for(let j=1;j<=5;j++){
   await visit('drink='+j)
   const stand=await p.evaluate(()=>[er.point.pose(),er.rooms.near?.id])
   console.log('kiosk',j,stand)
   await snap('counter'+j,9)
   if(stand[1]!=='drink='+j)throw Error('could not order')
   await key('e')
   if(j===2){await key('v');await key('v');await snap('cups',17)}
   if(j===5)await snap('reward',19)
  }
  const after=await p.evaluate(()=>[er.db.money,er.db.quay,er.rooms.nourished])
  if(after[1]!==31||after[2]<160||after[0]-before!==583)throw Error('reward '+before+' → '+JSON.stringify(after))
  await p.evaluate(()=>{er.g.hour=22.4;er.r.apply(false,true);er.i.clock=2})
  await visit('merlion')
  await snap('evening',30)
  await p.evaluate(()=>{er.i.follow.set(2.091,2);er.i.follow.look(0,-.256,true)})
  await snap('aerial',23)
 }else if(script==='walk-park'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=17.56;er.g.weather='after';er.r.apply(false,true)})
  for(const j of [1,2,3]){
   await visit('drink='+j)
   await p.evaluate(()=>{er.i.follow.set(er.point.yaw,2);er.i.follow.look(0,.146,true)})
   await snap('k'+j,13)
  }
  for(let k=4;k<=5;k++){
   const route=await p.evaluate(k=>{
    const q=er.map.pins.find(q=>q.id==='drink='+k),{i,point:p}=er
    const x=q.x-1.392*Math.sin(q.yaw),z=q.z+1.392*Math.cos(q.yaw),start={x:p.x,z:p.z}
    for(let n=0;n<897;n++){
     const dist=Math.hypot(p.x-x,p.z-z)
     if(dist<.231)break
     const t=er.controls.sample(p.mode,Math.atan2(x-p.x,p.z-z))
     t.gas=Math.min(1,dist/2);t.boost=true
     i.advance(t,1/60)
    }
    i.follow.set(q.yaw,2);i.follow.look(0,.146,true)
    return [er.rooms.near?.id,p.pose(),Math.hypot(p.x-x,p.z-z),Math.hypot(p.x-start.x,p.z-start.z)]
   },k)
   await snap('k'+k,21)
   console.log('walk',k,route)
   if(route[0]!=='drink='+k)throw Error('way blocked')
   await key('e')
  }
  await p.evaluate(()=>{er.g.hour=19.25;er.r.apply(false,true);er.i.follow.set(.394,1);er.i.follow.look(0,-.124,true)})
  await snap('path',27)
 }else if(script==='ridges'||script==='ridges-hand'){
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=16.93;er.g.weather='after';er.r.apply(false,true)})
  await visit('gelam');await snap('lane',28)
  await visit('roofs');await snap('menu',16)
  await cmd('desk-go|0')
  await snap('free',25)
  if(hand)await p.locator('#roofMapKey').tap();else await key('t')
  await snap('chart',9)
  await key('8')
  await snap('pin',9)
  if(await p.evaluate(()=>er.rooms.active.roofs.destination!==7))throw Error('roof mark')
  await key('e');await snap('road',14)
  console.log('ladder',await p.evaluate(()=>[er.rooms.near?.id,er.point.pose()]))
  if(!await p.evaluate(()=>er.rooms.near?.id==='roofs'&&!er.rooms.active))throw Error('stair')
  await key('e');await snap('lift',29)
  await p.waitForFunction(()=>!er.rooms.active?.roofs.fromGround)
  await snap('top',9)
  if(hand){
   await p.setViewportSize({width:844,height:390})
   await snap('landscape')
   await visit('roofs=3');await snap('start')
   await p.locator('#roofBoard nav [data-action]').tap()
   await snap('pause',8)
   await cmd('desk-leave')
  }else for(const track of [1,2,3]){
   await p.evaluate(track=>{er.g.hour=[0,7.56,16.1,18.77][track];er.r.apply(false,true)},track)
   await visit('roofs='+track);await snap('start'+track,21)
   await p.evaluate(()=>{
    const e=er.rooms.active
    e.manual=e.tick.bind(e)
    e.tick=()=>{}
   })
   for(const stop of [null,[1.8,4.2,5.92,8.19,15.9],[4.5,13.5,21,28.5],[7,11.341,15.92,26.63,29.13,36]][track]){
    const z=await p.evaluate(stop=>{
     const e=er.rooms.active,p=e.p,r=e.roofs
     const t=er.controls.sample('foot',0)
     t.gas=1;t.boost=true
     for(let k=0;k<3261&&!r.done&&r.elapsed<stop;k++){
      t.view=r.facing(p)
      const h=r.alert(p,t.view)
      t.jump=false
      if(!r.line&&!p.air&&!r.slide&&h){
       if(h.kind==='wire'&&h.d<=2.084)e.key('KeyE')
       if(h.kind==='bar'&&h.d<=3.05)e.key('KeyX')
       if(h.kind==='fan'&&h.d<=3.15||h.kind==='gap'&&h.d<=2.48)t.jump=true
      }
      e.manual(t,1/60)
      if(r.falls||r.clock-r.hitTime<.1)throw Error('fall or bump '+r.gate)
     }
     return [r.gate,r.elapsed,r.jumped,r.rolled,r.grabbed,r.done,e.lobby]
    },stop)
    await snap('ride'+track+'-'+Math.round(stop*10),14)
    console.log(track,stop,z.join(' '))
   }
   if(!await p.evaluate(track=>er.db.roofBest[track-1]>0&&er.rooms.active.roofs.award==='金',track))throw Error('Missed target')
   await cmd('desk-leave');await snap('exit'+track,16)
   console.log('exit',track,await p.evaluate(()=>[er.point.pose(),er.rooms.near?.id,er.db.money]))
   if(!await p.evaluate(()=>er.rooms.near?.id==='roofs'))throw Error('missed ladder '+track)
  }
 }else if(script==='metro'||script==='metro-hand'||script==='metro-door'){
  const clock=async(hour=18.32,weather='after')=>p.evaluate(([hour,weather])=>{er.g.clock='hold';er.g.hour=hour;er.g.weather=weather;er.r.apply(false,true)},[hour,weather])
  const act=async k=>hand?p.locator('#mrt-ui [data-cmd="mrt-control|Key'+k.toUpperCase()+'"]').tap():key(k)
  const info=async id=>console.log(id,await p.evaluate(()=>{
   const a=er.rooms.active,r=a?.ride
   return JSON.stringify([er.point.pose(),er.rooms.near?.id||'',a?.id||'',r?.id,r?.dir,r?.aboard,r?.train?.stop,r?.train?.speed,er.r.d.stats.tris])
  }))
  await clock()
  if(script==='metro-door'){
   for(let i=1;i<=10;i++){
    await visit('train='+i);await snap('hall'+i,10);await key('r');await snap('exit'+i,10)
    await info('exit'+i)
    await key('e');await snap('street'+i,4)
    if(!await p.evaluate(()=>er.rooms.active?.list))throw Error('No station '+i)
    else await cmd('mrt-leave')
   }
  }else{
   await visit('train');await snap('desk',9)
   await cmd('mrt-stop|0');await snap('platform',19)
   await act('x');await snap('open',4)
   await act('e');await snap('cabin',12);await info('aboard')
   if(!await p.evaluate(()=>er.rooms.active.ride.aboard))throw Error('not aboard')
   await p.evaluate(()=>{const a=er.rooms.active;a.time+=13;a.update()})
   await snap('forward',21)
   for(const v of [1,2,3]){
    await act('v');await snap('lens'+v,15)
   }
   await act('e');await snap('book',12);await act('x');await snap('next',20)
   await info('next')
   if(!await p.evaluate(()=>er.rooms.active.ride.id===6&&!er.rooms.active.ride.aboard))throw Error('missed stop')
   if(hand)await p.setViewportSize({width:844,height:390})
   await act('f');await snap('return',15)
   await act('e')
  if(!await p.evaluate(()=>er.rooms.active.ride.aboard))await act('x')
  await snap('reverse',12);await info('reverse')
   if(!await p.evaluate(()=>er.rooms.active.ride.aboard))throw Error('waiting')
   await act('x');await snap('terminal',11)
   await info('terminal')
   await act('r');await snap('exit',12);await info('exit')
   if(!await p.evaluate(()=>!er.rooms.active&&er.rooms.near?.id==='train=1'))throw Error('missed street exit')
   if(!hand){
    await clock(19.17,'cloud')
    await visit('train=7');await snap('tanjong',12)
    await act('x');await act('e');await act('v')
    await p.evaluate(()=>{const a=er.rooms.active;a.time+=26;a.update()})
    await snap('view',25)
    await act('x');await snap('shenton',15)
    await act('x');await snap('parade',15)
    await act('x');await snap('park',15)
    await act('r');await snap('trees',17);await info('trees')
   }
  }
 }else if(script==='midnight'||script==='midnight-hand'){
  console.log('atlas occupancy',JSON.stringify(await p.evaluate(()=>{
   const r=er.r.v.words,a=er.i.atlas
   const roads=new Set(a.streets.filter(s=>s.kind<=3&&s.name).map(s=>s.name))
   // Reconstruct the required names independently, starting from the
   // junctions. Side roads next to signals need their own plates too.
   const major=roads.size
   for(const cell of a.cells.values())for(const point of cell.furniture){
    if(point.kind!==0&&point.kind!==5)continue
    for(const s of cell.streets){
     if(!s.name||s.kind!==4||(s.flags&96)||roads.has(s.name))continue
     const x=Math.min(s.right,Math.max(s.left,point.x))
     const z=Math.min(s.bottom,Math.max(s.top,point.z))
     if(Math.hypot(point.x-x,point.z-z)<23)roads.add(s.name)
    }
   }
   for(const name of roads)if(!r.streets.has(name))throw Error('Missing plate for '+name)
   for(const name of r.streets.keys())if(!roads.has(name))throw Error('Unexpected plate for '+name)
   if(roads.size<=major)throw Error('Missing residential junction coverage')
   const row=[...r.streets.values()]
   const boxes=[...r.map.values(),...row].sort((a,b)=>a[1]-b[1])
   for(let i=0;i<boxes.length;i++){
    const uv=boxes[i]
    if(uv.length!==4||uv[0]>=uv[2]||uv[1]>=uv[3]||uv.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Invalid text UV')
    for(let j=i+1;j<boxes.length&&boxes[j][1]<uv[3];j++){
     if(boxes[j][0]<uv[2]&&boxes[j][2]>uv[0])throw Error('Text slots overlap')
    }
   }
   return {signs:r.map.size,major,residential:roads.size-major,packed:r.streets.size,
    slot:row[0].slice(2).map((v,i)=>Math.round((v-row[0][i])*4096))}
  })))
  await visit('relay')
  const data=async label=>console.log(label,await p.evaluate(()=>{
   const a=er.rooms.active,q=a?.r
   return JSON.stringify([er.point.pose(),er.point.mode,q?.t,q?.total,q?.retries,q?.evaded,q?.jam,er.db.relayBest,er.db.relayClean,er.db.money,er.i.sky.hour])
  }))
  const button=async k=>hand?p.locator('#relayBoard [data-key="'+k+'"]').first().tap():key(k)
  await snap('opening',8)
  await data('start')
  if(hand)await p.locator('#relayBoard [data-action]').tap()
  else await key('Tab')
  await snap('menu',9)
  await cmd('desk-resume')
  await button('KeyV')
  await p.evaluate(()=>{
   const a=er.rooms.active
   a.step=a.tick.bind(a)
   a.tick=()=>{}
  })
  for(const stop of [1,7.78,9.324,12.5,14,26,34,35.96,36.38,38.31,45,59.243,64.1,66.52,68.33,70.22,73]){
   const state=await p.evaluate(stop=>{
    const a=er.rooms.active,q=a.r
    const k=er.controls.sample('foot',0)
    for(let i=0;i<1080&&a.lobby==='play'&&!q.win&&q.t<stop;i++){
     if(q.ready)a.key('KeyE')
     if(q.synced&&Math.abs(q.offset)<.079)a.key('KeyJ')
     k.gas=q.close?0:Math.sign(q.dx)
     k.steer=0;k.jump=false
     if(q.avoid&&q.eta<.524){
      if(q.avoid.type===2)k.steer=-1
      if(q.avoid.type===3)k.steer=1
      if(q.avoid.type===0&&!q.jump)k.jump=true
      if(q.avoid.type===1&&!q.slide)a.key('KeyX')
     }
     a.step(k,1/60)
     if(q.failed||q.retries||q.alerts)throw Error('failed '+q.why+' at '+q.t)
    }
    return [q.win,q.index,q.evaded,q.jam,q.t,q.total,er.point.y,a.lobby]
   },stop)
   if(hand&&stop===7.78)await p.setViewportSize({width:844,height:390})
   if(stop===12.5||stop===26||stop===64.1)await button('KeyV')
   await snap('t'+Math.round(stop*100),10)
   console.log(stop,state.join(' '))
   if(state[0])break
  }
  await data('done')
  if(!await p.evaluate(()=>er.db.relayRuns===1&&er.db.relayClean===1&&er.db.relayBest>9000&&er.rooms.active.r.perfect))throw Error('bad score')
  await cmd('pickup');await snap('helicopter',15);await data('pickup')
  if(!await p.evaluate(()=>!er.rooms.active&&er.point.mode==='heli'))throw Error('no helicopter')
 }else if(script==='deck'||script==='deck-hand'||script==='deck-door'){
  const act=async k=>hand?p.locator('#mrt-ui [data-cmd="mrt-control|Key'+k.toUpperCase()+'"]').tap():key(k)
  const info=async id=>console.log(id,await p.evaluate(()=>{
   const v=er.rooms.active,t=v?.ride
   return JSON.stringify([er.point.pose(),er.point.model,er.rooms.near?.id||'',v?.id,t?.index,t?.waiting,t?.speed,er.i.sky.feed.areas.length])
  }))
  await p.evaluate(()=>{er.g.clock='hold';er.g.hour=17.689;er.g.weather='after';er.r.apply(false,true)})
  if(script==='deck-door'){
   for(let j=0;j<8;j++){
    await visit('bus36='+(j+1));await snap('board'+j,7)
    await key('r');await snap('street'+j,13);await info('street'+j)
    if(!await p.evaluate(j=>er.rooms.near?.id==='bus36='+(j+1),j))throw Error('Not near stop '+j)
    await key('e');await frames(5)
    if(!await p.evaluate(()=>er.rooms.active?.id==='bus36'))throw Error('Could not board '+j)
    await key('r');await frames(5)
   }
  }else{
   await visit('bus36')
   await snap('front',21);await info('front')
   await act('v');await snap('side',17)
   await act('v');await snap('outside',18)
   if(hand)await p.setViewportSize({width:844,height:390})
   await p.evaluate(()=>{
    const r=er.rooms.active.ride
    for(let j=0;j<13*60;j++){er.i.clock+=1/60;r.step(1/60)}
   })
   await snap('drive',16);await info('drive')
   await act('v');await snap('wheel',21)
   await act('e');await snap('bell',7)
   if(!await p.evaluate(()=>er.rooms.active?.ride?.request))throw Error('request not set')
   await act('x');await p.waitForFunction(()=>!er.rooms.active,undefined,{timeout:18000})
   await snap('street',22);await info('exit')
   if(!await p.evaluate(()=>er.rooms.near?.id==='bus36=2'&&er.point.mode==='foot'))throw Error('wrong stop')
   await key('m');await cmd('geo|type|巴士');await snap('map',10)
   await cmd('geo|type|高架');await snap('express',9)
   await key('Escape')
   await visit('bus36=8')
   await snap('desk',7)
   await cmd('bus-board|6');await snap('seventh',14)
   await act('v');await act('x')
   await p.waitForFunction(()=>!er.rooms.active,undefined,{timeout:18000})
   await snap('terminal',21);await info('arrival')
   if(!await p.evaluate(()=>er.rooms.near?.id==='bus36=8'&&er.point.mode==='foot'))throw Error('wrong terminus')
  }
 }else if(script==='weather'){
  const poll=async()=>p.evaluate(async()=>{
   const sky=er.i.sky,f=sky.feed
   if(!f.fetching&&(!f.areas.length||!f.gauges.length)){f.next=0;await f.poll()}
   return {gauges:f.gauges.length,areas:f.areas.length,air:f.areas[0],rain:f.gauges[0],time:Date.now(),state:[er.g.clock,er.g.weather,sky.hour,sky.snap]}
  })
  await keyStart()
  await snap('street',30);await mark('init')
  const state=await poll()
  console.log('live',JSON.stringify(state))
  await key('t');await snap('live',18)
  await key('Escape');await snap('after',30);await mark('final')
  if(!state.gauges||!state.areas)console.log('second',JSON.stringify(await poll()))
  if(!await p.evaluate(()=>er.g.clock==='sg'&&er.g.weather==='live'))throw Error('not live')
 }else if(script==='smith'||script==='smith-hand'){
  const clock=async(hour,weather)=>p.evaluate(([hour,weather])=>{er.g.clock='hold';er.g.hour=hour;er.g.weather=weather;er.r.apply(false,true)},[hour,weather])
  await clock(18.58,'after')
  await visit('spar')
  await snap('reception',9)
  await cmd('desk-leave')
  await snap('gate',13)
  await key('e')
  await cmd('desk-go|0')
  await snap('ring',18)
  if(hand){
   await p.locator('.sparPause').tap()
   await snap('pause',6)
   await cmd('desk-restart')
   await p.setViewportSize({width:844,height:390})
  }
  await p.evaluate(()=>{
   const a=er.rooms.active
   a.saved=a.tick
   a.tick=()=>{}
   a.taps=-200;a.dur=0;a.shots=new Set()
  })
  for(let s=0;s<30;s++){
   const [tag,stats]=await p.evaluate(()=>{
    const a=er.rooms.active,b=a.bout
    for(let j=0;j<21000&&!b.done;j++){
     const m=b.me,i=a.dur++,t=b.telegraph
     if(b.active&&t&&t.left<.135&&t.left>0&&i-a.taps>23){a.press('Space');a.taps=i}
     if(m.free&&m.counter>0&&b.gap<1.92){a.press(m.charge>=100?'KeyE':'KeyK');a.taps=i}
     if(m.free&&b.foe.stun>.03&&i-a.taps>40&&m.stamina>27&&b.gap<1.41)a.press('KeyJ')
     a.advance({gas:b.gap>.958?1:0,steer:0,brake:false},1/60)
     const f=b.me.form
     const id=b.intro>0&&b.level>0?'bow':b.ending?'down':!b.active?'':b.impact?.parry&&b.impact.age<.1?'parry':
      f.kick>.968?'kick':f.palm&&f.extend>.95?'palm':f.wind>.624?'wind':t?.left<.176?'attack':b.gap<1.18?'near':''
     if(!id||a.shots.has(id+b.level))continue
     a.shots.add(id+b.level)
     return [id+b.level,[b.level,b.parries,b.gap,b.me.hp,b.foe.hp,b.time]]
    }
    return ['finish',[b.win,b.score,b.parries,er.db.sparWins,er.db.sparBest]]
   })
   if(tag==='bow1')await clock(12.32,'clear')
   if(tag==='bow2')await clock(21.4,'after')
   console.log(tag,stats)
   await snap(tag,tag==='finish'?12:7)
   if(tag==='finish')break
  }
  if(!await p.evaluate(()=>er.rooms.active.bout.win&&er.db.sparWins===1))throw Error('Tourney lost')
  await cmd('desk-leave');await snap('after',12)
  if(!await p.evaluate(()=>er.rooms.near?.id==='spar'))throw Error('wrong exit')
 }else if(script==='hoops'||script==='hoops-hand'){
  for(let n=0;n<3;n++){
   const id='court='+(n+1)
   await p.evaluate(n=>{er.g.clock='hold';er.g.hour=[17.316,21.52,8.62][n];er.g.weather=['clear','after','cloud'][n];er.r.apply(false,true)},n)
   await visit(id)
   await snap('desk'+n,7);await cmd('desk-leave')
   await snap('place'+n,11)
   const site=await p.evaluate(()=>[er.rooms.near?.id,er.point.pose(),er.db.money])
   console.log('court',site)
   if(site[0]!==id)throw Error('door not found')
   await key('e')
   await cmd('desk-go|0')
   await snap('aim'+n,9)
   if(hand&&n===0){
    await p.locator('#court-ui [data-hold="KeyE"]').tap()
    await snap('tap',8)
    if(!await p.evaluate(()=>er.rooms.active.game.charge))throw Error('no charge')
    await p.locator('#court-ui [data-hold="KeyE"]').tap()
    await snap('release',7)
    if(!await p.evaluate(()=>er.rooms.active.game.fly))throw Error('no shot')
    await p.locator('.court-pause').tap()
    await snap('pause',5)
    await cmd('desk-restart')
   }
   if(hand&&n===1)await p.setViewportSize({width:844,height:390})
   await p.evaluate(()=>{
    const b=er.rooms.active
    b.saved=b.tick
    b.tick=()=>{}
    b.runUntil=(step,until)=>{
     for(let i=0;i<290;i++){if(until())return;step()}
     throw Error('stuck')
    }
   })
   for(let k=0;k<10;k++){
    const charge=await p.evaluate(()=>{
     const b=er.rooms.active,g=b.game
     b.runUntil(()=>b.advance({brake:false,steer:-Math.sign(g.aim)},1/60),()=>Math.abs(g.aim)<.012)
     b.runUntil(()=>b.advance({brake:true,steer:0},1/60),()=>g.power>=g.sweet-.006)
     b.stage.reflow();b.view()
     const c=b.stage.camera,pt=(x,y,z)=>c.position.clone().set(x,y,z).project(c)
     const a=pt(g.pose.x,1.6,g.pose.z),goal=pt(g.board.x,3.23,g.board.z)
     if(Math.max(Math.abs(a.x),Math.abs(a.y),Math.abs(goal.x),Math.abs(goal.y))>.846)
      throw Error('unframed shot '+[a.x,a.y,goal.x,goal.y,g.turns].join('/'))
     return g.quality
    })
    if(!charge)throw Error('bad aim')
    if(!n||k===0||k===6||k===9)await snap('charge'+n+'-'+k,7)
    await p.evaluate(()=>{
     const b=er.rooms.active,g=b.game
     b.runUntil(()=>b.advance({brake:false,steer:0},1/60),()=>g.age>.154||g.turns===10)
    })
    if(k===6||k===9||k===0)await snap('shoot'+n+'-'+k,8)
    const made=await p.evaluate(()=>{
     const b=er.rooms.active,g=b.game
     b.runUntil(()=>b.advance({brake:false,steer:0},1/60),()=>!g.fly||g.hit&&g.age-g.hitTime>.09||g.done)
     return g.hit
    })
    if(k===0||k===6||k===9)await snap('basket'+n+'-'+k,8)
    if(!made)throw Error('missed '+k)
    await p.evaluate(()=>{
     const b=er.rooms.active,g=b.game
     b.runUntil(()=>b.advance({brake:false,steer:0},1/60),()=>!g.fly||g.done)
    })
   }
   await snap('win'+n,8)
   console.log('won',await p.evaluate(()=>[er.db.baskets,er.db.money]))
   if(!await p.evaluate(n=>er.db.baskets[n]===27&&er.rooms.active.lobby==='result',n))throw Error('no score')
   await cmd('desk-leave');await snap('leave'+n,8)
  }
 }else if(script==='gardens'){
  const sky=hour=>p.evaluate(hour=>{er.g.clock='hold';er.g.hour=hour;er.g.weather='clear';er.r.apply(false,true)},hour)
  const pin=async(tag,frames=15)=>{
   await snap(tag,frames)
   console.log(tag,await p.evaluate(()=>[er.point.pose(),er.point.swim,er.rooms.near?.id,er.r.d.stats?.tris]))
  }
  await sky(17.96)
  await visit('skypark-lift');await pin('tower3')
  await key('e');await p.waitForFunction(()=>!er.busy);await pin('skypark',27)
  await visit('infinity');await pin('pool',21)
  await p.evaluate(()=>{er.i.follow.yaw=er.point.yaw=-1.241;er.i.follow.tilt=-.05})
  await p.keyboard.down('w')
  await p.waitForFunction(()=>er.point.swim>.55,null,{timeout:5300}).catch(()=>{throw Error('Missed pool')})
  await p.keyboard.up('w')
  await pin('splash',19)
  await p.keyboard.down('w');await p.waitForTimeout(1870);await p.keyboard.up('w')
  await pin('dip',12)
  await p.keyboard.down('w');await p.waitForTimeout(5920);await p.keyboard.up('w')
  await sky(19.127);await pin('gold',21)
  await sky(21.157);await pin('night',27)
  await key('r');await p.waitForFunction(()=>!er.busy);await pin('exit')
  await sky(10.15)
  await visit('grove-lift');await pin('lift')
  await key('e');await p.waitForFunction(()=>!er.busy);await pin('treetop',26)
  await visit('canopy')
  await pin('bridge',21)
  const chain=[[1299.25,482.666],[1297.986,481.311],[1296.777,479.819],[1295.667,478.184],[1294.7,476.4],[1293.788,474.423],[1292.834,472.235],[1291.875,469.868],[1290.943,467.354],[1290.075,464.725],[1289.305,462.014],[1288.667,459.254],[1288.198,456.477],[1287.93,453.715],[1287.9,451],[1288.1,448.251],[1288.49,445.387],[1289.056,442.447],[1289.783,439.466],[1290.656,436.481],[1291.661,433.53],[1292.782,430.65],[1294.006,427.877],[1295.316,425.248],[1296.7,422.8],[1298.191,420.489],[1299.825,418.251],[1301.586,416.095],[1303.459,414.032],[1305.429,412.07],[1307.48,410.218],[1309.598,408.486],[1311.768,406.883],[1313.973,405.418],[1316.2,404.1],[1318.542,402.915],[1321.067,401.845],[1323.721,400.894],[1326.449,400.068],[1329.198,399.37],[1331.912,398.806],[1334.538,398.38],[1337.02,398.098],[1339.306,397.963],[1341.34,397.98],[1343.168,398.245],[1344.873,398.807],[1346.454,399.599],[1347.91,400.555]]
  const follow=async(points,name)=>{
   const stats=await p.evaluate(points=>{
    const p=er.point,k=er.controls.sample('foot',0)
    k.gas=1;k.boost=true
    let count=0,lowest=p.y
    for(const [x,z] of points){
     for(let i=0;i<117;i++){
      if(Math.hypot(p.x-x,p.z-z)<.377)break
      k.view=Math.atan2(x-p.x,p.z-z)
      p.travel(k,0,1/60)
      lowest=Math.min(lowest,p.y)
      if(i===116)return {lowest,count,stuck:[x,z],at:p.pose()}
     }
     count++
    }
    er.i.follow.set(p.yaw)
    return {lowest,count,end:p.pose()}
   },points)
   console.log('traverse',stats)
   await pin(name,14)
   return stats
  }
  const a=await follow(chain.slice(0,24),'west')
  const b=await follow(chain.slice(24),'north')
  const c=await follow(chain.reverse(),'back')
  if(a.stuck||b.stuck||c.stuck||Math.min(a.lowest,b.lowest,c.lowest)<21.5)throw Error('Bridge incomplete')
  await sky(19.15)
  await visit('canopy-north');await pin('sun',23)
  await sky(21.75);await pin('skyway',24)
  await key('r');await p.waitForFunction(()=>!er.busy);await pin('ground')
  await visit('sands');await pin('nightSky')
  await sky(8.33);await pin('daySky')

 }else if(script==='drop'||script==='drop-hand'){
  for(let n=0;n<3;n++){
   if(hand&&n===1)await p.setViewportSize({width:844,height:390})
   await p.evaluate(n=>{
    er.g.clock='hold';er.g.hour=[18.881,9.41,21.364][n];er.g.weather=['clear','cloud','after'][n]
    er.r.apply(false,true)
   },n)
   await visit('flight='+(n+1))
   await snap('pick'+n,15)
   const saved=await p.evaluate(n=>[er.db.money,er.rooms.active.selection,er.point.pose()],n)
   console.log('door',saved)
   if(saved[1]!==n)throw Error('wrong runway')
   await cmd('desk-go|'+n)
   await snap('ready'+n,7)
   const aligned=await p.evaluate(()=>{
    const s=er.rooms.active.cam.s,p=er.point
    const w=s.worldLens()
    const e=s.scene.localToWorld(s.focus.clone())
    return Math.hypot(e.x-p.x,e.y-p.y,e.z-p.z)<.39&&Math.hypot(w.x-p.x,w.y-p.y,w.z-p.z)<12
   })
   if(!aligned)throw Error('jump origin does not match deck')
   if(!n){
    await cmd('drop-pause');await snap('pause',4)
    await cmd('desk-restart')
   }
   await p.evaluate(()=>{
    const b=er.rooms.active
    b.saved=b.tick;b.tick=()=>{}
    b.ready=0
    const p=b.pilot,k=er.controls.sample('foot',0),g=b.f
    let f=0
    b.until=(t,aim=false)=>{
     for(let j=0;j<2310&&b.lobby==='play';j++){
      if(!b.over&&g.time>=t&&(t<=12||!aim||g.opened))break
      const q=g.current
      if(f%5===0){
       const h=Math.atan2(q.x-p.x,p.z-q.z)-p.yaw
       const error=Math.atan2(Math.sin(h),Math.cos(h))
       const bank=(error-g.bank*.178+g.wind/(g.opened?12:34))*3.03
       k.steer=Math.sign(bank)*Number(Math.abs(bank)>.19)
       const a=((Math.hypot(p.x-q.x,p.z-q.z)-3)/(p.y-.6)-2.21)*.65
       k.gas=g.opened?Math.sign(a)*Number(Math.abs(a)>.14):0
      }
      k.jump=g.ready||g.opened&&!g.used&&p.y<3.25
      b.saved(k,1/60)
      f++
     }
     return [g.index,g.time.toFixed(2),g.hits,g.opened,g.touchdown,g.used,b.lobby,g.score,g.distance,er.db.money]
    }
   })
   for(const [t,id] of [[.82,'suit'],[5.612,'fly'],[11.3,'dive'],[13.3,'release'],[17.371,'sea'],[26.31,'land'],[37,'won']]){
    const state=await p.evaluate(t=>er.rooms.active.until(t),t)
    if(t===5.612&&!n){await cmd('drop-view');await snap('visor',12);await cmd('drop-view')}
    if(!n||[.82,5.612,17.371,37].includes(t))await snap(id+n,13)
    if(t===37){
     console.log('flight',state)
     if(state[2]!==7||!state[4]||!state[5]||state[6]!=='result'||state[7]<7000||state[9]<=saved[0])throw Error('bad flight')
    }
   }
   if(n===2){await cmd('drop-walk');await p.waitForFunction(()=>!er.busy);await snap('merlion',15)}
   else{await cmd('desk-leave');await snap('return'+n,13)}
  }
 }else if(script==='lotus'||script==='lotus-hand'){
  const sky=t=>p.evaluate(t=>{er.g.clock='hold';er.g.hour=t;er.g.weather='clear';er.r.apply(false,true)},t)
  const saved=async(tag,click)=>{
   const wait=p.waitForEvent('download',{timeout:60000})
   await click()
   const f=await wait
   await f.saveAs('output/sg2070/'+name+'/'+tag+'.png')
   console.log(f.suggestedFilename())
  }
  const note=async(tag)=>{
   await snap(tag,13)
   return await p.evaluate(()=>[er.point.pose(),er.rooms.near?.id,er.point.swim,er.db.pictures.filter(Boolean).length])
  }
  await sky(18.16)
  await visit('lotus')
  console.log('enter',await note('entry'))
  const points=Array.from({length:16},(_,i)=>{
   const a=Math.atan2(87.33,-27.01)-Math.PI*2*i/16
   return [804.61+28.591*Math.cos(a),-15.33+28.591*Math.sin(a)]
  })
  const failure=[]
  const walk=async([x,z])=>p.evaluate(([x,z])=>{
   const b=er.point,k=er.controls.sample('foot',0)
   k.gas=1;k.boost=true
   for(let i=0;i<995;i++){
    if(Math.hypot(x-b.x,z-b.z)<.38)break
    k.view=Math.atan2(x-b.x,b.z-z)
    b.travel(k,0,1/60)
   }
   b.vx=b.vz=b.speed=b.stride=0
   b.yaw=Math.atan2(804.61-b.x,b.z+15.33)
   er.i.follow.set(b.yaw)
   const gap=Math.hypot(x-b.x,z-b.z)
   return [er.rooms.near?.id,gap,b.y,b.x,b.z]
  },[x,z])
  for(let i=0;i<16;i++){
   const info=await walk(points[i])
   if(info[0]!=='gallery='+(i+1)||info[1]>.4||Math.abs(info[2]-3.659)>.17){
    console.log('stuck',info,i);await snap('where'+i)
    failure.push(i)
    await visit('gallery='+(i+1))
    await frames(6)
   }
   if([0,3,10,15].includes(i))console.log('display',await note('plate'+i))
  }
  await sky(20.512)
  await visit('gallery')
  await snap('wall',21)
  await key('e');await snap('detail',9)
  if(!await p.evaluate(()=>er.panel==='album'&&er.album.selected===0))throw Error('wrong tile')
  await cmd('print|go')
  await city();await frames(9)
  await key('p');await frames(9);await key('t');await snap('aim',17)
  await saved('card',()=>key('Enter'))
  await key('p');await city();await frames(9)
  if(!await p.evaluate(()=>er.db.pictures[0].length>1200))throw Error('postcard missing')
  await key('Tab');await cmd('album');await snap('all',7)
  await saved('book',()=>cmd('print|export'))
  await cmd('door|gallery');await city();await frames(21)
  console.log('after',await note('withPhoto'))
  await key('e');await snap('full')
  if(failure.length)throw Error('walk failed: '+failure.join(','))

 }else if(script==='jewel'||script==='jewel-hand'){
  const clock=hour=>p.evaluate(hour=>{er.g.clock='hold';er.g.hour=hour;er.g.weather='clear';er.r.apply(false,true)},hour)
  await clock(14.34)
  await visit('jewel')
  await snap('day',23)
  if(!await p.evaluate(()=>er.rooms.near?.id==='concert'&&!er.rooms.active))throw Error('wrong Rain Vortex entrance')
  await key('e')
  await snap('desk',7);await cmd('desk-go|0')
  await snap('countdown',22)
  await p.evaluate(()=>{const r=er.rooms.active;r.game.elapsed=3;r.tick=()=>{}})
  if(hand)await p.locator('#rv-ui [data-key="KeyD"]').tap()
  else await key('d')
  if(!await p.evaluate(()=>er.rooms.active.game.perfect===1))throw Error('first note failed')
  await snap('day-play',6)
  await cmd('rain-pause');await snap('paused',5)
  await cmd('desk-restart')
  await p.evaluate(()=>{const v=er.rooms.active
   for(let j=0;j<2200&&v.lobby==='play';j++)v.advance({},1/60)
   if(er.db.encores||v.lobby!=='result')throw Error('no misses')
  })
  await snap('zero',6)
  await cmd('desk-leave')
  await clock(21.72)
  await visit('concert')
  await cmd('desk-leave')
  await snap('night',17)
  await key('e')
  await cmd('desk-go|0')
  const init=await p.evaluate(()=>{const r=er.rooms.active
   r.tick=()=>{}
   r.start(0)
   return er.db.money
  })
  for(let t of [1,3.05,6.16,9,12.08,15.04,18.11,19.53,22.14,25.13,28.61,31.057,34.121,36.54]){
   if(hand&&t===19.53)await p.setViewportSize({width:844,height:390})
   const status=await p.evaluate(t=>{
    const v=er.rooms.active,c=v.game
    for(let n=0;n<300&&v.lobby==='play'&&c.elapsed<t;n++){
     v.advance({},1/60)
     for(const m of c.notes)if(!m.judgement&&m.time<=c.elapsed+.003)v.press('Key'+'DFJK'[m.lane])
    }
    return [c.score,c.hits,c.best,c.misses,er.db.money,er.db.encores,v.lobby,c.notes.length]
   },t)
   await snap('scene'+Math.floor(t),7)
   console.log(t,status.join('/'))
   if(t>36&&(status[0]!==10000||status[1]!==status[7]||status[4]!==init+2470||status[5]!==1||status[6]!=='result'))throw Error('rain tally')
  }
  await cmd('desk-leave');await snap('outside',8)
  if(!await p.evaluate(()=>er.rooms.near?.id==='concert'&&!er.r.v.landmarks.concert))throw Error('stale projections')
 }else if(script==='quay-show'||script==='quay-hand'){
  const clock=hour=>p.evaluate(hour=>{er.g.clock='hold';er.g.hour=hour;er.g.weather='after';er.r.apply(false,true)},hour)
  await clock(22.066)
  await visit('mix')
  await snap('desk',12)
  await cmd('desk-leave');await snap('door',18)
  const check=await p.evaluate(()=>[er.point.pose(),er.rooms.near?.id,er.db.money])
  console.log('front',check)
  if(check[1]!=='mix')throw Error('bad music venue landing')
  await key('e');await cmd('desk-go|0')
  await snap('initial',23)
  const q=await p.evaluate(()=>{
   const r=er.rooms.active;r.tick=()=>{}
   r.start(0)
   return [r.game.requested,r.game.quiet]
  })
  console.log('deck',q)
  if(hand){
   await p.locator('#mxRec'+q[0]).tap()
   await p.locator(q[1]?'#mxRight':'#mxLeft').tap()
  }else{
   await key(String(q[0]+1));await key(q[1]?'d':'a')
  }
  await p.evaluate(()=>{const v=er.rooms.active
   if(!v.game.loaded||!v.game.auto)throw Error('controls not sent')
   for(let j=0;j<270;j++)v.advance({},1/60)
  })
  await snap('cross',8)
  if(hand)await p.locator('#mxFX1').tap()
  else await key('Space')
  await snap('pulse',6)
  if(!await p.evaluate(()=>er.rooms.active.game.synched))throw Error('no bonus')
  if(hand)await p.locator('#mxPause').tap()
  else await key('Escape')
  await snap('pause',5)
  await cmd('desk-resume')
  await key('h')
  for(let n=0;n<6;n++){
   if(hand&&n===3)await p.setViewportSize({width:844,height:390})
   await key('v')
   await p.evaluate(()=>{const r=er.rooms.active;for(let j=0;j<27;j++)r.advance({},1/60)})
   await snap('lens'+n,10)
  }
  await key('h');await snap('resume',5)
  const tally=await p.evaluate(()=>{
   const v=er.rooms.active,g=v.game
   let last=0
   for(let i=0;i<4000&&!g.finished;i++){
    v.advance({},1/60)
    if(g.round!==last){last=g.round;v.press('Digit'+(g.requested+1));v.press(g.quiet?'KeyD':'KeyA')}
    if(g.beat%16>=9&&g.beat%16<=9.03)v.press('Space')
   }
   return [g.score,er.db.money,er.db.booth.top,er.db.booth.take.length,er.db.booth.nights,g.points]
  })
  console.log('requests',tally)
  await snap('paid',5)
  if(tally[0]!==10000||tally[1]!==check[2]+1040||tally[2]!==10000||tally[4]!==1)throw Error('bad mix score')
  await cmd('play-cut')
  await p.evaluate(()=>{const v=er.rooms.active
   for(let j=0;j<3900&&!v.game.finished;j++)v.advance({},1/60)
   if(!v.game.finished||v.game.cut!==er.db.booth.take||er.db.booth.nights!==1)throw Error('bad replay')
  })
  await cmd('desk-back')
  await clock(14.42)
  await cmd('desk-go|1')
  await snap('day',7)
  await p.locator('#mxFader').fill('7')
  await p.locator('#mxStem0').click()
  await p.evaluate(()=>{const r=er.rooms.active
   if(r.game.control.slider!==7||r.game.control.stems!==14)throw Error('deck settings')
   for(let n=0;n<168;n++)r.advance({},1/60)
  })
  await snap('studio',8)
  await p.locator('#mxEnd').click()
  const raw=await p.evaluate(()=>{const r=er.rooms.active
   for(let n=0;n<119&&!r.game.finished;n++)r.advance({},1/60)
   if(!r.game.finished||r.game.seconds!==4)throw Error('too long')
   return r.game.cut
  })
  await cmd('store-cut')
  await cmd('desk-leave')
  await snap('returned',9)
  await visit('mix='+raw)
  await snap('invited',6)
  await key('Enter')
  await snap('reprise',11)
  const stats=await p.evaluate(raw=>{const r=er.rooms.active;if(r.game.mode!=='replay')throw Error('no replay')
   for(let i=0;i<264&&!r.game.finished;i++)r.advance({},1/60)
   if(r.game.cut!==raw||r.game.cut!==er.db.booth.take||er.db.booth.nights!==1)throw Error('replay mismatch')
   return [er.db.money,er.db.booth.nights,r.game.seconds]
  },raw)
  await cmd('desk-leave')
  console.log('replay',stats,await p.evaluate(()=>[er.rooms.near?.id,er.r.d.u.litRoom.value]))
  if(stats[0]!==tally[1])throw Error('unexpected payment')

 }else if(script==='west-port'||script==='yard-hand'){
  await p.evaluate(hand=>{er.g.clock='hold';er.g.hour=hand?22.25:17.91;er.g.weather=hand?'clear':'after';er.r.apply(false,true)},hand)
  await visit('yard')
  const state=()=>p.evaluate(()=>{const r=er.agenda.run,p=er.i.p;return [r?.gate,p.mode,+p.x.toFixed(2),+p.z.toFixed(2),r?.yard.alarms,r?.watch.heat,r?.report?.win,er.db.vaults,er.db.quiet,er.db.money]})
  console.log('initial',await state())
  await snap('gate',14)
  const input=async (keyName,cmd)=>hand?await p.locator('#touch [data-cmd="'+cmd+'"]').tap():await key(keyName)
  await input('x','crouch');await snap('duck',15)
  if(!await p.evaluate(()=>er.i.p.crouch))throw Error('cannot crouch')
  await input('j','pulse');await snap('wave',5)
  if(!await p.evaluate(()=>er.agenda.run.yard.cooldown>0))throw Error('no pulse')
  const walk=async stop=>p.evaluate(([stop,hand])=>{
   const r=er.agenda.run,i=er.i,p=i.p
   const path=r.route(),log=[]
   if(path.length<2)throw Error('missing path')
   const tick=(gas,view,boost)=>{
    const k={...i.input,gas,view,boost,steer:0,jump:false,lift:0,brake:false}
    p.travel(k,i.sky.wet,1/60,i.trafficNow)
    i.mesh.update(p);er.agenda.step(1/60,k)
   }
   for(let j=1;j<path.length;j++){
    const z=path[j],last=j===path.length-1,to=last?(r.gate===3?4.64:2.24):.271
    for(let n=0;n<2300;n++){
     const d=Math.hypot(p.x-z.x,p.z-z.z)
     if(d<to)break
     tick(Math.min(1,d*.9),Math.atan2(z.x-p.x,p.z-z.z),d>1.28)
     if(!hand&&r.yard.spotted&&r.yard.cooldown<=0)r.act('pulse')
     if(r.report||n>=2299||(p.speed<.041&&n>33))throw Error('no motion at '+[p.x,p.z]+' toward '+JSON.stringify(path))
    }
    log.push([+p.x.toFixed(1),+p.z.toFixed(1)])
   }
   for(let j=0;j<18;j++)tick(0,p.yaw,false)
   i.follow.set(p.yaw)
   if(!r.close||r.gate!==stop)throw Error('did not arrive '+stop)
   return log
  },[stop,hand])
  for(let i=0;i<4;i++){
   if(hand&&i===2)await p.setViewportSize({width:844,height:390})
   const trace=await walk(i)
   console.log('leg',i,trace,await state())
   await snap('box'+i,12)
   if(i<3){
    await input('e','use')
    await snap('copy'+i,7)
    await p.waitForFunction(i=>er.agenda.run.gate>i,i,{timeout:13000})
   }
  }
  if(hand)await input('e','use');else await key('f')
  await snap('ride',14)
  console.log('ride',await state())
  if(!await p.evaluate(()=>er.i.p.mode==='car'&&er.agenda.run.moving&&er.agenda.run.watch.heat>0))throw Error('getaway')
  const lane=[[-25411.7,4140,33],[-25411.7,4061.5,13],[-25477,4061.27,33],[-25839,4059.74,35],[-26261,4058,27],[-26356,4057.6,13],
   [-26355.84,3983,28],[-26360.27,3948.65,31],[-26394.9,3818.2,28],[-26409,3730,37],[-26410,3570,41],[-26408,3150,41],[-26408,2658,23]]
  for(let j=0;j<lane.length;j++){
   const trace=await p.evaluate(([lane,j])=>{
    const r=er.agenda.run,p=er.point,i=er.i
    r.freeze=true
    const [x,z,speed]=lane[j]
    const clamp=(x,a=-1,b=1)=>Math.max(a,Math.min(b,x))
    let d=1e4,slowed=0,last=Infinity
    for(let k=0;k<2500;k++){
     d=Math.hypot(x-p.x,z-p.z)
     if(d<Math.min(11,3+.32*p.speed)||r.report)break
     const target=Math.atan2(x-p.x,p.z-z),y=target-p.yaw
     const offset=Math.atan2(Math.sin(y),Math.cos(y))
     const limit=Math.min(37,Math.sqrt(speed*speed+22*d),Math.max(10,41-38*Math.abs(offset)))
     const input={...i.input,gas:clamp((limit-p.speed)*.216),steer:clamp(offset*2.65),brake:false,boost:false,jump:false,lift:0,view:p.yaw}
     p.travel(input,i.sky.wet,1/60,[])
     i.mesh.update(p);er.agenda.step(1/60,input)
     slowed=d>=last-.003?slowed+1:0;last=d
     if(slowed>78||k===2499||p.drowned||p.durability<=0)throw Error('pilot stalled: '+[j,p.x,p.y,p.z,p.yaw,p.speed,d,x,z])
    }
    i.follow.set(p.yaw)
    return [r.gate,+p.x.toFixed(2),+p.z.toFixed(2),p.kmh,r.watch.cars.length,r.watch.heat,r.yard.tuned]
   },[lane,j])
   console.log('lane',j,trace.join('/'))
   if([0,2,4,7,8,10,11].includes(j))await snap('run'+j,9)
  }
  await snap('done',7)
  const result=await state()
  console.log('delivered',result)
  if(!result[6]||result[7]!==1||result[9]<3800)throw Error('failed delivery')
 }else if(script==='framing'||script==='framing-hand'){
  const targets=['street','nus','ntu','gaia','adm','jewel','uss','merlion','sands','lotus','sentosa','beach','robinson']
  await p.evaluate(hand=>{
   er.g.clock='hold';er.g.hour=14.286;er.g.weather='after'
   er.g.level=hand?1:2
   er.changed(false,true)
  },hand)
  for(const name of targets){
   await visit(name)
   await snap(name,hand?9:16)
   const v=await p.evaluate(()=>{
    const q=er.point,c=er.r.d.camera
    return [q.x,q.y,q.z,q.mode,c.fov,c.rotation.x,er.playing,!er.crashed,document.getElementById('fault').hidden]
   })
   console.log(name,v.join(' '))
   if(v.slice(-3).some(f=>!f)||v.slice(0,3).some(t=>!Number.isFinite(t)))throw Error(name)
   if(['sands','merlion','uss'].includes(name)){
    // Check world-space features, not the presence of a canvas. The end
    // points of the SkyPark, the mane and the rotating globe need margin
    // on both sides even in portrait. Coordinates follow the city meshes.
    const extents=await p.evaluate(id=>{
     const c=er.r.d.camera,eye=c.position
     const ndc=(x,y,z)=>eye.clone().set(x,y,z).project(c)
     const right=eye.clone().setFromMatrixColumn(c.matrixWorld,0)
     const edges=(x,y,z,r)=>[-1,1].map(s=>ndc(x+s*right.x*r,y,z+s*right.z*r))
     const points=id==='sands'?[ndc(1016.5,207.24,93.6),ndc(885.38,207.24,398.56)]
      :id==='merlion'?edges(278.61,6.71,-86.644,2.04)
      :edges(-3427.16,er.point.y+5.996,3246.31,4.66)
     return points.map(v=>[v.x,v.y,v.z])
    },name)
    console.log('Landmark frame',name,JSON.stringify(extents))
    if(!extents.every(([x,y,z])=>Math.abs(x)<.94&&Math.abs(y)<.94&&Math.abs(z)<1))
     throw Error('Cropped landmark '+name+' '+JSON.stringify(extents))
   }
  }
  await visit('street')
  if(hand){
   await p.setViewportSize({width:844,height:390})
   await frames(16);await snap('streetWide',12)
  }
  await p.evaluate(()=>{er.g.hour=19.41;er.changed(true)})
  await snap('blue',26)
  await p.evaluate(()=>{er.g.hour=21.48;er.g.weather='rain';er.changed(true)})
  await snap('midnight',26)
  await p.evaluate(()=>{er.i.follow.look(0,-.74,true)})
  await snap('rise',21)
  if(!await p.evaluate(()=>er.r.d.camera.rotation.x>.66))throw Error('Could not look up')

 }else if(script==='mobile'){
  await cmd('go');await city()
  await snap('street',31)
  await cmd('map');await snap('map')
  await cmd('geo|select|7');await snap('route',18)
  await cmd('geo|start');await city();await snap('ntu')
  await p.setViewportSize({width:844,height:390})
  await snap('hand')
  await cmd('recall');await snap('ride')
  await cmd('map');await snap('mx')
 }else throw Error('Unknown scenario '+script)
 if(await p.evaluate(()=>er.crashed||!document.querySelector('#fault').hidden))throw Error('Client failure in '+script)
},hand?{w:390,h:844,touch:true}:{w,h:Math.round(w*9/16),touch:script==='shells'})
