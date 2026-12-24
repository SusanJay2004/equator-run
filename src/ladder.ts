import * as T from 'three'
import {Batch,S,type V} from './geometry'
import {cos,sin,TAU} from './math'
import {COACH,DETAIL,PLAYER} from './layers'
import type {Display} from './render'
import {minBoom,sections,pin,swivel,cradle,deckDrop,stabilizerReach,stabilizerLift,footZ,mount,type BasketRig} from './swiftRig'
import {alloy,amber,carbon,crimson,hivis,iron,ivory,lip,pi} from './swiftBody'
import type {Livery} from './swiftBody'

export function attach(host:T.Object3D,b:Batch,m:T.Material,layer=PLAYER){
 const mesh=b.mesh(m,true)
 mesh.layers.set(layer)
 if(layer===PLAYER)mesh.layers.enable(COACH)
 host.add(mesh)
 return mesh
}

function turntable(b:Batch){
 // Tooth ring, lift pins, sling and rotary hydraulic union.
 b.cyl(0,-.416,0,.767,.203,iron,S.paint,24)
 b.cyl(0,-.359,0,.804,.076,alloy,S.chrome,24)
 b.cyl(0,-.235,0,.797,.199,crimson,S.paint,24)
 for(let n=0;n<19;n++){
  const t=TAU*n/19
  b.cyl(.727*cos(t),-.131,.727*sin(t),.033,.049,ivory,S.chrome,6)
 }
 b.tube([-.947,0,0],[.947,0,0],.092,iron,S.chrome,16)
 for(const t of [-1,1]){
  const x=.744*t
  b.beam([x,-.399,.337],[.877*t,.202,.146],.177,crimson,S.paint,.31)
  b.box(.859*t,-.078,-.038,.165,.403,.591,crimson,S.paint)
  b.tube([.916*t,0,0],[.975*t,0,0],.145,alloy,S.chrome,16)
  b.tube([.975*t,0,0],[.991*t,0,0],.085,iron,S.chrome,10)
  for(let i=0;i<6;i++){
   const a=i*TAU/6
   b.tube([.969*t,.114*cos(a),.114*sin(a)],[.995*t,.114*cos(a),.114*sin(a)],.016,carbon,0,6)
  }
  b.box(.878*t,-.129,.256,.061,.176,.065,hivis,S.paint)
  b.tube([.412*t,-.168,.643],[.623*t,.142,.443],.036,carbon,S.rubber)
 }
 b.box(0,-.165,.637,.761,.214,.218,iron)
 for(let j=0;j<5;j++)b.box(0,-.227+.034*j,.75,.573,.012,.021,lip)
}

function truss(b:Batch,i:number){
 const len=minBoom,w=.763-.072*i
 const low=-.185+.057*i,high=.299+.061*i
 const cap=i===0||i===sections-1?crimson:ivory
 const count=11
 for(const t of [-1,1]){
  const x=t*w
  b.box(x,low,-len/2,.057,.086,len,ivory,S.paint)
  b.box(x,high,-len/2,.052,.058,len,ivory,S.paint)
  b.box(x,high+.031,-len/2,.026,.012,len,alloy,S.chrome)
  for(let j=0;j<count;j++){
   const z=-j*len/count,y=-(j+1)*len/count,k=(z+y)*.5
   b.beam([x,low,z],[x,high,k],.028,j%3===0?alloy:ivory,S.paint)
   b.beam([x,high,k],[x,low,y],.028,ivory,S.paint)
   if(!(j%3))b.box(x,(low+high)*.5,k,.048,high-low,.05,cap,S.paint)
  }
  for(const z of [-.137,-len+.152]){
   b.box(x,(low+high)*.5,z,.066,high-low+.036,.123,cap,S.paint)
   b.box(x,(low+high)*.5,z,.071,.072,.123,hivis,S.paint)
   b.tube([x-.042,low+.134,z],[x+.042,low+.134,z],.043,iron,S.chrome,10)
  }
  b.tube([x+t*.017,low+.1,-len],[x+t*.017,low+.1,0],.019,carbon,S.rubber,6)
 }
 for(let j=0;j<19;j++){
  const z=-.09-j*(len-.18)/18
  b.box(0,low,z,2*w,.04,.063,j===18?cap:alloy,S.chrome)
 }
 // A telescoping water main below the climbing surface.
 const r=.109-i*.009
 b.tube([.156,-.279,-.064],[.156,-.279,-len],r,i%2?0x999fa3:ivory,S.chrome,10)
 b.tube([.156,-.279,-len+.135],[.156,-.279,-len+.03],r+.014,crimson,S.paint,10)
 if(i===sections-1){
  b.tube([-.48,0,-len],[.48,0,-len],.107,iron,S.chrome,14)
 }
}

