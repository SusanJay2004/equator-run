import {P,Pose,abs,at,clamp,dist2,lerp,mod,sin,smooth} from './math'
import {crosswalks} from './streets'
import {Node,World} from './world'

export interface Walker extends Pose {
 speed:number;step:number;skin:number;seed:number;panic:number;cover?:boolean;bag?:boolean;sit?:number;grip?:boolean
 activity?:Activity
 regular?:number;crew?:boolean;dance?:number;swim?:number;pulse?:number
}
export type Activity='sip'|'text'|'call'|'camera'|'chat'|'eat'|'cook'|'wave'|'serve'|'play'|'think'
const pi=Math.PI
export const walkSlots=16
export function highStreet(n:P){
 return n.z===-465||n.x===-520&&n.z<275||n.x===400&&n.z< -110||n.z===-110||n.x===-350&&n.z<=465
}
export function crossMask(n:Node){
 if(!n.signal||n.links.length!==4)return 0
 const busy=highStreet(n),edge=n.z>90&&(n.x< -705||n.x>600)||n.z<=-635
 const count=edge?1:busy?4:2
 let mask=0
 for(let i=0;i<4*count;i++)if(i<4||((i*31+n.id*23)%7)>0)mask|=1<<i
 return mask
}
export function walkPhase(n:Node,k:number){
 const horizontal=k%2===1,seed=121+n.id*1069+k*23
 const rank=k>>2
 const clock=(n.x+1200)*.012+(n.z+960)*.007+(horizontal?11:0)+22*((seed+rank)%2)
 const delay=.321+(seed%17)*.065,shift=(k%4<2?-1:1)*(11.391+.721*rank)
 return {horizontal,seed,clock,delay,shift}
}
export function crossing(n:Node,k:number,t:number):Walker{
 // Each trip begins after the parallel signals turn green. At the other
 // kerb, the walker turns round and waits for the next pedestrian phase.
 const {horizontal,seed,clock,delay,shift}=walkPhase(n,k)
 const phase=mod(t+clock,44)
 const dir=phase<22?1:-1,age=mod(phase,22)
 const u=clamp((age-delay)/9.422)
 // Stagger the walk up to the stop line, then continue across the pavement
 // after stepping off the crossing. Pedestrian pairs pass on separate tracks.
 const end=delay+9.422,back=16.3+(seed%8)*.31
 const stride=1.29+.133*(seed%8)
 const out=smooth(end,end+2.34,age),into=smooth(back,back+2.98,age)
 const tail=stride*(out-into)
 const pos=dir*(lerp(-11.556,11.556,u)+tail)
 const yaw=(horizontal?pi*.5:pi)+(dir>0?0:pi)+(u>=1?smooth(end+2.46,back-.212,age)*pi:0)
 const v=23.112/9.422
 const speed=u>0&&u<1?v:stride*(out*(1-out)*2.806+into*(1-into)*2.14)
 const pace=(u*23.112+(out+into)*stride)*3.561
 return {...at(n.x+(horizontal?pos:shift),n.z+(horizontal?shift:pos)),y:.143*smooth(9.9,10.57,abs(pos)),
  yaw,step:pace+seed,speed,skin:seed%12,seed,panic:0,bag:seed%5===2,
  activity:speed===0&&seed%3===0?'text':undefined}
}
// A second set of pedestrians occupies the window displays and the overhead walkways.
// Samples depend on simulation time so there is no per-frame citywide path finding.
export function promenade(w:World,eye:P,range:number,t:number,put:(p:Walker)=>void,hour=18){
 const late=hour<5.9||hour>=23.6,peak=hour>=7&&hour<10||hour>=16.75&&hour<21.3
 for(const n of w.road.nodes){
  if(dist2(eye,n)>(range+18)**2)continue
  const mask=crossMask(n)
  const slots=late?3:peak?walkSlots:hour>11.1&&hour<14?13:9
  for(let i=0;i<slots;i++)if(mask&(1<<i))put(crossing(n,i,t))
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
