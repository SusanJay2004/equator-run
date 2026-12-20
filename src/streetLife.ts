import {abs,at,dist2,heading,mod,offset,P,sin,smooth} from './math'
import {stalls,counter} from './food'
import {stallPitch} from './guild'
import {seats,cafes} from './quay'
import {shop} from './atelier'
import type {Seat} from './roads'
import type {Walker,Activity} from './promenade'
import type {World} from './world'
import {neighbourTables,clubId} from './residents'

type Spot=P&{yaw:number;id:number;seed:number}
type Table=P&{yaw:number;seed:number;cover:boolean;quay?:boolean}
export const kitchens:Spot[]=[]
export const dining:Table[]=[]
for(const [i,s] of stalls.entries()){
 const q=counter(s),yaw=s.yaw
 kitchens.push({...q,yaw,id:i,seed:35421+i*673})
 if(!i){
  for(const k of [-3,-2,-1,1,2,3]){
   const dz=k*stallPitch
   kitchens.push({...q,z:q.z+dz,yaw,id:(k+6)%6,seed:34241+433*k})
   dining.push({x:s.x-1.9,z:s.z+dz,yaw:0,seed:72161+k*331,cover:true})
   dining.push({x:s.x-1.9,z:s.z+dz+3.96*Math.sign(k),yaw:0,seed:77513+k*331,cover:false})
  }
 }else if(i!==1)for(const j of [-1,1]){
  dining.push({...offset(q,yaw,5.3,j*3.17),yaw,seed:12933+i*1037+j*132,cover:true})
 }
}
for(const [i,a] of cafes.entries())dining.push({...a,yaw:0,seed:1051+i*157,cover:true,quay:true})
const pi=Math.PI
const waterfront:Seat[]=seats.map((p,i)=>({...p,yaw:pi*.5,seed:14517+i*137,cover:false}))
type Put=(a:Walker)=>void
export function occupation(a:Walker):Activity|undefined{
 if(a.activity)return a.activity
 if(a.panic||a.grip||a.seed<0)return
 const n=(a.seed^(a.seed>>>7))%19
 if(a.sit)return n<9?'text':n<12?'call':n<14?'sip':undefined
 if(a.speed<.1)return n<6?'text':n<8?'call':n<10?'sip':undefined
 if(a.speed<1.64){
  if(n<2)return 'call'
  if(n===5||n===10)return 'text'
  if(n===4)return 'sip'
 }
}
function stationary(q:P,y:number,yaw:number,seed:number,activity?:Activity,sit=0,cover=false):Walker{
 return {...q,y,yaw,speed:0,step:0,skin:seed%12,seed,panic:0,activity,sit,cover}
}
export function streetLife(benches:Seat[],eye:P,range:number,time:number,rain:number,put:Put){
 const near=Math.min(range,70)**2
 function row(list:Seat[],quay:boolean){
  for(const b of list){
   if(dist2(b,eye)>near||b.seed%4===2&&!quay||!b.cover&&rain>.344)continue
   const both=b.seed%3===1
   for(const s of both?[-1,1]:[1]){
    const pos=offset(b,b.yaw,.14,both?.507*s:.063)
    const a=stationary(pos,quay?.174:.148,b.yaw,b.seed+s*731,both?'chat':undefined,quay?.445:.529,b.cover)
    put(a)
   }
  }
 }
 row(benches,false);row(waterfront,true)
 for(const q of kitchens){
  if(dist2(eye,q)>near)continue
  const timeOfDay=time+q.seed%13,pass=(1+sin(timeOfDay*.577))*.5
  const u=smooth(.43,.9,pass)
  const x=-1.027+u*1.663
  const a=stationary(offset(q,q.yaw,1.309,x),.231,q.yaw+.081*sin(timeOfDay*1.28),q.seed,'cook',0,true)
  a.step=timeOfDay*6.11;a.speed=2.13*u*(1-u)*3;a.skin=[0,3,1,8,7,10][q.id]
  put(a)
  const n=q.seed%3+1
  for(let j=0;j<n;j++){
   const seed=q.seed+347+17*j
   const f=3.13+j*.913
   const right=(j%2?2.21:1.34)+.137*sin(seed)
   const b=stationary(offset(q,q.yaw,f,right),.224,q.yaw+pi+.185*sin(time*1.244+seed),seed,j===0?'chat':j===2?'text':'sip',0,j===0)
   b.bag=seed%2===0
   put(b)
  }
 }
 for(const table of dining){
  if(dist2(table,eye)>near||!table.cover&&rain>.45)continue
  for(let i=0;i<4;i++){
   const seatId=(i+table.seed)%4
   if(i>0&&table.seed%4+1<=i)continue
   const q=offset(table,table.yaw,seatId<2?.834:-.834,seatId%2?.834:-.834)
   const seed=table.seed+i*173+1
   put(stationary(q,.2,heading(q,table),seed,seed%5===0?'chat':seed%3===0?'sip':'eat',.539,true))
  }
 }
 if(dist2(eye,shop)<42**2){
  const seller=stationary(at(shop.x+4.184,shop.z+5.03),.183,-.24,74824,'serve',0,true)
  seller.skin=5
  put(seller)
 }
}
// Small groups pause in the forecourts of larger buildings. Seats and
// passages are generated from the same coordinates as the street geometry.
export function shoppingGroups(w:World,eye:P,range:number,t:number,show:Put){
 if(eye.z< -573){
  for(const b of w.buildings){
   if(b.style!=='hdb'||b.z> -635||dist2(b,eye)>(range+31)**2)continue
   for(const [index,table] of neighbourTables(b).entries()){
    const id=clubId(b,index)
    if(dist2(table,eye)>range**2||id<0&&table.seed%5===4)continue
    for(const i of [0,2,...(table.seed%3===1?[1]:[])]){
     const q=offset(table,table.yaw+i*pi*.5,.952),seed=table.seed+i*197
     const look=heading(q,table)+.091*sin(t*1.618+seed)
     const game=stationary(q,.183,look,seed,i===1?'sip':i?'think':'play',.428,true)
     if(id>=0&&i===(id===1?0:2))game.regular=id
     game.step=table.seed%121
     show(game)
    }
   }
  }
 }
 for(const b of w.blocks){
  if(b.zone!=='orchard'||abs(eye.x-b.x)>range+102||abs(eye.z+465)>range+33)continue
  const dir=b.z< -465?-1:1
  for(let i=0;i<5;i++){
   const seed=b.seed+227*i
   const base=at(b.x+(i-2)*b.w*.191,-465+dir*19.751)
   if(dist2(eye,base)>range**2||dist2(base,shop)<44||w.inside(base,1.133))continue
   for(let j=0;j<(seed%3?2:3);j++){
    const angle=seed%7*.992+(seed%3?pi:2*pi/3)*j
    const q=offset(base,angle,.679)
    const look=heading(q,base)+.147*sin(t*.948+i*3.21+j)
    const person=stationary(q,.161,look,seed+j*191,j===0?'chat':seed%4===1?'sip':j===2?'text':undefined)
    person.bag=(seed+j)%3===0
    show(person)
   }
  }
  // Friends keep pace while they window-shop, turning towards one another.
  for(let i=0;i<3;i++){
   const l=b.w-6.2,pace=1.14+i*.107,step=mod(b.seed*.31+t*pace+i*2*l/3,l*2)
   const x=b.x-l*.5+(step<l?step:2*l-step),yaw=step<l?pi*.5:-pi*.5
   if(abs(x-eye.x)>range+3)continue
   for(const s of [-1,1]){
    const seed=421+i*127+b.seed+s*89,chat=sin(t*1.217+seed)
    const p=at(x+s*.22,-465+dir*15.568+s*.444)
    show({...stationary(p,.15,yaw+.129*chat,seed,s===1?'chat':undefined),bag:s<0,speed:pace,step:t*pace*3.387+s*.772})
   }
  }
 }
}