function cage(b:Batch,id:Batch,s:Livery){
 b.box(0,-.09,0,1.958,.178,1.454,crimson,S.paint)
 b.box(0,-.181,0,1.977,.061,1.485,carbon)
 b.box(0,-.003,0,1.865,.042,1.353,iron)
 for(let j=0;j<12;j++)b.box(0,.019,-.59+j*.107,1.794,.015,.011,alloy,S.chrome)
 b.box(0,.081,.686,1.881,.161,.043,ivory,S.paint)
 b.box(0,.632,.68,1.768,.721,.073,crimson,S.paint)
 b.box(0,.688,.727,1.485,.349,.039,ivory,S.paint)
 id.panel(0,.688,.751,1.415,.304,pi,0xffffff,0,s.fleet)
 b.box(0,.332,.726,1.791,.073,.048,hivis,S.paint)
 b.box(0,1.046,.681,1.864,.053,.047,alloy,S.chrome)
 b.tube([-.657,deckDrop,cradle],[.657,deckDrop,cradle],.122,carbon,S.chrome,12)
 for(const t of [-1,1]){
  const x=.927*t
  b.box(.587*t,.162,.653,.17,.546,.145,iron)
  b.tube([.56*t,deckDrop,cradle],[.692*t,deckDrop,cradle],.145,ivory,S.chrome,16)
  b.box(x,.255,0,.075,.486,1.436,crimson,S.paint)
  b.box(.972*t,.192,0,.027,.118,1.416,hivis,S.paint)
  for(const z of [-.675,0,.675])b.cyl(x,.705,z,.032,.757,alloy,S.chrome,8)
  for(const y of [.526,.777,1.056])b.tube([x,y,.693],[x,y,-.696],.027,alloy,S.chrome,8)
  b.box(.726*t,.276,-.677,.411,.485,.074,ivory,S.paint)
  b.box(.727*t,.274,-.717,.384,.429,.033,crimson,S.paint)
  b.box(.727*t,.194,-.741,.388,.094,.017,hivis,S.paint)
  b.box(.519*t,.567,-.678,.056,.974,.063,ivory,S.chrome)
  b.tube([.516*t,1.052,-.68],[x,1.052,-.68],.028,alloy,S.chrome,8)
  b.box(.808*t,-.077,-.73,.18,.102,.048,0xffedc1,S.front)
  b.box(.839*t,.102,.727,.139,.076,.028,0xff4318,S.lamp)
  b.box(.909*t,-.116,.194,.187,.094,.312,carbon)
 }
 b.cyl(-.526,.57,-.571,.071,1.067,iron,S.chrome,10)
 b.cyl(-.526,.961,-.571,.097,.157,crimson,S.paint,10)
 b.tube([-.796,.621,.339],[-.796,.621,-.579],.038,carbon,S.rubber,7)
 b.tube([-.796,.621,-.579],[-.526,.821,-.572],.038,carbon,S.rubber,7)
 b.box(-.778,.904,.066,.289,.151,.433,iron)
 b.box(-.778,.987,.062,.241,.025,.402,lip)
 for(let i=0;i<3;i++)b.cyl(-.779,1.009,-.061+i*.105,.033,.041,[amber,hivis,crimson][i],S.lamp)
}
function barrel(b:Batch){
 b.tube([0,0,.185],[0,0,-.23],.099,crimson,S.paint,12,.08)
 b.tube([0,0,-.223],[0,0,-.353],.09,alloy,S.chrome,12,.061)
 b.tube([0,0,-.324],[0,0,-.403],.067,carbon,S.rubber,9,.039)
 for(const t of [-1,1]){
  b.tube([0,0,0],[.123*t,0,0],.078,iron,S.chrome,10)
  b.tube([.109*t,0,.093],[.109*t,0,.325],.022,carbon,S.rubber,7)
  b.tube([0,0,.099],[.116*t,0,.099],.023,alloy,S.chrome,7)
 }
}

