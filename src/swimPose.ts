import * as T from 'three'
import {abs,clamp,cos,lerp,max,min,sin,smooth} from './math'
import type {Cast} from './cast'
import {surface} from './bathPlan'
import {linkJoint} from './roadRider'
import {Swimmer} from './shortCourse'

const root=new T.Object3D(),body=new T.Object3D(),arm=new T.Object3D(),lower=new T.Object3D()
const head=new T.Object3D(),piece=new T.Object3D()
const from=new T.Vector3(),foot=new T.Vector3(),hint=new T.Vector3(),d=new T.Vector3()
const down=new T.Vector3(0,-1,0)
const out=new T.Matrix4(),world=new T.Matrix4()
const PI=Math.PI
export const build=[.977,1.056,1.026,.988,1.047,1.024]
function readyBone(cast:Cast,k:number,a:T.Vector3,b:T.Vector3,l:number){
 piece.position.copy(a);d.subVectors(b,a)
 piece.scale.set(1,d.length()/l,1)
 piece.quaternion.setFromUnitVectors(down,d.normalize())
 piece.updateMatrix();out.multiplyMatrices(root.matrix,piece.matrix)
 cast.write(k,out)
}
/** Body space is rotated onto the water around the hip. Left and right
 * shoulders alternate around its long axis, with a bent-elbow recovery.
 * At the block, the toes stay planted while the knees tuck. */
export function swimmerPose(cast:Cast,a:Swimmer,t:number,wait:boolean){
 const start=a.dive,done=a.finish>0
 const onDeck=!a.ready
 const punch=onDeck?0:smooth(.006,.272,start)
 const fly=onDeck?0:smooth(.006,.49,start)
 const entered=smooth(.523,.845,start)
 const turn=a.turn>0?clamp(a.ageTurn/(a.ageTurn+a.turn)):0
 const roll=sin(turn*PI),finish=done?smooth(0,.652,t-a.finish):0
 const phase=a.angle,beat=cos(phase),tuck=onDeck?(wait?.94:.568):1-punch
 const swimming=a.strokes>0?(1-smooth(.619,1.313,a.age))*(1-smooth(.133,.432,turn))*entered*(1-finish):0
 const breath=swimming*smooth(.3,.922,sin(phase-1.046))*(a.gas?.421:.968)
 const h0=1.798-.182*tuck
 const diveArc=.517*4*clamp(start/.667)*(1-clamp(start/.667))
 const v=surface-.026+.035*sin(phase*2)*swimming-.056*roll-.251*finish
 const slide=sin(smooth(.584,1.341,start)*PI)*.244
 const y=lerp(h0,v,smooth(.09,.72,start))+diveArc-slide
 const scale=build[a.id]
 root.position.set(a.x,0,a.z)
 root.rotation.set(0,-a.yaw,0)
 root.scale.setScalar(scale)
 root.updateMatrix()
 const yawRoll=.437*beat*swimming+.185*breath
 const setting=lerp(-.907,-1.355,tuck)
 const dive=-1.483-.566*sin(PI*smooth(.258,.885,start))
 const back=-1.449+.044*sin(phase*2)
 let bend=lerp(lerp(setting,dive,fly),back,entered)
 bend-=turn*PI
 bend=lerp(bend,-.297,finish)
 body.position.set(0,y/scale,0)
 body.rotation.set(bend,yawRoll,0,'XYZ');body.updateMatrix()
 world.multiplyMatrices(root.matrix,body.matrix)
 cast.write(0,world)
 head.position.set(0,.522,-.019)
 head.rotation.set(lerp(.442,.213,punch)+breath*.148,-1.161*breath,-.11*beat*swimming)
 head.updateMatrix();out.multiplyMatrices(world,head.matrix);cast.write(1,out)
 for(const j of [-1,1]){
  const k=j<0?2:6
  from.set(j*.089,.014,0).applyMatrix4(body.matrix)
  const kick=sin(a.kick+PI*(j===1?1:0)),length=.731-.294*roll
  const lifted=.131*kick*entered+.04*roll
  const axis=-bend-PI*.5
  const legZ=cos(axis)*length
  const legY=sin(axis)*length
  const r=a.dive>=.21?1:punch
  foot.set(j*(.116+.04*(1-punch)),
   lerp(1.05/scale,from.y+legY+lifted,r),
   lerp(j*.153,from.z+legZ,r))
  hint.set(j*.052,-.677,-.951)
  const knee=linkJoint(from,foot,hint,.396,.344)
  readyBone(cast,k,from,knee,.396)
  readyBone(cast,k+1,knee,foot,.344)
  piece.position.copy(foot);piece.scale.setScalar(1)
  piece.rotation.set(lerp(0,bend-.742,punch),0,j*.079)
  piece.updateMatrix();out.multiplyMatrices(root.matrix,piece.matrix)
  cast.write(j===-1?10:11,out)
  const sweep=phase+(j>0?PI:0)
  const recovery=max(0,-sin(sweep))
  const elbow=max(0,sin(sweep))*.861+recovery*1.185
  const catchAt=PI-sweep
  const reach=lerp(1.87,PI,punch)+roll*.55
  const moving=reach+Math.atan2(sin(catchAt-reach),cos(catchAt-reach))*swimming
  const swing=swimming>.96?catchAt:moving
  arm.position.set(j*.179,.414,0)
  const angle=lerp(swing,.316+.146*sin(t*2.73),finish)
  const opening=lerp(.127,.073,punch)+swimming*(.206+.579*recovery)+.601*finish
  arm.rotation.set(angle,0,j*opening,'XYZ');arm.updateMatrix()
  lower.position.set(0,-.273,0)
  lower.rotation.set(elbow*swimming+.198*(1-punch)+finish*.783,j*.12*swimming,-j*(.269*swimming+.094))
  lower.updateMatrix()
  out.multiplyMatrices(world,arm.matrix);cast.write(k+2,out)
  out.multiply(lower.matrix);cast.write(k+3,out)
 }
}
