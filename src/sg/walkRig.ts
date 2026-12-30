import * as T from 'three'
import {clamp,smooth,lerp,sin,cos} from '../math'
import {B} from './cut'
import {placeHands,ribcage} from './grip'
import type {Performer,Action} from './performer'
import {footing,work,dash,bearing,type Footing} from './stride'

const H=new T.Vector3(),facing=new T.Vector3(),reach=new T.Vector3(),axis=new T.Vector3()
const hinge=new T.Vector3(),bone=new T.Vector3(),rest=new T.Vector3(),direction=new T.Vector3()
const spindle=new T.Vector3(),twist=new T.Vector3()
const upper=new T.Quaternion(),lower=new T.Quaternion(),link=new T.Quaternion(),order=new T.Euler()
const reachProbe=new T.Vector3(),lapFrame=new T.Matrix4()
const soles=[0,1].map(()=>({ankle:new T.Vector3(),foot:new T.Quaternion(),open:0,free:0,land:0}))

// Heel strike, flat support, toe roll and knee recovery. Keep the pivot
// point of the sole in place as the ankle rolls around it. These support
// points come from the tread, rear rim and upturned toe of footwear().
function ankle(m:Performer,p:Action,i:number,amount:number){
 const s=i?1:-1,speed=Math.abs(p.speed)
 const f:Footing=p.feet?.[i]??footing(p.phase,speed,s,m.id,p.axisX,p.axisF)
 const q=f.cycle,r=f.running,plant=f.plant
 const swing=clamp((q-plant)/(1-plant))
 const boot=soles[i]
 const side=Math.abs(p.axisX||0),back=Math.max(0,-(p.axisF??1))
 const crest=.416-.021*r
 const liftOff=clamp((.527-plant)/(1-plant))*(1-smooth(3.14,3.82,speed))
 const pick=smooth(liftOff,crest,swing)*(1-smooth(crest,.963-.054*r,swing))
 const lift=(.081+.293*r+.087*smooth(6.02,9.5,speed))*pick*(1.-.127*side-.469*back)
 const tilt=(.178-.087*r)*(1-smooth(0,plant*.184,q)+smooth(.739,.978,swing))-
  (.681+.469*r)*smooth(plant*(.689+.063*r),plant+.048-.034*r,q)*(1-smooth(.221,.747,swing))
 // Backpedalling touches down on the forefoot, then rolls off the heel.
 const heel=.386*smooth(plant*.51,plant+.047,q)*(1-smooth(.137,.363,swing))
 const toes=.221*(1-smooth(0,plant*.32,q)+smooth(.80,.974,swing))
 const pitch=amount*lerp(tilt*(1.-.219*side),heel-toes,back)*(1.-.836*f.shift)
 const c=cos(pitch),a=sin(pitch)
 const y=Math.max(.108*c+.074*a,.107*c-.156*a,.091*c-.191*a)+.0014-.00072*smooth(.055,.39,-pitch)-.0017*smooth(.301,.608,-pitch)*(1-r)
 const pivot=pitch<0?-.157:.074
 const release=r*(1-back)*(1-side)*smooth(.014,.241,swing)
 const travel=(pivot*(1-c)+.107*a)*(1-.527*release)
 const rem=i?p.right||0:p.left||0
 const open=f.open
 boot.ankle.set(f.x/m.scale-travel*sin(open),y+(amount*lift+(f.lift||0)+rem)/m.scale,f.ankle/m.scale+travel*cos(open))
 boot.foot.setFromEuler(order.set(pitch,-open,0,'YXZ'))
 boot.open=open
 // Leave a little length in reserve on the downswing. Without this the
 // knee straightens, holds for a frame, then buckles as the sole plants.
 boot.land=r*amount*(1-side)*(1-back)*(1-smooth(.18*plant,.7*plant,q)+smooth(.702,.845,swing))
 boot.free=smooth(plant,plant+.052,q)*(1-smooth(.818,1,q))
}