// Each foot moves on a transverse slide. Ground contact precedes the
// last 147 mm of jack travel so the truck rises without sinking a pad.
function leg(pad:boolean){
 const b=new Batch()
 if(pad){
  b.cyl(0,.537,0,.064,.742,alloy,S.chrome,12)
  b.cyl(0,.191,0,.1,.103,iron,S.chrome,10)
  b.cyl(0,.116,0,.143,.093,crimson,S.paint,12)
  b.box(0,.047,0,.533,.094,.493,carbon)
  b.box(0,.081,0,.474,.04,.446,iron,S.chrome)
 }else{
  b.box(-.979,.8,0,2.031,.291,.327,ivory,S.paint)
  b.box(-.971,.814,0,2.016,.165,.361,crimson,S.paint)
  for(let i=0;i<8;i++)for(const t of [-1,1]){
   const x=-.095-i*.243
   b.beam([x,.89,.19*t],[x-.121,.731,.19*t],.065,hivis,S.paint,.02)
  }
  b.cyl(0,.888,0,.151,.788,carbon,0,12)
  b.cyl(0,.927,0,.157,.493,crimson,S.paint,12)
  for(const y of [.623,.833,1.211])b.cyl(0,y,0,.163,.068,ivory,S.paint,12)
  b.cyl(0,1.316,0,.099,.128,amber,S.lamp)
 }
 return b
}
type Corner={t:number;z:number;jack:T.Mesh;foot:T.Mesh}
export class LadderView{
 private deck=new T.Group()
 private tilt=new T.Group()
 readonly platform=new T.Group()
 private nozzle:T.Mesh
 private rungs:T.Mesh[]=[]
 private rails:T.Mesh[]=[]
 private jacks:Corner[]=[]
 private sleeve:T.Mesh
 private piston:T.Mesh
 private axis=new T.Vector3(0,0,-1)
 private direction=new T.Vector3()
 constructor(d:Pick<Display,'mat'>,host:T.Group,signs:Livery){
  const mat=d.mat
  this.deck.position.set(0,pin,swivel)
  host.add(this.deck)
  this.deck.add(this.tilt,this.platform)
  const base=new Batch()
  turntable(base);attach(this.deck,base,mat)
  for(let i=0;i<sections;i++){
   const b=new Batch()
   truss(b,i);this.rungs.push(attach(this.tilt,b,mat))
  }
  const lower=new Batch(),upper=new Batch()
  lower.tube([0,0,0],[0,0,-1.353],.104,crimson,S.paint,12,.093)
  lower.tube([0,0,-1.298],[0,0,-1.412],.116,carbon,S.rubber,12)
  upper.tube([0,0,0],[0,0,-1],.066,alloy,S.chrome,12)
  this.sleeve=attach(this.deck,lower,mat)
  this.piston=attach(this.deck,upper,mat)
  this.sleeve.position.set(0,-.319,-.617);this.piston.position.copy(this.sleeve.position)
  const basket=new Batch(),ids=new Batch()
  cage(basket,ids,signs);attach(this.platform,basket,mat);attach(this.platform,ids,signs.material,DETAIL)
  const jet=new Batch()
  barrel(jet);this.nozzle=attach(this.platform,jet,mat)
  this.nozzle.position.set(-.526,mount,-.572)
  for(const t of [-1,1]){
   const b=new Batch()
   for(const y of [.227,.654,1.025])b.tube([0,y,0],[.498*t,y,0],.026,ivory,S.chrome,7)
   b.cyl(0,.578,0,.026,1.012,alloy,S.chrome,7)
   b.box(.24*t,.372,0,.41,.173,.047,crimson,S.paint)
   b.box(.24*t,.37,-.031,.386,.072,.023,hivis,S.paint)
   this.rails.push(attach(this.platform,b,mat))
   for(const z of footZ){
    const jack=attach(host,leg(false),mat),foot=attach(host,leg(true),mat)
    jack.scale.x=t
    this.jacks.push({t,z,jack,foot})
   }
  }
 }
 update(yaw:number,r:BasketRig,open:number){
  this.deck.rotation.y=yaw-r.yaw
  this.tilt.rotation.x=r.pitch
  const delta=(r.length-minBoom)/(sections-1)
  for(let j=0;j<sections;j++)this.rungs[j].position.z=-j*delta
  const cp=cos(r.pitch),sp=sin(r.pitch)
  this.platform.position.set(0,r.length*sp-deckDrop,-r.length*cp-cradle)
  const v=this.direction.set(0,2.227*sp-.233*cp+.319,.617-2.227*cp-.233*sp)
  this.piston.scale.z=v.length()
  this.piston.quaternion.setFromUnitVectors(this.axis,v.normalize())
  this.sleeve.quaternion.copy(this.piston.quaternion)
  this.nozzle.rotation.set(r.tilt,-r.pan,0,'YXZ')
  for(let j=0;j<2;j++)this.rails[j].position.set((j?1:-1)*(.016+.437*open),0,-.687)
  for(const {jack,foot,z,t} of this.jacks){
   const x=t*(1.142+r.spread*stabilizerReach)
   jack.position.set(x,0,z)
   foot.position.set(x,.352*(1-r.lower)-stabilizerLift*r.lift,z)
  }
 }
}
