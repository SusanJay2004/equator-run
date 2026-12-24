import * as T from 'three'
import {clamp,decay,dist,smooth,heading,offset,turn,lerp,wrap,sin,cos} from '../../math'
import type {Wings,AirGate} from '../../glide'
import type {Motor} from '../../motion'
import {Slipstream,platform} from '../../aerial'
import {cloth,beacon} from '../../wingCloth'
import {L} from '../optics'
import {acrossBay} from '../skyGlide'
import {WingSuit} from './wingSuit'
import type {Stage} from './stage'
const pi=Math.PI
export class DropCamera{
 private suit:WingSuit
 private parachute:T.Mesh
 private gates:T.Mesh[]=[]
 private light:T.Mesh
 private slip:Slipstream[]=[]
 private tips=new T.Group()
 private yaw=-pi/2
 private tilt=.15
 private reset=true
 private roll=0
 private one=false
 private eye=new T.Vector3()
 private centre=new T.Vector3()
 readonly needle=new T.Vector3()
 error=Number.POSITIVE_INFINITY
 next?:AirGate
 constructor(readonly s:Stage,readonly g:Wings,readonly p:Motor,id:number){
  this.suit=new WingSuit(s,id)
  this.parachute=s.model(cloth(id),true)
  this.suit.frame.add(this.parachute)
  const pad=s.model(platform(),true)
  const q=g.plan.target,spot=acrossBay(q)
  pad.position.set(spot.x,q.y-.092,spot.z)
  pad.scale.set(q.r,1,q.r)
  s.scene.add(pad,this.tips)
  for(const side of [-1,1])this.slip.push(new Slipstream(this.tips,side,[.807,1.221,.045],.691))
  for(const m of this.tips.children)m.layers.set(L.ghost)
  this.light=s.model(beacon(false,true),true)
  s.scene.add(this.light)
  for(const v of g.plan.gates){
   const pt=acrossBay(v)
   const m=s.model(beacon(false,false),true)
   m.scale.setScalar(v.r);m.position.set(pt.x,v.y,pt.z)
   m.rotation.y=pi*.5
   s.scene.add(m)
   this.gates.push(m)
  }
 }
 draw(dt:number,ready:boolean,settle:number,clean:boolean){
  const {s,p,g,suit,parachute}=this,t=g.time
  s.reflow()
  const flight=acrossBay(p),direction=p.yaw+pi/2
  const chute=smooth(.039,.992,g.inflate)
  const fly=smooth(.16,.949,t)*(1-settle)
  const open=chute*(1-smooth(.11,1,settle))
  const body=suit.frame
  const helmet=g.firstPerson
  body.visible=!helmet
  body.position.set(flight.x,p.y+.051+.049*fly*sin(t*1.823),flight.z)
  body.rotation.y=-direction
  if(!helmet){
   suit.pose(g,settle)
   parachute.visible=g.inflate>.018&&settle<.971
   if(parachute.visible){
    parachute.scale.set(.081+.919*open,.12+.88*open,.317+.683*open)
    parachute.rotation.set(.024*sin(t*2.363)+.37*(1-open)-.118*g.flap,0,g.bank*.367*open,'ZXY')
    parachute.position.set(-.537*g.bank*open,.921*(1-open),.988*(1-open))
   }
  }
  const guide=!clean&&!settle&&!g.touchdown
  this.tips.visible=fly>.228&&!helmet&&g.inflate<.242
  if(this.tips.visible)for(const b of this.slip)b.update(suit.actor.group,dt,t<.51||this.one,8*t)
  this.gates.forEach((m,i)=>{m.visible=guide&&i>g.index&&i<=g.index+4})
  const ring=g.current
  this.light.visible=guide&&!g.final
  if(this.light.visible){
   const q=acrossBay(ring)
   this.light.scale.setScalar(ring.r)
   this.light.position.set(q.x,ring.y,q.z)
   this.light.rotation.set(0,pi/2,-.256*t,'YXZ')
  }
  const cam=s.camera,vertical=clamp((1.26-cam.aspect)*1.12)
  const target=g.plan.target,altitude=p.y-target.y
  const adjust=g.final?Math.atan2(altitude,dist(p,target)+1.31):0
  const bearing=wrap(heading(p,ring)-p.yaw)
  const yaw=direction+(helmet?0:clamp(bearing,-.471,.471)*.33)
  let pitch=lerp(.202,.146-p.pitch*.727,fly)
  if(g.final)pitch=lerp(pitch,clamp(adjust+.121,.194,.83),.169+chute*.711)
  const cut=this.reset||helmet!==this.one
  this.yaw=cut?yaw:turn(this.yaw,yaw,helmet?21:11,dt)
  this.tilt=cut?pitch:decay(this.tilt,pitch,5.86,dt)
  this.roll=decay(this.roll,g.bank*(helmet?.256:.101),5.17,dt)
  const focus=helmet?lerp(1.645,1.18,fly*(1-chute)):lerp(1.194,1.412+1.863*chute,fly)
  const arm=helmet?0:(4.431+fly*(.407+8.417*open)+vertical*(3.415+open*6.44))
  const lens=offset(flight,this.yaw,helmet?.213+fly*.864:-arm*cos(this.tilt))
  this.eye.set(lens.x,p.y+focus+arm*sin(this.tilt),lens.z)
  if(t<.675&&this.eye.x>997)this.eye.y=Math.max(208.136,this.eye.y)
  cam.position.copy(this.eye)
  const ahead=offset(lens,this.yaw,8)
  cam.lookAt(this.centre.set(ahead.x,this.eye.y-8*Math.tan(this.tilt),ahead.z))
  if(!s.a.g.reduced)cam.rotateZ(this.roll)
  cam.fov=(helmet?83:57.89)+vertical*13+fly*(helmet?6:9)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  this.one=helmet;this.reset=false
  this.next=undefined
  if(guide&&!ready){
   const pt=g.predict(p)
   if(pt){
    const q=acrossBay(pt)
    this.needle.set(q.x,pt.y,q.z).project(cam)
    this.error=pt.error/ring.r
    if(this.needle.z<1&&this.needle.z>-.98)this.next=ring
   }
  }
  s.focus.copy(body.position)
  s.moving={yaw:direction,mirror:-1.37}
  s.draw(dt)
 }
 dispose(){this.suit.dispose();this.s.dispose()}
}
