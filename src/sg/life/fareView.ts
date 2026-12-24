import {lerp,dist2,sin,cos,clamp,smooth} from '../../math'
import {B} from '../cut'
import {M} from '../costume'
import {Performer} from '../performer'
import type {CityScene} from '../cityScene'
import type {NightCab} from './nightCab'
import {touchDoor} from './touchDoor'
import {Props} from './props'
import type {BufferGeometry} from 'three'

function tintHair(g:BufferGeometry,hair:number){
 const t=g.getAttribute('tint'),m=g.getAttribute('surface')
 if(!t||!m)return
 for(let i=0;i<t.count;i++){
  const v=m.getX(i),next=v===M.hair||v===M.braid||v===M.roots?hair:undefined
  if(next!==undefined)t.setXYZ(i,(next>>16)/255,((next>>8)&255)/255,(next&255)/255)
 }
}
// An independent rig allows the passenger to be lit by passing headlights,
// visible through glass and present when the driver enters photo mode.
export class FareView extends Props{
 constructor(v:CityScene,work:NightCab){
  super(v)
  const {cast,d,spots}=v,a=work.trip,n=a.n
  const id=[0,1,0,3,2,1][n],swatch=a.fare.swatch
  const style={n,palette:swatch,skin:swatch[7],hair:[0x312523,0x231922,0x17151e,0x77716e,0x261b20,0x231920][n],age:[.83,0,0,1,0,0][n]}
  const guest=new Performer(id,cast.f,cast.words,cast.data,false,style)
  const group=guest.group
  for(const o of guest.face.meshes)tintHair(o.geometry,style.hair)
  d.scene.add(group)
  this.cleanup.push(()=>guest.dispose())
  const height=[.936,.998,.98,1.019,.957,1.047][n]
  let wave=0,last=0
  this.frame.push((clock,p)=>{
   const t=a.passenger(work.p),k=t.fold
   group.visible=dist2(p,t)<145**2&&!(t.seat>.94&&v.sim.follow.hide)
   if(!group.visible)return
   if(!t.seat){
    const h=work.i.pavement.at(t.x,t.z,t.y,.52)
    if(Math.abs(h-t.y)<.62)t.y=lerp(h,t.y,k)
   }
   const slide=.076*smooth(.67,1,t.seat)
   const lean=t.reach*(1-k)*(1-a.door)
   group.position.set(t.x-slide*sin(work.p.yaw)+.159*lean*cos(work.p.yaw),t.y+.291*k+work.p.heave*k,t.z+slide*cos(work.p.yaw)+.159*lean*sin(work.p.yaw))
   group.rotation.set(work.p.grade*k,-t.yaw,work.p.bank*k,'YXZ')
   group.scale.setScalar(lerp(height,.891,k))
   const talk=a.line?clamp(.34+.541*sin(clock*13)+.29*sin(clock*23)):0
   guest.pose({clock,phase:t.step,speed:t.speed,seated:k,look:t.gaze,talk})
   const b=guest.flex
   b[B.waist].rotation.x+=.038*k-.552*t.duck-.251*lean
   b[B.crown].rotation.x-=.242*t.duck
   const distance=Math.sqrt(dist2(p,t))
   const attention=smooth(5.31,9.868,distance)*(1-smooth(34,57,distance))
   const want=t.wave?attention*(.938+.062*cos(clock*4.23)):0
   wave=clock<last?want:lerp(wave,want,1-Math.exp(-(clock-last)*8.1));last=clock
   if(t.wave){
    const yaw=Math.atan2(p.x-t.x,t.z-p.z)-t.yaw
    b[B.crown].rotation.y-=clamp(Math.atan2(sin(yaw),cos(yaw)),-.65,.65)
    b[B.crown].rotation.x-=.064
   }
   for(const j of [B.armL,B.armR]){
    const s=j===B.armL?-1:1
    b[j].rotation.x-=.611*k
    b[j+1].rotation.x-=.313*k
    if(s<0){
     b[j].rotation.x+=.721*t.reach
     b[j].rotation.z-=.927*t.reach
     b[j+1].rotation.x+=.263*t.reach
    }else{
     b[j].rotation.z+=1.056*wave
     b[j].rotation.x+=.516*wave
     b[j+1].rotation.z+=(1.754+.218*cos(7*clock))*wave
     b[j+1].rotation.x-=.189*wave
     b[j+2].rotation.z+=(.337+.177*sin(clock*6.91))*wave
     b[j+2].rotation.y-=1.3*wave
    }
   }
   touchDoor(guest,work.p,a.door,t.reach,k>.48)
   if(k<.76)guest.contact(spots,t.y,1.-k)
  })
 }
}