// During a quick reversal, one boot can still be anchored in the old
// bearing. Steer the recovering boot around it, keeping the support fixed.
function separateBoots(gain:number){
 const l=soles[0],r=soles[1]
 const dx=r.ankle.x-l.ankle.x,dz=r.ankle.z-l.ankle.z
 const dy=Math.abs(r.ankle.y-l.ankle.y)
 if(dy>.216||Math.hypot(dx,dz)>.46)return
 const theta=(l.open+r.open)*.5,c=cos(theta),s=sin(theta)
 const overlap=.169-(dx*c+dz*s)
 if(overlap<=0)return
 const share=l.free+r.free
 if(share<.0001)return
 const fore=Math.abs(dz*c-dx*s)
 const push=gain*(1-smooth(.155,.216,dy))*(1-smooth(.19,.35,fore))*Math.min(.18,overlap)
 const step=push/Math.max(.395,share)
 l.ankle.x-=c*step*l.free;l.ankle.z-=s*step*l.free
 r.ankle.x+=c*step*r.free;r.ankle.z+=s*step*r.free
}
function solve(m:Performer,i:number,gain:number){
 const b=m.flex,hip=b[B.pelvis]
 const thigh=b[B.thighL+3*i],shin=b[B.kneeL+3*i],shoe=b[B.ankleL+3*i]
 const target=soles[i],s=i?1:-1
 H.copy(thigh.position).applyQuaternion(hip.quaternion).add(hip.position)
 const a=shin.position.length(),d=shoe.position.length()
 direction.subVectors(target.ankle,H)
 const len=clamp(direction.length(),.076,a+d-.00031)
 direction.normalize()
 const along=(a*a+len*len-d*d)/(2*len),height=Math.sqrt(Math.max(0,a*a-along*along))
 // Pole vector points forward and subtly out, towards the second toe.
 const pole=target.open+s*(.043+.094*sin(target.open)**2)
 facing.set(sin(pole),0,-cos(pole))
 axis.copy(facing).addScaledVector(direction,-facing.dot(direction)).normalize()
 hinge.copy(direction).multiplyScalar(along).addScaledVector(axis,height)
 upper.setFromUnitVectors(rest.copy(shin.position).normalize(),bone.copy(hinge).normalize())
 lower.setFromUnitVectors(rest.copy(shoe.position).normalize(),reach.copy(direction).multiplyScalar(len).sub(hinge).normalize())
 // Set the shared lateral axis as well as the direction of each segment.
 // Shortest-arc rotations alone let the shin twist through the kneecap.
 spindle.crossVectors(direction,axis).normalize()
 upper.premultiply(link.setFromUnitVectors(twist.set(1,0,0).applyQuaternion(upper),spindle))
 lower.premultiply(link.setFromUnitVectors(twist.set(1,0,0).applyQuaternion(lower),spindle))
 thigh.quaternion.slerp(link.copy(hip.quaternion).invert().multiply(upper),gain)
 shin.quaternion.slerp(link.copy(upper).invert().multiply(lower),gain)
 shoe.quaternion.slerp(link.copy(lower).invert().multiply(target.foot),gain)
}

// Check the whole tread on narrow, convex surfaces. The centre line
// is sufficient on a conventional kerb.
function penetration(m:Performer,p:Action,i:number){
 if(!p.floorAt)return 0
 const {ankle,foot}=soles[i]
 const clear=(h:number,z:number,x=0)=>{
  reachProbe.set(x,-h,z).applyQuaternion(foot).add(ankle)
  return p.floorAt!(reachProbe.x*m.scale,reachProbe.z*m.scale)/m.scale+.0013-reachProbe.y
 }
 let up=Math.max(0,clear(.107,-.156),clear(.108,.074))
 if(p.onRoof)for(const x of [-.042,.042]){
  up=Math.max(up,clear(.107,-.156,x),clear(.108,.074,x),clear(.101,-.026,x),clear(.091,-.191,x))
 }
 return up
}

// Blending the landing or crouch rotates the shoe away from the
// solved position. Reconstruct the final ankle under the pelvis, then
// remove only penetration. Leave a lifted knee and ankle roll intact.
function supportBoots(m:Performer,p:Action){
 if(!p.onRoof||!p.floorAt)return
 const b=m.flex,hip=b[B.pelvis]
 for(let i=0;i<2;i++){
  const boot=soles[i],j=B.thighL+i*3
  boot.ankle.copy(hip.position)
  boot.foot.copy(hip.quaternion)
  for(let n=j;n<=j+2;n++){
   boot.ankle.add(H.copy(b[n].position).applyQuaternion(boot.foot))
   boot.foot.multiply(b[n].quaternion)
  }
  const up=penetration(m,p,i)
  if(up<=.0005)continue
  boot.ankle.y+=up
  facing.set(0,0,-1).applyQuaternion(boot.foot)
  boot.open=Math.atan2(facing.x,-facing.z)
  solve(m,i,1)
 }
}

