import * as T from 'three'
import type {V} from '../../src/geometry'
import {clamp,mod} from '../../src/math'
import {inShape,type Atlas} from '../../src/sg/atlas'
import {airTaxi,bayRoute,rightLane,alongOrchard} from '../../src/sg/flight'
import type {Harbour} from '../Sim/harbour'
import type {RailArchive} from './railCurve'

type Corridor={points:V[],craft:number,pace:number,parcel?:boolean}
const corridors:Corridor[]=[
 {points:bayRoute,craft:5,pace:27.39},
 {points:rightLane,craft:7,pace:27.39},
 {points:alongOrchard,craft:5,pace:27.39},
 // Give the old camera-relative delivery layer a persistent address
 // per vehicle. Even a helicopter can now follow one around the block.
 {craft:3,pace:7.19,parcel:true,points:[
  [-456,32,954],[-404,26,872],[-351,29,787],[-281,38,677],[-201,32,550],[-208,36,500],
  [-249,33,499],[-332,31,630],[-399,29,741],[-486,38,867],[-503,38,904]]},
 {craft:3,pace:8.57,parcel:true,points:[
  [307,29,-99],[398,26,-192],[619,31,-111],[740,27,13],[690,27,199],[492,42,361],
  [368,36,245],[281,29,59]]},
 {craft:2,pace:6.27,parcel:true,points:[
  [-3187,51,3001],[-3272,62,3184],[-3416,51,3267],[-3494,73,3408],[-3679,76,3298],
  [-3507,63,3027],[-3361,57,2994]]},
 {craft:2,pace:8.9,parcel:true,points:[
  [-759,26,409],[-992,39,569],[-1047,45,716],[-913,36,837],[-812,39,703],[-662,57,498]]},
 {craft:2,pace:7.61,parcel:true,points:[
  [-9068,73,-2248],[-8799,68,-2261],[-8661,78,-1931],[-8741,71,-1694],[-9048,78,-1819]]},
 {craft:1,pace:6.96,parcel:true,points:[
  [-19000,72,-6531],[-18721,79,-6455],[-18653,88,-6199],[-18833,82,-6111],[-19013,81,-6403]]}
]

function clearance(a:Atlas,knots:V[],small:boolean){
 // Survey in plan before applying altitudes. A large change in altitude
 // must never inject a U-turn at the end of a short street segment.
 const curve=new T.CatmullRomCurve3(knots.map(p=>new T.Vector3(p[0],0,p[2])),true,'centripetal')
 curve.arcLengthDivisions=knots.length*92
 const extent=curve.getLength()
 const n=Math.max(144,Math.ceil(extent/2.212))
 const points=Array.from({length:n},(_,k)=>{
  const t=curve.getUtoTmapping(k/n,0)
  const p=curve.getPoint(t)
  const u=t*knots.length,j=Math.floor(u)
  const h=knots[j%knots.length][1],end=knots[(j+1)%knots.length][1]
  p.y=h+(end-h)*(u-j)
  return p
 })
 const wing=small?2.44:7.573
 const margin=small?4.75:13.77
 const sample=[[0,0]]
 for(let j=0;j<12;j++)sample.push([wing*Math.cos(Math.PI*j/6),wing*Math.sin(Math.PI*j/6)])
 for(const p of points){
  p.y=Math.max(p.y,a.height.y(p.x,p.z)+16.)
  for(const [u,v] of sample){
   const x=p.x+u,z=p.z+v
   for(const b of a.cell(x,z).towers){
    const h=a.height.y(x,z)+b.h+margin
    if(h>p.y&&inShape(x,z,b))p.y=h
   }
  }
  if(Math.hypot(p.x-785,p.z-64)<81)p.y=Math.max(78,p.y)
  // Free the steel skywalks built over Robinson and McCallum.
  if(p.x> -526&&p.x< -117&&p.z>425&&p.z<1061)p.y=Math.max(43,p.y)
 }
 const slope=(small?.446:.275)*extent/n
 for(let index=0;index<n*2;index++){
  const i=index%n,j=n-1-i
  points[i].y=Math.max(points[i].y,points[(n+i-1)%n].y-slope)
  points[j].y=Math.max(points[j].y,points[(j+1)%n].y-slope)
 }
 // Bevel changes of grade without losing the clearance envelope.
 for(const span of [11,7,4]){
  const baseline=points.map(p=>p.y)
  for(let i=0;i<n;i++){
   const y=(baseline[mod(i-span,n)]+baseline[(i+span)%n])*.5
   points[i].y=Math.max(points[i].y,y)
  }
 }
 const flight=new T.CatmullRomCurve3(points,true,'centripetal')
 flight.arcLengthDivisions=4*n
 return flight
}
export function flightLines(rail:RailArchive,h:Harbour){
 const templates=[0,1,2].map(style=>airTaxi(h.words,h.f,style))
 for(const [lane,{points,craft,pace,parcel}] of corridors.entries()){
  const curve=clearance(h.atlas,points,!!parcel)
  const length=curve.getLength(),period=length/pace
  const phase=(v:number)=>mod(v/period,1)
  const sample=(t:number)=>curve.getPointAt(phase(t))
  const root=new T.Group()
  const sets=parcel?[2]:[0,1]
  const flights=sets.map(style=>{
   const model=templates[style]
   const ids=Array.from({length:craft},(_,i)=>i).filter(i=>parcel||i%2===style)
   const fleet=new T.InstancedMesh(model.geometry,model.material,ids.length)
   fleet.userData.route=[parcel?'Courier':'AirLink',period,parcel?10:12,parcel?439:1539]
   root.add(fleet)
   return {fleet,ids}
  })
  const orientation=new T.Object3D()
  const dt=parcel?.765:.898
  const march=(seconds:number)=>{
   for(const {fleet,ids} of flights)ids.forEach((id,index)=>{
    const t=seconds+period*(id+.052+.127*lane)/craft
    const p=sample(t),past=sample(t-dt),future=sample(t+dt)
    const dir=future.clone().sub(past).normalize()
    const a=p.clone().sub(past).normalize(),b=future.clone().sub(p).normalize()
    const turn=a.x*b.z-a.z*b.x
    const bank=clamp(turn*pace/(9.81*dt),-.484,.484)
    const size=parcel?1.04+lane%3*.091:id%3===1?1.374:.99
    orientation.scale.setScalar(size)
    const yaw=Math.atan2(-dir.x,-dir.z)
    const lift=Math.asin(clamp(dir.y,-.69,.69))
    const air=parcel?.133*Math.sin(phase(t)*Math.PI*48):.087*Math.sin(phase(t)*Math.PI*24)
    orientation.position.copy(p);orientation.position.y+=air
    orientation.rotation.set(lift-(parcel?.089:.034),yaw,-bank,'YXZ')
    orientation.updateMatrix()
    fleet.setMatrixAt(index,orientation.matrix)
   })
  }
  rail.capture(root,march,()=>0)
  for(const {fleet} of flights)fleet.dispose()
 }
 for(const unit of templates)unit.geometry.dispose()
}
