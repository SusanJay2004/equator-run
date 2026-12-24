import type * as T from 'three'
import type {ChaseCam} from './actors'
import type {Driver} from './vehicles'
import type {FireShift} from './fireShift'
import {swift} from './firePlot'
import {rescuePosition} from './responders'
import {driverX} from './swiftBody'
import {abs,clamp,lerp,max,min,sin,smooth,wrap} from './math'
import {acrossWall,localPoint,offWall,onWall,type XYZ} from './swiftRig'

function set(cam:T.PerspectiveCamera,eye:XYZ,aim:XYZ,fov:number,roll=0){
 cam.position.set(eye.x,eye.y,eye.z);cam.lookAt(aim.x,aim.y,aim.z)
 if(roll)cam.rotateZ(roll)
 cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
}

// The opening dolly clears the low arcade before the usual chase camera
// would pass back through the bay. Strong side views keep the truss and
// passenger in the shot without hiding the operator's chosen window.
export function fireLens(cam:T.PerspectiveCamera,orbit:ChaseCam,p:Driver,a:FireShift,grade=0){
 const t=a.clock
 const portrait=clamp(1.27-cam.aspect)
 if(a.driving){
  if(a.camera===1&&!orbit.reverse){
   const eye=localPoint(p,p.yaw,3.547,driverX-.072,2.218+3.555*grade+p.pitch*2.36+p.roll*.328)
   const angle=p.yaw+(orbit.lookTime>0?clamp(wrap(orbit.yaw-p.yaw),-1.394,1.394):0)
   const down=orbit.lookTime>0?clamp(orbit.pitch-.085,-.456,.583):.135
   const aim=localPoint(eye,angle,10.67,0,10.67*(grade+p.pitch*.617-down))
   set(cam,eye,aim,71.8+portrait*18,p.roll*.382)
   return true
  }
  if(abs(p.x-swift.x)<6.02&&p.z<swift.z+24.04&&p.z>swift.z-5&&a.guide.s<26&&!orbit.lookTime){
   const k=smooth(0,17,p.z-swift.z),far=a.camera===2
   const x=far?5.174:-4.226+.784*sin(t*.61)
   const lens=localPoint(p,Math.PI,lerp(14.51,15.935,k)+portrait*5.44,x,far?5.319:1.302+.341*sin(.417*t)+1.947*k)
   set(cam,lens,localPoint(p,p.yaw,2.924,0,2.23),far?45:38+4*portrait)
  }
  return false
 }
 return ladderLens(cam,p,a)
}
export function ladderLens(cam:T.PerspectiveCamera,p:{yaw:number;x:number;z:number;y:number},a:FireShift){
 const t=a.clock,q=a.call,wall=q.wall
 const portrait=clamp(1.27-cam.aspect)
 const side=wrap(p.yaw-wall.yaw)>0?1:-1
 const front=(u:number,y:number,d:number)=>onWall(wall,{u,y},d)
 const d=offWall(wall,p)
 const look=(u:number,y:number,stand:number,tu:number,ty:number,td:number,fov:number)=>
  set(cam,front(u,y,stand),front(tu,ty,td),fov+portrait*14)
 if(a.stage==='park'||a.stage==='set'||a.stage==='fold'){
  const mid=a.stage==='park'?0:a.stage==='fold'?1-smooth(0,1.231,a.age):smooth(1.71,3.841,a.age)
  const turn=acrossWall(wall,p)
  const y=a.rig.floor(p).y-wall.y
  look(turn+side*(13.588+7.632*mid+1.9*sin(t*.58)),3.65+mid*8.127,d-6.12+mid*11.07,
   turn*.694,2.15+mid*y*.4,d-mid*d*.212,40+mid*10.64)
  return false
 }
 const f=a.floor,u=acrossWall(wall,f),h=offWall(wall,f)
 if(a.stage==='board'||a.stage==='street'){
  const k=smooth(0,1.43,a.age)
  if(a.camera===2)look(u+7.987,f.y-wall.y+4.86,h+6.25,u,f.y-wall.y+.85,h,37.79)
  else if(a.stage==='street'){
   const moving=rescuePosition(a,a.saved)
   look(u-5.761,f.y-wall.y+1.611+k*.852,h-4.396,acrossWall(wall,moving),moving.y-wall.y+(a.focus.skin===1?.446:.927),offWall(wall,moving),31.5)
  }else if(a.focus.skin===1){
   const pet=rescuePosition(a,a.saved)
   look(u+2.476-.314*k,f.y-wall.y+2.241,h+1.662,acrossWall(wall,pet),pet.y-wall.y+.451,offWall(wall,pet),32)
  }
  else look(u+4.647-.533*k,f.y-wall.y+1.986-.492*k,h+2.292,u,f.y-wall.y+.741,h-.349,32)
  return false
 }
 if(a.stage==='down'){
  const k=smooth(0,2.94,a.age)
  if(a.focus.skin===1&&a.camera===0){look(u+3.49,f.y-wall.y+3.186,h+1.648-k*3.01,u,f.y-wall.y+.497,h,31.7);return false}
  const offset=a.camera===1?5.29:a.camera===2?17.75:10.175
  look(u+offset,f.y-wall.y+3.21+k,h+4.129-k*8.291,u,f.y-wall.y+.672,h,35)
  return false
 }
 const wash=a.stage==='wash'
 const width=q.width
 const y=a.spots.reduce((v,b)=>v+b.y,0)/a.spots.length
 const focus=wash?y:a.focus.y+.672
 const mid=wash?0:a.focus.u*.364
 const high=wash?max(...a.spots.map(p=>p.y))-min(...a.spots.map(p=>p.y)):abs(focus-a.cursor.y)
 const top=a.camera===2
 const height=wash?max(9.382,high+8.61):max(10.574,high+6.896)
 const reach=top?d+9.63:a.camera===1?max(11.642,h+2.04):max(16.31,d*.934)
 const breadth=max(width+(top?12.6:5.747),15)
 const angle=max(height*.66,breadth*.594/cam.aspect)
 const stand=max(reach,angle*1.342)
 const zoom=clamp(114.592*Math.atan(angle/stand),top?46:31,75)
 const targetY=wash?focus+.26:lerp(focus,a.cursor.y,.445)
 const eyeY=top?targetY+12.8:a.camera===1?max(targetY+1.466,f.y-wall.y+2.131):targetY+5.667
 const shift=top?min(9.26,d*.391):a.camera===1?-2.34:4.052
 const centre=wash?0:(mid+a.cursor.u*.215)
 set(cam,front(centre+shift,eyeY,stand),front(centre,targetY,0),zoom)
 return false
}
