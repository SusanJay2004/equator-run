import {abs,along,at,clamp,cos,heading,max,min,offset,P,polyLength,Pose,sin} from './math'
import {ramps,World} from './world'
import {layout,StuntJudge,type Arch} from './stuntJudge'
export {targetScore,meetTime,trickText,type Arch,type Trick} from './stuntJudge'

export const meetStart:Pose={...at(170,470),yaw:Math.PI/2,y:0}
// The first ramp belongs to the city. Two temporary ramps are installed
// along the expressway and the finishing straight during the exhibition.
export class StuntRun extends StuntJudge{
 path:P[]
 length:number
 gates:Arch[]
 launch:Pose[]
 launchPads:typeof ramps
 constructor(private w:World){
  super(meetStart)
  const road=w.road.curves[0].slice().reverse()
  this.path=[meetStart,at(900,470),road[0].b,...road.map(e=>e.a),at(-520,322)]
  this.length=polyLength(this.path)
  this.gates=layout.map(([s,type,x])=>({...this.pose(s,x),s,type,r:type==='finish'?9.82:type==='apex'?5.6:type==='launch'?3.184:7.24}))
  this.launch=[1905,3405].map(d=>this.pose(d))
  this.launchPads=ramps.concat(this.launch)
 }
 pose(s:number,side=0):Pose{
  const q=along(this.path,clamp(s,0,this.length))
  const yaw=heading(along(this.path,max(0,s-7)),along(this.path,min(this.length,s+7)))
  const b=offset(q,yaw,0,side)
  return {...b,yaw,y:this.w.ground(b)}
 }
 // Bend the guide through offset apexes before the slalom, not along
 // the middle of the highway. Special gates keep the unshifted centre.
 guide(s:number){
  let side=0
  for(const q of this.gates)if(q.type==='apex'&&abs(s-q.s)<101){
   const a=along(this.path,q.s)
   side+=((q.x-a.x)*cos(q.yaw)+(q.z-a.z)*sin(q.yaw))*(1-abs(s-q.s)/101)
  }
  return this.pose(s,side)
 }
}
