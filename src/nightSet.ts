import {clamp,RNG,smooth} from './math'

export const crate=[
 {name:'犀鸟过境',genre:'Tropical House',color:'#ffac68'},
 {name:'磁带 B 面',genre:'Boogie',color:'#ff8472'},
 {name:'东岸快车',genre:'Synthwave',color:'#ff8199'},
 {name:'锦鲤入海',genre:'UK Garage',color:'#64dcd7'},
 {name:'胡姬花园',genre:'Dream Pop',color:'#ffc0e0'},
 {name:'季风预警',genre:'Breakbeat',color:'#999dff'},
 {name:'虎灯',genre:'Acid House',color:'#ffc757'},
 {name:'河口铜管',genre:'Nu Jazz',color:'#ffe190'},
 {name:'末班快艇',genre:'Deep House',color:'#58c8ff'}
] as const
export const voices=['鼓组','贝斯','和弦','旋律']
export const mixFrequency=5
export const bpm=120,stepSec=15/bpm,steps=512,setSeconds=steps*stepSec
export type Control={a:number;b:number;stems:number;slider:number;fill:number}
export type SetMode='requests'|'studio'|'replay'
export const initDeck=(a=0,b=7):Control=>({a,b,stems:15,slider:0,fill:0})
const validTrack=(n:number)=>Number.isInteger(n)&&!!crate[n]
export const audible=(v:Control)=>v.slider>8?v.b:v.a
export const energy=(v:Control)=>.13+(v.stems&1?.27:0)+(v.stems&2?.22:0)+(v.stems&4?.13:0)+(v.stems&8?.15:0)+(v.fill?.1:0)

// The shared link is the music, never a script or an external URL. Each
// four-character cell holds 19 control bits and a run of 1–32 steps.
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
function pack(q:Control){
 return q.a|q.b<<4|q.stems<<8|q.slider<<12|q.fill<<17
}
export function encodeGroove(tape:Control[]){
 if(!tape.length||tape.length>steps)return ''
 let out='Q1'
 for(let i=0;i<tape.length;){
  const key=pack(tape[i++])
  let count=0
  while(i<tape.length&&count<31&&pack(tape[i])===key){count++;i++}
  const word=key|count<<19
  for(let shift=0;shift<24;shift+=6)out+=alphabet[word>>>shift&63]
 }
 return out
}
export function parseGroove(raw:unknown){
 if(typeof raw!=='string'||!raw.startsWith('Q1')||raw.length<6||raw.length>steps*4+2||raw.length%4!==2)return
 const tape:Control[]=[]
 for(let k=2;k<raw.length;){
  let word=0
  for(let shift=0;shift<24;shift+=6){
   const v=alphabet.indexOf(raw[k++])
   if(v<0)return
   word|=v<<shift
  }
  const a=word&15,b=word>>>4&15,stems=word>>>8&15,slider=word>>>12&31,fill=word>>>17&3
  const count=(word>>>19)+1
  if(!validTrack(a)||!validTrack(b)||!stems||slider>16||count+tape.length>steps)return
  for(let i=0;i<count;i++)tape.push({a,b,stems,slider,fill})
 }
 if(tape.length>=16&&tape.length%16===0)return tape
}

// In free roam a resident DJ takes the desk. Each new record fades in
// over the last four beats of an eight-bar side.
export function houseStep(i:number){
 const round=Math.floor(i/128),tail=i%128
 const a=(round*5+3)%9,b=(a+5)%9
 return {a,b,stems:15,slider:Math.round(smooth(111,127,tail)*16),fill:tail===109?1:0}
}
export const allowedBand=(id:number,p:{tideBest:number[];booth:BoothBook})=>Number.isInteger(id)&&(
 id>=0&&id<4||id===4&&p.tideBest.some(Boolean)||id===mixFrequency&&!!p.booth.take)
