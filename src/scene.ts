import {Display,Lighting,FX,SMALL} from './render'
import {HomeView,closeToBlock} from './homeView'
import {RainBell} from './rainBell'
import {EastBeacon} from './eastBeacon'
import {PinMachine,machineSpot} from './pinMachine'
import {AmberDrive} from './amberDrive'
import {RiverNight,boothLens,boatLens} from './riverNight'
import {FireFront} from './fireFront'
import {FireFX} from './fireFX'
import {SwiftView} from './swiftView'
import {fireLens} from './fireLens'
import {FleetSigns,WatchHouse} from './stationType'
import {station as fireStation} from './firePlot'
import {Fountain} from './fountain'
import {waterClub} from './waterClub'
import {IslandGrove} from './isleGrove'
import {PostRoute,postal} from './postRoute'
import {Skyline} from './skycab'
import {coachCam,clubArrival} from './labView'
import {SpiralView,nearPark} from './parking'
import {Sight} from './sight'
import {RooftopView} from './rooftopView'
import {prepareWorkshop} from './workshop'
import {Actors,ChaseCam} from './actors'
import {palm} from './architecture'
import {Scenery} from './roads'
import {timberSails} from './sails'
import {buildLiner} from './vessel'
import {atrium} from './atrium'
import {Driver,CarPose} from './vehicles'
import {Traffic} from './traffic'
import {World} from './world'
import {People} from './people'
import {Reserve} from './reserve'
import {Effects} from './effects'
import {Game} from './game'
import {CourtFX} from './court'
import {YardFX} from './signal'
import {WakeView} from './wakeView'
import {Maritime} from './marine'
import {FlightTraffic} from './jet'
import {ShowLights} from './performance'
import {Transit} from './transit'
import {LotusGallery} from './gallery'
import {Dockside} from './dockside'
import {Canopy} from './canopy'
import {Aerial} from './aerial'
import {Greenery} from './greenery'
import {sceneryCount} from './cityPlan'
import {BlockLoader} from './blockLoader'
import {SparView} from './sparView'
import {nearShellTable,ShellTable} from './shellTable'
import {PictureView} from './pictureView'
import {PearlTheatre,nearStage} from './pearlView'
import {SwimClub} from './swimClub'
import {RacketHall} from './rallyCourt'
import {CycleStage} from './pelotonView'
import {StuntStage} from './stuntStage'
import {JetStream} from './jetstream'
import {Railway} from './railway'
import {RelayView} from './relayView'
import {Shopfront} from './boutique'
import {ServiceStations} from './workshop'
import {CabView} from './cabView'
import {LightLetters,bayClock} from './lightletters'
import {TideView} from './tideView'
import {SearchView} from './searchView'
import {Playground} from './playgroundView'
import {TeaView} from './teaView'
import {ChaseMarkers} from './chaseMarkers'

