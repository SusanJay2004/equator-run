import {clamp,dist,heading,lerp,offset,smooth,wrap,type Pose} from '../math'

// In metres from the wheels. The posts telescope before the scissor
// frame comes up. The palms sit one handle radius above its centre.
export const railHeight=(tend:number)=>.869-.492*tend

// A trolley follows a path in metres. The first vertex is the loading
// position, and negative distances run straight inside the vehicle.
// Round sharp corners in a bounded part of the checked walking corridor.
export class StretcherPath{
 readonly line:Pose[]
 readonly length:number
 readonly marks=[0]
 constructor(route:Pose[],readonly yaw:number){
  const lerpAt=(a:Pose,b:Pose,u:number):Pose=>({
   x:lerp(a.x,b.x,u),z:lerp(a.z,b.z,u),y:lerp(a.y,b.y,u),yaw
  })
  let pts=route
  for(let pass=0;pass<2;pass++){
   const more=[pts[0]]
   for(let k=1;k<pts.length;k++){
    const a=pts[k-1],b=pts[k]
    const w=Math.min(.228,.165/Math.max(.01,dist(a,b)))
    if(k>1)more.push(lerpAt(a,b,w))
    if(k<pts.length-1)more.push(lerpAt(a,b,1-w))
   }
   more.push(pts.at(-1)!)
   pts=more
  }
  this.line=pts
  for(let j=1;j<pts.length;j++)this.marks.push(this.marks[j-1]+dist(pts[j-1],pts[j]))
  this.length=this.marks.at(-1)!
 }
 point(s:number):Pose{
  const a=this.line[0]
  if(s<0)return {...offset(a,this.yaw,-s),y:a.y,yaw:this.yaw}
  if(s>=this.length)return {...this.line.at(-1)!}
  let lo=0,hi=this.line.length-1
  while(hi-lo>1){
   const n=(hi+lo)>>1
   if(this.marks[n]>s)hi=n
   else lo=n
  }
  const p=this.line[lo],q=this.line[hi]
  const f=(s-this.marks[lo])/Math.max(.00001,this.marks[hi]-this.marks[lo])
  return {x:lerp(p.x,q.x,f),y:lerp(p.y,q.y,f),z:lerp(p.z,q.z,f),yaw:this.yaw}
 }
 bearing(s:number){
  const inward=heading(this.point(Math.min(this.length,s+.258)),this.point(s-1.12))
  return this.yaw+smooth(.182,1.732,s)*wrap(inward-this.yaw)
 }
 // Broken pavement or a late arrival must not spin a person in place.
 align(facing:number,goal:number,dt:number){
  return facing+clamp(wrap(goal-facing),-2.381*dt,2.381*dt)
 }
}
