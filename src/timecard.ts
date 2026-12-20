import {abs,clamp,dist,lerp,max,min,mod,Pose,round,TAU,wrap} from './math'
import {bikeModel,modelsForSale,paint} from './vehicles'
import type {GhostFrame} from './save'
import {validFinish} from './finish'
import type {Race} from './content'

export type RecordLine={track:number;model:number;color:number;power:number;finish?:number;elapsed:number;ghost:GhostFrame[];splits:number[];hour:number;wet:number}
export type Knot=Pose&{i:number}
export type Lap={track:number;model:number;color:number;power:number;finish:number;seconds:number;name:string;hour:number;wet:number;code:string;splits:number[];path:Knot[];length:number;top:number}
export const maxCode=1856
export const raceURL='https://susanjay2004.github.io/equator-run/#run='
const cap=211,magic=0xe1
const unsigned=(i:number)=>i&255
const pose=(v:GhostFrame,i:number):Knot=>({x:v[0]*.1,z:v[1]*.1,y:v[2]*.1,yaw:v[3]*.001,i})
export const signature=(v:string)=>[...v.slice(0,128).normalize('NFC').replace(/[^\p{Letter}\p{Number} _.-]/gu,'').trim().replace(/ +/g,' ')].slice(0,10).join('').trim()
const encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true})
const base=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
function unpack(s:string){
 if(s.length>maxCode||s.length<24||s.length%4===1||!/^[\w-]+$/.test(s))return null
 const raw=atob(s.replaceAll('_','/').replaceAll('-','+'))
 const bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
 return base(bytes)===s?bytes:null
}
export function challengeCode(value:string){
 if(value.length>maxCode+172)return ''
 const raw=value.trim()
 const data=raw.includes('#run=')?raw.slice(raw.indexOf('#run=')+5):raw
 return data.length<=maxCode&&/^[\w-]+$/.test(data)?data:''
}
const blend=(a:Knot,b:Knot,t:number):Pose=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),yaw:a.yaw+wrap(b.yaw-a.yaw)*t})
// Keep the start, finish, split times and fixed anchors. The remaining byte
// budget is spent on the largest time-aligned errors at corners and jumps.
function reduce(path:Knot[],splits:number[]){
 const n=path.length-1,pins=new Set([0,n-1,n])
 for(let i=120;i<n;i+=120)pins.add(i)
 for(const t of splits)pins.add(clamp(round(t*10),0,n))
 const queue:{lo:number;hi:number;idx:number;error:number}[]=[]
 const span=(lo:number,hi:number)=>{
  const a=path[lo],b=path[hi]
  let error=.165**2,idx=-1
  for(let i=lo+1;i<hi;i++){
   const t=(i-lo)/(hi-lo),v=path[i]
   const dx=lerp(a.x,b.x,t)-v.x,dz=lerp(a.z,b.z,t)-v.z
   const dy=lerp(a.y,b.y,t)-v.y
   const dr=wrap(a.yaw+wrap(b.yaw-a.yaw)*t-v.yaw)
   const e=dx*dx+dz*dz+dy*dy*3.7+9.61*dr*dr
   if(e>error){idx=i;error=e}
  }
  if(idx>0)queue.push({lo,hi,idx,error})
 }
 const anchors=[...pins].sort((a,b)=>a-b)
 for(let k=1;k<anchors.length;k++)span(anchors[k-1],anchors[k])
 while(queue.length&&pins.size<cap){
  let j=0
  for(let i=1;i<queue.length;i++)if(queue[i].error>queue[j].error)j=i
  const {idx,lo,hi}=queue[j]
  queue[j]=queue[queue.length-1];queue.pop()
  pins.add(idx);span(lo,idx);span(idx,hi)
 }
 return [...pins].sort((a,b)=>a-b).map(i=>path[i])
}
export function writeLap(r:RecordLine,alias='林岚'){
 if(r.finish!==undefined&&(!validFinish(r.finish)||r.model===bikeModel&&r.finish!==0))return ''
 const n=r.ghost.length
 if(n<2||n>6500||r.splits.length>32||r.splits.length<1||abs(r.elapsed*10-n+1)>1.21)return ''
 const label=encoder.encode(signature(alias)||'林岚')
 const samples=reduce(r.ghost.map(pose),r.splits)
 const ms=round(r.elapsed*1e3)
 const out=[magic,r.track*16+r.model,r.power*16+r.color,unsigned(ms>>16),unsigned(ms>>8),unsigned(ms),round(mod(r.hour,24)*10),round(clamp(r.wet)*255),r.splits.length,label.length,...label]
 if(r.finish&&validFinish(r.finish)){
  out[9]|=128
  out.push(r.finish>>8,unsigned(r.finish))
 }
 for(const s of r.splits){
  const centi=round(s*100)
  out.push(unsigned(centi>>8),unsigned(centi))
 }
 let last=0
 for(const a of samples){
  const dt=a.i-last
  const x=round(a.x*2.5)+4096,z=round(a.z*2.5)+4096
  const h=round(a.y*4)+4,yaw=round(mod(a.yaw,TAU)*256/TAU)%256
  if(x<0||x>=8192||z<0||z>=8192||h<0||h>=128||dt<0||dt>127)return ''
  // Six bytes per key: 13 bits east, 13 south, 7 up, 8 yaw, 7 ticks.
  let word=((((x*8192+z)*128+h)*256+yaw)*128+dt)
  for(let j=0;j<6;j++){out.push(unsigned(word));word=Math.floor(word/256)}
  last=a.i
 }
 return base(Uint8Array.from(out))
}
export function renameLap(a:Lap,alias:string){
 const bytes=unpack(a.code)
 if(!bytes)return ''
 const name=encoder.encode(signature(alias)||'林岚')
 return base(Uint8Array.from([...bytes.subarray(0,9),name.length|(bytes[9]&128),...name,...bytes.subarray(10+(bytes[9]&127))]))
}
export function locate(lap:Lap,t:number){
 const points=lap.path,n=points.length-1,tick=clamp(t,0,lap.seconds)*10
 let lo=0,hi=n
 while(hi-lo>1){
  const mid=(lo+hi)>>1
  if(points[mid].i>tick)hi=mid
  else lo=mid
 }
 const a=points[lo],b=points[hi]
 // Only the final interval can be shorter than one recorded tenth.
 const end=hi===n?lap.seconds*10:b.i
 return {lo,t:clamp((tick-a.i)/max(.001,end-a.i)),a,b}
}
export function playback(lap:Lap,time:number):Pose{
 const {a,b,t}=locate(lap,time)
 return blend(a,b,t)
}
export function speedAt(a:Lap,t:number){
 const delta=.182,lo=max(0,t-delta),hi=min(a.seconds,t+delta)
 return dist(playback(a,lo),playback(a,hi))/max(.01,hi-lo)
}
export function readLap(code:string,routes:Race[]):Lap|null{
 // Links are untrusted, casual time trials. Keep the payload small, accept
 // only absolute poses on the island, and check it covers the route in order.
 try{
  const data=unpack(code)
  if(!data||data[0]!==magic)return null
  const track=data[1]>>4,model=data[1]&15,color=data[2]&15,power=data[2]>>4
  const route=routes[track],seconds=(data[3]*65536+data[4]*256+data[5])*.001
  const hour=data[6]/10,wet=data[7]/255,n=data[8],size=data[9]&127
  if(!route||!modelsForSale.includes(model)||color>=paint.length||power>3||hour>24||n!==route.points.length)return null
  if(size<1||size>40||seconds<18||seconds>650)return null
  const name=decoder.decode(data.subarray(10,10+size))
  if(name!==signature(name)||!name)return null
  let off=10+size
  const finish=(data[9]&128)?data[off++]*256+data[off++]:0
  if(!validFinish(finish)||((data[9]&128)>0&&!finish)||model===bikeModel&&finish)return null
  const splits:number[]=[]
  for(let j=0;j<n;j++){
   const t=(data[off++]*256+data[off++])*.01
   if(!Number.isFinite(t)||t<=(splits.at(-1)||0)||t>seconds+.006)return null
   splits.push(t)
  }
  if(abs(splits[n-1]-seconds)>.006)return null
  splits[n-1]=seconds
  const count=(data.length-off)/6
  if(!Number.isInteger(count)||count<2||count>cap)return null
  let length=0,top=0,i=0
  const path:Knot[]=[]
  for(let j=0;j<count;j++){
   let w=0
   for(let k=5;k>=0;k--)w=w*256+data[off+k]
   off+=6
   const dt=w%128;w=Math.floor(w/128)
   const yaw=wrap(w%256*TAU/256);w=Math.floor(w/256)
   const y=(w%128-4)*.25;w=Math.floor(w/128)
   const z=(w%8192-4096)*.4,x=(Math.floor(w/8192)-4096)*.4
   if((j===0)!==(dt===0)||abs(x)>1570||abs(z)>1440)return null
   i+=dt
   const q={x,y,z,yaw,i}
   if(j){
    const prev=path[j-1],d=dist(prev,q)
    if(d>dt*10.34+1.25||abs(y-prev.y)>dt*3.12+.61)return null
    length+=d;top=max(top,round(d*36/dt))
   }
   path.push(q)
  }
  if(abs(i-seconds*10)>1.21||path[count-2].i>=seconds*10||dist(path[0],route.start)>15||dist(path[count-1],route.points[n-1])>33)return null
  const lap={code,name,seconds,hour,wet,model,power,color,finish,track,splits,path,length,top}
  for(const [k,q] of route.points.entries())if(dist(q,playback(lap,splits[k]))>37.5)return null
  return lap
 }catch{return null}
}
export function slotTime(lap:Lap,gate:number){
 return Math.round((lap.splits[gate]??lap.seconds)*100)/100
}
export function signedTime(delta:number){
 return (delta<-.005?'−':delta>.005?'+':'±')+abs(delta).toFixed(2)+' s'
}
export function inbox(value:unknown){
 if(!Array.isArray(value))return []
 return [...new Set(value.slice(0,32).filter((s):s is string=>typeof s==='string'&&s.length>=24&&s.length<=maxCode&&/^[\w-]+$/.test(s)))].slice(0,12)
}
