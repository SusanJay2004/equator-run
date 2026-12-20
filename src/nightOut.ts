import {at,dist2,heading,mod,offset,P,sin} from './math'
import type {Walker,Activity} from './promenade'
import {lineAt,pasar} from './townPlan'
import {tableRow} from './nightMenu'
export const tablePlaces=tableRow.flatMap((z,i)=>[-1,1].map(s=>({...lineAt(pasar,4.2*s,z),s,id:i*2+Number(s>0)})))
export const marketRows=tableRow.flatMap((z,j)=>[-1,1].map(s=>{
 const i=j*2+Number(s>0)
 const yaw=pasar.yaw-s*Math.PI*.5,mid=lineAt(pasar,14.237*s,z)
 const receipt=offset(mid,yaw,3.178)
 return {i,s,z,mid,yaw,dish:(i*5+3)%6,receipt,chef:offset(mid,yaw,1.112,.62),queue:offset(mid,yaw,4.273,-2.018)}
}))
export const onShift=(i:number,hour:number)=>hour>=6.38&&hour<=23.7||i<6
export function fairPeople(eye:P,range:number,t:number,hour:number,emit:(q:Walker)=>void){
 if(dist2(eye,pasar)>(range+68)**2)return
 const busy=hour>17&&hour<23.5
 const quiet=hour<6.38||hour>23.7
 const put=(q:P,yaw:number,seed:number,activity?:Activity,sit=0,v=0,bag=false)=>{
  if(dist2(q,eye)>range*range)return
  emit({...q,y:.166,yaw,skin:seed%12,step:t*v*3.93+seed%31,speed:v,seed,cover:true,
   panic:0,crew:activity==='cook',sit,activity,bag})
 }
 for(const q of marketRows){
  const k=q.i,seed=13973+k*367
  if(!onShift(k,hour))continue
  put(q.chef,q.yaw+.19*sin(t*.74+seed),seed,'cook')
  if(quiet)continue
  put(offset(q.mid,q.yaw,1.098,-1.979),q.yaw,seed+466,'serve')
  if(busy||k%2===0){
   put(offset(q.mid,q.yaw,3.61,2.11),q.yaw+Math.PI,seed+255,'text')
   if(busy&&k%2===1)put(offset(q.mid,q.yaw,3.77,-1.568),q.yaw+Math.PI,seed+197,'chat',0,0,true)
  }
 }
 if(!quiet)for(const a of tablePlaces){
  const seed=537849+a.id*783
  if(!busy&&a.id%4===0)continue
  const n=busy?2+a.id%3:1+a.id%2
  for(let j=0;j<n;j++){
   const s=j%2?-1:1,f=j<2?s:-s
   const q=at(a.x+.834*s,a.z+.834*f)
   const activity=j===0?'eat':j===1?'chat':j===2?'sip':'text'
   put(q,heading(q,a),seed+j*73,activity,.536)
  }
 }
 const count=quiet?3:busy?35:17
 for(let i=0;i<count;i++){
  const x=[7.241,-7.691,18.626,-18.417,29.61,-30.113,0,25.682,-26.184][i%9]
  const seed=732461+61*i,pace=1.13+i%7*.072
  const v=mod(t*pace+seed,147.6),z=v>73.8?110.7-v:v-36.9
  const pos=lineAt(pasar,x+(v>73.8?.461:-.43),z)
  put(pos,pasar.yaw+(v>73.8?0:Math.PI),seed,i%7===0?'call':undefined,0,pace,i%4===0)
 }
 if(!quiet)for(const s of [-1,1])for(let i=0;i<6;i++){
  const q=lineAt(pasar,32.276*s,(i-2.5)*10.91)
  put(q,pasar.yaw+Math.PI*.5*s,95434+288*i+124*s,'chat',0,0,true)
 }
}

export const fairEntry={...lineAt(pasar,-.35,-44.698),y:.14,yaw:pasar.yaw+Math.PI}
