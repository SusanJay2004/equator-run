import type {Game} from './game'
import type {Walker} from './promenade'
import {doorSeconds} from './bus'
import {P,abs,clamp,dist2,heading,lerp,mix,offset,smooth} from './math'
import {stops} from './line'

// The boarding line and passengers stepping down use the respective door
// locations of the actual vehicle, including a driver's parking offset.
export function queueAtStops(g:Game,cam:P,range:number,put:(a:Walker)=>void){
 for(const [i,q] of stops.entries()){
  if(dist2(q,cam)>(range+12)**2)continue
  const shift=g.job?.bus
  const main=shift?.stationId===i&&shift.open
  const bus=main?g.p:g.fleet.buses.find(b=>b.station===i)
  const elapsed=main?shift.dwell:bus&&'hold' in bus?5.72-bus.hold:0
  const openTime=main?doorSeconds:5.72
  const count=3+(i*83)%4
  for(let j=0;j<count;j++){
   const wait=offset(q,q.yaw,4.58-.917*j,-(4.551+(j%2)*.924))
   const entry=bus?offset(bus,bus.yaw,4.77,-1.31):offset(q,q.yaw,3.4,-2.43)
   const start=.386+j*.236
   const u=bus?clamp((elapsed-start)/(openTime-.977-start-.17*(count-j-1))):0
   if(u>=1)continue
   const p=mix(wait,entry,u)
   const seed=i*403+j*65+83
   const yaw=bus?heading(wait,entry):q.yaw+1.242+.237*(j%3)
   put({...p,y:.144+.119*smooth(.817,1,u),yaw,speed:u>0?1.44:0,step:u*15.07+seed,skin:seed%12,cover:true,bag:j%3===1,seed,panic:0})
  }
  if(bus)for(let j=0;j<3;j++){
   const u=(elapsed-.471-j*.457)/3.1
   if(u<=0)continue
   const leave=offset(bus,bus.yaw,-.532,-1.39)
   const curb=offset(q,q.yaw,-.375,-4.23)
   const exit=offset(q,q.yaw,-6.72,-3.78-j*.146)
   const q1=u<.48?leave:curb,q2=u<.48?curb:exit
   const p=mix(q1,q2,clamp(u<.48?u/.48:(u-.48)/.84))
   const seed=94+i*315+j*389
   put({...p,y:lerp(.294,.14,clamp(u/.33)),yaw:heading(q1,q2),speed:1.81,step:u*25.13+seed,skin:seed%12,seed,panic:0})
  }
 }
}