// Transition off a bench with both heels loaded. Called immediately
// after the idle pose. Preserve each actor's stance in world space while
// shifting the hips towards the knees and straightening the back.
export function fromBench(m:Performer,weight:number,forward:number,seat:number,clock:number){
 if(weight<=0)return
 const b=m.flex,hip=b[B.pelvis],lean=4*weight*(1-weight)
 hip.position.y=lerp(hip.position.y,seat/m.scale+.101,weight)
 hip.position.z*=1-weight
 // Replace the standing counter-rotation and side lean as the hips
 // take the weight. The arms should have room on both sides of the ribs.
 hip.position.x*=1-.81*weight
 for(const joint of [hip,b[B.waist],b[B.chest]]){
  joint.rotation.z*=1-.68*weight
  joint.rotation.y*=1-.66*weight
 }
 const settle=.5+.5*sin(clock*.683+m.id*1.31)
 hip.rotation.x-=(.073+.023*settle)*weight+.23*lean
 b[B.waist].rotation.x-=.077*weight+.123*lean
 b[B.chest].rotation.x-=(.048+.024*settle)*weight
 b[B.neck].rotation.x+=.084*weight+.146*lean
 b[B.crown].rotation.x+=weight*(.073+.064*sin(clock*1.16))+.076*lean
 ribcage(m)
 for(let i=0;i<2;i++){
  const side=i?1:-1,boot=soles[i]
  boot.ankle.z-=forward/m.scale
  solve(m,i,1)
  const arm=b[B.armL+4*i],elbow=b[B.elbowL+4*i]
  arm.rotation.x=lerp(arm.rotation.x,.438+.044*side+.014*sin(clock*1.75),weight)-.117*lean
  arm.rotation.z=lerp(arm.rotation.z,side*.122,weight)
  elbow.rotation.x=lerp(elbow.rotation.x,1.289-.032*side,weight)-.17*lean
  // Solve both palms against the moving thigh in pelvis space. Thumb
  // inward, fingers over the knee. Unload as the legs take the weight.
  const support=smooth(.112,.891,weight)
  if(support>0){
   const thigh=b[B.thighL+3*i],knee=b[B.kneeL+3*i]
   reach.copy(knee.position).applyQuaternion(thigh.quaternion)
    .multiplyScalar(.759+side*(.019-.033*settle)).add(thigh.position).applyQuaternion(hip.quaternion).add(hip.position)
   reach.y+=.092+.009*(m.id%2)
   reach.x+=side*.009
   facing.set(side*.215,.183,.961).normalize()
   axis.crossVectors(twist.set(0,side,0),facing).normalize()
   twist.crossVectors(facing,axis).normalize()
   link.setFromRotationMatrix(lapFrame.makeBasis(twist,facing,axis))
   placeHands(m,i,reach,link,support,.127,.309+.024*settle,.385)
  }
 }
}

function flightPose(m:Performer,p:Action){
 const flight=p.flight
 if(!flight)return
 const air=smooth(.04,.81,p.air||0)
 if(!air)return
 const b=m.flex,v=flight.vy,k=flight.lead
 const run=smooth(.67,6.23,Math.abs(p.speed))
 const rise=smooth(-1.8,5.81,v),apex=1-smooth(.13,6.14,Math.abs(v))
 const land=smooth(.91,6.646,-v)
 const hips=b[B.pelvis]
 hips.position.lerp(H.set(.014*k*run,.912-.052*apex+.013*land,-.042*run),air)
 const angle=(joint:number,x:number,y:number,z:number)=>{
  const q=b[joint].rotation
  q.set(lerp(q.x,x,air),lerp(q.y,y,air),lerp(q.z,z,air))
 }
 const forward=.045+.058*run+.037*apex
 angle(B.pelvis,-forward,.114*k*run,-.024*k*run)
 angle(B.waist,-.13*run-.087*apex-.044*land,-.157*k*run,.036*k)
 angle(B.chest,.023+.076*rise,-.139*k*run,.052*k*run*rise)
 angle(B.neck,.061*run,.079*k*run,-.027*k)
 angle(B.crown,.07*run+.136*apex-.028*land+(p.pitch||0),.103*k*run,0)
 for(let i=0;i<2;i++){
  const side=i*2-1,lead=side===k
  const leg=B.thighL+i*3,arm=B.armL+i*4
  // The lead knee clears the takeoff while the other foot trails. Both
  // extend before landing. A standing jump tucks both knees together.
  const knee=lead?1.309+.287*apex:.342+.296*apex-.353*rise
  const bend=lead?-1.468-.229*apex:-1.424-.51*apex+.199*rise
  const tuck=.804+.194*apex+.044*k*side
  const hip=lerp(lerp(tuck,knee,run),lead?.439:.297,land)
  const flex=lerp(lerp(-1.352-.194*apex,bend,run),lead?-.403:-.78,land)
  const pitch=lerp(-.446+run*(lead?.158:-.31),lead?.077:-.452,land)
  angle(leg,hip,-.085*side,side*(.082+.037*apex))
  angle(leg+1,flex,0,0)
  angle(leg+2,pitch-hip-flex+forward,-.038*side,-.029*side)
  const lift=lead?-.781-.383*rise-.29*apex:.697+.661*rise+.245*apex
  const swing=lerp(lerp(1.213+.683*rise+.336*apex+side*.138,lift,run),lead?-.647:.054,land)
  angle(arm,swing,side*(.266-.131*land),side*(.193+.226*apex+.413*land+(1-run)*.229))
  angle(arm+1,lerp(lerp(.636,lead?1.277:1.036,run),.656,land),.073*side,-.116*side)
  angle(arm+2,-.067,-.143*side,0)
 }
}

