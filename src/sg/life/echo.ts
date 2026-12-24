import {clamp,dist,Pose,wrap} from '../../math'
import {bikeModel,modelsForSale,paint} from '../../motion'
import type {GhostFrame} from '../../save'
import {signature} from '../../timecard'
import {validFinish} from '../../finish'
import {interpolate} from './roadLine'
import type {Stop} from './courses'
import {calendar,raceStart} from './courses'
import {within} from '../access'

export const baseURL='https://susanjay2004.github.io/equator-run/'
export const echoURL=baseURL+'#lap='
const scale=10,maxTicks=6439,maxNodes=1230
const frame=(p:Pose):GhostFrame=>[Math.round(p.x*scale)/scale,Math.round(p.z*scale)/scale,Math.round(p.y*scale)/scale,Math.round(wrap(p.yaw)*1e3)/1e3]
const pose=([x,z,y,yaw]:GhostFrame)=>({x,z,y,yaw})
export class Capture{
 frames:GhostFrame[]=[]
 interval=.13333333333333333
 add(p:Pose,t:number){
  if(this.frames.length*this.interval>t+.0001)return
  if(this.frames.length>maxTicks){
   this.frames=this.frames.filter((_,j)=>!(j&1))
   this.interval*=2
  }
  this.frames.push(frame(p))
 }
 finish(p:Pose,t:number){
  if((this.frames.length-1)*this.interval<t-this.interval*.55)this.frames.push(frame(p))
  else this.frames[this.frames.length-1]=frame(p)
  return this.frames
 }
}
export function ghostAt(a:GhostFrame[],seconds:number,t:number){
 if(a.length<2||seconds<=0||t>seconds)return
 const f=clamp(t/seconds)*(a.length-1),k=Math.min(a.length-2,Math.floor(f))
 return interpolate(pose(a[k]),pose(a[k+1]),f-k)
}
export type Slip={track:number;seconds:number;name:string;model:number;color:number;finish:number;power:number;splits:number[]}
type Node=Pose&{t:number}
export type Echo=Slip&{nodes:Node[];code:string}
export function echoAt(e:Echo,t:number){
 const a=e.nodes
 let lo=0,hi=a.length-1
 while(lo+1<hi){
  const j=(lo+hi)>>1
  if(a[j].t<t)lo=j
  else hi=j
 }
 const q=a[lo],r=a[hi]
 return interpolate(q,r,clamp((t-q.t)/(r.t-q.t)))
}
// Split the worst approximation at each pass. Pin the first and last
// frames and all checkpoint times even on the 24 km endurance route.
function keys(s:Slip,path:GhostFrame[]){
 const n=path.length
 const points=path.map(pose)
 const lock=new Set([0,n-1,...s.splits.map(t=>Math.round(t*(n-1)/s.seconds))])
 const assess=(a:number,b:number)=>{
  let damage=1,peak=-1
  const l=points[a],r=points[b]
  for(let j=a+1;j<b;j++){
   const p=points[j],q=interpolate(l,r,(j-a)/(b-a))
   const score=(p.x-q.x)**2+(p.z-q.z)**2+(p.y-q.y)**2*5+18*wrap(p.yaw-q.yaw)**2
   if(score>damage){damage=score;peak=j}
  }
  return {a,b,damage,peak}
 }
 const sorted=[...lock].sort((a,b)=>a-b)
 const stack=sorted.slice(1).map((b,j)=>assess(sorted[j],b))
 while(stack.length&&lock.size<maxNodes){
  let j=0
  for(let k=1;k<stack.length;k++)if(stack[k].damage>stack[j].damage)j=k
  const {peak,a,b}=stack[j]
  if(peak<0)break
  lock.add(peak)
  stack[j]=assess(a,peak)
  stack.push(assess(peak,b))
 }
 return [...lock].sort((a,b)=>a-b).map(i=>({...points[i],t:i*s.seconds/(n-1)}))
}
const linkBase=(bytes:Uint8Array)=>btoa(String.fromCharCode(...bytes)).replaceAll('/','_').replaceAll('+','-').replaceAll('=','')
export const isEcho=(v:unknown):v is string=>typeof v==='string'&&v.length<19360&&/^sg4_[A-Za-z0-9_-]{56,}$/.test(v)
export function sendEcho(s:Slip,path:GhostFrame[]){
 if(path.length<3||path.length>6500||s.seconds>5400||s.seconds<1||!calendar[s.track])return ''
 const data:number[]=[]
 const put=(v:number)=>{const a=Math.round(v);data.push(a&255,(a>>8)&255,(a>>16)&255)}
 const who=new TextEncoder().encode(signature(s.name)||'林岚')
 data.push(s.track,s.model,s.color,s.power,s.finish&255,(s.finish>>8)&255,s.splits.length,who.length,...who)
 put(s.seconds*1e3)
 for(const t of s.splits)put(t*1e3)
 for(const p of keys(s,path)){
  put(p.t*1000);put(300000+p.x*10);put(300000+p.z*10)
  const y=Math.round(2000+p.y*10)
  data.push(y&255,(y>>8)&255,Math.round(wrap(p.yaw)*128/Math.PI)&255)
 }
 return 'sg4_'+linkBase(Uint8Array.from(data))
}

