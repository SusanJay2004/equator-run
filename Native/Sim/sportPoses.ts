import {sin,smooth,clamp,cos,lerp} from '../../src/math'
import type {Performer} from '../../src/sg/performer'
import type {ShortCourse,Swimmer} from '../../src/shortCourse'
import type {PerspectiveCamera} from 'three'
import {baths} from '../../src/townPlan'
import {offset} from '../../src/math'
import type {Rally} from '../../src/rally'
import type {CourtSession} from '../../src/hoops'
const pi=Math.PI

// New skeleton. Solve from the instep to the hip while the athlete
// coils on the block. Once airborne the rotation moves to the pelvis,
// leaving the head, breathing roll and recovery elbow independent.
export function freestyle(body:Performer,a:Swimmer,t:number,wait:boolean){
 const b=body.flex,scale=body.scale
 const start=a.ready?a.dive:0
 const phase=a.angle
 const released=smooth(.036,.279,start)
 const arc=smooth(.019,.486,start)
 const enter=smooth(.522,.876,start)
 const turn=a.turn>0?clamp(a.ageTurn/(a.ageTurn+a.turn)):0
 const flip=smooth(.021,.971,turn)
 const tuck=sin(flip*pi)
 const stop=a.finish?smooth(0,.73,t-a.finish):0
 const race=a.strokes?(1-smooth(.64,1.34,a.age))*(1-smooth(.006,.291,turn))*enter*(1-stop):0
 const breath=race*smooth(.285,.938,sin(phase-1.09))*(a.gas?.576:1.)
 const h=wait?1.642:1.759+.015*sin(t*2.16+a.id)
 const u=clamp(start/.68)
 const wave=.035*sin(phase*2)*race
 const rise=.486*4*u*(1-u)-.249*sin(smooth(.561,1.288,start)*pi)
 const y=lerp(h,.165+wave-.113*tuck-.23*stop,smooth(.081,.763,start))+rise
 const roll=.452*cos(phase)*race+.183*breath
 const ready=wait?-1.263:-.806+.024*sin(t*1.87+a.id)
 const dive=-1.506-.602*sin(pi*smooth(.281,.871,start))
 let bend=lerp(lerp(ready,dive,arc),-1.466+.04*sin(phase*2),enter)
 // Rotate over the short axis then unroll onto the new heading.
 bend=lerp(bend,-.236,stop)-pi*flip
 const gap=a.ready?smooth(2.84,.4,a.gap)*(.657-.269*stop)+(a.lap&&!a.finish?(1-smooth(.02,.489,a.ageTurn))*(-.638):0):0
 body.group.position.set(a.x,y,a.z+gap*a.direction)
 body.group.rotation.set(0,-a.yaw,0)
 b[0].position.set(0,0,0)
 b[0].rotation.set(bend,pi*flip+roll,0,'XYZ')
 b[1].rotation.set(-.046*(1-released)-.271*tuck,roll*.231,0)
 b[2].rotation.set(-.134*tuck,.147*roll,0)
 b[3].rotation.set(.135*(1-stop),-.35*breath,0)
 b[4].rotation.set(lerp(.432,.109,released)+breath*.146,-.825*breath,-.065*cos(phase)*race)
 const {pelvis,knee,ankle}=body.cut
 const first=Math.hypot(pelvis-knee,.022),second=Math.hypot(knee-ankle,.027)
 for(let i=0;i<2;i++){
  const k=i?1:-1,leg=13+3*i,arm=5+4*i
  const kick=sin(a.kick+i*pi)*enter
  const v=Math.max(.203,(h-.97)/scale-.105)
  const aim=-k*.135+.023
  const d=clamp(Math.hypot(v,aim),.08,first+second-.002)
  const thigh=Math.atan2(aim,v)+Math.acos(clamp((first*first+d*d-second*second)/(2*first*d),-1,1))-.051-ready
  const flex=Math.acos(clamp((first*first+second*second-d*d)/(2*first*second),-1,1))-pi+.115
  b[leg].rotation.set(lerp(thigh,.096+.184*kick+tuck*1.704,released),-k*.053,k*.041)
  b[leg+1].rotation.set(lerp(flex,-.135-.116*sin(a.kick+i*pi-.612)*enter-1.919*tuck,released),0,0)
  b[leg+2].rotation.set(lerp(-thigh-flex-ready,-.923+.138*kick+.883*tuck,released),k*.046,0)
  const sweep=phase+i*pi
  const reach=lerp(wait?2.336:1.601,pi,released)
  const catchAt=pi-sweep
  const recovery=Math.max(0,-sin(sweep))
  const pull=Math.max(0,sin(sweep))
  let angle=reach+Math.atan2(sin(catchAt-reach),cos(catchAt-reach))*race
  angle=lerp(angle,.373+.136*sin(t*2.587),Math.max(stop,tuck))
  const elbow=race*(.774*pull+1.175*recovery)+.145*(1-released)+.704*stop
  const abduct=.048+.094*(1-released)+race*(.159+.652*recovery)+.478*stop+.26*tuck
  b[arm].rotation.set(angle,k*(.108*race-.19*recovery*race),k*abduct,'XYZ')
  b[arm+1].rotation.set(elbow,k*.121*race,-k*(.121+.202*race))
  b[arm+2].rotation.set(.136*pull*race,k*1.243,-k*.065)
  b[arm+3].rotation.set(.034,0,-k*.092)
 }
 body.face.glance(t)
}
export function swimCamera(a:ShortCourse,cam:PerspectiveCamera,shake:boolean){
  const s=a.me,oriented=cam.aspect<1,ratio=clamp(1.1-cam.aspect)
  const dive=s.ready?smooth(.078,.87,s.dive):0
  const flip=smooth(0,1,s.ageTurn/(s.turn+s.ageTurn||1))
  const swivel=s.turn>0?Math.PI*(s.lap+flip):Math.PI*s.lap
  const delay=a.mode==='finish'?smooth(0,1.76,a.arrival):0
  const yaw=swivel+delay*1.812
  const roll=shake?.031*sin(s.kick)*dive:0
  const x=s.x,z=s.z,y=lerp(1.646,.317,dive)
  let fov=51.31+ratio*22
  const behind=4.586+ratio*2.074+.776*(1-dive)
  let cx=x+sin(yaw)*behind,cy=2.523+roll+.623*(1-dive)+delay*1.331,cz=z+cos(yaw)*behind
  let tx=x-sin(yaw)*.84,ty=y,tz=z-cos(yaw)*.895
  if(a.camera===1){
   cx=x+4.873+ratio*1.45;cy=1.449+1.632*(1-dive);cz=z+(1.687+2.68*(1-dive))*cos(yaw)
   tx=x;ty=y;tz=z-.536*cos(yaw)
   fov=oriented?61:37.16+11.*(1-dive)
  }else if(a.camera===2){
   cx=baths.x;cz=baths.z+.286;cy=29.62;tx=cx;tz=baths.z;ty=0
   fov=62.23+ratio*17
  }else if(a.camera===3){
   const lens=.693+.084*sin(s.angle)
   cx=x-lens*sin(swivel);cz=z-lens*cos(swivel)
   cy=y+.292+.072*cos(s.angle*2)*dive+roll
   tx=cx-sin(swivel)*5;tz=cz-cos(swivel)*5;ty=cy+.09-.37*(1-dive)
   fov=77.52+ratio*23
  }
  cam.position.set(cx,cy,cz);cam.lookAt(tx,ty,tz);cam.fov=fov
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
export function rallyCamera(a:Rally,cam:PerspectiveCamera,shake:boolean,o={x:0,z:0}){
  const view=a.picture(),ball=view.ball
  const close=cam.aspect<1
  const top=close?1.131:1
  const wobble=shake?a.fx*.162*sin(65*a.time):0
  let x=0,y=7.8,z=15.57,tx=0,ty=1.471,tz=1.514,fov=44
  if(a.replay){
   const d=a.share
   x=9.568+1.153*d;y=3.616+1.738*d;z=6.24-10.27*d
   tx=ball.x*.61;ty=lerp(1.24,ball.y,.534);tz=ball.z*.667
   fov=close?58:39
  }else if(a.camera===1){
   x=view.pair[0].x*.672;y=4.023+ball.y*.128;z=12.85
   tx=ball.x*.28;ty=1.361;tz=1.137
   fov=52.4
  }else if(a.camera===2){
   x=0;y=16.961;z=6.132;tz=1.058;ty=.375;fov=55
  }
  cam.position.set(o.x+x*top,(y+wobble)*top,o.z+z*top)
  cam.lookAt(o.x+tx,ty,o.z+tz)
  cam.fov=fov+clamp(1.19-cam.aspect,0,.94)*(a.camera===2?13:close?46:26)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
export function shotCamera(h:CourtSession,cam:PerspectiveCamera){
  const p=h.pose,aspect=cam.aspect
  const wide=clamp((aspect-.51)/1.03)
  // Corner threes are right against the sideline. A landscape lens can
  // orbit inwards. A narrow phone needs an over-the-bench shoulder shot.
  const near=Math.abs(h.spot.x)>5
  const arc=smooth(.514,1.534,aspect)
  const q=offset(p,p.yaw,near?-3.736+1.947*arc:-4.271,(h.spot.x>0?-1:1)*(near?.761+1.796*arc:.639))
  const v=offset(p,p.yaw,3.271,.133*arc)
  const rise=h.fly?clamp((h.ball.y-2.73)*.353):0
  const follow=h.fly?smooth(.109,.827,h.age)*(1-smooth(1.864,2.466,h.age)):0
  cam.position.set(q.x,2.037+rise*.246+follow*.452,q.z)
  cam.lookAt(v.x+(h.board.x-v.x)*follow*.622,2.183+rise*1.468+follow*.781,v.z+(h.board.z-v.z)*follow*.622)
  cam.fov=77-wide*21.5+(near?8:0)-follow*8
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
