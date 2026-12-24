import {abs,clamp,floor,mod,round} from './math'

export const scenes=['花开赤道','穿过蓝潮','千窗入梦','写给你的信','同一片天空']
export const skyShells=['金柳','蓝环','绯心','翠星']
export const bayLength=80
export const sampleRate=20
export const cueLimit=64
export const defaultText='赤道 2070'
export type FireCue={tick:number;kind:number}
export type BayCard={message:string;cues:FireCue[]}
export const hosted='https://susanjay2004.github.io/equator-run/'
const finalTick=(bayLength-1.5)*sampleRate

// Composed locally. Only a plain message and up to 64 timed button presses
// travel in the URL fragment. Neither HTML nor a remote resource is accepted.
export function messageForSky(raw:string){
 let s='',w=0
 for(const c of raw.slice(0,96).normalize('NFKC').replace(/\s+/gu,' ').trim()){
  if(!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Latin}0-9 ,.!?+♥❤&·_\-]/u.test(c))continue
  w+=c.charCodeAt(0)>255?2:1
  if(w>16)break
  s+=c
 }
 return s.replace(/ +/g,' ').trim()
}
export function invite(card:BayCard){
 const cueData=card.cues.map(c=>(4*c.tick+c.kind).toString(36).padStart(3,'0')).join('')
 return hosted+'#bay='+encodeURIComponent(messageForSky(card.message)||defaultText)+'~'+cueData
}
export function decodeBay(hash:string):BayCard|null{
 if(!hash.startsWith('#bay=')||hash.length>410)return null
 const parts=hash.slice(5).split('~')
 if(parts.length!==2)return null
 const events=parts[1]
 let message=''
 try{message=decodeURIComponent(parts[0])}catch{return null}
 if(!message||messageForSky(message)!==message||events.length%3||events.length>cueLimit*3||/[^a-z0-9]/.test(events))return null
 const cues:FireCue[]=[]
 for(let i=0;i<events.length;i+=3){
  const n=parseInt(events.slice(i,i+3),36)
  const tick=floor(n/4)
  if(tick>finalTick||cues.length&&tick-cues.at(-1)!.tick<9)return null
  cues.push({tick,kind:n%4})
 }
 return {message,cues}
}
export const bayKeys:Record<string,string>={
 Digit1:'0',Digit2:'1',Digit3:'2',Digit4:'3',Space:'fire',KeyV:'view',KeyH:'hide',KeyP:'photo',KeyT:'write',KeyC:'share',
 KeyR:'repeat',Enter:'pause',ArrowLeft:'prev',ArrowRight:'next',Escape:'back',KeyF:'back',Tab:'back',Backspace:'undo'
}
export class BayShow implements BayCard{
 message=defaultText
 cues:FireCue[]=[]
 t=0;paused=false;hidden=false;view=0
 editor=false;editingWasPaused=false
 notice='';toast=0
 revision=0
 constructor(card?:BayCard|null){
  if(card){this.message=card.message;this.cues=card.cues.map(a=>({...a}))}
 }
 get scene(){return clamp(floor(this.t/16),0,4)}
 get done(){return this.t>=bayLength}
 get playing(){return !this.editor&&!this.paused&&!this.done}
 say(s:string){
  this.notice=s;this.toast=1.86
 }
 update(dt:number){
  this.toast-=dt
  if(!this.playing)return
  this.t=clamp(this.t+dt,0,bayLength)
  if(this.done){this.paused=true;this.hidden=false}
 }
 seek(t:number){
  this.t=clamp(t,0,bayLength);this.paused=this.done;this.revision++
 }
 change(d:number){
  this.seek(mod(this.scene+d,5)*16)
 }
 toggle(){
  if(this.done)this.seek(0)
  else this.paused=!this.paused
 }
 fire(kind:number){
  if(this.done||this.editor)return false
  const tick=round(this.t*sampleRate)
  if(tick>finalTick||this.cues.length>=cueLimit){this.say(tick>finalTick?'落幕了，按重播再来一场':'已记录 64 发烟花');return false}
  if(!Number.isInteger(kind)||kind<0||kind>3||this.cues.some(q=>abs(q.tick-tick)<9))return false
  this.cues.push({tick,kind})
  this.cues.sort((a,b)=>a.tick-b.tick)
  this.paused=false
  return true
 }
 undo(){
  for(let i=this.cues.length-1;i>=0;i--){
   if(this.cues[i].tick>round(this.t*sampleRate))continue
   this.cues.splice(i,1);this.say('撤掉上一发');return
  }
  this.say('这一刻之前还没有自编烟花')
 }
 compose(){
  this.editingWasPaused=this.paused;this.editor=true;this.hidden=false
 }
 closeEditor(text?:string){
  this.editor=false;this.paused=this.editingWasPaused
  if(text!==undefined){this.message=messageForSky(text)||defaultText;this.seek(48)}
 }
}