// Receivers reconstruct data only. Reject truncated, out-of-world or
// implausible paths before showing the invitation or altering a save.
export function parseEcho(code:string,stops?:(track:number)=>Stop[]|undefined):Echo|undefined{
 if(!isEcho(code))return
 try{
  const raw=atob(code.slice(4).replaceAll('_','/').replaceAll('-','+'))
  const data=Uint8Array.from(raw,c=>c.charCodeAt(0))
  let k=0
  const [track,model,color,power,lo,hi,size,len]=data
  if(!calendar[track]||!modelsForSale.includes(model)||color>=paint.length||power>3)return
  if(size!==calendar[track].cuts.reduce((s,n)=>s+n,0)||len>40||!len)return
  const finish=lo+hi*256
  if(!validFinish(finish)||model===bikeModel&&finish)return
  const name=new TextDecoder('utf-8',{fatal:true}).decode(data.slice(8,8+len))
  if(!name||name!==signature(name))return
  k=8+len
  const get=()=>data[k++]+data[k++]*256+data[k++]*65536
  const seconds=get()/1e3
  if(!(seconds>calendar[track].km*8.7&&seconds<=5400))return
  const splits:number[]=[]
  for(let j=0;j<size;j++){
   const t=get()/1e3
   if(!(t>(splits.at(-1)||0)&&t<=seconds))return
   splits.push(t)
  }
  if(splits.at(-1)!==seconds)return
  const count=(data.length-k)/12
  if(!Number.isInteger(count)||count>maxNodes||count<size+1)return
  const nodes:Node[]=[]
  for(let j=0;j<count;j++){
   const p={t:get()/1e3,x:(get()-300000)/10,z:(get()-300000)/10,y:(data[k++]+256*data[k++]-2000)/10,yaw:wrap(data[k++]*Math.PI/128)}
   if(!within(p)||p.y< -89||p.y>313||p.t>seconds)return
   if(j===0){if(p.t||dist(p,raceStart(track))>11)return}
   else{
    const prev=nodes[j-1],dt=p.t-prev.t
    if(dt<=0||dist(p,prev)>115*dt+2||Math.abs(p.y-prev.y)>45*dt+1.7)return
   }
   nodes.push(p)
  }
  if(nodes.at(-1)!.t!==seconds)return
  const out={track,model,color,power,finish,name,seconds,splits,nodes,code}
  if(stops){
   const route=stops(track)
   if(!route||route.length!==size)return
   for(let j=0;j<size;j++){
    const gate=route[j],p=echoAt(out,splits[j])
    if(dist(gate,p)>43||Math.abs((gate.y??0)-p.y)>12)return
   }
  }
  return out
 }catch{return}
}
