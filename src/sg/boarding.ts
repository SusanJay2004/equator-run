import {clamp,dist2,lerp,offset,smooth} from '../math'
import {platforms} from './busLine'
import type {Island} from './island'
import type {Walker} from './parade'

// The waiting line stays in world metres. Only the last part of a passenger's
// walk follows the *parked* bus, including small errors in angle and position.
export function waitingLine(out:Walker[],eye:{x:number;z:number},i:Island){
 out.length=0
 const bus=i.p
 for(const s of platforms){
  if(dist2(s,eye)>132**2)continue
  const served=i.busIndex===s.number
  const withBus=served&&bus.mode==='car'&&bus.model===8&&dist2(s,bus)<153
  const time=withBus?i.boarding:0
  const person=(id:number,pt:{x:number;z:number},dir:number,seat?:number):Walker=>{
   const seed=59920+s.number*113+id*7
   return {...pt,y:s.y+.169,yaw:dir,seed,seat,look:Math.sin(i.clock*.78+seed)*.334,
    speed:0,phase:seed,idle:1,phone:id%4===2}
  }
  for(let j=0;j<4;j++){
   const h=[1.422,-3.451,2.843,-1.425][j]
   if(j>1&&(s.number+j)%3===1)continue
   out.push(person(j,offset(s.centre,s.yaw,h,-.379),s.yaw+Math.PI/2,.49))
  }
  // An early entrance at the front and centre doors, then the people
  // behind them advance to the step. No walking sideways through the bus.
  for(let j=0;j<5;j++){
   const door=j%3
   const dx=[4.93,.95,-4.794][door]
   const start=offset(s,s.yaw,dx-(j>=3?.69:.0),j>=3?-3.483:-2.628)
   const p=person(j+5,start,s.yaw+Math.PI*.606)
   if(withBus&&time>0){
    const d=offset(bus,bus.yaw,dx,-1.845)
    const dxz=Math.sqrt(dist2(d,start))
    const u=clamp((time-.438-.364*door-(j>2?.94:0))/1.237)
    if(dxz<2.6){
     if(u>=1)continue
     const final=offset(bus,bus.yaw,dx,-.638)
     const step=smooth(.516,1,u),approach=smooth(0,.606,u)
     p.x=lerp(lerp(start.x,d.x,approach),final.x,step)
     p.z=lerp(lerp(start.z,d.z,approach),final.z,step)
     p.y=lerp(p.y,bus.y+.358,step)
     p.yaw=lerp(Math.atan2(d.x-start.x,start.z-d.z),bus.yaw+Math.PI*.5,smooth(.25,.55,u))
     p.speed=smooth(0,.137,u)*1.622
     p.phase+=u*10.81;p.phone=false
    }
   }
   if(i.busIndex<0||s.number>=i.busIndex)out.push(p)
  }
 }
}
