import * as T from 'three'
import {Batch,V} from '../geometry'
import {LadderView} from '../ladder'
import {swiftShell,cabInterior,helm,swiftWheel,strobe,Livery} from '../swiftBody'
import {wheelRadius} from '../line'
import {BasketRig,axleZ,tyre,stabilizerLift} from '../swiftRig'
import {sin,cos,TAU} from '../math'
import {Optics} from './optics'
import {K} from './lacquer'
import {Carrier} from './carrier'
import {Lettering} from './wordmarks'
import {CarPosture} from './superSport'
import {MultiDisplay} from './multiDisplay'
import {G,dimensions} from './bodies'
import {vista,sideDoors} from './vista'
import {enamel} from './workshop'
import {pipe,pi} from './loft'
import {GroundContacts} from './contacts'
import {StreetLights} from './lights'

const material:Record<number,number>={
 [G.paint]:K.coat,[G.glass]:K.gloss,[G.dark]:K.black,[G.silver]:K.silver,[G.rubber]:K.rubber,[G.head]:K.head,
 [G.tail]:K.tail,[G.turn]:K.indicator,[G.lamp]:K.driving,[G.letters]:K.label,[G.brake]:K.tail,
 [G.grille]:K.mesh,[G.red]:K.policeR,[G.blue]:K.policeB,[G.matte]:K.black,[G.emblem]:K.silver,
 [G.spoke]:K.silver,[G.disk]:K.alloy,[G.glaze]:K.glass,[G.interior]:K.display,[G.cushion]:K.leather,[G.rider]:K.rider,249:249,250:250
}
const dark=0x111921,leather=0x333945,blue=0x166a81,metal=0xc6d1cf,amber=0xff9c35,
 cyan=0x43e7e5,red=0xff3520,chalk=0xf7fff7
type Axle={left:number;z:number;axis:T.Group;rolling:T.Mesh}

