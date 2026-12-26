import {Monsoon} from '../../src/sg/monsoon'
import {Footing} from '../../src/sg/footing'
import {Pedestrians} from '../../src/sg/pedestrians'
import {Pavement} from '../../src/sg/pavement'
import {Crowd} from '../../src/sg/crowd'
import type {Walker} from '../../src/sg/parade'
import {Traffic,TrafficPose,footprint} from '../../src/sg/traffic'
import {FleetView} from '../../src/sg/fleet'
import {Network} from '../../src/sg/network'
import {GroundContacts} from '../../src/sg/contacts'
import {SuperSport} from '../../src/sg/superSport'
import {Performer} from '../../src/sg/performer'
import {portraits} from '../../src/sg/facialMesh'
import {Portrait} from '../../src/sg/portrait'
import {actorLayers,castStyles} from '../../src/sg/costume'
import {Batch} from '../../src/geometry'
import * as T from 'three'
import {Optics} from '../../src/sg/optics'
import {Atmosphere} from '../../src/sg/climate'
import {islandData,paintSet} from '../../src/sg/media'
import {Terrain} from '../../src/sg/ground'
import {Fabric} from '../../src/sg/fabric'
import {buildings,reliefModel} from '../../src/sg/buildings'
import {Streams} from '../../src/sg/stream'
import {avenues} from '../../src/sg/avenues'
import {Roadbed} from '../../src/sg/roadbed'
import {flora,plantMaterials} from '../../src/sg/trees'
import {Lettering} from '../../src/sg/wordmarks'
import {StreetLights} from '../../src/sg/lights'
import {fixtures} from '../../src/sg/fixtures'
import {shopping} from '../../src/sg/promenade'
import {skywalks} from '../../src/sg/walkways'
import {LinkTraffic} from '../../src/sg/linkTraffic'
import {Flyers} from '../../src/sg/flight'
import {Monuments} from '../../src/sg/atelier'
import {signatureSites} from '../../src/sg/landmarks'
const next=()=>new Promise<number>(r=>requestAnimationFrame(r))
async function main(){
 const [a,maps]=await Promise.all([islandData(),paintSet()])
 const d=new Optics(document.querySelector('canvas')!,maps)
 const gl=d.r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 console.log('Adapter',ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),'atlas & materials',performance.now())
 const pavement=d.pavement=new Pavement()
 const lighting=new StreetLights(d)
 const roadbed=new Roadbed(a)
 const foot=new Footing(roadbed,pavement)
 const walkers=new Pedestrians(foot)
 let publicStreet=false
 const t=new Terrain(d,a,{x:264,z:-85})
 const f=new Fabric(d)
 const words=new Lettering(a,f)
 const stream=new Streams(d)
 buildings(stream,f,a,words)
 console.log('Intersections',roadbed.degrees.size,'Overpasses',roadbed.raise.size)
 avenues(stream,f,roadbed)
 const greens=plantMaterials(f)
 const forest=flora(stream,roadbed,f,greens)
 fixtures(stream,roadbed,f,words,lighting,greens)
 shopping(stream,a,f,words,lighting,greens)
 const links=skywalks(stream,a,roadbed,f,words,greens),houses=new LinkTraffic(links)
 console.log('Walkways',links.length)
 const landmarks=new Monuments(roadbed,f,words,lighting,greens)
 signatureSites(landmarks)
 const planes=new Flyers(a,f,words)
 const weather=new Atmosphere()
 const precip=new Monsoon(d)
 let prior=-100
 let p={x:0,z:0,y:0,yaw:0,headlamps:0}
 let mirrorY=0
 const fleet=new FleetView(d,words)
 let prevTime=0
 let live=false,traffic:Traffic|undefined
 const stills:TrafficPose[]=[]
 const update=()=>{
  t.update(p);stream.update(p,3.2)
  landmarks.update(p)
  forest.update(p)
  planes.update(p)
  if(traffic||people.length){
   const dt=Math.min(.05,Math.max(0,d.time-prevTime))
   prevTime=d.time
   spots.reset();lighting.moving.length=0
   fleet.begin()
   const samples=[...stills]
   if(live&&traffic){
    traffic.update(dt,d.time,p,publicStreet?walkers.obstacles:[],d.quality)
    samples.push(...traffic.cars)
   }
   for(const c of samples){
    c.lights=weather.sun.alt<9||weather.rain>.2?1:.063
    fleet.add(c,p,spots,lighting)
   }
   if(performer)performer.contact(spots,performer.group.position.y)
   if(publicStreet)walkers.update(dt,d.time,p,samples,d.quality,weather.rain)
   if(publicStreet)houses.update(d.camera.position,d.time)
   crowd.show(publicStreet?[...walkers.people,...houses.people]:people,spots,d.time)
   fleet.finish();spots.finish()
  }
  lighting.update(p)
  const weatherStep=Math.min(.05,Math.max(0,d.time-prior))
  const rainfall=precip.step(weather,traffic?.cars||[],weatherStep,!!d.rearView,!!d.rearView&&!!car)
  car?.sweep(d.time,rainfall)
  prior=d.time
  d.render(p,weather,mirrorY)
 }
 const spots=new GroundContacts(d,853)
 const facePool=await portraits()
 const people:Walker[]=[]
 const crowd=new Crowd(d,facePool)
 let car:SuperSport|undefined
 let performer:Performer|undefined
 let bust:Portrait|undefined,neck:T.Mesh|undefined
 let Actor=Performer,Sports=SuperSport,Head=Portrait
 const recast=(actor:typeof Performer,sports:typeof SuperSport,head:typeof Portrait)=>{
  performer?.dispose();performer=undefined
  car?.dispose();car=undefined
  Actor=actor;Sports=sports;Head=head
 }
 const tryPortrait=(id:number,turn:number,dist:number,eye:number,blink:number,clock=1.16)=>{
  bust?.dispose()
  if(neck){neck.removeFromParent();neck.geometry.dispose()}
  spots.reset()
  people.length=0
  crowd.show(people,spots,d.time)
  d.focus={focal:0,aperture:0}
  publicStreet=id>=200
  if(publicStreet)walkers.clear()
  if(id>=160&&id<200){
   const nc=id<176?1:id===180?5:id===181?16:150
   for(let i=0;i<nc;i++){
    const row=Math.floor(i/(nc>16?9:5))
    const w=nc===1?0:nc===5?i-2:nc===16?(i%5-2)*1.136+row*.213:(i%9-4)*1.52+row*.094
    const l=dist+row*2.07
    const x=p.x+l*Math.sin(p.yaw)+w*Math.cos(p.yaw),z=p.z-l*Math.cos(p.yaw)+w*Math.sin(p.yaw)
    const seed=1234+i*3821+id
    const yaw=p.yaw-Math.PI-turn*Math.PI/180+Math.sin(i*.62)*.472
    people.push({x,z,y:roadbed.floor(x,z,p.y),yaw,phase:blink+i*1.082,seed,speed:Math.max(0,eye),style:nc===1?id-160:(i+3)%16,look:.178*Math.sin(i),umbrella:nc>1?i%8===2:eye===-2,phone:nc>1?i%5===1:eye===-1})
   }
   id=-1
  }
  if(id>=120){
   if(!traffic)traffic=new Traffic(new Network(roadbed))
   traffic.clear()
   stills.length=0
   live=id<130||id>=150
   d.time=live?Math.max(0,blink):3.415
   prevTime=d.time
   if(live){
    traffic.update(.016,d.time,p,[],d.quality)
    for(let k=0;k<32;k++)traffic.update(.037,d.time,p,[],d.quality)
    console.log('Vehicles',traffic.cars.length,traffic.cars.filter(o=>Math.hypot(o.x-p.x,o.z-p.z)<47).length)
   }
   if(id>=130&&id<150){
    const m=id-130,x=p.x+dist*Math.sin(p.yaw),z=p.z-dist*Math.cos(p.yaw)
    const [half,width]=footprint(m)
    stills.push({x,z,y:roadbed.floor(x,z,p.y),yaw:p.yaw-Math.PI-turn*Math.PI/180,model:m,color:eye,id:0,wheel:.71,steering:.026,pitch:0,roll:0,speed:0,brake:.7,indicate:0,lights:0,siren:false,half,width})
   }
   id=id>=150&&id<200||id>=210?20+id%10:-1
  }else{
   if(traffic){fleet.begin();fleet.finish()}
   traffic=undefined
  }
  if(id<0){performer?.dispose();performer=undefined;car?.dispose();car=undefined;lighting.moving.length=0;spots.finish();return}
  lighting.moving.length=0
  if(id<60&&car){car.dispose();car=undefined}
  if(id>=60){
   d.time=clock
   const model=id%10
   const start=performance.now()
   if(car?.id!==model){
    car?.dispose()
    car=new Sports(d,words,model,eye,blink)
    d.scene.add(car.group)
   }
   const x=p.x+dist*Math.sin(p.yaw),z=p.z-dist*Math.cos(p.yaw),h=roadbed.floor(x,z,p.y)
   car.group.position.set(x,h+.002,z)
   car.group.rotation.y=-p.yaw+Math.PI+turn*Math.PI/180
   car.paint(eye,blink)
   car.pose({steering:id>=110?-1:id>=100?1:id>=70&&id<80?.831:0,speed:id>=90?28.91:0,brake:id>=70&&id<80?1:0,wheel:1.48,lights:.13,spoiler:id>=70&&id<80?1:0})
   if(id>=80){
    if(!performer)performer=new Actor(0,f,words,facePool,false)
    car.seat(performer,d.time,id>=110?-1:id>=100?1:0,id>=90)
    if(id>=90)car.cockpit(d.camera,(turn-180)*.01745329)
   }else if(performer){car.leave(performer);performer.dispose();performer=undefined}
   car.floor(spots,lighting);spots.finish()
   console.log('Car',Math.round(performance.now()-start),car.shell.geometry.index!.count/3,h)
   d.focus={focal:dist-.91,aperture:id<90?.146:0}
   return
  }
  if(id>=20){
   const start=performance.now()
   const char=(id-20)%4
   if(performer?.id!==char){
    performer?.dispose()
    performer=new Actor(char,f,words,facePool,id<40)
    d.scene.add(performer.group)
   }
   const x=p.x+dist*Math.sin(p.yaw),z=p.z-dist*Math.cos(p.yaw),h=roadbed.floor(x,z,p.y)
   performer.group.position.set(x,(publicStreet?foot.at(x,z,h):h)+.001,z)
   performer.group.rotation.y=-p.yaw+Math.PI+turn*Math.PI/180
   performer.pose({street:true,clock,phase:blink,speed:Math.max(0,eye),seated:eye===-1?1:0,crouch:eye===-2?1:0,air:eye===-3?1:0})
   performer.contact(spots,h);spots.finish()
   console.log('Model',performance.now()-start,performer.body.geometry.index!.count/3,h)
   d.focus={focal:dist-.083,aperture:.258}
   return
  }
  const st=castStyles[id],o=d.camera
  const pose=new T.Group()
  bust=new Head(id,f,facePool)
  if(blink)bust.skin.expression.x=blink
  const shell=new Batch()
  shell.cyl(0,-.031,.011,.047,.089,st.skin,31,24,.045)
  shell.cyl(0,-.076,.014,.102,.112,st.coat,32,26,.088)
  shell.oval(0,-.167,.018,.254,.107,.13,st.base,32,31,16)
  shell.cyl(0,-.0246,.014,.089,.004,st.accent,33,26)
  neck=shell.mesh(f.standard);actorLayers(neck);d.scene.add(neck,bust.group)
  const vec=o.getWorldDirection(new T.Vector3()).multiplyScalar(dist).add(o.position)
  vec.y-=eye
  neck.position.copy(vec);bust.group.position.copy(vec)
  const ang=-p.yaw+Math.PI+turn*Math.PI/180
  bust.group.rotation.y=ang;neck.rotation.y=ang
  d.focus={focal:dist-.08,aperture:.62}
 }
 const view=async(x=261,z=-88,h=1.62,yaw=112,elev=5,hour=18.63,kind='after',quality=2,fov=63,mirror=0,profile=-1,turn=0,dist=.75,eye=.103,blink=0,stamp=0,clock=1.16,onDay=24,flash=0,bearing=0)=>{
  const y=a.height.y(x,z)
  p={x,z,y,yaw:yaw*Math.PI/180,headlamps:0}
  if(quality!==d.quality)d.resize(quality)
  mirrorY=y+mirror
  d.camera.position.set(p.x,p.y+h,p.z)
  d.camera.rotation.set(elev*Math.PI/180,-p.yaw,0,'YXZ')
  d.camera.fov=fov;d.camera.updateProjectionMatrix()
  weather.setTime('hold',hour);weather.weather=kind as any
  weather.step(p,.016,Date.UTC(2026,11,onDay,4),true)
  weather.flash=flash;weather.bolt=bearing*Math.PI/180
  d.invalidate()
  const start=performance.now()
  landmarks.hour=weather.hour;landmarks.rain=weather.rain
  landmarks.update(p)
  stream.update(p,Infinity,true)
  tryPortrait(profile,turn,dist,eye,blink,clock)
  const ms=Math.round(performance.now()-start)
  if(publicStreet&&traffic){
   const now=performance.now()
   walkers.update(.018,d.time,p,traffic.cars,d.quality,weather.rain)
   const fill=performance.now()-now
   const n=41
   for(let j=0;j<n;j++)walkers.update(.034,d.time,p,traffic.cars,d.quality,weather.rain)
   const list=walkers.people
   console.log('People',list.length, '<33m',list.filter(x=>Math.hypot(x.x-p.x,x.z-p.z)<33).length,'walking',list.filter(x=>x.speed>.12).length,'spawn ms',Math.round(fill),'step ms',Math.round((performance.now()-now-fill)*100/n)*.01)
  }
  const probeTime=performance.now()
  let contacts=0
  for(let i=0;i<300;i++){
   const x=p.x+Math.sin(i*.73)*5.59,z=p.z+Math.cos(i*.21)*5.31
   const y=pavement.surface(x,z,p.y)
   if(pavement.bump(x,Number.isFinite(y)?y:p.y,z,.278).push>.001)contacts++
   if(i%10===0)pavement.trace({x:p.x,y:p.y+1.82,z:p.z},{x,y:p.y+2.24,z})
  }
  console.log('Stream '+ms+' ms',d.scene.children.length,'Ground',pavement.surface(p.x,p.z,p.y),'vs',roadbed.floor(p.x,p.z,p.y),'Touches',contacts,'probe ms',Math.round((performance.now()-probeTime)*100)*.01)
  for(let i=0;i<(quality>1?10:4);i++){update();await next()}
  return JSON.stringify(d.stats)+' '+Math.round(weather.sun.alt)+'°'
 }
 const bench=async(n=120,continuous=false)=>{
  const values:number[]=[]
  let tris=0,calls=0,wall=0
  const initial=d.camera.rotation.y
  let last=await next()
  for(let i=0;i<n;i++){
   if(continuous)Object.assign(d,{mirrorFrame:-101})
   const start=performance.now()
   d.time+=.016;d.camera.rotation.y+=.00042;update()
   wall+=performance.now()-start;tris+=d.stats.tris;calls+=d.stats.calls
   const now=await next();values.push(now-last);last=now
  }
  d.camera.rotation.y=initial
  const sum=values.reduce((x,y)=>x+y)
  values.sort((x,y)=>x-y)
  return JSON.stringify({fps:n*1000/sum,cpu:Math.round(100*wall/n)/100,avgTris:Math.round(tris/n),avgCalls:Math.round(calls/n),p50:values[n>>1],p95:values[Math.floor(n*.95)],stats:d.stats})
 }
 // A local art bench can refresh just the curtain-wall programme and
 // city shell factories between shots without reloading the map.
 const lab={T,d,a,f,recast,stills,update,paint:()=>d.render(p,weather,mirrorY),stream,reliefModel,lighting,words,roadbed,greens,landmarks,houses}
 Object.assign(window,{view,bench,lab})
}
main().catch(e=>{console.error(e);(window as any).error=String(e)})