export type BoothBook={top:number;nights:number;take:string}
export function readBooth(d?:Partial<BoothBook>|null):BoothBook{
 const count=(n:unknown,max:number)=>typeof n==='number'&&Number.isSafeInteger(n)&&n>=0&&n<=max?n:0
 return {top:count(d?.top,10000),nights:count(d?.nights,9999999),take:d?.take&&parseGroove(d.take)?d.take:''}
}
export class NightSet{
 readonly order:number[]=[]
 readonly points:number[]=[]
 readonly tape:Control[]=[]
 readonly dynamics:number[]=[]
 control=initDeck()
 seconds=0
 camera=0
 clean=false
 finished=false
 auto=0
 elapsed=0
 private start=0
 private accentAt=-9
 private accentRound=-1
 private fullSteps=steps
 private standby=1
 message=''
 until=-1
 constructor(public readonly mode:SetMode='requests',nights=0,take=''){
  if(mode==='replay'){
   const saved=parseGroove(take)
   if(!saved)throw Error('演出文件损坏')
   this.tape=saved
   this.fullSteps=saved.length
   this.control={...saved[0]}
  }else if(mode==='requests'){
   const rng=new RNG(1947+nights*527)
   // One opener, then eight different requests.
   const choices=crate.map((_,i)=>i)
   while(choices.length)this.order.push(choices.splice(rng.int(choices.length),1)[0])
   this.control=initDeck(this.order[0],this.order[4])
  }
 }
 get end(){return this.fullSteps*stepSec}
 get step(){return Math.min(this.fullSteps-1,Math.floor(this.seconds/stepSec))}
 get beat(){return this.seconds*bpm/60}
 get round(){return Math.floor(this.step/64)}
 get requested(){return this.order[this.round+1]??-1}
 get quiet(){return this.mode==='requests'?this.standby:this.control.slider>8?0:1}
 get selected(){return this.quiet?this.control.b:this.control.a}
 get loaded(){return this.selected===this.requested}
 get cross(){return this.quiet?this.control.slider>=14:this.control.slider<=2}
 get synched(){return this.accentRound===this.round}
 get onAir(){return this.tape[this.step]||this.control}
 get score(){return this.points.reduce((a,b)=>a+b,0)}
 get hits(){return this.points.filter(Boolean).length}
 get cut(){return this.mode==='replay'?encodeGroove(this.tape):encodeGroove(this.tape.slice(0,this.fullSteps))}
 get isLive(){return this.mode!=='replay'&&!this.finished}
 get canEnd(){return this.mode==='studio'&&this.step>=15&&this.fullSteps===steps}
 info(text:string,duration=1.15){this.message=text;this.until=this.seconds+duration}
 cue(id:number){
  if(!this.isLive||!validTrack(id))return
  if(this.quiet)this.control.b=id
  else this.control.a=id
  this.info('已装入 '+(this.quiet?'B':'A')+'　'+crate[id].name)
 }
 fade(right:boolean){
  if(!this.isLive)return
  this.start=this.control.slider;this.auto=right?1:-1;this.elapsed=0
 }
 move(v:number){
  if(!this.isLive||!Number.isFinite(v))return
  this.auto=0;this.control.slider=Math.round(clamp(v,0,16))
 }
 toggle(i:number){
  if(!this.isLive||!Number.isInteger(i)||!voices[i])return
  const mask=this.control.stems^1<<i
  if(!mask){this.info('保留一个声部');return}
  this.control.stems=mask
  this.info(voices[i]+(mask&1<<i?'　推起':'　静音'))
 }
 accent(kind=1){
  if(!this.isLive||!Number.isInteger(kind)||kind<1||kind>3||this.seconds-this.accentAt<.24)return
  this.control.fill=kind;this.accentAt=this.seconds
  const good=Math.abs(this.beat-Math.round(this.beat))<=.28
  const bonus=good&&this.mode==='requests'&&this.beat%16>=7.72&&this.loaded&&this.cross&&this.step%64<63
  if(bonus)this.accentRound=this.round
  this.info(bonus?'正拍加花　+350':(good?'正拍':'切分')+'　'+['','军鼓','反卷','铜锣'][kind],.66)
 }
 endBar(){
  if(!this.canEnd)return
  this.fullSteps=(Math.floor(this.step/16)+1)*16
  this.info('本小节结束后收音',2)
 }
 // Print a short look-ahead to keep an unbroken sample clock even when
 // the city's video frame rate falls. Replay & WAV use the same tape.
 advance(dt:number){
  if(this.finished||!Number.isFinite(dt)||dt<0)return
  const t0=this.seconds
  const next=Math.min(this.end,t0+dt)
  const tick=Math.round(next/stepSec)*stepSec
  this.seconds=Math.abs(next-tick)<1e-9?tick:next
  if(this.mode==='replay')this.control={...this.onAir}
  else{
   const count=Math.min(this.fullSteps,Math.floor((this.seconds+.127)/stepSec)+1)
   for(let i=this.tape.length;i<count;i++){
    this.tape.push({...this.control})
    this.control.fill=0
   }
   if(this.auto){
    this.elapsed+=dt
    this.control.slider=Math.round(this.start+((this.auto>0?16:0)-this.start)*smooth(0,1,this.elapsed))
    if(this.elapsed>=1)this.auto=0
   }
   if(this.mode==='requests'){
    for(let r=this.points.length;r<Math.floor(this.seconds/8);r++){
     const v=this.tape[r*64+63]
     const hit=(this.standby?v.slider>=14:v.slider<=2)&&audible(v)===this.order[r+1]
     this.points.push(hit?900+(this.accentRound===r?350:0):0)
     this.standby=v.slider>8?0:1
     this.info(hit?'接歌成功　+'+this.points[r]:'漏接　'+crate[this.order[r+1]].name,1.37)
    }
   }
  }
  if(this.seconds>=this.end){
   this.finished=true
   this.tape.length=this.fullSteps
  }
 }
}
