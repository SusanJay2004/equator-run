import {Display,Lighting} from './render'
import {Actors,ChaseCam} from './actors'
import {buildDistricts} from './architecture'
import {buildRoads,Scenery} from './roads'
import {Driver,CarPose} from './vehicles'
import {Traffic} from './traffic'
import {World} from './world'
import {People} from './people'
import {Effects} from './effects'
import {Game} from './game'
import {CourtFX} from './court'
import {YardFX} from './signal'
import {Maritime} from './marine'
import {FlightTraffic} from './jet'
import {ShowLights} from './performance'
import {Transit} from './transit'
import {LotusGallery} from './gallery'
import {Dockside} from './dockside'
import {Aerial} from './aerial'

export class City{
 display:Display
 cam:ChaseCam
 scenery:Scenery
 actors:Actors
 people:People
 sport:CourtFX
 yard:YardFX
 marine:Maritime
 flights:FlightTraffic
 lights:ShowLights
 transit:Transit
 gallery:LotusGallery
 dockside:Dockside
 aerial:Aerial
 effects:Effects
 constructor(canvas:HTMLCanvasElement,public world:World){
  this.display=new Display(canvas)
  this.scenery=new Scenery(this.display)
  this.cam=new ChaseCam(this.display,world)
  buildRoads(world,this.scenery);this.gallery=buildDistricts(world,this.scenery)
  this.dockside=new Dockside(this.scenery)
  this.actors=new Actors(this.display,world)
  this.people=new People(this.display,world)
  this.effects=new Effects(this.display,world)
  this.yard=new YardFX(this.display)
  this.sport=new CourtFX(this.display)
  this.marine=new Maritime(this.display)
  this.flights=new FlightTraffic(this.display)
  this.lights=new ShowLights(this.display)
  this.transit=new Transit(this.display)
  this.aerial=new Aerial(this.display)
 }
 draw(p:Driver,t:Traffic,parked:CarPose[],light:Lighting,dt:number,snap=false,photo=false,g?:Game){
  const hide=photo?false:this.cam.update(p,dt,light.time,snap)
  if(g?.basketball&&!photo)this.sport.camera(g.basketball)
  if(g?.job?.rescue&&!photo)this.marine.camera(g)
  this.marine.update(g,photo)
  this.flights.update(light.time)
  this.lights.draw(g?.concert,photo)
  this.transit.update(g,this.cam,photo)
  this.aerial.update(g,this.cam,dt,photo)
  this.gallery.update(g?.profile)
  this.dockside.update(light.time)
  this.sport.update(g?.basketball)
  this.display.inCar=hide&&p.mode==='car'&&!this.cam.reverse&&!p.bus
  this.display.radio=g?.prefs.radio??1
  this.scenery.update(this.display.camera.position)
  const rivals=g?.job?.rivals
  this.actors.update(p,t,parked,light.time,hide,rivals,!!g?.ride||!!g?.flight)
  this.people.update(p,t.people,light.time,g?.basketball,light.rain,g)
  this.yard.update(g)
  if(g)this.effects.update(g,photo?0:dt,photo,light.rain)
  else this.effects.hide()
  this.display.render(p,light)
 }
}
