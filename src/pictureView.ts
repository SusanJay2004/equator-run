import type {RoomDisplay as Display} from './sg/venues/build'
import {abs,clamp,cos,floor,lerp,max,min,offset,P,sin,smooth,wrap} from './math'
import type {Chassis as Driver} from './matinee'
import type {Matinee} from './matinee'
import {Malam} from './malam'
import {RedSet} from './redSet'
import {JadeSet} from './jadeSet'
import {terrace} from './studioRoad'

export class PictureView{
 private jade?:JadeSet
 private red?:RedSet
 private roof?:Malam
 constructor(private d:Display,private prints?:import('three').ShaderMaterial){}
 show(f:Matinee|undefined,p:Driver,photo:boolean,shake:boolean){
  if(!f&&!this.jade&&!this.red&&!this.roof)return
  if(f?.id===0){
   this.jade??=new JadeSet(this.d)
   this.jade.show(f,p)
  }
  if(f?.id===1){
   this.red??=new RedSet(this.d,f.location,this.prints)
   this.red.show(f,p)
  }
  if(f?.onStage){
   this.roof??=new Malam(this.d)
   this.roof.show(f,photo)
  }
  if(this.roof)this.roof.root.visible=!!f?.onStage
  if(this.red)this.red.root.visible=f?.id===1
  if(this.jade)this.jade.root.visible=f?.id===0
  if(!f||photo)return
  if(!f.onStage)this.vehicle(f,p,shake)
 }
 private take(q:P,h:number,v:P,y:number,degree:number,roll=0){
  const cam=this.d.camera
  cam.position.set(q.x,h,q.z)
  cam.lookAt(v.x,y,v.z)
  if(roll)cam.rotateZ(roll)
  cam.fov=clamp(degree+max(0,1.35-cam.aspect)*26,26,90)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private vehicle(f:Matinee,p:Driver,shake:boolean){
  const t=f.elapsed,s=f.strip!,sea=f.id===0,q=s.at(t),cue=f.span(t),track=q.yaw
  const h=sea?1.171:1.012,v=s.at(t+.51),portrait=this.d.camera.aspect<1.112
  const tight=sea?1-smooth(5,32,min(abs(q.z-275),abs(q.z+110))):1-smooth(2,6.42,q.width)
  const narrow=sea?0:f.location?1:max(tight,Number(terrace(q)))
  const bank=shake?(sea?.121*p.roll:clamp(q.turn*.06,-.029,.029))+.004*sin(t*4.317):0
  const lead=clamp(wrap(v.yaw-track),-.82,.82)
  // Replay edits are defined on footage time. Pausing or seeking the print
  // therefore gives the very same frame from any of the four prime lenses.
  const cut=cue&&f.version==='trail'?cue.n:floor((t+.67)/4.727)
  const high=cue?.cue==='leap'||cue?.cue==='paper'
  let cam=f.replay?f.director||([2,1,3,4,1,3,2,4,1,2][cut%10]):1
  if(f.replay&&f.director===0&&high)cam=2
  const yaw=track+.145*lead
  // In narrow conservation streets keep tracking dollies on the
  // carriageway instead of taking the camera through a shop house.
  if(!sea&&f.location&&cam===3&&abs(q.turn)<.131)cam=2
  if(cam===1){
   const mode=f.replay?0:f.camera
   const side=mode===1
   const top=mode===2
   const dist=(sea?10.883:7.875)+(top?3.76:side?-1.167:0)+(portrait?2.131:0)
   const bias=(side?(sea?-3.751:-2.183):0)*(1-.61*narrow)
   const a=offset(p,yaw,-dist,bias)
   const y=top?lerp(sea?7.86:8.417,sea?4.103:6.461,tight):side?sea?1.413:1.057:sea?3.642:2.455
   const u=offset(p,yaw,top?3.741:side?1.427:2.119,lead*(side?.421:.971))
   this.take(a,lerp(q.y,p.y,.818)+y,u,lerp(q.y,p.y,.746)+h+(top?-.644:side?-.162:.111),
    (sea?57:56)+(side?-4:top?-3:0)+clamp((f.rate-.971)*12,-3,4),bank)
  }else if(cam===2){
   const sign=sea?cut%2===0?1:-1:(narrow>.06?.026:Math.sign(-f.bias)||1)
   const cross=sea?9.28:lerp(7.326,.561,narrow)
   const drift=sea?cos(t*.892)*5.441:lerp(-3.53+cos(t*.943)*3.617,-6.319,narrow)
   const u=offset(p,track,drift,cross*sign)
   const y=(sea?2.172:1.287)+.462*sin(t*1.851)
   this.take(u,lerp(q.y,p.y,.671)+y,p,p.y+h*.926,sea?42.11:38.774,bank)
  }else if(cam===3){
   const a=offset(p,track,sea?9.171:6.597,cos(t*.567)*(sea?4.911:2.651-narrow*1.982))
   this.take(a,p.y+(sea?2.422:1.527),p,p.y+h,sea?39.838:35.314,-bank)
  }else{
   const a=offset(p,track,-(sea?7.612:6.529),sin(t*.578)*(sea?6.134:4.932-narrow*3.51))
   const eye=sea?lerp(14.163,4.176,tight):11.619
   this.take(a,q.y+eye,offset(p,track,sea?4.619:2.431),p.y+h,sea?51.757:46.533,bank)
  }
 }
}
