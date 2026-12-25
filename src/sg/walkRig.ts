import * as T from 'three'
import {clamp,smooth,lerp,sin,cos} from '../math'
import {B} from './cut'
import type {Performer,Action} from './performer'
import {footing,work,dash} from './stride'

const H=new T.Vector3(),facing=new T.Vector3(),reach=new T.Vector3(),axis=new T.Vector3()
const hinge=new T.Vector3(),bone=new T.Vector3(),rest=new T.Vector3(),direction=new T.Vector3()
const upper=new T.Quaternion(),lower=new T.Quaternion(),link=new T.Quaternion(),order=new T.Euler()
const soles=[0,1].map(()=>({ankle:new T.Vector3(),foot:new T.Quaternion(),open:0}))

// Heel strike, flat support, toe roll and knee recovery. Keep the pivot
// point of the sole in place as the ankle rolls around it. These support
// points come from the tread, rear rim and upturned toe of footwear().
function ankle(m:Performer,p:Action,i:number,amount:number){
 const s=i?1:-1,speed=Math.abs(p.speed)
 const f=p.feet?.[i]??footing(p.phase,speed,s,m.id)
 const q=f.cycle,r=f.running,plant=f.plant
 const swing=clamp((q-plant)/(1-plant))
 const boot=soles[i]
 const pick=smooth(.0,.418,swing)*(1-smooth(.418,.977,swing))
 const lift=(.094+.225*r)*pick
 const tilt=(.178-.117*r)*(1-smooth(0,plant*.184,q)+smooth(.739,.978,swing))-
  (.762+.388*r)*smooth(plant*.641,plant+.056,q)*(1-smooth(.221,.747,swing))
 const pitch=amount*tilt
 const c=cos(pitch),a=sin(pitch)
 const y=Math.max(.108*c+.074*a,.107*c-.156*a,.091*c-.191*a)+.0014
 const pivot=pitch<0?-.157:.074
 const travel=pivot*(1-c)+.107*a
 const rem=i?p.right||0:p.left||0
 const open=f.open
 boot.ankle.set(f.x/m.scale-travel*sin(open),y+(amount*lift+rem)/m.scale,f.ankle/m.scale+travel*cos(open))
 boot.foot.setFromEuler(order.set(pitch,-open,0,'YXZ'))
 boot.open=open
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
 facing.set(target.open+.039*s,.0,-1)
 axis.copy(facing).addScaledVector(direction,-facing.dot(direction)).normalize()
 hinge.copy(direction).multiplyScalar(along).addScaledVector(axis,height)
 upper.setFromUnitVectors(rest.copy(shin.position).normalize(),bone.copy(hinge).normalize())
 lower.setFromUnitVectors(rest.copy(shoe.position).normalize(),reach.copy(direction).multiplyScalar(len).sub(hinge).normalize())
 thigh.quaternion.slerp(link.copy(hip.quaternion).invert().multiply(upper),gain)
 shin.quaternion.slerp(link.copy(upper).invert().multiply(lower),gain)
 shoe.quaternion.slerp(link.copy(lower).invert().multiply(target.foot),gain)
}

// The pelvis leads each step. The ribcage turns towards the supporting
// side and the shoulders counterbalance the hips, independently of gaze.
export function streetPose(m:Performer,p:Action){
 if(!p.street||p.routine||p.seated)return
 const w=1-smooth(.001,.78,Math.max(p.air||0,p.swim||0,p.slide||0,p.crouch||0,p.portrait||0))
 if(w<=0)return
 const speed=Math.abs(p.speed),s=work(speed),r=dash(speed),rest=w*(1-s)
 const b=m.flex,hip=b[B.pelvis],waist=b[B.waist],chest=b[B.chest]
 const t=p.clock,a=p.phase,C=cos(a),S=sin(a),id=m.id,own=id===1||id===2?-1:1
 const rhythm=t+id*1.174
 const easy=sin(.726*rhythm)+.443*sin(1.82*rhythm)
 const lean=own*(.049+.0062*easy)
 const breath=cos(2.18*rhythm)
 const sway=lerp(lean,S*(.033-.017*r),s)
 hip.position.x=lerp(hip.position.x,sway,w)
 hip.position.z=lerp(hip.position.z,lerp(.016-.004*breath,-.038-r*.019,s),w)
 hip.rotation.z=lerp(hip.rotation.z,lerp(.052*own+.011*easy,-.031*S,s),w)
 hip.rotation.y=lerp(hip.rotation.y,lerp(.153*own+.015*breath,.133*C,s),w)
 waist.rotation.y-=rest*.105*own
 waist.rotation.z+=rest*(-.092*own-.009*easy)
 waist.rotation.x+=rest*(.031-.008*breath)
 chest.rotation.y-=rest*.112*own
 chest.rotation.z-=rest*(.019+.023*own)
 chest.rotation.x-=rest*(.039+.017*breath)
 b[B.crown].rotation.z+=rest*(.037*own+.021*sin(t*.95))
 b[B.crown].rotation.y+=rest*(.136*own+.092*sin(.719*rhythm))
 b[B.neck].rotation.x+=rest*(.038+.027*sin(t*.74))
 for(let i=0;i<2;i++){
  const dir=i?1:-1,arm=B.armL+i*4,k=dir*own
  const fall=.071*sin(rhythm*1.673+k)+.031*cos(rhythm*2.081)
  const relax=rest*(1-smooth(.001,.294,p.greeting||0))
  b[arm].rotation.x+=relax*(.069-k*.119+fall*.47)
  b[arm].rotation.z+=relax*dir*(.052+.037*k)
  b[arm].rotation.y-=relax*dir*.142
  b[arm+1].rotation.x+=relax*(.207+.089*k-fall)
  b[arm+1].rotation.z-=relax*dir*(.081+.043*k)
  b[arm+2].rotation.y-=relax*dir*.18
  b[arm+3].rotation.z-=relax*dir*(.389+.171*k)
  ankle(m,p,i,s)
 }
 const body=lerp(.919-.026*cos(a*2),.928-.062*cos(2*a-1.5),r)
 let high=lerp(.938+.0027*breath,body,s)
 // Gather both legs before solving either one, so the maximum height
 // of the supporting hip is respected even at the lip of a kerb.
 for(let i=0;i<2;i++){
  const foot=soles[i].ankle
  H.copy(b[B.thighL+3*i].position).applyQuaternion(hip.quaternion)
  const reach=m.cut.pelvis-m.cut.ankle+.0005
  const dx=H.x+hip.position.x-foot.x,dz=H.z+hip.position.z-foot.z
  const cap=foot.y-H.y+Math.sqrt(Math.max(.07,reach*reach-dx*dx-dz*dz))
  high=Math.min(high,cap)
 }
 hip.position.y=lerp(hip.position.y,high,w)
 solve(m,0,w)
 solve(m,1,w)
}