// The pelvis leads each step. The ribcage turns towards the supporting
// side and the shoulders counterbalance the hips, independently of gaze.
export function streetPose(m:Performer,p:Action){
 if(!p.street||p.routine||p.seated)return
 flightPose(m,p)
 const w=1-smooth(.001,.78,Math.max(p.air||0,p.swim||0,p.slide||0,p.crouch||0,p.portrait||0))
 if(w<=0)return supportBoots(m,p)
 const speed=Math.abs(p.speed),s=work(speed),r=dash(speed),rest=w*(1-s)
 const b=m.flex,hip=b[B.pelvis],waist=b[B.waist],chest=b[B.chest]
 const t=p.clock,a=p.phase,C=cos(a),S=sin(a),id=m.id,own=id===1||id===2?-1:1
 const pivot=((p.feet?.[0]?.turn||0)+(p.feet?.[1]?.turn||0))*.5*rest
 const balance=((p.feet?.[0]?.lift||0)-(p.feet?.[1]?.lift||0))*rest
 const rhythm=t+id*1.174
 const easy=sin(.726*rhythm)+.443*sin(1.82*rhythm)
 const lean=own*(.049+.0062*easy)
 const breath=cos(2.18*rhythm)
 const across=p.axisX||0,ahead=p.axisF??1
 const back=Math.max(0,-ahead),side=Math.abs(across),move=s*w
 const lead=move*.725*(p.feet?.[0].toe??bearing(across,ahead))
 // Shift the balance point from heel strike to toe-off, in the direction
 // of motion. A permanent forward offset forces the pelvis down on turns.
 const centre=(.023*cos(a*2-1.963)*s-.013)*r*(1-.741*back-.357*side)
 const sway=lerp(lean,S*(.033-.017*r)-centre*across,s)+balance*.42
 hip.position.x=lerp(hip.position.x,sway,w)
 hip.position.z=lerp(hip.position.z,lerp(.016-.004*breath,-.019+centre*ahead,s),w)
 hip.rotation.z=lerp(hip.rotation.z,lerp(.052*own+.011*easy,-.031*S,s),w)
 hip.rotation.y=lerp(hip.rotation.y,lerp(.153*own+.015*breath,.127*C*ahead,s),w)-lead
 hip.rotation.z+=move*.071*across
 waist.rotation.z+=move*.086*across
 waist.rotation.y+=.367*lead+move*.073*C*side
 waist.rotation.x+=move*(.178*back+.071*side)
 chest.rotation.x+=move*(.087*back+.059*side)
 chest.rotation.y+=.251*lead+move*.049*C*side
 b[B.neck].rotation.y+=.166*lead
 b[B.crown].rotation.y+=.214*lead
 b[B.crown].rotation.x-=move*(.19*back+.09*side)
 b[B.crown].rotation.z-=move*.126*across
 // Angular momentum passes through the waist and rib cage. Let the neck
 // compensate the forward lean so a sprint does not force the eyes down.
 const launch=(p.driveLean||0)*w,corner=(p.crossLean||0)*w
 const brace=Math.hypot(launch,corner)*.5
 waist.rotation.x-=.134*launch+.063*move*smooth(5.7,9.6,speed)*(1-back)
 chest.rotation.x-=.075*launch
 waist.rotation.z-=.167*corner
 chest.rotation.z-=.083*corner
 b[B.neck].rotation.x+=.061*launch+.038*move*smooth(5.7,9.6,speed)*(1-back)
 b[B.crown].rotation.x+=.082*launch
 b[B.crown].rotation.z+=.129*corner
 // Let the shoulders and eyes lead a stationary pivot.
 hip.rotation.y-=.692*pivot
 waist.rotation.y+=.272*pivot
 chest.rotation.y+=.294*pivot
 b[B.neck].rotation.y+=.126*pivot
 waist.rotation.y-=rest*.105*own
 waist.rotation.z+=rest*(-.092*own-.009*easy)
 waist.rotation.x+=rest*(.031-.008*breath)
 chest.rotation.y-=rest*.112*own
 chest.rotation.z-=rest*(.019+.023*own)
 chest.rotation.x-=rest*(.039+.017*breath)
 b[B.crown].rotation.z+=rest*(.037*own+.021*sin(t*.95))
 b[B.crown].rotation.y+=rest*(.136*own+.092*sin(.719*rhythm))
 b[B.neck].rotation.x+=rest*(.038+.027*sin(t*.74))
 // Match shoulder swing to the first harmonic of the opposing knee.
 // The relative timing changes from a long walking support to the very
 // brief ground contact of a sprint. Backpedalling uses a forefoot strike.
 const strideUp=smooth(1.47,3.18,speed)
 const full=smooth(5.7,9.6,speed)
 const reverse=smooth(.068,.605,back)
 const timing=-1.492+.314*strideUp+.831*r-.013*full
 const phase=a+lerp(timing,-1.856+.216*strideUp+.731*r+.129*full,reverse)
 const free=move*(1-smooth(0,.283,p.greeting||0))
 const energy=free*(1-.629*side-.308*back)
 const spread=[.964,1.025,.928,1.058][id]
 const fold=[.052,-.023,.102,-.061][id]
 const counter=energy*((1-2*reverse)*sin(phase+.216)*(.064+.043*r)+(.089-.034*r)*C)
 chest.rotation.y+=counter
 b[B.neck].rotation.y-=counter*.42
 b[B.crown].rotation.y-=counter*.56
 for(let i=0;i<2;i++){
  const dir=i?1:-1,arm=B.armL+i*4,k=dir*own
  const fall=.071*sin(rhythm*1.673+k)+.031*cos(rhythm*2.081)
  const relax=rest*(1-smooth(.001,.294,p.greeting||0))
  b[arm].rotation.x+=relax*(.069-k*.119+fall*.47)
  b[arm].rotation.z+=relax*dir*(.114+.037*k)
  b[arm].rotation.y-=relax*dir*.142
  b[arm+1].rotation.x+=relax*(.207+.089*k-fall)
  b[arm+1].rotation.z-=relax*dir*(.042+.043*k)
  b[arm+2].rotation.y-=relax*dir*.18
  b[arm+3].rotation.z-=relax*dir*(.149+.076*k)
  // A small scapular glide precedes the upper arm. The wrist follows
  // the elbow, sweeping in only after it has passed the belt.
  const pulse=dir*(1-.586*side-.269*back)*(1-2*reverse)
  const lead=pulse*sin(phase+.237)
  const drive=pulse*sin(phase+.022)
  const trailing=pulse*sin(phase-.326)
  const lift=drive*drive
  b[arm].position.z-=free*lead*(.017+.012*r)
  b[arm].position.y+=free*(.007+.005*r)*(lift-.202)+rest*dir*.0057*easy
  const upper=b[arm].rotation,lower=b[arm+1].rotation
  upper.x=lerp(upper.x,-.177+.044*r+(.376+.476*r+.139*full)*drive*spread+.178*r*Math.pow(Math.min(0,drive),2),free)
  upper.y=lerp(upper.y,dir*(.021+.052*r+.076*trailing),free)
  upper.z=lerp(upper.z,dir*(.136+.057*r+.093*side+.216*back*side-(.046+.046*r)*drive),free)
  lower.x=lerp(lower.x,.388+1.087*r+(.139+.079*r+.034*full)*trailing-.079*back+fold,free)
  lower.z=lerp(lower.z,dir*(.051-.036*trailing-.013*r),free)
  const loose=1-smooth(.031,.316,p.greeting||0)
  upper.x+=loose*(.137*launch*drive-.113*brace)
  upper.z+=loose*(.152*brace*dir-.104*corner)
  lower.x+=loose*brace*.178
  b[arm+2].rotation.y+=free*dir*(.031*drive+.063*brace)
  b[arm+2].rotation.x+=free*(.067*trailing-.049*launch)
  b[arm+3].rotation.z-=dir*free*(brace*.152+r*(.186+.092*trailing+fold))
  ankle(m,p,i,s)
 }
 separateBoots(move)
 const body=lerp(.917-(.024+.026*smooth(1.75,2.88,speed))*cos(a*2),.913-.034*cos(2*a-.958),r)-.018*side
 const landing=(p.flight?.compression||0)*w
 let high=lerp(.938+.0027*breath,body,s)-landing*(.14-.039*r)-.044*brace+(p.kerb||0)/m.scale
 waist.rotation.x-=.179*landing
 chest.rotation.x-=.061*landing
 b[B.crown].rotation.x+=.117*landing
 for(let i=0;i<2;i++){
  const arm=b[B.armL+i*4]
  arm.rotation.x-=.328*landing
  arm.rotation.z+=(i?1:-1)*.176*landing
 }
 // Settle over the supporting foot before lowering the body. This keeps
 // the head level on a sudden reversal or a long stride with the foot pinned.
 const reach=m.cut.pelvis-m.cut.ankle+.0005
 let ox=0,oz=0
 for(let i=0;i<2;i++){
  const foot=soles[i].ankle
  H.copy(b[B.thighL+3*i].position).applyQuaternion(hip.quaternion)
  const dx=foot.x-H.x-hip.position.x,dz=foot.z-H.z-hip.position.z
  const dy=high+H.y-foot.y-.018,d=Math.hypot(dx,dz)
  const available=Math.sqrt(Math.max(.018,reach*reach-dy*dy))
  if(d<=available-.155)continue
  // In flight, carry the knee a little higher rather than snapping
  // the trunk toward a straight, non-load-bearing leg. On the ground
  // the horizontal ankle is fixed and the pelvis absorbs the impact.
  const swing=smooth(0,.875,soles[i].free)
  const target=reach-.022*swing-.014*soles[i].land
  const free=swing*move
  if(free>0){
   const h=high+H.y
   const len=Math.hypot(d,h-foot.y)
   const adjust=free*Math.max(0,1-target/Math.max(.09,len))
   foot.x-=dx*adjust;foot.z-=dz*adjust
   foot.y+=Math.max(0,h-foot.y)*adjust
  }
  const shift=.029*Math.tanh(Math.max(0,d-available)/.047)*move*(1-free)/Math.max(d,.01)
  ox+=dx*shift;oz+=dz*shift
 }
 hip.position.x+=ox
 hip.position.z+=oz
 // Gather both legs before solving either one, so the maximum height
 // of the supporting hip is respected even at the lip of a kerb.
 for(let i=0;i<2;i++){
  const foot=soles[i].ankle
  foot.y+=penetration(m,p,i)
  H.copy(b[B.thighL+3*i].position).applyQuaternion(hip.quaternion)
  const dx=H.x+hip.position.x-foot.x,dz=H.z+hip.position.z-foot.z
  const leg=reach-.014*soles[i].land
  const cap=foot.y-H.y+Math.sqrt(Math.max(.07,leg*leg-dx*dx-dz*dz))
  const blend=Math.max(0,.024*soles[i].land-Math.abs(high-cap))
  high=Math.min(high,cap)-blend*blend/Math.max(.00001,.096*soles[i].land)
 }
 hip.position.y=lerp(hip.position.y,high,w)
 for(let i=0;i<2;i++){
  solve(m,i,w)
  if(id!==3)continue
  // The knee and ankle have just been solved in world axes. Carry the
  // split lining over the trailing shin. Cancel lean at the waist so
  // a strong forward drive cannot lever the hem up past the belt.
  const tail=b[B.tailL+i].rotation
  const knee=Math.atan2(hinge.z,Math.max(.11,-hinge.y))
  const heel=Math.atan2(direction.z,Math.max(.12,-direction.y))
  const wind=smooth(.6,9.55,speed)
  const air=.121+.257*wind+s*(.019*sin(t*6.73+i)+.028*cos(2*a-.754))
  const fall=Math.min(.79,Math.max(air,.756*knee-.037,.843*heel-.051))
  tail.x=lerp(tail.x,-fall-hip.rotation.x-waist.rotation.x,w)
 }
 if(w<1)supportBoots(m,p)
}
