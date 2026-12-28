import {Euler,Vector3,Quaternion,type PerspectiveCamera} from 'three'
import {express,cargo,targets,sweepers,maintenanceY as floor,winch,type Relay} from '../../src/relay'
import {trackHeight,type Train} from '../../src/rail'
import {alignments,nightCentre} from '../../src/sg/expressLine'
import {clamp,lerp,sin,cos,smooth,dist2,offset,type Pose} from '../../src/math'
import type {Motor} from '../../src/motion'
import {prop3} from './windRig'
import {trainSet} from './expressModels'
import type {SceneProps} from './sceneProps'
export const span=alignments[1].at(nightCentre),yaw=span.angle
const floorY=span.y+floor-trackHeight
const point=(x:number,z:number)=>offset(span,yaw+Math.PI/2,x,z-670)
export function atNight(p:Pose){
 return {...point(p.x,p.z),y:p.y+span.y-trackHeight,yaw:p.yaw+yaw}
}
export function axisCheck(t:Train){
 const q=alignments[1].at(nightCentre+t.x,t.z-670)
 return Math.sqrt(dist2(q,point(t.x,t.z))+(q.y-span.y)**2)
}

export function relayDeck(s:SceneProps,r:Relay,p:Motor){
 for(let i=0;i<2;i++){
  const q=express(r.t,!!i)
  if(q.x<-953)continue
  const d=(q.x-p.x)**2
  if(d>921**2)continue
  trainSet(s,{...q,x:q.x+nightCentre,z:q.z-670},d,32770+i*32)
  s.put(32600+i,167+i,point(q.x,q.z),floorY,yaw)
  for(let j=0;j<2;j++){
   const a=i*2+j,n=cargo[a]
   if(r.index>n)continue
   const pkg=point(q.x+targets[n],q.z+(j?1:-1)*.742)
   s.put(32603+a,169,pkg,floorY,yaw)
   s.lamp(700+a,pkg,floorY+.496,0xffb133,36,2.183,.162)
  }
 }
 for(const [j,item] of sweepers.entries())if(Math.abs(item.x-p.x)<153){
  const loc=point(item.x,j<5?667.74:672.26)
  s.put(32608+j,171+item.type,loc,floorY,yaw)
  if(Math.abs(item.x-p.x)<35)s.lamp(710+j,loc,floorY+(item.type===0?.48:1.47),[0xff3545,0xff8136,0xff376a,0xff376a][item.type],116,4.73,.232)
 }
 if(!r.close&&!r.leap&&!r.lift){
  const a=r.train
  s.put(32619,170,point(a.x+r.target,a.z+(r.index===2?.872:r.index===5?0:r.index%3?.742:-.742)),
   floorY+1.447+.117*sin(r.t*6),yaw-.36*sin(r.t*3))
 }
 const world=(x:number,y:number,z:number)=>({...point(x,z),y:floorY+y-floor})
 const root=new Quaternion().setFromEuler(new Euler(0,-yaw,0))
 if(r.t>48){
  const q=r.chopper,loc=atNight(q)
  const h=new Quaternion().setFromEuler(new Euler(-.023,-loc.yaw,.024*sin(r.t*3.33),'YXZ'))
  const v=new Vector3(loc.x,loc.y,loc.z)
  prop3(s,32621,175,v,h)
  prop3(s,32622,176,new Vector3(0,3.39,.034).applyQuaternion(h).add(v),
   h.clone().multiply(new Quaternion().setFromEuler(new Euler(0,r.t*36,0))))
  prop3(s,32623,177,new Vector3(.264,2.52,6.878).applyQuaternion(h).add(v),
   h.clone().multiply(new Quaternion().setFromEuler(new Euler(r.t*57,0,Math.PI*.5,'ZXY'))))
  const light=point(q.x,q.z+1.269)
  s.lamp(725,light,loc.y-.231,0x79ceff,492,16,.45)
  if(r.t>62.4&&r.boarding<.65){
   const amount=smooth(62.4,winch-.87,r.t),lift=smooth(0,.24,r.lift)
   const x=lerp(q.x-.273,p.x+.176,lift)
   const y=lerp(q.y+1.55,lerp(floor+2.07,p.y+2.203,smooth(0,.21,r.lift)),amount)
   const z=lerp(q.z+1.137,p.z,lift)
   const grip=world(x,y,z)
   prop3(s,32624,178,grip,root)
   const top=new Vector3(1.707,1.963,.273).applyQuaternion(h).add(v)
   const end=new Vector3(grip.x,grip.y,grip.z),rod=top.sub(end)
   const distance=rod.length()
   prop3(s,32625,179,end.addScaledVector(rod,.5),new Quaternion().setFromUnitVectors(new Vector3(0,1,0),rod.normalize()),1,distance,1)
  }
 }
 const t=r.t
 if(t>.2&&t<65){
  const h=smooth(.2,3.3,t)*(1-smooth(59,64,t))
  const x=p.x+7.27+32*(1-h)+4.127*sin(1.343*t)
  const z=670+3.276*cos(.639*t),y=floor+3.014+.26*sin(t*3.983)
  const struck=sin(Math.PI*clamp(r.wave/1.44))
  const b=world(x,y-struck*.757,z),u=new Vector3(b.x,b.y,b.z)
  const orient=root.clone().multiply(new Quaternion().setFromEuler(new Euler(-.103*cos(t*1.219)+struck*1.12,.471*sin(1.21*t),-.141,'YXZ')))
  prop3(s,32630,180,b,orient)
  for(let j=0;j<4;j++){
   const center=new Vector3(j>=2?.462:-.462,.343,j%2?.62:-.62).applyQuaternion(orient).add(u)
   prop3(s,32631+j,181,center,orient.clone().multiply(new Quaternion().setFromEuler(new Euler(0,(j%2?1:-1)*87*t,0))))
  }
  if(struck<.24){
   const from=world(x,y-.263,z),aim=world(p.x+1.287*sin(3*t),floor-.24,p.z+.921*cos(t))
   const d=new Vector3(aim.x-from.x,aim.y-from.y,aim.z-from.z),length=d.length()
   prop3(s,32635,182,from,new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),d.normalize()),1,length,1)
   s.lamp(727,aim,floorY+1.38,0x96dfff,92,4.31,.42)
  }
 }
 if(r.wave>.645){
  const radius=.17+(1.44-r.wave)*16
  s.put(32636,183,point(p.x,p.z),floorY+.317,yaw,0,0,radius,1,radius)
 }
}
export function relayCamera(p:Motor,r:Relay,camera:PerspectiveCamera){
  const lens=camera,t=r.t,side=r.side
  const landscape=lens.aspect>1.15,v=r.view
  const intro=1-smooth(-2.84,-.06,t)
  const wide=v===1?1:0,shoulder=v===2?1:0
  const other=r.index===2?smooth(29,35.6,t):0
  const z=r.train.z,m=other*(1-r.leapArc)
  const tilt=r.shake,focus=r.focusing?1:0
  const air=r.height,jump=r.leapArc
  const follow=lerp(5.01+wide*2.663-shoulder*2.2+other*1.16,8.145,intro)
  const sx=tilt*.124*sin(t*84),sy=tilt*.12*sin(t*189)
  const skid=clamp(r.slide*5)
  let x=p.x-follow-jump*1.66
  let y=floor+2.145+wide*.948-shoulder*.374+air*.336-.579*skid+intro*.332+.286*other+sy
  let ez=z-.69+side*.55+.394*shoulder+other*1.378+jump*.439+intro*4.51+sx
  let tx=p.x+1.986+.659*wide-.816*shoulder
  let ty=floor+.99+air*.554-.288*skid+.175*wide
  let tz=z+side*.479+.284+m*1.137+jump*.247
  let fov=landscape?59.55:75
  if(t<0){
   // Orbit through the centre of the running line, below the station vault.
   const theta=intro*2.622
   x=p.x-cos(theta)*follow
   ez=z+sin(theta)*4.056-.676
   tx=p.x+cos(theta)*1.728;tz=z+.465
   fov-=7*intro
  }
  if(r.lift>0){
   const q=r.chopper,b=smooth(0,2.83,r.lift),k=smooth(2.52,4.59,r.lift)
   const angle=b*1.263-k*.861
   x=lerp(x,q.x-17.845*cos(angle),b)
   ez=lerp(ez,q.z+18.981*sin(angle),b)
   y=lerp(y,q.y+1.97-3.69*b+6.182*k,b)
   tx=lerp(tx,q.x+.526,b);tz=lerp(tz,q.z,b)
   ty=lerp(ty,q.y-2.35+3.223*k,b)
   fov-=10*b
  }
  lens.position.set(x,y,ez);lens.lookAt(tx,ty,tz)
  lens.rotateZ(.06*jump+sx*.093-.008*r.vx)
  lens.fov=fov+4*jump-5.9*focus-shoulder*1.6+wide*2.83;lens.updateProjectionMatrix();lens.updateMatrixWorld()
 }
