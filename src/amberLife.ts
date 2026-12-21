import {P,Pose,dist,dist2,heading,mod,mix,wrap,max,cos,sin} from './math'
import {amber,amPose,conveyor,beltPose,belts,landing,levels,
 tables,ends,counters,laneU,stairY,shopU,faces,type Bank} from './amberPlan'
import type {Walker,Activity} from './promenade'

type Mark=Pose&{via?:Bank}
type Leg={a:Mark,b:Mark,len:number,time:number,angle:number,seconds:number,step:number,flow?:Bank}
const itineraries:Leg[][]=[]
function circuit(marks:Mark[]){
 const legs:Leg[]=[]
 let time=0,steps=0
 for(const [i,a] of marks.entries()){
  const b=marks[(i+1)%marks.length],len=dist(a,b),angle=heading(a,b),flow=b.via
  const speed=flow?conveyor:1.18+.093*cos(i*.763)
  const seconds=len/speed
  legs.push({a,b,len,time,angle,seconds,step:steps,flow})
  time+=seconds
  if(!flow)steps+=len*1.952
 }
 itineraries.push(legs)
}
function ride(i:number,up:boolean){
 const b=belts[i]
 return [beltPose(b,up),{...beltPose(b,up,2*landing),via:b}]
}
// Two long routes cross on the top bridge. A shopper steps off, walks the
// gallery and takes the other flight down, without cuts at the landings.
for(const s of ends){
 const k=s===-1?0:3,m=s===-1?1:2
 const p=(u:number,v:number,l=0)=>amPose(s*u,v,l)
 circuit([
  p(13.07,14.94),p(s*laneU(belts[k]),14.94),...ride(k,true),
  p(s*laneU(belts[k]),-14.484,1),p(s*laneU(belts[m]),-14.484,1),...ride(m,true),
  p(s*laneU(belts[m]),15.18,2),p(1.09,15.18,2),p(1.09,-15.84,2),
  p(-50.59,-15.84,2),p(-50.59,15.73,2),p(s*laneU(belts[3-m],false),15.73,2),...ride(3-m,false),
  p(s*laneU(belts[3-m],false),-16.05,1),p(s*laneU(belts[3-k],false),-16.05,1),...ride(3-k,false),
  p(s*laneU(belts[3-k],false),15.868),p(6.008,15.868)
 ])
}
for(const l of levels){
 const loop=[amPose(-48.416,-13.414,l),amPose(48.416,-13.414,l),amPose(48.416,13.452,l),amPose(-48.416,13.452,l)]
 circuit(l===1?loop.reverse():loop)
}
const total=(legs:Leg[])=>legs[legs.length-1].seconds+legs[legs.length-1].time
export const crowdPeriods=itineraries.map(total)
export function shopper(id:number,time:number){
 const legs=itineraries[id],t=mod(time,crowdPeriods[id])
 let i=0
 while(i+1<legs.length&&legs[i+1].time<=t)i++
 const {a,b,len,angle,seconds,step,flow,time:start}=legs[i],k=(t-start)/seconds
 const q=mix(a,b,k),delta=(1-k)*seconds
 const turn=wrap(legs[(i+1)%legs.length].angle-angle)*max(0,1-delta/.486)
 const y=flow?stairY(flow,q.z-amber.z):a.y
 return {...q,y,yaw:angle+turn,step:step+(flow?0:k*len*1.952),speed:flow?0:len/seconds}
}
type GuestPose=Pose&Partial<Pick<Walker,'step'|'speed'>>
export function amberLife(eye:P,t:number,hour:number,put:(a:Walker)=>void){
 if(dist2(eye,amber)>186**2)return
 const late=hour<7||hour>23.29
 const visitor=(id:number,p:GuestPose,activity?:Activity,bag=false,sit=0,crew=false,cover=true)=>{
  const seed=11271+id*3461
  put({...p,step:(p.step??0)+seed*.243,speed:p.speed??0,seed,skin:seed%12,activity,panic:0,bag,sit,crew,cover})
 }
 for(let i=0;i<itineraries.length;i++){
  const count=(i<2?18:13)-(late?9:0)
  for(let j=0;j<count;j++){
   const id=i*20+j
   const q=shopper(i,t+((j+.423*sin(id*1.386))*crowdPeriods[i]/count)+i*29.301)
   visitor(id,q,id%11===4?'call':undefined,id%3===1)
   if(j%4===3&&!late){
    const friend=shopper(i,t+((j+.423*sin(id*1.386))*crowdPeriods[i]/count)+i*29.301-1.158)
    visitor(id+100,friend,'chat',id%2===0)
   }
  }
 }
 for(const [n,c] of counters.entries()){
  visitor(n+200,amPose(c.u,c.s*30.742,c.l,c.s===1?0:Math.PI),n===0?'cook':'serve',false,0,true)
  if(!late)visitor(n+204,amPose(c.u+1.352,c.s*27.873,c.l,c.s===1?Math.PI:0),'text',true)
 }
 for(const [i,{u,v}] of tables.entries()){
  if(late&&i%3)continue
  for(const side of ends){
   if(i%4===2&&side<0)continue
   visitor(210+i*2+(side===1?1:0),amPose(u+side,v,0,-side*Math.PI*.5),'eat',false,.477)
  }
  if(i%3===1)visitor(282+i,amPose(u,v+.99,0,0),'sip',false,.477)
 }
 if(!late)for(let i=0;i<30;i++){
  const unit=faces[(i*7)%faces.length],s=(i%4<2?1:-1),l=(Math.floor(i/12)+i*5)%3
  const x=shopU(unit),z=s*21.413
  visitor(307+i,amPose(x,z,l,(s===1?Math.PI:0)+.43*cos(i*2.433)),i%4===0?'camera':i%4===1?'text':'chat',i%3===0)
 }
}