function driver(b:Batch,w:Lettering,hub:Batch){
 b.box(.635,.79,-4.743,.366,.826,.49,dark,K.carbon)
 b.box(.65,1.118,-4.713,.641,.213,.529,leather,K.leather)
 b.oval(.637,1.211,-4.699,.334,.092,.331,blue,K.leather)
 b.oval(.639,1.599,-4.467,.355,.564,.154,dark,K.carbon,18,21)
 b.oval(.635,1.639,-4.512,.311,.493,.164,blue,K.leather,23,19)
 b.oval(.64,2.016,-4.469,.223,.152,.147,dark,K.leather)
 b.box(.548,1.202,-5.547,1.246,.345,.416,dark,K.black)
 b.place(0,.142,-.245,0,()=>{
 b.box(.622,1.324,-5.497,.783,.336,.368,leather,K.black)
 b.box(.622,1.331,-5.29,.728,.317,.093,dark,K.carbon)
 b.box(.618,1.483,-5.323,.757,.045,.253,dark,K.rubber)
 b.box(.61,1.471,-5.191,.729,.015,.026,cyan,K.display)
 })
 // Fare terminal, stop request lamp and laminated grab rails.
 b.cyl(-.148,.891,-5.362,.041,1.183,amber,K.ceramic)
 b.box(-.148,1.43,-5.371,.283,.427,.202,dark,K.gloss)
 b.box(-.148,1.419,-5.266,.241,.356,.021,blue,K.gloss)
 b.panel(-.148,1.481,-5.251,.196,.144,pi,amber,K.decal,w.map.get('36'))
 b.panel(-.148,1.352,-5.25,.206,.059,pi,chalk,K.label,w.map.get('SINGAPORE'))
 b.box(-.148,1.293,-5.249,.216,.024,.019,cyan,K.driving)
 b.box(.116,1.395,-5.499,.161,.128,.168,dark,K.gloss)
 b.panel(.116,1.395,-5.412,.128,.051,pi,red,K.decal,w.map.get('STOP'))
 b.tube([.207,.311,-4.312],[.207,2.361,-4.312],.031,amber,K.gloss)
 b.tube([-.981,.321,-5.514],[-.982,2.358,-5.514],.033,amber,K.gloss)
 for(let j=0;j<4;j++)for(let k=0;k<3;k++){
  b.box(1.023+j*.044,1.255+.045*k,-5.297,.034,.034,.043,(k+j)%4===1?red:k?leather:amber,k?K.gloss:K.display)
 }
 b.tube([.627,1.043,-5.255],[.627,1.391,-5.167],.068,leather,K.black,17)
 hub.ring([0,0,0],.218,.024,dark,K.rubber,42,true)
 hub.ring([0,0,.016],.211,.005,metal,K.silver,39,true)
 hub.tube([0,0,-.064],[0,0,.028],.074,dark,K.rubber,21)
 for(let j=0;j<3;j++){
  const a=j*TAU/3+pi/6
  hub.beam([0,0,0],[.21*cos(a),.21*sin(a),0],.029,metal,K.alloy)
 }
 hub.oval(0,0,.032,.096,.068,.032,leather,K.leather)
 hub.panel(0,0,.065,.114,.029,pi,chalk,K.label,w.map.get('EQUATOR'))
}
function busWheel(b:Batch,r:number){
 const circle=(t:number,radius:number,out:number):V=>[out,radius*cos(t*TAU),radius*sin(t*TAU)]
 b.tube([-.161,0,0],[.119,0,0],r,dark,K.rubber,33)
 b.tube([.116,0,0],[.148,0,0],r,dark,K.rubber,33,r-.046)
 b.tube([.149,0,0],[.156,0,0],r*.627,metal,K.alloy,32)
 b.tube([.158,0,0],[.169,0,0],r*.508,leather,K.black,32)
 for(const n of [.626,.801,.879])pipe(b,t=>circle(t,n*r,.15),39,.009,n<.7?metal:leather,n<.7?K.silver:K.rubber,6)
 b.tube([.169,0,0],[.203,0,0],.155,metal,K.silver,20,.096)
 for(let i=0;i<10;i++){
  b.tube(circle(i/10,.119,.158),circle(i/10,.119,.203),.022,leather,K.alloy,6)
  b.beam(circle(i/10,.121,.166),circle((i+.151)/10,.273,.172),.067,metal,K.alloy,.077)
 }
 b.oval(.195,0,0,.029,.099,.099,dark,K.carbon,12,9)
}
export class Heavy extends Carrier{
 private ladder?:LadderView
 private wheels:Axle[]=[]
 private doors:{panel:T.Group;middle:number;dz:number}[]=[]
 private blades:T.Mesh[]=[]
 private rig=new BasketRig({x:0,y:0,z:0,yaw:0})
 constructor(d:Optics,w:Lettering,id:number,c:number,finish=0,faces?:import('./facialMesh').Faces){
  super(d,id,c,finish)
  const wheel=new Batch(),dash=new Batch(),cab=new Batch()
  const paint=this.paintwork
  if(id===8){
   const coach=new Batch()
   const shape=dimensions(id)
   vista(coach,w,shape,0,true,faces)
   // Share one vertex buffer, but exclude the moving driver's glass in
   // the first-person view, including the front passenger door.
   const factory=coach.geometry(true)
   const attr=factory.getAttribute('surface')
   const index=factory.index!.array,solid:number[]=[],windshield:number[]=[]
   for(let j=0;j<index.length;j+=3){
    const group=attr.getX(index[j])===G.glaze?windshield:solid
    group.push(index[j],index[j+1],index[j+2])
   }
   // Mask RGB on a portrait is projection, shadow and lip coverage.
   // Passing it as dark plastic renders the red channel as skin.
   for(let i=0;i<attr.count;i++){
    const k=attr.getX(i)
    attr.setX(i,k>=140&&k<=155||k>=G.face&&k<=G.rider?k:material[k]??K.black)
   }
   const g=new T.BufferGeometry()
   for(const key of Object.keys(factory.attributes))g.setAttribute(key,factory.getAttribute(key))
   g.setIndex(windshield);factory.setIndex(solid)
   this.chassis.add(new T.Mesh(factory,paint.enamel))
   const film=new T.Mesh(g,paint.screen)
   film.renderOrder=7
   this.glass.add(film)
   // Double-leaf plug doors slide past the exterior casing after the
   // pneumatic outward stroke. Keep the player cabin's door hardware
   // separate from the (opaque at distance) commuter mesh.
   for(const [a,z] of sideDoors){
    const w=(z-a)*.5
    for(const side of [-1,1]){
     const outline=new Batch(),glass=new Batch(),panel=new T.Group()
     const middle=(a+z)*.5+side*w*.5
     for(const edge of [-1,1]){
      outline.box(0,1.205,edge*(w-.047)/2,.081,1.996,.045,dark,K.black)
      outline.box(0,1.205+edge*.948,0,.08,.123,w-.038,dark,K.black)
     }
     outline.box(-.009,.979,0,.073,.029,w-.033,amber,K.black)
     outline.box(.058,1.26,-side*.193,.024,.75,.032,leather,K.black)
     glass.box(0,1.211,0,.031,1.834,w-.072,0x4c8692,K.glass)
     const lite=glass.mesh(paint.screen,true)
     lite.renderOrder=8
     panel.add(outline.mesh(paint.enamel,true),lite)
     this.chassis.add(panel)
     this.doors.push({panel,middle,dz:side*(w-.064)})
    }
   }
   driver(cab,w,dash)
   this.eye.set(.639,1.947,-4.826);this.seatPose.set(.639,1.036,-4.779)
   this.control.position.set(.631,1.419,-5.182);this.control.rotation.x=-.703
   this.gauge=new MultiDisplay(d,this.group,'bus',.656)
   this.gauge.screen.position.set(.613,1.47,-5.446)
   busWheel(wheel,shape.radius)
  }else{
   const signs:Livery={material:paint.rolling,engine:w.map.get('SWIFT  42')!,plate:w.map.get('SFR  42')!,
    stern:w.map.get('STRAITS  RESCUE')!,fleet:w.map.get('SOS   995')!,stop:w.map.get('STOP')!,crest:w.map.get('995')!}
   const ladder=new T.Group()
   this.ladder=new LadderView({mat:paint.enamel},ladder,signs)
   const printed=(g:T.BufferGeometry)=>{
    const tags=g.getAttribute('surface')
    for(let i=0;i<tags.count;i++)tags.setX(i,K.label)
    return g
   }
   ladder.traverse(m=>{
    if(m instanceof T.Mesh){
     if(m.material===signs.material)printed(m.geometry)
     else enamel(m.geometry,w)
    }
   })
   this.chassis.add(ladder)
   const b=new Batch(),g=new Batch(),types=new Batch()
   swiftShell(b,g,types,signs,0)
   cabInterior(b,types,signs)
   strobe(b,true)
   const window=new T.Mesh(g.geometry(true),paint.screen)
   window.renderOrder=8;this.glass.add(window)
   this.chassis.add(new T.Mesh(enamel(b.geometry(true),w),paint.enamel),new T.Mesh(printed(types.geometry(true)),paint.enamel))
   for(const s of [-1,1]){
    const blade=new Batch()
    blade.tube([0,0,0],[.339,.126,-.014],.009,leather,K.black,6)
    blade.tube([.114,.091,.004],[.757,.163,.002],.013,dark,K.rubber,6)
    blade.tube([.113,.101,.002],[.698,.161,.004],.004,metal,K.alloy,6)
    const m=blade.mesh(paint.enamel,true)
    m.position.set(s*.546-.228,1.641,-4.878)
    this.chassis.add(m);this.blades.push(m)
   }
   this.eye.set(.567,2.306,-3.535);this.seatPose.set(.62,1.431,-3.443)
   this.control.position.set(.62,1.893,-3.945);this.control.rotation.x=-.471
   cab.box(0,2.622,-3.512,2.293,.025,2.268,0x161a24,K.leather)
   cab.box(0,2.597,-4.433,.435,.039,.213,leather,K.black)
   for(let j=0;j<2;j++){
    cab.box(.16-j*.32,2.575,-4.42,.035,.015,.123,0x87ffee,K.black)
    cab.box(.586-j*1.172,2.602,-4.537,.775,.037,.15,0x252930,K.leather)
   }
   cab.tube([.62,1.717,-3.998],[.62,1.893,-3.945],.065,leather,K.rubber,10)
   this.gauge=new MultiDisplay(d,this.group,'fire',.549)
   this.gauge.screen.position.set(.665,1.912,-4.216)
   swiftWheel(wheel);helm(dash)
  }
  this.bars=.211;this.resting=.036
  this.gauge.screen.visible=false
  this.chassis.add(this.gauge.screen)
  const wrap=(b:Batch)=>id===8?b.geometry(true):enamel(b.geometry(true),w)
  const surface=wrap(wheel)
  const {front,back,track,radius}=dimensions(8)
  this.control.add(new T.Mesh(wrap(dash),paint.enamel))
  for(const z of id===8?[front,back]:axleZ)for(const s of [-1,1]){
   const axis=new T.Group(),rolling=new T.Mesh(surface,paint.rolling)
   rolling.scale.x=s
   axis.position.set(s*(id===8?track:1.014),id===8?radius:tyre,z)
   axis.add(rolling);this.group.add(axis)
   this.wheels.push({axis,rolling,z,left:s})
  }
  this.attach(cab)
 }
 doorsOpen(u:number){
  const push=Math.min(1,Math.max(0,u*4.72))
  const slide=Math.min(1,Math.max(0,(u-.19)/.81))
  for(const {panel,middle,dz} of this.doors)
   panel.position.set(-1.261-push*.102,0,middle+dz*slide*slide*(3-2*slide))
 }
 override pose(p:CarPosture){
  this.doorsOpen(0)
  super.pose(p)
  this.control.rotation.z=-p.steering*1.12
  const v=p.speed
  for(const {axis,rolling,z} of this.wheels){
   axis.rotation.y=z<0?-.652*p.steering/(1+v*v*.002216):0
   rolling.rotation.x=-p.wheel*(this.id===8?wheelRadius/axis.position.y:1)
  }
  if(this.ladder){
   this.rig.yaw=-this.group.rotation.y
   this.elevate(this.rig)
  }
  if(this.blades.length){
   const rain=this.d.u.weather.value.w
   const rotation=rain>.1?.508*(1-cos(this.d.time*(rain>.51?7.228:4.659))):0
   for(const mesh of this.blades)mesh.rotation.set(.165,0,rotation,'XYZ')
  }
 }
 elevate(rig:BasketRig,open=0){
  this.group.position.y+=stabilizerLift*rig.lift
  this.ladder?.update(-this.group.rotation.y,rig,open)
 }
 override cockpit(cam:T.PerspectiveCamera,pan=0,elevation=-.066){
  super.cockpit(cam,pan,elevation-(this.id===8?.144:.086))
 }
 override floor(spots:GroundContacts,lights?:StreetLights){
  const p=this.group.position,yaw=-this.group.rotation.y,c=cos(yaw),s=sin(yaw)
  const bus=this.id===8,half=bus?5.929:4.981
  spots.put(p.x,p.y,p.z,yaw,1.827,half*1.13,.687,.579,true,this.group.rotation.x)
  for(const {z,left} of this.wheels){
   spots.put(p.x+c*left*1.044-s*z,p.y-z*this.group.rotation.x,p.z+s*left*1.044+c*z,yaw,.388,.546,.776)
  }
  if(!lights)return
  for(const k of [-1,1]){
   const lamp=(front:number,side:number,h:number,col:number,power:number,r:number)=>{
    lights.moving.push({x:p.x+front*s+side*c,y:p.y+h,z:p.z-front*c+side*s,c:col,power,r})
   }
   lamp(-half-.19,.964*k,.832,red,.283+(this.posture.brake||0)*1.06,3.67)
   if(!bus&&this.posture.siren&&sin(this.d.time*17.5)*k<-.136){
    lamp(4.423,.782*k,3.161,k<0?0xff230c:0x147dff,5.161,18.17)
   }
  }
 }
}
