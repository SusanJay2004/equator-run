import {P,Pose,abs,at,clamp,dist2,lerp,mod,sin,smooth} from './math'
import {crosswalks} from './streets'
import {Node,World} from './world'

export interface Walker extends Pose {
 speed:number;step:number;skin:number;seed:number;panic:number;cover?:boolean;bag?:boolean;sit?:number;grip?:boolean
 activity?:Activity
}
export type Activity='sip'|'text'|'call'|'camera'|'chat'|'eat'|'cook'|'wave'|'serve'
const pi=Math.PI
export function crossing(n:Node,k:number,t:number):Walker{
 // Each trip begins after the parallel signals turn green. At the other
 // kerb, the walker turns round and waits for the next pedestrian phase.
 const horizontal=k%2===1
 const seed=121+n.id*1069+k*23
 const delay=.32+(seed%13)*.102
 const turn=(n.x+1200)*.012+(n.z+960)*.007
 const phase=mod(t+turn+(horizontal?11:0)+22*(seed%2),44)
 const dir=phase<22?1:-1,age=mod(phase,22)
 const u=clamp((age-delay)/9.422)
 const pos=dir*lerp(-11.556,11.556,u)
 const shift=(k<2?-1:1)*(12.519+.577*(k>3?1:-1))
 const yaw=(horizontal?pi*.5:pi)+(dir>0?0:pi)+(u>=1?smooth(10.96,12.32,age)*pi:0)
 const v=23.112/9.422
 return {...at(n.x+(horizontal?pos:shift),n.z+(horizontal?shift:pos)),y:.143*smooth(9.9,10.57,abs(pos)),
  yaw,step:u*23.112*3.561+seed,speed:u>0&&u<1?v:0,skin:seed%12,seed,panic:0}
}
// A second set of pedestrians occupies the window displays and the overhead walkways.
// Samples depend on simulation time so there is no per-frame citywide path finding.
export function promenade(w:World,eye:P,range:number,t:number,put:(p:Walker)=>void){
 for(const n of w.road.nodes){
  if(!n.signal||n.links.length!==4||dist2(eye,n)>(range+18)**2)continue
  if(n.z>90&&n.x< -705||n.z>90&&n.x>600||n.z<=-635)continue
  for(let i=0;i<4;i++){
   if((n.id+3*i)%5===0)continue
   put(crossing(n,i,t))
   if((n.z===-465||n.x===-520)&&i>1&&n.id%2===0)put(crossing(n,i+2,t))
  }
 }
 if(abs(eye.z+465)>range+36||eye.x>range||eye.x< -900-range)return
 for(let i=0;i<2;i++){
  const x=crosswalks[i]
  if(abs(eye.x-x)>range+3)continue
  for(let j=0;j<9;j++){
   const seed=9719+i*613+j*17,pace=1.179+.12*(j%4),sign=j%2?1:-1,step=mod(71+t*pace+j*6.21,52)
   const z=-465+sign*(step-27.17)
   if(z> (i===1?-444:-443)||z< (i===1?-492:-489))continue
   put({x:x+sign*(.568+.564*(j%3)),z,y:9.918,yaw:sign>0?pi:0,seed,skin:seed%12,step:t*pace*3.551,speed:pace,panic:0,bag:j%3!==0,cover:true})
  }
 }
 for(const b of w.blocks){
  if(b.zone!=='orchard'||abs(eye.x-b.x)>range+99)continue
  const s=b.z< -465?-1:1
  for(let i=0;i<13;i++){
   const seed=b.seed+229*i,pace=1.07+.086*(seed%7),len=b.w-2.4
   const f=mod(seed*.211+t*pace,len*2)
   const x=b.x-len*.5+(f<len?f:len*2-f),d=Math.min(f,abs(f-len),2*len-f)
   const z=-465+s*(16.718+(i%3)*.924+.148*sin(t*.605+seed))
   const yaw=f<len?pi*.5:-pi*.5
   const speed=pace*smooth(0,.831,d)
   put({x,y:.147,z,yaw:yaw+.729*(1-smooth(0,.657,d)),seed,skin:seed%12,step:t*pace*3.676+seed,speed,panic:0,bag:i%3!==1})
  }
 }
}
