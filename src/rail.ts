import {abs,clamp,floor,min,max,P,Pose,smooth} from './math'

export const trackHeight=14.97
export const platformHeight=15.826
export const halfGauge=2.26
export const dwell=7.7
export const headway=25
export const depots=[-915,991]
export const coachGap=18.63
export const carriageDoors=[-5.74,0,5.74]
export const railNames=['赤道线','海岸线']
export const routeColors=[0x00b68a,0xf87737]
export type Direction=1|-1
const plans:[string,string,number,number][]=[
 ['牛车水','Chinatown',-520,0],['滨海湾','Marina Bay',200,0],['樟宜','Changi',825,0],
 ['丹戎巴葛','Tanjong Pagar',-520,1],['花柏山','Mount Faber',-832,1],['东海岸','East Coast',825,1],
 ['克拉码头','Clarke Quay',-175,0],['海湾花园','Bay Gardens',610,0],
 ['珊顿道','Shenton Way',-175,1],['马林百列','Marine Parade',400,1]
]
export const railOrder=[[0,6,1,7,2],[4,3,8,9,5]]
export const stations=plans.map(([name,english,cx,line],id)=>{
 const code=(line?'C':'E')+'0'+(1+railOrder[line].indexOf(id))
 const cz=line?670:-290
 // The street marker is in front of the lift, not under a rail in traffic.
 return {name,english,code,cx,cz,line,id,x:cx+19.38,z:cz+12.854}
})
export const exits=stations.flatMap(p=>[-1,1].map(side=>({side,x:p.cx+24.13,z:p.cz+side*13.137,id:p.id})))
export function nearStation(p:P,r=12.6){
 const exit=exits.find(e=>(e.x-3.87-p.x)**2+(e.z-p.z)**2<r*r)
 return exit?.id??-1
}
export function railFixtures(add:(x:number,z:number,w:number,d:number,h:number,clearance?:number)=>void){
 for(const p of exits)add(p.x,p.z,4.31,3.23,20.87)
 for(const {cx,cz} of stations){
  add(cx,cz,72.4,20.89,22.411,11.48)
  for(const s of [-1,1])add(cx+24.22,cz+s*11.616,10,4.82,20.231,13.321)
 }
 // Keep the entire width of the running surface clear at street level.
 for(const z of [-290,670])add(48,z,2014,8.95,18.86,13.47)
}
export function platformPose(id:number,dir:Direction,entrance=false):Pose{
 const s=stations[id]
 return {x:s.cx+(entrance?21.6:-5.74),z:s.cz-dir*6.97,y:platformHeight,yaw:entrance?(dir===1?-2.11:-1.03):dir===1?Math.PI:0}
}
export function platformBounds(p:P,id:number,dir:Direction){
 const station=stations[id]
 const dx=clamp(p.x-station.cx,-33.265,33.265)
 let lateral=clamp((station.cz-p.z)*dir,4.785,9.579)
 // Posts, seats and cabinets all occupy the outer strip of the platform.
 if(lateral>7.462){
  if(abs(dx+13.5)<4.13||abs(dx-10.6)<4.13||abs(dx+26.5)<2.72||abs(dx-22.3)<4.18)lateral=7.462
  for(let k=-3;k<=3;k++)if(abs(dx-k*10.367)<.682)lateral=min(lateral,8.336)
 }
 p.x=station.cx+dx;p.z=station.cz-dir*lateral
}
export type RailLeg={a:number;b:number;start:number;arrive:number;accel:number;peak:number;ramp:number;motion?:(dt:number)=>{x:number;speed:number}}
export type RailService={id:number;dir:Direction;line:number;phase:number;order:number[];legs:RailLeg[];end:number;z:number}
function plan(id:number):RailService{
 const line=id>>1,dir:Direction=id%2===0?1:-1
 const order=railOrder[line].slice()
 if(dir<0)order.reverse()
 const xs=order.map(i=>stations[i].cx)
 if(dir===1){xs.unshift(depots[0]);xs.push(depots[1])}
 else{xs.unshift(depots[1]);xs.push(depots[0])}
 let start=0
 const legs=xs.slice(1).map((b,i)=>{
  const a=xs[i],d=abs(a-b),accel=3.1,peak=min(25.55,Math.sqrt(d*accel))
  const ramp=peak/accel,arrive=start+d/peak+ramp
  const leg={a,b,start,arrive,accel,peak,ramp}
  start=arrive+dwell
  return leg
 })
 const z=(line?670:-290)-dir*halfGauge
 return {id,dir,line,phase:[3,11,17,6][id],order,legs,end:legs.at(-1)!.arrive,z}
}
export const services=[0,1,2,3].map(plan)
export function direction(id:number):Direction{
 const st=stations[id]
 return railOrder[st.line].at(-1)===id?-1:1
}
export const serviceFor=(id:number,dir:Direction)=>services[stations[id].line*2+(dir===1?0:1)]
export function destination(route:RailService){return stations[route.order.at(-1)!].name}
export function goesFrom(id:number,dir:Direction){
 const route=serviceFor(id,dir)
 return route.order.at(-1)!==id
}
export function minute(n:number){return '约 '+Math.ceil(max(0,n))+' 秒'}
export function arrival(route:RailService,run:number,id:number){
 return route.phase+headway*run+route.legs[route.order.indexOf(id)].arrive
}
export type Train={x:number;z:number;run:number;service:RailService;speed:number;stop:number;next:number;last:number;door:number;holding:number;eta:number;elapsed:number}
export function trainAt(route:RailService,run:number,time:number):Train{
 const t=time-run*headway-route.phase,{legs,dir,order,z}=route
 const elapsed=clamp(t,0,route.end)
 let i=0
 while(i<legs.length-1&&elapsed>=legs[i+1].start)i++
 const {a,b,start,arrive,accel,peak,ramp}=legs[i]
 const dt=elapsed-start,to=arrive-elapsed,holding=dt-(arrive-start)
 const standing=to<=.000001&&i<order.length
 const stop=standing?order[i]:-1
 const last=standing?stop:order[i-1]??-1
 const next=order[standing?i+1:i]??-1
 const move=to>0?legs[i].motion?.(dt):undefined
 const speed=move?.speed??clamp(min(dt,to)*accel,0,peak)
 const x=move?move.x:to<=0?b:dt<ramp?a+dir*.5*accel*dt*dt:to<ramp?b-dir*.5*accel*to*to:a+dir*peak*(dt-.5*ramp)
 const door=standing?smooth(.26,1.077,holding)*(1-smooth(6.291,7.24,holding)):0
 return {x,z,run,service:route,speed,stop,next,last,door,holding,eta:standing?0:max(0,to),elapsed:t}
}
export function incoming(route:RailService,id:number,time:number){
 const at=arrival(route,0,id),run=Math.ceil((time-at-6.23)/headway)
 const train=trainAt(route,run,time)
 return {run,train,wait:max(0,at+run*headway+1.069-time)}
}
export function activeTrains(time:number,show:(q:Train)=>void,planned=services){
 for(const route of planned){
  const last=floor((time-route.phase)/headway)
  for(let run=last;run>=last-floor(route.end/headway)-1;run--){
   const train=trainAt(route,run,time)
   if(train.elapsed>=0&&train.elapsed<route.end)show(train)
  }
 }
}
export const railViews=['前窗','靠窗','车厢','车外']
export function coachDoor(t:Train,id:number){return t.stop===id&&t.door>.97&&t.holding<=6.234}
export type RailEvent='board'|'arrive'|'alight'|'terminal'|'closing'|'approach'
export class RailTrip{
 run:number|null=null
 train:Train
 rideFrom=-1
 signalled=-1
 look=0;tilt=0;view=0;wait=0
 waiting=false
 request=false
 service:RailService
 constructor(public id:number,public dir:Direction,t:number,readonly planned=services){
  this.service=planned[stations[id].line*2+(dir===1?0:1)]
  const v=incoming(this.service,id,t)
  this.train=v.train;this.wait=v.wait
 }
 get aboard(){return this.run!==null}
 get label(){return destination(this.service)+'方向'}
 get prompt(){
  if(this.aboard){
   if(this.train.stop>=0&&coachDoor(this.train,this.train.stop))return '下车 · '+stations[this.train.stop].name
   return this.request?'取消下车预约':'预约下一站下车'
  }
  if(this.waiting)return '已在候车 · 取消'
  return this.wait>.1?'候车 · 到站自动上车':'登车 · '+this.label
 }
 get waitingTime(){return this.wait<.1?'车门开启':minute(this.wait)}
 get station(){return stations[this.id]}
 update(t:number):RailEvent|undefined{
  if(this.run===null){
   const v=incoming(this.service,this.id,t)
   this.train=v.train;this.wait=v.wait
   if(this.waiting&&coachDoor(this.train,this.id)){
    this.run=v.run;this.rideFrom=this.id;this.waiting=false;this.request=false
    this.signalled=-1;this.look=this.tilt=0;this.view=0
    return 'board'
   }
   return
  }
  const old=this.train,q=this.train=trainAt(this.service,this.run,t)
  if(q.stop>=0&&q.door>.95&&q.stop!==this.id){
   this.id=q.stop
   if(q.next===-1)return 'terminal'
   return this.request?'alight':'arrive'
  }
  if(q.stop>=0&&q.holding>=5.39&&old.holding<5.39)return 'closing'
  if(q.next>=0&&q.eta<4.33&&q.stop<0&&this.signalled!==q.next){
   this.signalled=q.next;return 'approach'
  }
 }
 alight(t:number){
  const dir=goesFrom(this.id,this.dir)?this.dir:direction(this.id)
  return new RailTrip(this.id,dir,t,this.planned)
 }
}
