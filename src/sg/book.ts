import {isEcho} from './life/echo'
import {sentosaBasin} from './sportsWater'
import {wakeRecords} from '../wakeline'
import {Storage,Profile,Preferences,cleanProfile,readProfile,defaultOptions} from '../save'
import {bikeModel,cars,Mode} from '../motion'
import {Pose,clamp,mod,wrap} from '../math'
import {limits} from './atlas'
import {ClockMode,WeatherKind,skies} from './climate'
import type {Island} from './island'

export type Recording=Pose & {mode:Mode,model:number,hp:number,boost:number}
export type Journey={
 format:'SG-4'
 profile:Profile
 actor:number
 last?:Recording
 vintage?:number
 updated:number
}
export type Graphics={
 level:number;clock:ClockMode;hour:number;weather:WeatherKind
 exposure:number;saturation:number;resolution:number;look:number
 taa:boolean;reduced:boolean;counter:boolean;mirrorY:boolean;blood:boolean
 screen:Preferences
}
export const profileKey='equator.run.sg.4'
export const visualsKey=profileKey+'.visuals'
function starter(profile:Profile){
 if(!profile.unlocked.includes(bikeModel))profile.unlocked.push(bikeModel)
 return profile
}
export const newRun=():Journey=>{
 const profile=starter(cleanProfile())
 profile.story=false
 return {format:'SG-4',actor:0,profile,updated:0}
}
export const preferences=(screen=defaultOptions()):Graphics=>({
 level:4,clock:'sg',hour:18.844,weather:'live',exposure:1,saturation:1,resolution:1,look:1,taa:true,blood:true,
 reduced:typeof matchMedia!=='undefined'&&matchMedia('(prefers-reduced-motion: reduce)').matches,counter:false,mirrorY:false,screen
})
function limited(x:unknown,fallback:number,low:number,high:number){
 return typeof x==='number'&&Number.isFinite(x)?clamp(x,low,high):fallback
}
function readPlace(v:any,profile:Profile):Recording|undefined{
 if(!v||!['car','foot','boat','heli','plane'].includes(v.mode)||![v.x,v.z,v.y,v.yaw].every(Number.isFinite))return
 if(v.x<limits.west||v.x>limits.east||v.z<limits.north||v.z>limits.south||v.y< -74||v.y>600)return
 return {x:v.x,y:v.y,z:v.z,yaw:wrap(v.yaw),mode:v.mode,model:Number.isInteger(v.model)&&cars[v.model]?v.model:profile.model,
  hp:limited(v.hp,100,1,100),boost:limited(v.boost,100,0,100)}
}
export function inherit(profile:Profile):Journey{
 // Timings and playback samples on the old 2 km course cannot be used to
 // rank island runs. Keep the old slot intact, including all old replays.
 const v=starter(readProfile(JSON.stringify(profile)))
 v.wakes=wakeRecords(undefined,sentosaBasin)
 v.records=[0,0,0];v.ghosts=[[],[],[]];v.inbox=[];v.reels=['','','']
 return {format:'SG-4',actor:0,profile:v,vintage:v.pictures.reduce((s,p,j)=>s|(p?1<<j:0),0),updated:0}
}
export function restoreJourney(str:string):Journey{
 const raw=JSON.parse(str)
 if(raw?.version===1)return inherit(readProfile(str))
 if(raw?.format!=='SG-4'||!raw.profile)throw Error('请选择《赤道 2070》或《赤道夜航》的 JSON 存档')
 const profile=starter(readProfile(JSON.stringify(raw.profile)))
 profile.wakes=wakeRecords(raw.profile.wakes,sentosaBasin)
 profile.reels=profile.reels.map((_,j)=>isEcho(raw.profile.reels?.[j])?raw.profile.reels[j]:'')
 profile.inbox=Array.isArray(raw.profile.inbox)?raw.profile.inbox.filter(isEcho).slice(0,6):[]
 return {format:'SG-4',profile,actor:Math.floor(limited(raw.actor,0,0,3)),
  vintage:Math.trunc(limited(raw.vintage,0,0,65535)),last:readPlace(raw.last,profile),updated:limited(raw.updated,0,0,864e13)}
}
export function readSettings(str:string,defaults=preferences()){
 const raw=JSON.parse(str)
 if(!raw||typeof raw!=='object')return defaults
 const g=defaults
 g.level=Math.floor(limited(raw.level,4,0,4))
 g.weather=typeof raw.weather==='string'&&Object.hasOwn(skies,raw.weather)?raw.weather:'live'
 g.clock=['sg','hold','cycle'].includes(raw.clock)?raw.clock:'sg'
 g.hour=mod(limited(raw.hour,g.hour,0,24),24)
 g.exposure=limited(raw.exposure,1,.63,1.55)
 g.saturation=limited(raw.saturation,1,.48,1.58)
 g.resolution=limited(raw.resolution,1,.64,1.38)
 g.look=limited(raw.look,1,.27,2.46)
 for(const k of ['taa','reduced','counter','mirrorY','blood'] as const)if(typeof raw[k]==='boolean')g[k]=raw[k]
 const s=raw.screen||{}
 for(const k of ['autoTime','shake','assist','touch','hud'] as const)if(typeof s[k]==='boolean')g.screen[k]=s[k]
 g.screen.volume=limited(s.volume,g.screen.volume,0,1)
 g.screen.songs=limited(s.songs,g.screen.songs,0,1)
 g.screen.radio=Math.floor(limited(s.radio,g.screen.radio,0,5))
 return g
}
// Optional lighting on shared location links. Keep the player's clock
// separate, including when an unrelated graphics preference is saved.
const lightStudies:Record<string,[number,WeatherKind]>={
 street:[14.286,'after'],dawn:[7.128,'mist'],sunset:[18.84,'after'],
 blue:[19.401,'after'],midnight:[23.8,'rain'],lightning:[20.43,'storm'],lagoon:[10.313,'clear']
}
type Illumination=Pick<Graphics,'hour'|'clock'|'weather'>
interface Shelf{getItem(k:string):string|null;setItem(k:string,v:string):void}
export class Journal{
 run=newRun()
 visual=preferences()
 imported=false
 writable=true
 unreadable=false
 private shelf?:Shelf
 constructor(storage?:Shelf){
  try{
   const s=this.shelf=storage||localStorage
   const current=s.getItem(profileKey),prior=!current&&s.getItem('equator.run.1')
   if(current)this.run=restoreJourney(current)
   else if(prior){
    this.run=restoreJourney(prior);this.imported=true
    if(!storage)this.visual=preferences(new Storage().options())
   }
  }catch{this.writable=false;this.unreadable=true}
  try{
   const v=this.shelf?.getItem(visualsKey)
   if(v)this.visual=readSettings(v,this.visual)
  }catch{}
 }
 get profile(){return this.run.profile}
 write(i?:Island,place=true){
  if(i){
   const p=i.p
   this.run.actor=i.active
   if(place&&!p.drowned&&p.durability>0&&!p.air&&p.swim<.29){
    this.run.last={...p.pose(),model:p.model,mode:p.mode,hp:p.durability,boost:p.boost}
   }
  }
  this.run.updated=Date.now()
  if(this.unreadable)return false
  return this.store(profileKey,this.run)
 }
 apply(str:string){
  const imported=restoreJourney(str)
  Object.assign(this.run.profile,imported.profile)
  this.run={...imported,profile:this.run.profile}
  this.imported=false;this.unreadable=false
  return this.write()
 }
 private priorLight?:Illumination
 get stagedLight(){return !!this.priorLight}
 stageLight(name:string){
  if(!Object.hasOwn(lightStudies,name))return false
  const {hour,clock,weather}=this.visual
  this.priorLight??={hour,clock,weather}
  const [time,sky]=lightStudies[name]
  Object.assign(this.visual,{clock:'hold',hour:time,weather:sky})
  return true
 }
 acceptLight(){this.priorLight=undefined}
 config(){return this.store(visualsKey,this.priorLight?{...this.visual,...this.priorLight}:this.visual)}
 private store(key:string,data:unknown){
  try{if(!this.shelf)return false;this.shelf.setItem(key,JSON.stringify(data));return this.writable=true}
  catch{return this.writable=false}
 }
}
