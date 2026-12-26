// Rendered from the city, at a fixed simulation timestep. No imported footage.
import {Output,Mp4OutputFormat,BufferTarget,CanvasSource,canEncodeVideo} from 'mediabunny'

const fps=60,GOLD='#e4ff48',IVORY='#fffdf5'
const {abs,cos,sin,min,max,PI}=Math
const rad=PI/180
const sat=x=>max(0,min(1,x)),blend=(a,b,t)=>a+(b-a)*t, ease=t=>(t=sat(t),t*t*(3-2*t))
let points=[
 ["sands",6.9,"after",180,"滨海湾","MARINA BAY","opening","sunset",0],
 ["merlion",7.21,"after",132,"林岚","LAN   /   MERLION PARK","face","lagoon",0],
 ["nus",8.5,"clear",114,"新加坡国立大学","NUS   /   UNIVERSITY TOWN","arc","lagoon",1],
 ["ntu",9.883,"after",120,"南洋理工大学","NTU   /   THE HIVE","up","street",1],
 ["jewel",10.53,"clear",120,"星耀樟宜","JEWEL   /   CHANGI","mist","street",2],
 ["street",11.23,"clear",126,"哈米","HAMI   /   ROBINSON ROAD","face","street",1],
 ["street",11.42,"clear",156,"咖啡店","KOPI LAB   /   ROBINSON ROAD","cafe","street",1],
 ["merlion",12.6,"clear",132,"鱼尾狮公园","MERLION PARK","bay","lagoon",0],
 ["street",14.286,"after",144,"罗敏申路","ROBINSON ROAD","street","street",0],
 ["robinson",14.58,"after",180,"纸鸢 900R","KITE 900R   /   ROBINSON ROAD","bike","sunset",0],
 ["robinson",15.1,"after",144,"兰影 V12","ORCHID V12   /   ROBINSON ROAD","speed","sunset",1],
 ["uss",16.267,"clear",120,"环球影城入口","RESORTS WORLD SENTOSA","arc","lagoon",2],
 ["sentosa",17.95,"after",132,"米娅","MIA   /   SILOSO BEACH","face","sunset",2],
 ["sentosa",18.76,"after",144,"西乐索海滩","SILOSO BEACH","sea","sunset",2],
 ["gardens",19.401,"after",150,"滨海湾花园","GARDENS BY THE BAY","trees","blue",3],
 ["market",19.766,"after",144,"老巴刹","LAU PA SAT","road","blue",3],
 ["street",20.15,"after",132,"沈渡","SHEN   /   DOWNTOWN CORE","face","midnight",3],
 ["street",20.33,"after",144,"高层公寓","BOTANIC 63   /   DOWNTOWN CORE","flat","midnight",3],
 ["robinson",21.147,"rain",174,"金融区驾驶舱","DOWNTOWN CORE","drive","lightning",3],
 ["cover",21.39,"after",192,"赤道 2070","EQUATOR RUN","end","midnight",0]
]
let total=0,frame=0,inside,restoreTraffic
let sheet,ctx,image,file,codec,target,actual=0,cut,base,shape,draft
const snap=()=>{
 const cam=er.r.d.camera
 return {...cam.position,yaw:-cam.rotation.y,pitch:cam.rotation.x,roll:cam.rotation.z,fov:cam.fov}
}
async function setup({logo,small,test,filter}){
 if(filter)points=points.filter((s,i)=>filter.split(',').map(Number).includes(i+1))
 total=points.reduce((a,b)=>a+b[3],0)
 draft=test
 const W=small?1280:1920,H=small?720:1080
 sheet=document.createElement('canvas')
 sheet.width=W;sheet.height=H
 ctx=sheet.getContext('2d',{alpha:false})
 ctx.scale(W/1920,W/1920)
 const ok=await canEncodeVideo('avc',{width:W,height:H,bitrate:small?8950000:19200000})
 if(!ok)throw Error('No AVC codec on this browser')
 image=new Image()
 image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(logo.replace('<svg ','<svg width="996" height="636" '))
 await image.decode()
 await Promise.all(['800 54px Display','600 22px Space','bold 28px "Microsoft YaHei"'].map(v=>document.fonts.load(v)))
 target=new BufferTarget()
 file=new Output({target,format:new Mp4OutputFormat({fastStart:'in-memory'})})
 codec=new CanvasSource(sheet,{codec:'avc',bitrate:small?8950000:19200000,keyFrameInterval:1.5,latencyMode:'quality'})
 file.addVideoTrack(codec,{frameRate:fps})
 await file.start()
 er.g.level=small?2:3
 er.g.resolution=1
 er.g.taa=true
 er.r.apply(true,false,true)
 er.busy=true
 return {W,H,actual:[er.r.d.canvas.width,er.r.d.canvas.height],points,total,fps}
}
async function block(idx){
 cut=points[idx]
 const [id,t,wx,n,zh,en,mode]=cut
 const {r,i}=er
 frame=0;inside=null;er.rooms.exit(true);i.active=cut[8];i.follow.change(0)
 er.g.clock='hold';er.g.hour=t;er.g.weather=wx
 if(restoreTraffic!==undefined){i.trafficScale=restoreTraffic;restoreTraffic=undefined}
 if(id==='cover'){
  restoreTraffic=i.trafficScale
  i.trafficScale=0;i.traffic.clear()
  await r.v.arrive({x:-429.35,z:923.924},()=>{})
  r.returnTitle()
 }else{
  const pin=er.map.pins.find(v=>v.id===id)
  if(!pin)throw Error('Unknown stop '+id)
  er.busy=false
  await er.go(pin)
  if(!er.playing||er.rooms.active||er.crashed)throw Error('Cannot film '+id)
  er.busy=true
 }
 i.active=cut[8]
 r.v.cast.portrait=mode==='face'?(cut[8]===0?1:.617):0
 const sky=i.sky
 sky.setTime('hold',t)
 sky.weather=wx
 sky.step(i.p,0,Date.now(),true)
 r.d.glassWet=sky.rain*.515
 r.d.invalidate()
 if(mode==='speed'||mode==='drive'||mode==='bike'){
  i.applyCar(mode==='bike'?9:3);i.sync()
  if(i.p.mode!=='car'||i.p.model!==(mode==='bike'?9:3))throw Error('Expected vehicle')
  for(let k=0;k<34;k++)i.advance({...i.input,gas:.55},1/90,true)
 }
 if(mode==='drive')i.follow.change(2)
 if(mode==='face'){
  if(i.p.mode!=='foot')throw Error('No foot position '+id)
  i.p.yaw+=PI+.081
  i.follow.set(i.p.yaw)
 }
 if(mode==='cafe'||mode==='flat'){
  const label=mode==='cafe'?'KOPI LAB':'BOTANIC  63'
  const target=mode==='cafe'?{x:-447.51,z:859.67}:{x:-314.97,z:1247.57}
  const d=survey.doorsAround(i.atlas,target,1.5).find(s=>s.title===label)
  if(!d)throw Error('No room '+label)
  await r.v.arrive(d,()=>{})
  const point=survey.clearLanding(i,d)
  if(!point)throw Error('No arrival '+d.id)
  i.p.place(point);i.sync();i.populate()
  er.rooms.enter(d);inside=er.rooms.active
  await inside.view.surface.done
  if(mode==='cafe')for(const g of inside.view.patrons)g.seat.phase=1.52-i.clock
  inside.first=true;inside.pitch=-.061
  inside.yaw=mode==='cafe'?-.356:.451
  inside.position.z=mode==='cafe'?-2.13:-3.336
  inside.position.x=0
 }
 for(let h=0;h<7;h++){
  if(inside)roomShot(0,1/fps)
  else if(id==='cover')r.title(1/fps)
  else r.v.render(1/fps,{steady:true})
 }
 base=snap()
 shape={x:i.p.x,y:i.p.y,z:i.p.z,yaw:i.p.yaw}
 const pre=camera(0)
 if(!inside&&mode!=='drive')for(let h=0;h<7;h++)r.v.render(1/fps,pre)
 if(mode==='face'&&r.v.cast.actor().id!==cut[8])throw Error('Wrong portrait')
 return {id,base,shape,level:r.d.quality,role:r.v.cast.actor().id}
}
const rScale=()=>er.r.v.cast.actor().scale
function camera(t){
 const kind=cut[6],c=base
 let a=c.yaw
 const u=t*.68+ease(t)*.32,step=(u-.5)
 let sail=0,side=0,rise=0,pan=0,tilt=0,fov=c.fov,hide='remove',roll=0
 const arc=(degree,dolly,lift,pitch,show=true)=>{
  const w=degree*rad,C=cos(w),S=sin(w)
  const dx=c.x-shape.x,dz=c.z-shape.z
  const x0=shape.x+dx*C-dz*S
  const z0=shape.z+dz*C+dx*S
  const dir=a+w
  return {pose:{...c,x:x0+sin(dir)*dolly,y:c.y+lift,z:z0-cos(dir)*dolly,yaw:dir,pitch:c.pitch+pitch*rad,fov},hide:show?false:'remove'}
 }
 switch(kind){
  case 'opening':{
   // Slow reveal of the three roofs above the bay.
   sail=3.8*u;side=4.5*step;pan=-4.6*step;rise=.22+3.36*u;tilt=-3.7+2.5*u;fov=52-u*3.5;break
  }
  case 'arc':return arc(21*step,.67*step,.18+.33*u,-1.65*step)
  case 'up':{
   side=-2*step;sail=u;rise=.12+.9*u;pan=5*step;tilt=-6+11.6*u;fov=57;break
  }
  case 'mist':{
   side=1.45*step;rise=.15+.51*u;pan=-3.1*step;tilt=10-17*u;fov=57;break
  }
  case 'bay':{
   side=3.1*step;pan=-8.6*step;rise=.17+1.02*u;sail=u;tilt=-1.6+u;break
  }
  case 'street':return arc(9.5-14*u,-.66+.91*u,.10-.11*u,-2.8+4.6*u)
  case 'sea':{
   side=-4.2*step;sail=u*3;pan=4.4*step;rise=.12+1.07*u;tilt=-4.7+1.0*u;fov=53;break
  }
  case 'trees':{
   side=-2.9*step;rise=.34+.87*u;pan=4.5*step;tilt=-6+15*u;fov=58;break
  }
  case 'road':{
   side=-1.73*step;rise=.15+.18*u;pan=8.5*step;tilt=-5+4*u;sail=.81*u;break
  }
  case 'face':{
   const p=er.i.p,dir=p.yaw+PI+rad*blend(-22.6,8,u)
   const scale=rScale()
   const boom=blend(1.426,1.118,u),height=blend(1.42,1.672,u)*scale
   return {pose:{x:p.x-sin(dir)*boom+cos(dir)*.168,z:p.z+cos(dir)*boom+sin(dir)*.168,y:p.y+height,
    yaw:dir,pitch:Math.atan2(1.514*scale-height,boom),roll:-.006,fov:30}}
  }
  case 'bike':{
   const p=er.i.p,dir=p.yaw+PI+rad*blend(-23,-77,u)
   const boom=blend(3.889,3.482,u),height=blend(.529,1.123,u)
   return {pose:{x:p.x-sin(dir)*boom,z:p.z+cos(dir)*boom,y:p.y+height,
    yaw:dir,pitch:Math.atan2(.858-height,boom),roll:.021,fov:35.84}}
  }
  case 'speed':{
   const p=er.i.p,dir=p.yaw+PI+rad*blend(29,58,u)
   const boom=blend(5.84,6.24,u),height=blend(.46,.92,u)
   return {pose:{x:p.x-sin(dir)*boom,z:p.z+cos(dir)*boom,y:p.y+height,
    yaw:dir,pitch:Math.atan2(.62-height,boom),roll:-.015,fov:35.8}}
  }
  case 'drive':return {steady:true}
  case 'end':return arc(5.7-10.5*u,-.40+.5*u,.11-.07*u,.67-.57*u)
 }
 return {pose:{...c,x:c.x+cos(a)*side+sin(a)*sail,y:c.y+rise,z:c.z+sin(a)*side-cos(a)*sail,
  yaw:c.yaw+pan*rad,pitch:c.pitch+tilt*rad,roll,fov},hide}
}
function title(k,idx){
 const g=ctx
 const [id,hour,wx,n,zh,en,kind]=cut
 const t=k/(n-1),end=kind==='end'
 const ramp=ease(k/18)
 const print=(s,x,y,font,color=IVORY,align='left',letter=0)=>{
  g.fillStyle=color;g.font=font;g.textAlign=align;g.letterSpacing=letter+'px'
  g.fillText(s,x,y);g.letterSpacing='0px'
 }
 const tone=(x1,y1,x2,y2,stops)=>{
  const f=g.createLinearGradient(x1,y1,x2,y2)
  for(const [i,c] of stops)f.addColorStop(i,c)
  g.fillStyle=f;g.fillRect(0,0,1920,1080)
 }
 g.save()
 if(end){
  tone(0,0,1200,0,[[0,'#030c1ade'],[.48,'#02101c8d'],[1,'#02071100']])
  g.globalAlpha=.4+.6*ramp
  g.drawImage(image,127-13*ramp,308,554,554*212/332)
  print('SINGAPORE    /    IN-ENGINE',122,743,'600 21px Space',GOLD,'left',3.4)
  print('susanjay2004.github.io/equator-run/',121,804,'600 25px Space',IVORY,'left',.38)
  print('Map © OpenStreetMap contributors  /  openstreetmap.org/copyright',121,945,'600 18px Space','#dae8ee')
  print('Land cover © ESA WorldCover 2021  ·  Full credits in THIRD_PARTY_NOTICES.md',121,976,'600 18px Space','#dae8ee')
 }else{
  tone(0,690,0,1080,[[0,'#04112100'],[1,'#0007149e']])
  g.globalAlpha=(.28+.72*ramp)*ease((n-k)/14)
  g.translate(0,10*(1-ramp))
  g.shadowColor='#020711cc';g.shadowBlur=7;g.shadowOffsetY=2
  const stamp=String(Math.floor(hour)).padStart(2,'0')+':'+String(Math.floor(hour*60)%60).padStart(2,'0')
  print(stamp,88,905,'800 48px Display',GOLD,'left',1.5)
  print(zh,213,904,'bold 36px "Microsoft YaHei",sans-serif',IVORY,'left',2)
  print(en,91,956,'600 25px Space',IVORY,'left',3.7)
  print('SINGAPORE',1824,914,'600 22px Space',IVORY,'right',4)
  print('2 0 7 0',1824,955,'800 30px Display',GOLD,'right',2.7)
 }
 g.restore()
 const op=idx===0?1-ease(k/31):end?ease((k-n+31)/30):0
 if(op>0){g.fillStyle='rgba(2,7,13,'+op+')';g.fillRect(0,0,1920,1080)}
}
function roomShot(t,dt){
 const {plan,patrons}=inside.view,clock=er.i.clock
 const u=.61*t+ease(t)*.39
 let x,y,z,gx,gy,gz,fov
 if(cut[6]==='cafe'){
  const [a,b]=patrons.map(p=>p.seat)
  const mx=(a.x+b.x)*.5,mz=(a.z+b.z)*.5
  x=mx+plan.side*(.54-1.013*u)
  y=1.41-.167*u
  z=mz+2.258-.51*u
  gx=mx;gy=1.046;gz=mz-.18;fov=49.4-1.77*u
 }else{
  const sofa=plan.parts.find(k=>k.id==='sofa')
  x=(1.7-1.86*u)*plan.side;y=1.617-.255*u;z=-1.22-.524*u
  gx=sofa.x+plan.side*(1.15+.59*u);gy=1.106;gz=sofa.z-.858;fov=63.2
 }
 const yaw=Math.atan2(gx-x,z-gz),pitch=Math.atan2(gy-y,Math.hypot(x-gx,z-gz))
 inside.view.draw(dt,{x,y,z,yaw,pitch,fov},{x,z,yaw,visible:false,pose:{clock,speed:0,phase:0}},false)
}
function advanceTo(k){
 const i=er.i,n=cut[3],kind=cut[6],dt=1/fps
 const move=kind==='drive'||kind==='speed'||kind==='bike'
 for(;frame<=k;frame++){
  const gas=kind==='speed'?.47:kind==='bike'?.494:move?(.69-.11*ease(frame/n)):0
  i.advance(move?{...i.input,gas}:i.input,dt,move,false)
  if(inside)inside.tick(i.input,dt)
  i.sky.step(i.p,dt)
 }
}
// Prints resize the actual scene buffers, including optical post effects.
// Freeze simulation while resolving sub-pixel jitter, exactly as in Photo mode.
async function printShot({width,height,name,t,adjust={}}){
 const {i,r}=er,{d}=r,kind=cut[6]
 let k=Math.round(t*(cut[3]-1))
 advanceTo(k)
 const shot=camera(t),q=shot.pose,player=i.p
 // Wait out a blink in the simulation. Keep the lens fixed and do not
 // change the face rig or its timing in either gameplay or motion shots.
 const lids=()=>kind==='face'?r.v.cast.actor().face.skin.expression.x:null
 if(kind==='face'){
  for(let attempt=0;attempt<4;attempt++){
   r.v.render(0,{...shot,freeze:true})
   if(lids()<.02)break
   k+=Math.ceil(.239*fps)
   advanceTo(k)
  }
 }
 if(q){
  const a=q.yaw
  if(width<height){
   const role=kind==='face',bike=kind==='bike',car=kind==='speed'
   if(role||bike||car){
    const dist=role?1.67:bike?4.71:6.78
    const up=role?1.43*rScale():bike?.86:.689
    const aim=role?1.301*rScale():bike?1.285:1.04
    q.x=player.x-sin(a)*dist;q.y=player.y+up;q.z=player.z+cos(a)*dist
    q.pitch=Math.atan2(aim-up,dist);q.fov=role?48:bike?59:65
    q.roll=0
   }
  }
  const {sail=0,side=0,rise=0,tilt=0,pan=0,fov=0,roll=0}=adjust
  q.x+=cos(a)*side+sin(a)*sail;q.z+=sin(a)*side-cos(a)*sail;q.y+=rise
  q.pitch+=tilt*rad;q.yaw+=pan*rad;q.fov+=fov;q.roll+=roll*rad
 }
 if(adjust.hide)shot.hide='remove'
 d.resize(3,1,width,height,true)
 d.temporal=true
 d.invalidate()
 for(let j=0;j<14;j++){
  if(j%3===2)await new Promise(done=>requestAnimationFrame(done))
  if(inside)roomShot(t,0)
  else r.v.render(0,{...shot,freeze:true})
 }
 const c=d.canvas
 if(c.width!==width||c.height!==height||d.stats.width!==width||d.stats.height!==height)throw Error('Print dimensions changed')
 const blob=await new Promise(done=>c.toBlob(done,'image/png'))
 if(!blob||d.r.getContext().isContextLost())throw Error('No output')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),15000)
 r.v.resize(3,1);d.invalidate()
 return {length:blob.size,pose:q,frame:k,triangles:d.stats.tris,eyelids:lids()}
}
async function expose({idx,start,stop,stride=1}){
 const {i,r}=er,[id,,,n]=cut
 const dt=1/fps
 let thumbnail=null,thumbnailFrame=-1
 for(let k=start;k<stop;k+=stride){
  advanceTo(k)
  if(inside)roomShot(k/(n-1),dt)
  else r.v.render(dt,camera(k/(n-1)))
  ctx.drawImage(r.d.canvas,0,0,1920,1080)
  title(k,idx)
  if(!actual||draft||k===32||k===Math.floor(n*.5)||k===n-32){
   thumbnailFrame=k
   thumbnail=sheet.toDataURL('image/jpeg',.938).split(',')[1]
  }
  await codec.add(actual/fps,dt)
  actual++
 }
 if(er.crashed||r.d.canvas.getContext('webgl2').isContextLost())throw Error('Context lost '+id)
 return {thumbnail,thumbnailFrame,actual,stats:r.d.stats,motion:Math.hypot(i.p.x-shape.x,i.p.z-shape.z)}
}
async function develop(){
 codec.close()
 await file.finalize()
 const bytes=target.buffer
 const blob=new Blob([bytes],{type:'video/mp4'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download='Equator-Run-2070.mp4'
 document.body.append(a);a.click();a.remove()
 window.inspectionReel=URL.createObjectURL(blob);setTimeout(()=>URL.revokeObjectURL(a.href),60000)
 return {frames:actual,length:blob.size,duration:actual/fps}
}
window.expedition={setup,block,expose,develop,printShot,get points(){return points}}
