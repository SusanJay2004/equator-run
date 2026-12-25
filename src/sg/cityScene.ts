import {SuperSport} from './superSport'
import {ExpressFleet} from './expressFleet'
import {Habitats} from './habitats'
import {poolLevel} from './venues/basin'
import {P,dist2} from '../math'
import {Island} from './island'
import {within} from './access'
import {Cast} from './cast'
import {jetties} from './docks'
import {Downwash} from './downwash'
import {Wake} from './wake'
import {Monsoon} from './monsoon'
import {waitingLine} from './boarding'
import type {Walker} from './parade'
import {Crowd} from './crowd'
import {TrafficPose} from './traffic'
import {FleetView} from './fleet'
import {GroundContacts} from './contacts'
import {Faces} from './facialMesh'
import {Optics,ViewState,Fidelity} from './optics'
import {Terrain,seaLevel} from './ground'
import {Fabric} from './fabric'
import {buildings,reliefModel} from './buildings'
import {districtFiles} from './media'
import {background} from './tileQueue'
import {Streams,handOver} from './stream'
import {avenues} from './avenues'
import {flora,plantMaterials} from './trees'
import {Lettering} from './wordmarks'
import {StreetLights} from './lights'
import {fixtures} from './fixtures'
import {shopping} from './promenade'
import {skywalks} from './walkways'
import {LinkTraffic} from './linkTraffic'
import {Flyers} from './flight'
import {Monuments} from './atelier'
import {deckVisit} from './baySpace'
import {signatureSites} from './landmarks'
import {sprayPaint} from './prism'
import {Motorways} from './motorway'
import {Exposure,applyFrame} from './follow'

