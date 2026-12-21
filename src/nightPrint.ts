import {spin,flourish,type Patch} from './clubScore'
import {voice,bend} from './nightVoice'
import {sampleRate as rate,stereoWave} from './pressing'
import {stepSec,steps,type Control} from './nightSet'
const {min,max,abs,round,cos,sin,PI,sqrt}=Math
const frame=rate*stepSec,block=Math.ceil(frame)
const stem=(id:Patch)=>['sub','funk','acid'].includes(id)?2:['organ','keys','silk'].includes(id)?4:voice(id).oneShot?1:8
const lanes=()=>Array.from({length:10},()=>new Float32Array(block))
const soft=(n:number)=>n/(1+abs(n)*.493)
const saturate=(v:number)=>v/sqrt(1.132+v*v)
type Tail={buf:Float32Array;l:number;r:number;bus:number;gate:number;off:number;x:number;delta:number;mask:number;track:number;lane:number;age:number;late:number}

// The PCM printer is independent of the browser. Rendering each sixteenth
// separately allows the living room turntable, street entrance & desk to
// share the same recording with the export, at 44,100 samples per second.
export class NightPrint{
 private notes:Tail[]=[]
 private buses=lanes()
 private delayL=new Float32Array(round(frame*3))
 private delayR=new Float32Array(round(frame*5))
 private il=0;private ir=0
 private pL=0;private pR=0;private bassL=0;private bassR=0
 private pressure=0
 private duck=0
 private edgeL=0;private edgeR=0
 private slide=-1
 private lane=0
 private track=0
 private hit=(id:Patch,note:number,v:number,len:number,pan:number,late=0)=>{
  const sample=voice(id),bit=stem(id)
  const drum=bit===1
  const gate=drum?sample.pulse.length:round(len*frame)
  const off=drum?.001:id==='silk'?.233:id==='sub'||id==='funk'||id==='acid'?.025:bit===4?.078:.117
  const width=pan*.83
  const bus=this.lane<2?this.lane*4+(drum?0:2):8
  this.notes.push({buf:sample.pulse,bus,gate,off:round(off*rate),l:v*sqrt(1-width),r:v*sqrt(1+width),delta:bend(id,note),
   x:0,age:0,mask:bit,late:round(late*frame),lane:this.lane,track:this.track})
  if(id==='kick'||id==='punch')this.duck=max(this.duck,(v>.6?1:.64)*(this.lane?1-.382*(1-this.slide):1-.382*this.slide))
 }
 private read(n:number,v:Control){
  const width=v.slider/16
  const from=this.slide<0?width:this.slide
  this.slide=width
  for(const a of this.buses)a.fill(0)
  const left=from<1||width<1,right=from>0||width>0
  const same=v.a===v.b
  this.lane=0;this.track=v.a
  if(left||same)spin(v.a,n%steps,v.stems,this.hit)
  this.lane=1;this.track=v.b
  if(right&&!same)spin(v.b,n%steps,v.stems,this.hit)
  this.lane=2
  if(v.fill)flourish(v.fill,this.hit)
  const size=round((n+1)*frame)-round(n*frame)
  let count=0
  for(const a of this.notes){
   if(a.lane<2&&(!(a.mask&v.stems)||(a.lane?v.b:v.a)!==a.track||a.lane===1&&same||(!same&&!(a.lane?right:left)))){
    a.gate=min(a.age,a.gate);a.off=min(a.off,641)
   }
   const l=this.buses[a.bus],r=this.buses[a.bus+1],src=a.buf
   let age=a.age,x=a.x
   const u=a.l,v0=a.r,limit=a.gate+a.off
   let k=a.late
   a.late=max(0,k-size)
   for(;k<size&&x<src.length-1&&age<limit;k++,x+=a.delta,age++){
    const j=x|0,c=src[j]+(x-j)*(src[j+1]-src[j])
    const gain=age<=a.gate?1:(limit-age)/a.off
    l[k]+=u*c*gain;r[k]+=v0*c*gain
   }
   if(x<src.length-1&&age<limit){a.age=age;a.x=x;this.notes[count++]=a}
  }
  this.notes.length=count
  return {from:same?0:from,width:same?0:width,size}
 }
 draw(n:number,v:Control,last=false){
  const {from,width,size}=this.read(n,v)
  const [dl,dr,al,ar,el,er,bl,br,fl,fr]=this.buses
  const left=new Float32Array(size),right=new Float32Array(size)
  const delayL=this.delayL,delayR=this.delayR
  const la=cos(from*PI*.5),lb=sin(from*PI*.5),da=cos(width*PI*.5)-la,db=sin(width*PI*.5)-lb
  let il=this.il,ir=this.ir,pL=this.pL,pR=this.pR,bassL=this.bassL,bassR=this.bassR,duck=this.duck,pressure=this.pressure
  for(let i=0;i<size;i++){
   const f=min(1,i/1168)
   const a=la+da*f,b=lb+db*f
   const kickL=dl[i]*a+el[i]*b+fl[i],kickR=dr[i]*a+er[i]*b+fr[i]
   const barL=al[i]*a+bl[i]*b,barR=ar[i]*a+br[i]*b
   // Low-passed ping-pong return. Keep the sub out of the wider echo.
   const xl=delayL[il],xr=delayR[ir]
   bassL+=(barL-bassL)*.0166;bassR+=(barR-bassR)*.0166
   delayL[il]=.271*(barR-bassR)+xr*.39+.061*kickR
   delayR[ir]=.223*(barL-bassL)+xl*.42+.052*kickL
   il++;ir++
   if(il===delayL.length)il=0
   if(ir===delayR.length)ir=0
   pL+=(xl-pL)*.39;pR+=(xr-pR)*.39
   pressure+=(duck-pressure)*.0126
   const ducked=1-.381*pressure
   duck*=.99963
   const vol=last?min(1,(size-i)/4410):1
   const gL=soft(kickL*.843)+ducked*soft(barL*1.163+pL)
   const gR=soft(kickR*.843)+ducked*soft(barR*1.163+pR)
   left[i]=saturate(gL*1.791)*vol
   right[i]=saturate(gR*1.791)*vol
  }
  this.il=il;this.ir=ir;this.pL=pL;this.pR=pR;this.bassL=bassL;this.bassR=bassR;this.duck=duck;this.pressure=pressure
  // At a hard cut between records, bleed the old level over the first
  // 1.5 ms so an interrupted waveform does not produce a digital tick.
  const dl0=this.edgeL-left[0],dr0=this.edgeR-right[0]
  for(let i=0;i<64;i++){
   const fade=(1-i/64)**2
   left[i]+=dl0*fade;right[i]+=dr0*fade
  }
  this.edgeL=left[size-1];this.edgeR=right[size-1]
  return {left,right}
 }
}

export function* printGroove(tape:Control[]){
 const printer=new NightPrint(),n=round(frame*tape.length)
 const l=new Float32Array(n),r=new Float32Array(n)
 for(let i=0;i<tape.length;i++){
  const {left,right}=printer.draw(i,tape[i],i===tape.length-1)
  l.set(left,round(i*frame));r.set(right,round(i*frame))
  if(i%16===15)yield (i+1)/tape.length
 }
 return stereoWave(l,r)
}
