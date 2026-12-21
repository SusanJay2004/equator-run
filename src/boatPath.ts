import {at,abs,clamp,cos,dist,heading,lerp,mod,sin,smooth,type P,type Pose} from './math'
import {riverLevel} from './riverPlan'

const marks=[
 [-99.625,-193],[-99.625,-199],[-98.369,-205.57],[-94.614,-211.84],[-93.022,-218.442],
 [-92.832,-225.022],[-93.195,-231.776],[-95.366,-238.444],[-95.079,-243.759],
 [-92.562,-247.334],[-88.731,-248.29],[-84.993,-246.688],[-83.234,-243.259],
 [-83.51,-238.812],[-85.221,-232.25],[-85.979,-225.414],[-85.81,-216.56],
 [-84.202,-209.934],[-81.388,-201.581],[-80.312,-194.382],[-81.084,-186.581],
 [-84.792,-176.518],[-85.775,-169.372],[-85.89,-162.816],[-85.006,-157.073],
 [-85.439,-153.513],[-87.582,-151.282],[-91.049,-151.081],[-93.833,-153.288],
 [-94.07,-156.621],[-93.222,-162.659],[-93.311,-169.344],[-94.475,-175.279],
 [-97.677,-180.547],[-99.374,-186.523]
]
// A closed Catmull–Rom centreline with a small cumulative distance table.
// All passengers, wake, photo marks and cameras use this same clock.
function sample(j:number,t:number):P{
 const a=marks[mod(j-1,marks.length)],b=marks[j],c=marks[(j+1)%marks.length],d=marks[(j+2)%marks.length]
 const at=(i:number)=>b[i]+.5*t*((c[i]-a[i])+t*(2*a[i]-5*b[i]+4*c[i]-d[i]+t*(3*b[i]-3*c[i]+d[i]-a[i])))
 return {x:at(0),z:at(1)}
}
const path:P[]=[at(...marks[0] as [number,number])],steps=[0]
for(let i=0;i<marks.length;i++)for(let j=1;j<=36;j++){
 const p=sample(i,j/36)
 steps.push(steps.at(-1)!+dist(p,path.at(-1)!));path.push(p)
}
export const voyageLength=steps.at(-1)!
export const quayPier=path[0]
export function boatPoint(s:number){
 s=mod(s,voyageLength)
 let i=0,k=steps.length-1
 while(k-i>1){
  const m=(i+k)>>1
  if(steps[m]<=s)i=m
  else k=m
 }
 const a=path[i],b=path[k],t=(s-steps[i])/(steps[k]-steps[i])
 return at(lerp(a.x,b.x,t),lerp(a.z,b.z,t))
}
export type Launch=Pose&{roll:number;pitch:number;s:number;pace:number}
export function boatPose(s:number,time:number,pace=1,passing=false):Launch{
 const point=(q:number)=>{
  const v=boatPoint(q)
  if(passing&&v.x< -89.5){
   const k=1-smooth(8,24,abs(v.z+193))
   v.x=lerp(v.x,-93.73,k)
  }
  return v
 }
 const p=point(s),a=point(s-2.302),b=point(s+2.302)
 const yaw=heading(a,b),rate=smooth(.2,1.8,pace)
 const turn=sin(heading(p,b)-heading(a,p))
 return {...p,y:riverLevel+.039+.037*sin(1.897*time)+.013*cos(time*4.327+s*.17),yaw,s,pace,
  roll:.012*sin(1.793*time+s*.29)-.05*rate*turn,pitch:.005*cos(2.413*time)+.018*turn*rate}
}
export const cruiseSpeed=2.82
export const voyageDuration=voyageLength/cruiseSpeed+4
export function boatAt(t:number,time:number){
 const n=clamp(t,0,voyageDuration)
 const slope=Math.min(n,4,voyageDuration-n)/4
 const s=n<4?n*n/8:n>voyageDuration-4?voyageLength/cruiseSpeed-(voyageDuration-n)**2/8:n-2
 return boatPose(s*cruiseSpeed,time,slope*cruiseSpeed)
}
export function ferries(time:number){
 return [boatPose(0,time,0),boatPose(time*2.344+84.883,time+10,2.344,true)]
}