export interface ViewOptions{
 stage?:{moving?:{yaw:number;mirror:number;drive?:boolean};focus:import('three').Vector3;frame:import('three').Matrix4;act?:(body:import('./performer').Performer)=>void}
 routine?:number;act?:(body:import('./performer').Performer)=>void
 mirror?:number;sectionY?:number;pose?:Exposure;rear?:boolean;hide?:boolean|'remove';steady?:boolean;freeze?:boolean;distance?:number
}
export class CityScene{
 readonly terrain:Terrain
 readonly f:Fabric
 readonly words:Lettering
 readonly stream:Streams
 readonly lights:StreetLights
 readonly landmarks:Monuments
 readonly flights:Flyers
 readonly express:ExpressFleet
 readonly habitats:Habitats
 readonly highway:Motorways
 readonly monsoon:Monsoon
 readonly wake:Wake
 readonly wash:Downwash
 readonly cars:FleetView
 readonly pedestrian:Crowd
 readonly cast:Cast
 readonly spots:GroundContacts
 readonly forest:ReturnType<typeof flora>
 private queue:Walker[]=[]
 private bridges:LinkTraffic
 readonly guests:TrafficPose[]=[]
 convoy?:import('./convoy').Convoy
 private cursor=-1
 private readonly green
 private readonly asphalt
 private readonly cameraPoint:ViewState={x:0,y:0,z:0,yaw:0}
 private prepared={x:Infinity,z:Infinity}
 private level:Fidelity=2
 private cold=true
 private stageRevision=0
 props?:import('./life/props').Props
 extra?:(dt:number,gameTime:number)=>void
 constructor(readonly d:Optics,readonly sim:Island,faces:Faces){
  d.pavement=sim.mesh
  const a=sim.atlas,w=this.lights=new StreetLights(d),r=sim.r
  this.terrain=new Terrain(d,a,sim.p)
  const f=this.f=new Fabric(d)
  const words=this.words=new Lettering(a,f)
  const stream=this.stream=new Streams(d)
  buildings(stream,f,a,words)
  const asphalt=this.asphalt=avenues(stream,f,r)
  jetties(stream,f,a)
  const green=this.green=plantMaterials(f)
  this.forest=flora(stream,r,f,green)
  fixtures(stream,r,f,words,w,green)
  shopping(stream,a,f,words,w,green)
  const bridges=Array.from(reliefModel)
  this.bridges=new LinkTraffic(skywalks(stream,a,r,f,words,green))
  this.landmarks=new Monuments(r,f,words,w,green)
  signatureSites(this.landmarks)
  const files=districtFiles.get(a)
  if(files){
   stream.background=background({files,bridges,custom:Array.from(reliefModel),plates:words.map,streets:words.streets},[f.standard,f.walls,green,asphalt,f.laminate],w)
   this.landmarks.background=stream.background
   stream.reserve=(p,queue)=>this.landmarks.reserve(p,queue)
   districtFiles.delete(a)
  }
  this.landmarks.hosts.add(this.queue)
  this.landmarks.hosts.add(this.bridges.people)
  this.express=new ExpressFleet(d,f,words)
  this.landmarks.hosts.add(this.express.passengers)
  this.flights=new Flyers(a,f,words)
  this.habitats=new Habitats(d,f.standard,sim)
  this.highway=new Motorways(d,sim.n)
  this.monsoon=new Monsoon(d)
  this.wake=new Wake(d)
  this.wash=new Downwash(d)
  this.cars=new FleetView(d,words)
  this.spots=new GroundContacts(d,967)
  this.pedestrian=new Crowd(d,faces)
  this.cast=new Cast(sim,d,f,words,faces)
  sim.quality=d.quality
  sim.stage=p=>this.prepare(p)
 }
 private residency(p:P,budget:number,force=false){
  const extend=this.level===0&&this.d.quality>0
  if(this.level!==this.d.quality){
   this.level=this.d.quality
   this.sim.quality=this.level
   // Distance bands and tree detail are updated below. Keep common
   // meshes, physics and interactive interiors alive across changes.
  }
  this.terrain.update(p)
  this.landmarks.hour=this.sim.sky.hour
  this.landmarks.rain=this.sim.sky.rain
  this.landmarks.update(p,Number.isFinite(budget)&&!this.d.printing,extend)
  this.stream.update(p,this.d.printing?Infinity:budget,force)
  this.forest.update(p)
  this.prepared={x:p.x,z:p.z}
 }
 // Transitional state is covered by the loading card. Collision admission
 // still occurs in Island.visit, after the final local layer is resident.
 async arrive(p:P,note:(fraction:number,count:number,total:number)=>void){
  if(!within(p)||!this.cold&&this.level===this.d.quality&&dist2(p,this.prepared)<154**2)return
  this.sim.quality=this.level=this.d.quality
  await this.stream.buildAround(p,(k,n)=>note(.77*k/Math.max(1,n),k,n))
  this.terrain.update(p)
  this.landmarks.hour=this.sim.sky.hour
  this.landmarks.rain=this.sim.sky.rain
  let next=0
  const total=this.landmarks.acts.length
  while(next<total){
   next=this.landmarks.update(p,false,false,next,36)
   if(next<total){
    note(.77+.19*next/total,next,0)
    await handOver()
   }
  }
  this.forest.update(p)
  this.d.pavement?.update(p)
  this.prepared={x:p.x,z:p.z}
  this.cold=false
  this.d.invalidate()
  this.stageRevision++
  note(1,0,0)
 }
 prepare(p:P=this.sim.p){
  if(!this.cold&&this.level===this.d.quality&&dist2(p,this.prepared)<14**2&&!this.stream.pending)return
  this.residency(p,Infinity,this.cold)
  this.cold=false
  this.d.invalidate()
  this.stageRevision++
 }
 resize(q:Fidelity=this.d.quality,scale=this.d.scale){
  this.d.resize(q,scale)
  this.sim.quality=q
 }
 link(){
  this.cars.prepare()
  this.d.submit([this.f.standard,this.f.walls,this.green,this.asphalt])
 }
 async warm(){
  this.assemble(1/60,{})
  this.cars.prepare()
  await Promise.all([this.d.compile([sprayPaint(this.d)]),this.cars.prime(),this.pedestrian.prime()])
 }
 render(dt:number,options:ViewOptions={}){
  const mirror=this.assemble(dt,options)
  this.d.render(this.cameraPoint,this.sim.sky,options.mirror??mirror,options.stage?.frame,options.sectionY)
 }
 private assemble(dt:number,options:ViewOptions){
  const {d,sim,spots,lights,cars,cast}=this
  const {p,sky,follow}=sim
  d.time=sim.clock
  const fresh=this.cursor!==sim.revision
  const step=options.freeze?0:Math.min(.1,dt)
  if(fresh){
   this.prepare(p)
   sim.populate()
   this.cursor=sim.revision
   d.invalidate()
  }
  // A closed film route moves a separate camera through the island.
  // The driver's save, parked vehicle and exit remain at the cinema.
  const take=options.stage?.moving
  const point=take?options.stage!.focus:p
  const jumped=dist2(this.prepared,point)>84**2
  if(jumped)d.invalidate()
  this.residency(point,fresh||jumped?Infinity:3.26)
  this.flights.update(point,this.landmarks.clearSky)
  this.extra?.(step,sim.clock)
  spots.reset()
  lights.moving.length=0
  cars.begin()
  if(this.landmarks.routine&&(p.mode!=='foot'||!deckVisit(p)||p.stride>.174||p.air))this.landmarks.routine=0
  cast.routine=options.routine??this.landmarks.routine
  // A photo without the subject also omits its contact shadows and headlights.
  // Ordinary camera occlusion only hides the mesh, preserving the light on the road.
  cast.show(sim.clock,step,spots,lights,false,options.hide==='remove')
  if(options.pose){
   cast.driver?.inside(false)
   cast.actor().face.group.visible=true
   applyFrame(d.camera,options.pose)
  }else follow.frame(d.camera,p,step,options.rear,cast.driver,options.steady?0:1)
  const foot=p.mode==='foot',large=p.large||p.mode==='boat'||p.mode==='heli'
  d.u.focusAt.value.set(p.x,p.y+(foot?1.062:large?2.01:1.149),p.z,
   options.pose||follow.inside||follow.hide?0:foot?.82:large?5.351:3.124)
  const wet=p.mode==='boat'||p.swim>.1
  const mirrorY=poolLevel(p.x,p.y,p.z)??(wet||p.mode==='heli'?seaLevel:p.y+Math.max(-1.217,p.heave))
  const water=options.mirror??options.stage?.moving?.mirror??mirrorY
  d.visibility.prepare(d.camera,d.quality>0&&d.camera.position.y-water<193?water:-Infinity)
  cast.present(spots,lights,cars,!!options.hide||!options.pose&&follow.hide)
  options.stage?.act?.(cast.actor())
  options.act?.(cast.actor())
  const daylight=sky.sun.alt>=9&&sky.rain<=.2
  this.express.update(sim.clock)
  this.highway.update(p,sim.clock,sim.trafficScale)
  const samples=sim.traffic.cars
  for(const c of samples){
   if(take?.drive)continue
   c.lights=daylight&&c.y>sim.atlas.height.y(c.x,c.z)-2.47?.062:1
   cars.add(c,p,spots,lights)
  }
  for(const c of this.guests)cars.add(c,p,spots,lights)
  this.convoy?.draw(step)
  this.landmarks.exhibits?.draw(this)
  this.props?.update()
  this.habitats.show()
  waitingLine(this.queue,d.camera.position,sim)
  this.bridges.update(d.camera.position,sim.clock)
  this.pedestrian.show(this.landmarks.residents(d.camera.position,sim.crowd.people),spots,sim.clock)
  cars.finish();spots.finish()
  lights.update(point,fresh||jumped)
  const camera=this.cameraPoint
  camera.x=p.x;camera.z=p.z;camera.y=p.y;camera.yaw=p.yaw
  camera.altitude=p.mode==='heli'?Math.max(0,p.y-sim.atlas.height.y(p.x,p.z)):0
  camera.headlamps=p.mode==='car'?(daylight&&p.y>sim.atlas.height.y(p.x,p.z)-1.63?.134:1):0
  this.wash.show(p,sim.clock)
  this.wake.step(p,sim.clock,fresh||!!options.hide)
  const sports=cast.driver instanceof SuperSport?cast.driver:undefined
  const rainfall=this.monsoon.step(sky,p.mode==='car'?[p.body(),...samples]:samples,step,!!d.rearView,!!sports&&!!d.rearView)
  sports?.sweep(sim.clock,rainfall)
  if(options.stage){
   const {x,y,z}=options.stage.focus
   camera.x=x;camera.y=y;camera.z=z
   if(take){
    camera.yaw=take.yaw
    camera.headlamps=take.drive?daylight?.127:1:0
    return take.mirror
   }
   return poolLevel(x,y,z)??Number.POSITIVE_INFINITY
  }
  return mirrorY
 }
 dispose(){
  this.sim.stage=undefined
  this.sim.sky.feed.stop()
  this.convoy?.dispose()
  this.cast.dispose()
  this.cars.dispose()
  this.props?.dispose()
  this.pedestrian.dispose()
  this.spots.dispose()
  this.habitats.dispose()
  this.highway.dispose()
  this.monsoon.dispose()
  this.wake.dispose();this.wash.dispose()
  this.landmarks.dispose()
  this.express.dispose()
  this.flights.dispose()
  this.stream.background?.close()
  this.stream.dispose()
  this.forest.dispose()
  this.terrain.dispose()
  this.lights.dispose()
  this.words.dispose()
  this.green.dispose()
  this.f.dispose()
  sprayPaint(this.d).dispose()
  this.d.dispose()
 }
}