export class City{
 cinema?:PictureView
 theatre?:PearlTheatre
 cowries?:ShellTable
 postRoute:PostRoute
 lighthouse:EastBeacon
 fountain:Fountain
 private station?:WatchHouse
 private swift?:SwiftView
 private fireEffects?:FireFX
 private sceneFront?:FireFront
 islandGrove:IslandGrove
 skyline:Skyline
 parking?:SpiralView
 home?:HomeView
 park?:Playground
 tea?:TeaView
 display:Display
 cam:ChaseCam
 scenery:Scenery
 actors:Actors
 people:People
 reserve:Reserve
 sport:CourtFX
 spar:SparView
 yard:YardFX
 river?:RiverNight
 amber?:AmberDrive
 pinMachine?:PinMachine
 wake?:WakeView
 marine:Maritime
 flights:FlightTraffic
 lights:ShowLights
 transit:Transit
 gallery:LotusGallery
 dockside:Dockside
 canopy:Canopy
 aerial:Aerial
 private peloton?:CycleStage
 private exhibition?:StuntStage
 private jetstream:JetStream
 private railway:Railway
 private tailor:Shopfront
 private service:ServiceStations
 private cabs:CabView
 private relay?:RelayView
 private roofs?:RooftopView
 tide?:TideView
 private search?:SearchView
 private beacons?:ChaseMarkers
 private letters?:LightLetters
 effects:Effects
 bell:RainBell
 private vegetation:Greenery
 blocks={workers:0,built:0}
 static async create(canvas:HTMLCanvasElement,world:World,progress:(percent:number,label:string)=>void){
  let installed=0,landmarks=false
  const blocks=(done:number,total:number)=>{
   installed=done
   if(landmarks)progress(42+Math.floor(32*done/total),'铺设街道与店屋　'+done+' / '+total)
  }
  const loader=new BlockLoader(world,blocks)
  const stage=(num:number,label:string)=>{
   progress(num,label)
   return new Promise<void>(ok=>setTimeout(ok,0))
  }
  try{
   if(__DEV__)performance.mark('city.start')
   progress(19,'测绘海岸与车道')
   await loader.started()
   if(__DEV__)performance.mark('city.workers')
   const display=new Display(canvas)
   display.sight=new Sight(world)
   const scenery=new Scenery(display)
   const vegetation=new Greenery(scenery)
   if(__DEV__)performance.mark('city.shaders')
   display.prepare()
   prepareWorkshop(display)
   await stage(23,'搭建跨海大桥与滨海花园')
   atrium(scenery,vegetation)
   timberSails(scenery)
   await stage(32,'安装游轮舷窗与甲板标识')
   buildLiner(scenery,palm)
   await stage(36,'挂起展厅灯光')
   const gallery=new LotusGallery(scenery,vegetation)
   if(__DEV__)performance.mark('city.landmarks')
   await stage(39,'调度车流与航班')
   const city=new City(display,scenery,gallery,vegetation,world)
   display.prepareStreet(city.people.cast.mat)
   if(__DEV__)performance.mark('city.models')
   landmarks=true
   blocks(installed,sceneryCount(world))
   await loader.install(city.scenery,city.vegetation,city.people.cast)
   if(__DEV__)performance.mark('city.blocks')
   city.blocks={workers:loader.workers,built:loader.completedInWorkers}
   return city
  }finally{loader.close()}
 }
 private constructor(display:Display,scenery:Scenery,gallery:LotusGallery,vegetation:Greenery,public world:World){
  this.display=display
  this.scenery=scenery
  this.islandGrove=new IslandGrove(scenery,vegetation)
  this.skyline=new Skyline(display)
  waterClub(scenery)
  this.bell=new RainBell(display)
  this.lighthouse=new EastBeacon(scenery)
  this.fountain=new Fountain(scenery)
  postal(scenery);this.postRoute=new PostRoute(display)
  this.cam=new ChaseCam(this.display,world)
  this.vegetation=vegetation
  this.gallery=gallery
  this.dockside=new Dockside(this.scenery)
  this.actors=new Actors(this.display,world)
  this.people=new People(this.display,world,this.scenery.benches)
  this.reserve=new Reserve(this.display,world)
  this.effects=new Effects(this.display,world)
  this.yard=new YardFX(this.display)
  this.sport=new CourtFX(this.display)
  this.spar=new SparView(this.display,FX,SMALL)
  this.marine=new Maritime(this.display)
  this.flights=new FlightTraffic(this.display)
  this.lights=new ShowLights(this.display)
  this.transit=new Transit(this.display)
  this.canopy=new Canopy(this.display)
  this.aerial=new Aerial(this.display)
  this.jetstream=new JetStream(this.display)
  this.railway=new Railway(this.display)
  this.tailor=new Shopfront(this.scenery)
  this.service=new ServiceStations(this.display,this.scenery)
  this.cabs=new CabView(this.display)
 }
 draw(p:Driver,t:Traffic,parked:CarPose[],light:Lighting,dt:number,snap=false,photo=false,g?:Game,manualLens=false){
  if(g?.pins&&!photo){
   const d=this.display,a=g.pins
   d.cabLive=d.inCar=d.helmet=d.truckCab=false
   this.pinMachine??=new PinMachine(d)
   this.pinMachine.step(d,a,a.clock);this.pinMachine.frame(d,a,g.prefs.shake)
   const far=d.camera.far
   d.camera.far=8.78;d.camera.updateProjectionMatrix()
   d.render(p,{...light,rain:0,wet:0,flash:0},true)
   d.camera.far=far;d.camera.updateProjectionMatrix()
   return
  }
  const run=g?.quarter
  const shift=g?.dispatch
  let grade=0
  if(shift?.driving){
   const x=Math.sin(p.yaw)*3.612,z=-Math.cos(p.yaw)*3.612
   grade=Math.atan((this.world.ground({x:p.x+x,z:p.z+z},p.y)-this.world.ground({x:p.x-x,z:p.z-z},p.y))/7.224)
  }
  const head=!photo&&!g?.cruise&&!g?.mix&&!g?.soar&&!g?.cable&&!g?.home&&!g?.dragon&&!g?.chess&&p.mode==='foot'&&this.cam.walkView===2&&!this.cam.reverse&&!run&&
   !p.rail?.aboard&&!g?.tide?.locksCamera&&!g?.relay&&!g?.duel&&!g?.ride&&!g?.bay&&!g?.concert&&!g?.flight&&!g?.basketball&&!g?.matinee&&!g?.pearl&&!g?.swimRace&&!g?.congkak&&!g?.rally
  const view=this.cam.view
  if(shift)this.cam.view=shift.camera===2?1:0
  let hide=run?run.view===2&&!run.completed:photo||g?.cruise||g?.mix||g?.soar||g?.wake||g?.matinee?false:this.cam.update(p,dt,light.time,snap,head,g?.prefs.shake,g?.roofs,g?.prefs.assist)
  this.cam.view=view
  this.display.truckCab=false
  const cab=!!shift&&!photo&&fireLens(this.display.camera,this.cam,p,shift,grade)
  if(g&&g.clubIntro>0&&!photo){clubArrival(this.display,g);hide=false}
  if(g?.lab&&!g.lab.race&&!photo&&this.cam.view!==2&&!this.cam.reverse&&this.cam.lookTime<=0){
   coachCam(this.display,g,this.cam.view===1)
   hide=false
  }
  if(g&&(g.home||closeToBlock(this.display))){
   this.home??=new HomeView(this.display)
   if(g.home){
    if(manualLens)g.home.showBody=true
    else this.home.camera(g.home,dt)
   }
   this.home.update(g,dt)
  }else if(this.home)this.home.root.visible=false
  if(g?.chess){
   this.tea??=new TeaView(this.display,g.w)
   this.tea.draw(g.chess,g.t,dt,g.hour<6.9||g.hour>19.1?1:0)
  }else this.tea?.hide()
  if(g?.dragon){
   this.park??=new Playground(this.display)
   this.park.render(g.dragon,g.t)
  }else if(this.park)this.park.root.visible=false
  if(this.cabs.draw(g,photo))hide=false
  if(g?.matinee)this.cinema??=new PictureView(this.display)
  this.cinema?.show(g?.matinee,p,photo,!!g?.prefs.shake)
  if(g?.pearl||nearStage(this.display.camera.position))this.theatre??=new PearlTheatre(this.display)
  this.theatre?.show(dt,light.time,light.hour,g?.pearl,photo)
  if(g?.congkak||nearShellTable(this.display.camera.position))this.cowries??=new ShellTable(this.display)
  if(g?.congkak&&!photo){
   this.cowries!.lens(g.congkak);hide=false
  }
  this.cowries?.draw(g?.congkak)
  if(g?.swimRace&&!photo){
   this.people.swimClub??=new SwimClub(this.display)
   this.people.swimClub.camera(g.swimRace,g.prefs.shake);hide=false
  }
  if(g?.rally&&!photo){
   this.people.hall??=new RacketHall(this.display)
   this.people.hall.camera(g.rally,g.prefs.shake)
   hide=false
  }
  if(g?.basketball&&!photo)this.sport.camera(g.basketball)
  this.spar.update(g?.duel,dt,!!g?.prefs.shake)
  if(g?.job?.rescue&&!photo)this.marine.camera(g)
  if(g?.wake)this.wake??=new WakeView(this.display)
  this.wake?.update(g,this.cam,dt,photo,snap)
  this.marine.update(g,photo)
  this.jetstream.update()
  this.flights.update(light.time)
  this.lights.draw(g?.concert,photo)
  if(nearPark(this.display)){
   this.parking??=new SpiralView(this.display)
   this.parking.draw(g,light.time,dt,photo)
  }else if(this.parking)this.parking.root.visible=false
  if(g?.cable&&!photo)this.skyline.camera(g.cable,dt,this.cam)
  this.postRoute.update(g,photo)
  this.skyline.draw(g?.cable?.clock??g?.ropeTime??light.time,g?.cable)
  this.transit.update(g,this.cam,photo)
  if(g?.relay){
   this.relay??=new RelayView(this.display)
   this.relay.update(g.relay,p,g.prefs.shake,photo)
  }else if(this.relay)this.relay.group.visible=false
  this.railway.update(g?.railTime??light.time,p.rail,this.cam,photo,g?.relay)
  this.aerial.update(g,this.cam,dt,photo)
  this.canopy.update(g,light.time,dt,this.cam,photo)
  const clock=g?.bay?.t??bayClock(p,light.hour,light.time)
  if(clock>=0){
   this.letters??=new LightLetters(this.display)
   if(g?.bay&&!photo)this.letters.chooseCamera(clock,g.bay.view)
   this.letters.draw(clock,g?.bay)
  }else if(this.letters)this.letters.group.visible=false
  if(this.display.camera.position.x>1370&&this.display.camera.position.z>480||g?.cycle)this.peloton??=new CycleStage(this.display)
  this.peloton?.show(p,g?.cycle,light.time,light.hour)
  if(g?.job?.bike)this.exhibition??=new StuntStage(this.display,g.job.bike)
  this.exhibition?.show(g?.job?.bike,photo,!!g?.prefs.assist)
  this.gallery.update(g?.profile)
  this.dockside.update(light.time)
  this.sport.update(g?.basketball)
  this.display.inCar=hide&&p.mode==='car'&&!this.cam.reverse&&!p.large&&!p.bike&&!p.sidecar&&!p.bicycle
  this.display.helmet=hide&&(p.bike||p.sidecar)&&!this.cam.reverse
  this.display.radio=g?.prefs.radio??1
  if(g?.cruise&&!photo)boatLens(this.display.camera,g.cruise)
  if(g?.mix&&!photo)boothLens(this.display.camera,g.mix,g.prefs.shake)
  this.fountain.draw(light.time)
  const eye=this.display.camera.position
  if(Math.abs(eye.x-922.5)<166&&Math.abs(eye.z+377.5)<165)this.amber??=new AmberDrive(this.display)
  if(Math.abs(eye.x-machineSpot.x)<84&&Math.abs(eye.z-machineSpot.z)<84)this.pinMachine??=new PinMachine(this.display)
  this.pinMachine?.step(this.display,undefined,light.time)
  this.amber?.update(eye,light.time,light.hour)
  if(Math.abs(eye.x+89.5)<456&&Math.abs(eye.z+200)<456)this.river??=new RiverNight(this.display)
  this.river?.update(eye,light.time,light.hour,g?.mix,g?.cruise,g?.profile.river)
  if(shift||Math.abs(eye.x-fireStation.x)<442&&Math.abs(eye.z-fireStation.z)<442)this.station??=new WatchHouse(this.display,new FleetSigns(this.display))
  this.station?.draw(eye,light.hour)
  if(this.station&&(shift||Math.hypot(eye.x-fireStation.x,eye.z-fireStation.z)<226))this.swift??=new SwiftView(this.display,this.station.signs)
  this.bell.update(g,light.time,this.display)
  this.lighthouse.draw(light.time,light.hour,light.rain)
  this.islandGrove.refresh(this.display.camera.position)
  this.scenery.update(this.display.camera.position)
  if(g?.roofs){
   this.roofs??=new RooftopView(this.display)
   this.roofs.update(g.roofs,p,this.scenery,photo,g.prefs.assist)
  }else if(this.roofs)this.roofs.group.visible=false
  if(g?.tide){
   this.tide??=new TideView(this)
   this.tide.update(g,g.tide,dt,photo)
  }else this.tide?.hide()
  const rivals=g?.job?.rivals
  if(g?.heat)this.search??=new SearchView(this.display)
  this.search?.update(g)
  if(shift)this.fireEffects??=new FireFX(this.display)
  this.fireEffects?.show(shift)
  if(shift&&this.station)this.sceneFront??=new FireFront(this.display,this.station.signs)
  this.sceneFront?.draw(shift,dt)
  this.swift?.show(p,shift,light.time,g?.profile.dispatch.paint??0,cab,!!g?.heat,grade)
  if(g?.chase?.track===1||g?.chase?.track===2){
   this.beacons??=new ChaseMarkers(this.display)
   this.beacons.update(g,photo)
  }else if(this.beacons)this.beacons.root.visible=false
  this.actors.kit=g?.matinee?.id===1?-1:g?.profile.kit||0
  this.actors.update(p,t,parked,light.time,hide||g?.matinee?.id===0||!!g?.trip?.aim,rivals,!!g?.wild||!!g?.wake||!!g?.soar||!!g?.cable||!!g?.ride||!!g?.flight||g?.matinee?.id===2||!!g?.pearl||!!g?.swimRace||!!g?.congkak||!!g?.rally||!!g?.duel||!!p.rail?.aboard||!!g?.relay,photo&&!g,!!g?.job?.bike||g?.matinee?.id===1,g?.cab?.door)
  this.cabs.cabin(g,this.actors.body,photo)
  this.people.update(p,t.people,light.time,g?.basketball,light.rain,g,head?this.cam.yaw:undefined)
  this.reserve.update(light.time,g)
  if(g?.tide)this.tide?.weapon(g)
  this.yard.update(g)
  if(g)this.effects.update(g,photo&&!run?0:dt,photo,light.rain)
  else this.effects.hide()
  this.tailor.update(p,light.time,photo)
  this.service.update(p,g?.repair)
  this.display.render(p,light)
 }
}
