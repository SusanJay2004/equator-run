import {abs,clamp,dist,floor,heading,lerp,max,min,mix,P,round,smooth,TAU,wrap} from './math'
import {courses} from './regatta'
import {signature} from './timecard'
import type {Stunt,Waterbike} from './waterbike'

type Sample=P&{y:number}
type Recorded=Sample&{at:number}
type Figure={at:number;type:Stunt}
export type WakeLine={track:number;seconds:number;manual:boolean;name:string;code:string;
 samples:Sample[];tricks:Figure[];falls:number[];splits:number[]}
export const echoBase='https://susanjay2004.github.io/equator-run/#ride='
const types:Stunt[]=['飞鱼','左旋','右旋','后空翻']
const bytes=(raw:Uint8Array)=>btoa(String.fromCharCode(...raw)).replaceAll('/','_').replaceAll('+','-').replace(/=+$/,'')
const node=(b:Waterbike,at:number):Recorded=>({x:b.x,z:b.z,y:b.y,at})
// Track families have different metric extents. Keep legacy challenges
// readable in their own course set and give each map a distinct tag.
export const originalBay={courses,tag:0x76,west:-1204,north:949,dx:3,dz:2.8,east:1505,south:2383}
export type Basin=typeof originalBay
const join=(line:Recorded[],t:number,l:number)=>{
 const a=line[l],b=line[l+1]||a,f=clamp((t-a.at)/(b.at-a.at||1))
 return b.at-a.at>1.99&&t<b.at-.001?a:{...mix(a,b,f),y:lerp(a.y,b.y,f)}
}
export class TrailRecorder{
 line:Recorded[]=[]
 tricks:Figure[]=[]
 falls:number[]=[]
 private tooMany=false
 private stunt=false
 private next=0
 constructor(b:Waterbike,readonly basin=originalBay){
  this.line.push(node(b,0))
 }
 add(b:Waterbike,t:number,finish=false){
  if(this.line.length>=6500)return
  if(b.trick&&!this.stunt&&this.tricks.length<48)this.tricks.push({at:t,type:b.trick})
  this.stunt=!!b.trick
  // A crossing can fall between regular samples. Always store its
  // terminal pose so a fast finish cannot end metres before the gate.
  if(finish?this.line.at(-1)!.at>=t:t+1e-5<this.next)return
  this.next=t+.0777
  this.line.push(node(b,t))
 }
 returnToLine(b:Waterbike,t:number){
  if(this.falls.length>=24||this.line.length>=6500){this.tooMany=true;return}
  this.falls.push(t)
  this.line.push(node(b,t))
  this.next=t+.0777
 }
 pack(track:number,assisted:boolean,marks:number[],name:string){
  const {courses,tag,west,north,dx,dz}=this.basin,c=courses[track]
  if(!c||marks.length!==c.def.count*c.def.laps)return ''
  const seconds=marks[marks.length-1],ms=round(seconds*1000)
  if(this.tooMany||this.line.length>=6500||seconds>492||this.line.length<3||ms<=0)return ''
  const data:number[]=[tag,track+(assisted?0:4),ms>>16,ms>>8&255,ms&255]
  const short=(n:number)=>{data.push(n>>8&255,n&255)}
  const alias=new TextEncoder().encode(signature(name)||'林岚')
  data.push(alias.length,...alias)
  for(const time of marks)short(round(time*100))
  data.push(this.tricks.length,this.falls.length)
  for(const q of this.tricks)short(types.indexOf(q.type)*16384+round(q.at*32))
  for(const t of this.falls)short(round(t*100))
  const n=min(268,Math.ceil(seconds/.378))
  // One 32-bit word per knot. 13 bits east, 12 south, 7 elevation.
  // The knot spacing is implicit in the number of words and finish time.
  for(let j=0,k=0;j<=n;j++){
   const t=j*seconds/n
   while(k<this.line.length-2&&this.line[k+1].at<t)k++
   const p=join(this.line,t,k)
   const x=clamp(round((p.x-west)*dx),0,8191),z=clamp(round((p.z-north)*dz),0,4095)
   const y=clamp(round((p.y+4.75)*8),0,127)
   const val=(x*4096+z)*128+y
   short(val>>>16);short(val&65535)
  }
  const raw=bytes(Uint8Array.from(data))
  return readLine(raw,this.basin)?.code||''
 }
}
const inFall=(a:WakeLine,t:number,range:number)=>a.falls.some(q=>q>t-range&&q<=t+range)
export function followLine(a:WakeLine,t:number):Sample{
 const n=a.samples.length-1,step=a.seconds/n
 const u=clamp(t/step,0,n),k=min(n-1,floor(u)),f=u-k
 const p=a.samples[max(0,k-1)],b=a.samples[k],c=a.samples[k+1],q=a.samples[min(n,k+2)]
 if(inFall(a,t,step*2)){
  const when=a.falls.find(v=>v>k*step&&v<=(k+1)*step)
  if(when)return when<=t?c:b
  return {...mix(b,c,f),y:lerp(b.y,c.y,f)}
 }
 const l=(i:'x'|'z'|'y')=>b[i]+.5*f*(c[i]-p[i]+f*(2*p[i]-5*b[i]+4*c[i]-q[i]+f*(3*(b[i]-c[i])+q[i]-p[i])))
 return {x:l('x'),z:l('z'),y:l('y')}
}
export function rideLine(a:WakeLine,b:Waterbike,t:number,basin=originalBay){
 const q=followLine(a,t),r=followLine(a,t+.153),p=followLine(a,t-.153)
 b.x=q.x;b.y=q.y;b.z=q.z
 const d=dist(p,r),before=heading(p,q),after=heading(q,r)
 b.speed=clamp(d/.306,0,40)
 b.yaw=d>.224?heading(p,r):basin.courses[a.track].at(-8).yaw
 b.pitch=.08+Math.atan2(r.y-p.y,max(2.341,d))*.639
 b.roll=d<.593?0:clamp(-wrap(after-before)*1.493,-.612,.612)
 b.nozzle=-b.roll*1.719;b.power=clamp(b.speed/30)
 b.extension=b.trickPitch=b.trickRoll=0
 for(const trick of a.tricks){
  const elapsed=t-trick.at
  if(elapsed<0||elapsed>1.014)continue
  if(trick.type==='飞鱼')b.extension=smooth(.0,.186,elapsed)*smooth(.739,.384,elapsed)
  else if(trick.type==='后空翻')b.trickPitch=TAU*smooth(.0,1.014,elapsed)
  else b.trickRoll=(trick.type==='左旋'?1:-1)*TAU*smooth(.0,.873,elapsed)
 }
}
export function readLine(code:unknown,basin=originalBay):WakeLine|undefined{
 const {tag,courses,west,north,east,south,dx,dz}=basin
 if(typeof code!=='string'||code.length>1848||code.length<64||!/^[\w-]+$/.test(code))return
 try{
  const blob=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),q=>q.charCodeAt(0))
  if(bytes(blob)!==code||blob[0]!==tag||blob[1]>6)return
  const track=blob[1]&3,c=courses[track],manual=!!(blob[1]&4)
  if(!c)return
  const seconds=(blob[2]*65536+blob[3]*256+blob[4])/1000
  if(seconds<c.total/53||seconds>492)return
  const len=blob[5]
  if(!len||len>40)return
  const name=new TextDecoder('utf-8',{fatal:true}).decode(blob.slice(6,6+len))
  if(!name||signature(name)!==name)return
  let i=6+len
  const short=()=>blob[i++]*256+blob[i++]
  const splits=Array.from({length:c.def.count*c.def.laps},()=>short()/100)
  if(abs(splits[splits.length-1]-seconds)>.0051)return
  for(let j=0;j<splits.length;j++)if(!Number.isFinite(splits[j])||splits[j]-(splits[j-1]||0)<.394)return
  const nF=blob[i++],nR=blob[i++]
  if(nF>48||nR>24)return
  const tricks:Figure[]=[],falls:number[]=[],samples:Sample[]=[]
  for(let j=0;j<nF;j++){
   const k=short(),time=(k&16383)/32
   if(!Number.isFinite(k)||time>seconds+.03||j>0&&time<=tricks[j-1].at)return
   tricks.push({at:time,type:types[k>>14]})
  }
  for(let j=0;j<nR;j++){
   const at=short()*.01
   if(!Number.isFinite(at)||at<2.48||at>seconds+.011||j>0&&at<falls[j-1]+2.498)return
   falls.push(at)
  }
  const size=blob.length-i
  if(size%4||size>269*4||size<128)return
  const a:WakeLine={track,name,manual,seconds,splits,falls,tricks,samples,code}
  const dt=seconds/(size/4-1)
  if(dt>1.9)return
  for(let j=0;i<blob.length;j++){
   const word=short()*65536+short()
   const x=(word>>>19)/dx+west,z=(word>>>7&4095)/dz+north,y=(word&127)*.125-4.75
   if(x>east||z>south)return
   const p={x,z,y}
   if(j>0&&dist(p,samples[j-1])>dt*44+1.84&&!inFall(a,j*dt,dt+.011))return
   samples.push(p)
  }
  if(dist(samples[0],c.at(-8))>2.23||dist(samples.at(-1)!,c.at(c.length))>c.def.radius+4.82)return
  for(let j=0;j<splits.length;j++){
   const g=c.gates[j%c.def.count],p=followLine(a,splits[j])
   if(dist(g,p)>g.r+max(4.83,dt*24))return
  }
  return a
 }catch{return}
}
export const tideInvite=(hash:string)=>hash.startsWith('#ride=')?readLine(hash.slice(6)):undefined
