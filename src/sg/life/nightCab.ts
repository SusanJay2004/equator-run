import {CabTrip,cabRadius,type Receipt} from '../../cab'
import {fares,type Fare,type CabStop} from '../../fares'
import {dist,offset,type Pose} from '../../math'
import {stop} from './courses'
import {marks,type Fix} from './story'
import {Run,type Ticket,type WorkHost} from './run'
import {displayTime,moneyText} from './career'
import {metres} from '../places'
import {overlapVehicles,type Body} from '../traffic'

// Left kerb of the served carriageway. Ticket branches retain the original
// writing, but distance and comfort now use current, directed road mileage.
const kerbs:Fix[]=[
 [-822.38,232.69,-61,0.1],[-1964.84,-2663.38,53,9.44],[-500.82,-5337.36,90,3.79],
 [-42.13,-2296.03,127,0.1],[1002.09,-3643.83,39,0.13],[-2520.94,-2262.06,117,11.8],
 [262.86,-438.01,11,0.13],[-493.49,-1.98,-148,0.12],[851.72,375.94,-152,0.12],
 [-992.53,1413.32,12,0.34],[-1302.87,631.34,-138,0.13],[112.82,132.8,14,0.11],
 [-184.88,347.09,146,0.13],[500.72,735.58,123,0.13],[3983.05,-1023.14,85,1.42],
 [14987.96,-7471.22,-156,0.12],[1349.96,-4078.45,38,0.12],[-1061.05,-1576.04,107,0.13]
]
const starts:Fix[]=[
 [-801.43,244.39,-61,0.1],
 [-55.73,-2306.23,127,0.1],
 [258.12,-414.48,11,0.13],
 [-997.35,1436.82,12,0.36],
 [-198.34,327.22,146,0.13],
 [14997.66,-7493.17,-156,0.12]
]
export const fareSites:Fare[]=fares.map((f,n)=>{
 function at(k:number,q:CabStop):CabStop{
  const fix=kerbs[n*3+k],p=marks(fix),y=p.y!
  const curb=offset(p,p.yaw,-.63,-3.11)
  return {...p,name:q.name,y,ped:{...curb,y:y+.105,yaw:p.yaw+1.963}}
 }
 return {...f,pick:at(0,f.pick),extra:at(1,f.extra),finish:at(2,f.finish)}
})
export const fareMarker=(p:CabStop)=>stop([p.x,p.z,p.yaw*180/Math.PI,p.y],p.name,'CAB','car',cabRadius)
function kerbSpace(point:CabStop){
 const area=(ahead:number,side:number,half:number,width:number):Body=>({
  ...offset(point,point.yaw,ahead,side),yaw:point.yaw,y:point.y,half,width,speed:0
 })
 return {lane:[area(.182,-1.476,.921,.558),area(-.398,-2.474,.578,.874)],
  wait:[{...point.ped,speed:0,width:.213,half:.214}]}
}
export class NightCab extends Run{
 private readonly passages
 readonly trip:CabTrip
 readonly start
 readonly name
 receipt?:Receipt
 constructor(h:WorkHost,t:Ticket){
  super(h,t)
  const n=t.id,fare=fareSites[n]
  this.name=fare.title
  this.passages=[kerbSpace(fare.pick),kerbSpace(fare.finish)]
  this.trip=new CabTrip(n,{fare,distance:(a,b)=>this.i.n.route(a,b,{heading:a.yaw})?.length||dist(a,b)})
  this.start={...stop(starts[n],fare.title,'NIGHT FARES'),model:5}
  this.stops=[fare.pick,fare.finish].map(fareMarker)
 }
 override begin(){
  super.begin()
  this.p.color=10;this.p.finish=this.p.power=0
  this.reserve()
 }
 choose(k:0|1){
  const q=this.trip
  if(!q.choose(this.p,k))return false
  if(k)this.stops.splice(1,0,fareMarker(q.fare.extra))
  this.next();this.freeze=false
  this.reserve()
  this.i.follow.kerb=false
  return true
 }
 // The outer walking route passes behind the door. Its forward corner
 // remains usable by bystanders at a busy stop. The inner strip includes
 // the sweep about the left hinge at (-.893,-.947) and the seated hips.
 private freePassage=()=>{
  const q=this.trip
  if(q.extra)return true
  const at=q.target,strip=this.passages[q.picking?0:1].lane
  return this.i.street.landingSpace(at).every(b=>Math.abs(b.y-at.y)>1.74||
   strip.every(area=>!overlapVehicles(area,b,.034)))
 }
 private reserve(){
  const q=this.trip
  const side=this.passages[q.phase==='board'||q.picking?0:1]
  // Mark the lane before the local crowd spawns, and as soon as
  // the fare chooses a route. Waiting for the door animation is too late.
  this.i.doorSpace=q.phase==='bye'?side.wait:
   q.picking||q.phase==='board'||q.phase==='leave'||
   (q.phase==='ride'||q.phase==='parking')&&!q.extra?side.lane:undefined
 }
 private available=(point:Pose)=>{
  const blocks=this.i.trafficNow
  return this.i.access.clear(point,5,blocks)&&this.i.street.near.every(w=>{
   if(Math.abs(w.y-point.y)>1.66)return true
   const dx=w.x-point.x,dz=w.z-point.z,s=Math.sin(point.yaw),c=Math.cos(point.yaw)
   return Math.abs(dx*c+dz*s)>1.242||Math.abs(dx*s-dz*c)>2.697
  })
 }
 act(op:string){
  const p=this.p,a=this.trip
  if(op==='recall'){
   if(a.locked)return true
   if(dist(p,a.target)<29){
    // Turn at the kerb without skipping a leg or paying out twice.
    const fix=offset(a.target,a.target.yaw,-7.18,.24)
    const q={...fix,y:this.i.pavement.wheel(fix.x,fix.z,a.target.y,.86),yaw:a.target.yaw}
    if(this.available(q)){p.place(q);this.i.sync()}
    else if(this.available(a.target)){p.place(a.target);this.i.sync()}
    else {this.h.note('泊车位被挡住了，等前面让开');return true}
   }else{this.i.recall(5);p.color=10;p.finish=p.power=0}
   a.reset(p);return true
  }
  if(op!=='use')return false
  const msg=a.stop(p,this.available,this.freePassage)
  this.reserve()
  if(msg)this.h.note(msg)
  this.freeze=a.locked
  return true
 }
 tick(dt:number){
  const q=this.trip,parking=q.phase==='parking'
  const act=q.update(this.p,dt,parking&&!this.freePassage()?()=>false:this.available)
  this.reserve()
  if(parking&&!q.locked)this.h.note('先让前面过去，再按互动靠边')
  this.freeze=q.locked;this.i.door=q.door
  this.i.follow.kerb=q.phase==='board'||q.phase==='leave'||q.phase==='parking'||q.phase==='bye'||q.choosing
  if(act==='stamp')this.next()
  if(act==='finish'){
   const a=this.db,rc=this.receipt=q.receipt(a.cabs),id=rc.n*2+rc.path
   const record=rc.rating>a.cabs[id]
   a.cabs[id]=Math.max(rc.rating,a.cabs[id]);a.taxi++
   const pay=rc.base+rc.tip+(rc.first?280:0)
   this.finish({win:true,pay,text:q.fare.tokens[rc.path],copy:q.fare.endings[rc.path],record})
  }else if(q.locked&&this.h.nav.goal)this.h.nav.set()
 }
 status(){
  const a=this.trip
  return {header:a.fare.name+'    '+displayTime(a.seconds)+'    '+(a.rating/10).toFixed(1)+' ★',label:a.instruction,
   prompt:a.choosing?'选择行程':a.prompt(this.p),
   body:a.line?a.fare.name+'   '+a.line:'',
   detail:a.locked?a.fare.title:a.picking?'左侧停稳后按互动接客':metres(this.h.nav.left)+'    计价 '+moneyText(a.baseFare),
   meter:a.rating/50}
 }
 override release(){
  super.release()
  this.i.door=0;this.i.doorSpace=undefined;this.i.follow.kerb=false
 }
}
