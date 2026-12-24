import * as T from 'three'
type Cast=Pick<import('./cast').Cast,'write'>
import {abs,clamp,cos,hypot,lerp,max,sin,smooth} from './math'
import {courtFloor,sign} from './shuttle'
import {linkJoint} from './roadRider'
import type {RallyPlayer,RallyView} from './rally'

const anchor=new T.Object3D(),hip=new T.Object3D(),skull=new T.Object3D(),bone=new T.Object3D()
const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0),normal=new T.Vector3()
const from=new T.Vector3(),to=new T.Vector3(),hint=new T.Vector3()
const head=new T.Vector3(),tip=new T.Vector3(),other=new T.Vector3(),axis=new T.Vector3()
const world=new T.Matrix4()
function apply(cast:Cast,k:number,o:T.Object3D){
 o.updateMatrix()
 world.multiplyMatrices(anchor.matrix,o.matrix)
 cast.write(k,world)
}
function align(cast:Cast,k:number,a:T.Vector3,b:T.Vector3,d:number){
 bone.position.copy(a);normal.subVectors(b,a)
 bone.scale.set(1,normal.length()/d,1)
 bone.quaternion.setFromUnitVectors(down,normal.normalize())
 apply(cast,k,bone)
}
function links(cast:Cast,k:number,u:number,l:number){
 const bend=linkJoint(from,to,hint,u,l)
 align(cast,k,from,bend,u);align(cast,k+1,bend,to,l)
}
const reach=.507
export function courtPose(cast:Cast,bat:T.Mesh,p:RallyPlayer,view:RallyView,x:number,z:number,t:number,scale:number){
 const s=sign(p.side),v=hypot(p.vx,p.vz),pace=smooth(.16,4.47,v),stride=sin(p.step*2.063)
 const lift=p.winner?smooth(.13,.537,p.age):0
 const a=p.age,follow=smooth(.05,.256,a)*(1-smooth(.221,.657,a))
 const impulse=(1-smooth(.024,.258,a))*(p.stroke==='smash'?1:.636)
 const incoming=p.side!==view.hitter,ball=view.ball
 const windup=incoming?smooth(4.51,.49,hypot(ball.x-p.x,ball.z-p.z)):0
 const high=smooth(1.432,2.055,ball.y),lead=windup*high
 const direction=clamp((ball.x-p.x)*s*.953,-1,1)
 const wind=sin(t*3.9+p.side)
 const stretch=clamp((p.stretch-.485)*1.537)*impulse
 const mark=view.prepare?.side===p.side?view.prepare:undefined
 const predict=mark?smooth(.181,.005,mark.eta):0
 const jump=.167*max(predict*smooth(1.934,2.25,mark?.target.y||0),lead*.34,smooth(1.996,2.243,p.contact.y)*impulse)
 const crouch=.207*smooth(.95,.382,p.contact.y)*impulse+.087*pace+.05*windup*(1-high)
 const h=.801+.014*wind+.027*pace*abs(stride)-crouch+jump
 anchor.position.set(x,courtFloor+.014,z)
 anchor.rotation.set(0,p.side?Math.PI:0,0);anchor.scale.setScalar(scale);anchor.updateMatrix()
 hip.position.set(.132*p.lean*s*impulse,h,-.209*stretch)
 hip.rotation.set(-.177+.13*lift-.192*pace+.182*lead-.194*follow-.214*stretch,
  -.365*lead+.441*follow-.112*pace*stride,.071*pace*stride-.207*s*p.lean*stretch)
 apply(cast,0,hip)
 skull.position.set(0,.534,-.014).applyMatrix4(hip.matrix)
 skull.rotation.set(clamp((ball.y-h-.587)*.188,-.191,.544),-.334*direction,-.175*p.lean*s*impulse)
 apply(cast,1,skull)
 // Feet stay planted through a split step. A forward lunge widens the
 // stance and the heel rises as weight moves to the racquet side.
 for(const j of [-1,1]){
  const k=j<0?2:6,step=j*stride*pace
  const raised=max(0,-cos(p.step*2.063)*j)*pace
  from.set(j*.084,.003,0).applyMatrix4(hip.matrix)
  const side=v===0?0:s*p.vx/v,front=v===0?0:s*p.vz/v
  to.set(j*(.193+.059*pace+.054*stretch)+side*.235*step,.119+jump+.16*raised,-j*(.118+.268*stretch)+front*.243*step)
  hint.set(j*.32,.1,-1)
  links(cast,k,.396,.344)
  bone.scale.setScalar(1);bone.position.copy(to);bone.rotation.set(-.389*raised,-.127*j,0)
  apply(cast,j<0?10:11,bone)
 }
 from.set(.187,.402,0).applyMatrix4(hip.matrix)
 const ready=.228*windup
 head.set(.325+.192*direction,h+.625+.166*wind,-.778)
 // Split the high backswing from the follow-through. At age zero the
 // centre of the strings coincides with the sampled impact point.
 const ballX=(ball.x-p.x)*s
 const swing=clamp(.404+ballX,-1,1)
 other.set(swing*.62,h+.258+high*.863+.18*windup,lerp(-.693,.389,high))
 head.lerp(other,windup*.938)
 if(lift>.001)head.lerp(other.set(.458,2.114,-.247),lift)
 if(a<.644){
  tip.set((p.contact.x-p.x)*s/scale,p.contact.y/scale,(p.contact.z-p.z)*s/scale)
  const under=1-smooth(.974,1.66,p.contact.y)
  other.set(-.565+.262*under,h+.268+.539*under,-.721)
  tip.lerp(other,smooth(.004,.251,a))
  head.lerp(tip,1-smooth(.214,.644,a))
 }
 if(mark){
  const u=mark.target
  head.lerp(tip.set((u.x-p.x)*s/scale,u.y/scale,(u.z-p.z)*s/scale),predict)
 }
 // Offset the grip laterally for a high contact and roll it under a
 // low shuttle. Solve the two links of the arm to the centre of the grip.
 axis.subVectors(head,from)
 const d=axis.length()
 axis.normalize()
 hint.set(-axis.y,axis.x,-.235)
 hint.addScaledVector(axis,-hint.dot(axis)).normalize()
 const turn=Math.acos(clamp((d*d+reach*reach-.464**2)/max(.0001,2*reach*d),-.22,1))
 axis.multiplyScalar(cos(turn)).addScaledVector(hint,-sin(turn))
 to.copy(head).addScaledVector(axis,-reach)
 // For a fully extended overhead shot allow a small shift of the shoulder.
 normal.subVectors(to,from)
 if(normal.length()>.625){
  to.copy(from).addScaledVector(normal.normalize(),.625)
  axis.subVectors(head,to).normalize()
 }
 hint.set(.615,-1,.466)
 links(cast,8,.273,.309)
 bat.position.copy(to).applyMatrix4(anchor.matrix)
 bat.scale.setScalar(scale);bat.quaternion.setFromUnitVectors(up,axis)
 bat.quaternion.premultiply(anchor.quaternion)
 bat.rotateY(.234*windup-.367*follow)
 bat.visible=true
 from.set(-.187,.402,0).applyMatrix4(hip.matrix)
 to.set(-.43-.325*stretch+.236*follow,h+.31+.277*lead+.443*lift+.103*pace*stride,-.317-ready+.351*stretch)
 if(view.serving&&p.side===view.hitter){
  const hold=mark?smooth(.012,.143,mark.eta):1
  to.lerp(tip.set((ball.x-p.x)*s/scale,ball.y/scale,(ball.z-p.z)*s/scale),hold)
 }
 hint.set(-.529,-1,.327);links(cast,4,.273,.309)
}
