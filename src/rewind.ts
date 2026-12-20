import type {Game} from './game'
import type {Pose} from './math'
import type {Dent} from './finish'
type Moment=Pose&{vx:number;vz:number;vy:number;roll:number;pitch:number;speed:number;steering:number;air:boolean;boost:number;durability:number;wheel:number;wheelie:number;trick:number;frontWheel:number;skid:number;onRamp:boolean;safe:Pose;dents:Dent}
export class Rewind{
 private log:Moment[]=[]
 private sampleAt=0;private accum=0
 active=false
 clear(){this.log.length=0;this.active=false;this.accum=0;this.sampleAt=0}
 apply(g:Game,down:boolean,dt:number){
  const p=g.p
  if(p.mode!=='car'||g.inRun){if(this.log.length||this.active)this.clear();return false}
  if(down&&this.log.length){
   this.active=true;this.accum+=dt*54
   let frame:Moment|undefined
   while(this.accum>=1&&this.log.length){this.accum--;frame=this.log.pop()}
   if(frame){
    Object.assign(p,frame);p.boosting=false;p.impact=0;p.invuln=.72;g.damage=0;g.boost=0
    g.navigate()
   }
   return true
  }
  this.active=false;this.accum=0
  if(!down&&g.t>=this.sampleAt){
   this.sampleAt=g.t+1/30
   const {vx,vz,vy,speed,steering,roll,pitch,air,boost,durability,wheel,wheelie,trick,frontWheel,skid,onRamp,safe}=p
   this.log.push({...p.pose(),vx,vz,vy,speed,steering,roll,pitch,air,boost,durability,wheel,wheelie,trick,frontWheel,skid,onRamp,safe,dents:[...p.dents]})
   if(this.log.length>171)this.log.shift()
  }
  return false
 }
 get seconds(){return this.log.length/30}
}
