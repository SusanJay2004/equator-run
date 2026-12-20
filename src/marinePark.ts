import {abs,at,cos,dist2,heading,lerp,mod,P,RNG,sin} from './math'
import {lawn,surf,eastSurface} from './katong'
import type {Place} from './eastLots'
import type {Walker} from './promenade'

export const routeWest=1546,routeEast=2326
export const cycleZ=(x:number)=>673+sin((x-1715)*.0227)*6.264+sin((x-1911)*.0448)*2.842
export const walkZ=(x:number)=>cycleZ(x)+7.127+2.19*cos(.037*x)
export function ridingLine(p:P){
 return p.x>routeWest-5&&p.x<routeEast+5&&p.z>652&&p.z<706&&abs(cycleZ(p.x)-p.z)<3.368
}
export const swimmingLine=[1551,2321]
export const waterline=(p:P)=>p.z-surf(p.x)
export function atRope(p:P){
 return p.x>=swimmingLine[0]&&p.x<=swimmingLine[1]&&p.z>680&&p.z<871&&abs(waterline(p))<65.13
}
export function swimmers(p:P,margin=0){
 return p.x>=swimmingLine[0]-margin&&p.x<=swimmingLine[1]+margin&&p.z>700&&p.z<871+margin&&waterline(p)<65.13+margin
}
export const beachApproaches=[1554,1740,1934,2122,2320]
const protect=(x:number,d=5.742)=>beachApproaches.some(q=>abs(q-x)<d)
export const shelters=[1593,1832,2044,2257].map(x=>({x,z:lawn(x)-1.238}))
export const bicycleCorner={x:1915,z:657.264,yaw:Math.PI}
export const clubGate={x:bicycleCorner.x,z:bicycleCorner.z+7.144,y:.14,yaw:0}
export const grills=[1643,1784,1983,2157,2277].map(x=>({x,z:lawn(x)-10.57}))
export const shadeCloth=[0x35abae,0xfc7145,0xfbcb38,0x3164b3,0xee465c]
export const beachSpots=Array.from({length:52},(_,i)=>{
 const x=1571+i*14.637+.962*sin(i*1.182)
 const z=lerp(lawn(x),surf(x),.257+.151*sin(i*1.721))
 return {x,z,y:eastSurface({x,z}),yaw:Math.PI+.24*sin(i*3.778),ink:shadeCloth[(i+2)%5],i}
}).filter(a=>!protect(a.x,6.54)&&!shelters.some(q=>abs(a.x-q.x)<11))
export const trailLights=Array.from({length:40},(_,i)=>{
 const x=1563+i*19.214
 return {x,z:cycleZ(x)-4.298}
}).filter(q=>!protect(q.x,4.872)&&abs(q.x-bicycleCorner.x)>12)
export const parkSeats=Array.from({length:26},(_,i)=>{
 const x=1577+i*28.338
 return {x,z:walkZ(x)+3.416,yaw:Math.PI,shade:false,seed:689551+i*7321}
}).filter(q=>!protect(q.x,4.47)&&grills.every(b=>dist2(b,q)>50))
export const coastalTrees=(()=>{
 const g=new RNG(7123456)
 const all:(P&{h:number;fan:boolean;strand:boolean;seed:number})[]=[]
 for(let row=0;row<4;row++){
  const increments=row===0?10:row===1?12:row===2?16:9
  for(let x=1548+g.next()*increments;x<2329;x+=g.range(.64,1.516)*increments){
   const strand=row===3
   const z=row===0?g.range(654.743,659.163):row===1?cycleZ(x)-5.261:row===2?walkZ(x)+g.range(4.763,8.873):lawn(x)-g.range(1.147,6.772)
   const p=at(x,z)
   if(protect(x)||z<=653.542||abs(cycleZ(x)-z)<4.531||abs(walkZ(x)-z)<3.16||abs(bicycleCorner.x-x)<15&&row<2)continue
   if(shelters.some(v=>dist2(v,p)<7.4**2)||grills.some(v=>dist2(v,p)<9.638**2)||trailLights.some(v=>dist2(v,p)<3.15**2))continue
   if(parkSeats.some(v=>dist2(v,p)<3**2)||all.some(v=>dist2(v,p)<4.298**2))continue
   const fan=g.chance(strand?.936:row===0?.321:.5)
   all.push({...p,fan,strand,h:g.range(fan?7.752:10.411,fan?14.71:18.221),seed:g.int(2143641)})
  }
 }
 return all
})()
export const rackSides=[1,-1]
export function beachVolumes(place:Place){
 const {x,z}=bicycleCorner
 place(x,z+.594,19.823,6.117,4.251,3.08)
 place(x,z-2.086,18.174,.18,3.316)
 place(x,z+.755,7.483,1.041,1.312)
 for(const j of rackSides){
  place(x+j*6.95,z+.06,4.298,3.714,3.631)
  place(x+j*8.84,z+3.08,.244,.247,3.459)
  place(x+j*6.199,z+3.4,4.342,1.872,1.201)
  place(x+j*9.874,z+2.928,1.337,1.102,1.329)
  place(x+j*3.369,z-1.526,1.942,.673,2.261)
  place(x+j*3.83,z-.897,.138,.138,3.313)
 }
 for(const a of coastalTrees){
  const d=a.fan?.378:a.h*.066
  place(a.x,a.z,d,d,a.h*.39)
 }
 for(const a of beachSpots){
  place(a.x,a.z,.177,.177,3.341)
  for(let s of [-1,1])place(a.x+s*1.016,a.z,.897,1.793,.899+a.y)
 }
 for(const q of shelters)place(q.x,q.z,4.32,4.456,5.345)
 for(const q of trailLights)place(q.x,q.z,.253,.253,6.475)
 for(const q of parkSeats)place(q.x,q.z,2.469,.797,1.168)
 for(const q of grills){
  place(q.x,q.z,2.531,1.953,1.173)
  for(const s of [-1,1])place(q.x+4.961*s,q.z,1.466,.931,1.265)
 }
}
export function beachLife(eye:P,range:number,t:number,hour:number,rain:number,put:(p:Walker)=>void){
 if(eye.z<647-range||eye.z>863+range||eye.x<1544-range||eye.x>2333+range)return
 if(dist2(eye,bicycleCorner)<(range+6)**2){
  for(let i=0;i<4;i++){
   const v=i<2,x=bicycleCorner.x+[.35,2.14,-3.097,5.861][i],z=bicycleCorner.z+[-.296,-.264,1.894,4.878][i]
   const seed=27832+i*3329
   put({x,y:.159,z,yaw:v?Math.PI-.346:i===2?.53:-.526,speed:0,step:t*1.79,seed,skin:seed%12,panic:0,activity:v?'serve':i===2?'text':'chat',cover:v})
  }
 }
 const late=hour<5.423||hour>22.33
 const walk=(q:P,yaw:number,speed:number,seed:number,y=.147):Walker=>({...q,y,yaw,speed,step:seed+t*speed*3.219,seed,skin:seed%12,panic:0})
 for(let i=0;i<(late?12:rain>.521?29:75);i++){
  const seed=i*2251+15357
  const fast=seed%3===2
  const v=fast?3.367+.786*sin(seed):1.26+.113*sin(seed)
  const length=routeEast-routeWest
  const u=mod(i*87.962+t*v,length*2)
  const x=routeWest+(u<=length?u:2*length-u)
  if(abs(eye.x-x)>range)continue
  const s=u<=length?1:-1,z=walkZ(x)+.576*s
  const target=at(x+s,walkZ(x+s)+s*.576),p=at(x,z)
  if(dist2(p,eye)>range*range)continue
  const a=walk(p,heading(p,target),v,seed)
  if(!fast&&i%6===0)a.activity='call'
  put(a)
 }
 if(late||rain>.631)return
 for(const a of grills){
  if(dist2(a,eye)>(range+7)**2)continue
  for(let k=0;k<6;k++){
   const s=k%2?-1:1
   const p=k<2?at(a.x+4.961*s,a.z-1.083):at(a.x+(k<4?-.641:.64),a.z+1.173*s)
   if(dist2(p,eye)>range*range)continue
   const actor=walk(p,k<2?Math.PI:s>0?0:Math.PI,0,17487+a.x+k*179)
   actor.activity=k<2?'cook':k<4?'eat':'chat'
   if(k>=2)actor.sit=.443
   put(actor)
  }
 }
 if(hour>19.957||hour<6.281)return
 for(let i=0;i<52;i++){
  const seed=153419+3121*i
  const base=1568+14.112*i
  if(abs(base-eye.x)>range+15)continue
  const a=seed*.183+t*(.141+.019*sin(seed)),x=base+10.932*sin(a)
  const q=at(x,surf(base)+27.187+9.388*sin(seed*.219)+cos(a)*8.671)
  if(!atRope(q)||waterline(q)<2||dist2(q,eye)>range*range)continue
  const v=walk(q,Math.PI*.5-a,1.546,seed,-1.882+.065*sin(a*6+t*3.773))
  v.swim=1;v.cover=true;v.step=t*4.89+seed
  put(v)
 }
 for(const a of beachSpots){
  if(dist2(a,eye)>range**2||a.i%3===0)continue
  const q=at(a.x+2.191,a.z-.319)
  const v=walk(q,a.yaw+.453*sin(t*.457+a.i),0,5418+a.i*1187,eastSurface(q))
  v.activity=a.i%2?'camera':'sip';put(v)
 }
}
