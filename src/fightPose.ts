import * as T from 'three'
import {abs,clamp,cos,lerp,max,sin} from './math'
import type {Fighter} from './spar'

const root=new T.Object3D(),hip=new T.Object3D(),joint=new T.Object3D()
const child=new T.Object3D(),ankle=new T.Object3D()
type Writer={write(j:number,m:T.Matrix4):void}
export function fightPose(actor:Fighter,cast:Writer,scale:number,t:number,rest:number){
 const a=actor,f=a.form,guard=a.guardPose,twist=f.palm?0:f.hand
 const avoid=sin(Math.PI*clamp(a.dodge/.392)),reaction=a.retreat>0?clamp(a.reaction/.076):1
 const hit=a.stagger*reaction,lose=a.hp===0?clamp(a.reaction/.165):0
 const walk=clamp(a.speed/2),stride=sin(a.phase)*walk,breathe=sin(t*5.1)
 const low=.091*avoid+.041*guard+.37*lose+.061*f.wind
 const level=.784+.008*breathe+.017*abs(stride)-low
 const yaw=twist*(f.extend*.594-f.wind*.53)
 root.position.set(a.x,a.y,a.z);root.rotation.set(0,-a.yaw,0);root.scale.setScalar(scale);root.updateMatrix()
 let i=0
 const emit=(o:T.Object3D,parent:T.Object3D)=>{
  o.updateMatrix();o.matrix.premultiply(parent.matrix)
  cast.write(i++,o.matrix)
 }
 hip.position.set(.135*avoid*a.slip,level,.081*hit-.058*f.extend)
 hip.rotation.set(-.138-.143*guard-.16*f.extend+.59*f.kick+.52*hit-.46*lose-.18*rest,yaw+.149,.047*breathe-.233*avoid*a.slip)
 emit(hip,root)
 joint.position.set(0,.538,-.034)
 joint.rotation.set(.081+.279*hit-.229*lose,-yaw*.8-.11,.015*stride)
 emit(joint,hip)
 for(const s of [-1,1]){
  const kicking=f.hand===s&&a.strike?.kind==='kick'
  const kneeUp=kicking?f.wind:0,front=s===-1?1:-1
  // Solve the two segments to keep the supporting foot on the floor while
  // the torso twists, ducks and transfers weight into the striking side.
  const ahead=front*(.202+.122*stride)+.058*guard
  const down=level-.069-max(0,s*walk*cos(a.phase))*.086
  const spread=.106+.082*guard+.093*avoid
  let bend=-2*Math.acos(clamp(Math.hypot(ahead,down,spread)/.806))
  let thigh=Math.atan2(ahead,down)-bend*.5
  if(kicking){
   thigh=lerp(thigh,1.84,kneeUp)
   bend=lerp(bend,-1.92,kneeUp)
   thigh=lerp(thigh,2.152,f.kick)
   bend=lerp(bend,-.176,f.kick)
  }
  joint.position.set(s*.091,level,0)
  joint.rotation.set(thigh,kicking?.125*s:0,s*lerp(spread/.733,-.098,kicking?f.kick:0))
  emit(joint,root)
  child.position.set(0,-.396,0);child.rotation.set(bend,0,0)
  emit(child,joint)
  ankle.position.set(0,-.344,0)
  ankle.rotation.set(kicking?.16:-bend-thigh,s*.096,0)
  ankle.updateMatrix();ankle.matrix.premultiply(child.matrix);cast.write(s<0?10:11,ankle.matrix)
  const punching=!kicking&&(f.palm||s===f.hand)
  const reach=punching?f.extend:0
  const wind=punching?f.wind:0
  const brace=guard*.53+.31*hit
  joint.position.set(s*.187,.412,0)
  const base=.956+.052*breathe+.114*front+brace
  joint.rotation.set(lerp(base-.658*wind-.472*f.kick-.87*lose,2.072,reach),s*(.114+reach*.38),s*(.198+.38*wind+.46*f.kick+.45*hit-.257*reach))
  emit(joint,hip)
  child.position.set(0,-.272,0)
  child.rotation.set(lerp(1.92+.31*guard-.48*hit-.76*lose,.091,reach),.01*s,-s*(.495-.35*reach))
  emit(child,joint)
 }
}
