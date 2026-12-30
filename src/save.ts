import {clamp,mod,Pose} from './math'
import {chapters,tapes,challenges} from './content'
import {bikeModel,cars,modelsForSale,paint} from './vehicles'
import {readPins,type PinRecord} from './pins'
import {readAlbum,type Album} from './riverFilm'
import {readBooth,type BoothBook} from './nightSet'
import {readShift,type ShiftBook} from './fireShift'
import {restoreCard,type Card} from './marquee'
import {readBill,type Playbill} from './pearlShow'
import {readSwim,type PoolBook} from './shortCourse'
import {readLedger,type ClubLedger} from './shellMatch'
import {rallyLog,type RallyLog} from './rally'
import {readPeloton,type RecordBook} from './peloton'
import {readPictures} from './postcards'
import {foodRecords} from './food'
import {courtStats} from './hoops'
import {wakeRecords,type WakeBook} from './wakeline'
import {skyRecords,type SkyRecord} from './aerodynamics'
import {glideRecord} from './glide'
import {owned} from './wardrobe'
import {readBook,type SpiralBook} from './driveLab'
import {validFinish} from './finish'
import {inbox,signature} from './timecard'
import {restoreHome,type Address} from './address'
import {readSlide} from './playground'
import {readChess,type ChessLog} from './teaHouse'
import {readOutings,type OutingLog} from './filmRoute'
import {readCeramics,type Mosaic} from './inlay'
import {readService,type ServiceBook} from './hawker'
import {readJournal,type Journal} from './fieldwork'
export type GhostFrame=[number,number,number,number]
export interface Profile{
 version:1;money:number;proceeds?:number;detained?:number;chapter:number;stage:number;ending:number;time:number;hour:number;story:boolean
 model:number;unlocked:number[];colors:number[];tune:number[];found:number[];awards:number[];pictures:string[]
 servings:number[];tasted:number[]
 vaults:number;quiet:number;yardBest:number;baskets:number[]
 seaBest:number;seaWins:number;rescueBest:number;rescues:number
 concertBest:number;encores:number
 busBest:number;riders:number
 kit:number;closet:number[]
 finishes:number[];reels:string[];inbox:string[];callsign:string
 stripTimes:number[];stripGold:number[]
 cabs:number[];roofBest:number[];roofCards:number[]
 sleeves:number[]
 tideBest:number[]
 fieldbook:Journal
 chaseBest:number[]
 ceramics:Mosaic[]
 dispatch:ShiftBook
 pins:PinRecord
 booth:BoothBook
 river:Album
 marquee:Card
 bill:Playbill
 aquatic:PoolBook
 cowries:ClubLedger
 swings:RallyLog
 rides:RecordBook
 outing:OutingLog
 night:ServiceBook
 wakes:WakeBook[]
 skies:SkyRecord[]
 passport:number
 flavors:number
 spiral:SpiralBook
 flat:Address
 slide:import('./playground').SlideScore
 chess:ChessLog
 relayBest:number;relayRuns:number;relayClean:number
 bikeBest:number;airTricks:number;quay:number
 sparBest:number;sparWins:number;parries:number
 glides:number[]
 top:number;distance:number;jump:number;passes:number;escapes:number;taxi:number;orders:number;drift:number;traps:number[];records:number[];ghosts:GhostFrame[][]
}
export type Preferences={quality:number;volume:number;radio:number;songs:number;shake:boolean;hud:boolean;touch:boolean;autoTime:boolean;weather:number;assist:boolean}
export const defaultOptions=():Preferences=>({quality:3,volume:.62,radio:1,songs:.63,shake:true,hud:true,touch:false,autoTime:true,weather:0,assist:true})
export function cleanProfile():Profile{
 return {version:1,money:1600,proceeds:0,chapter:0,stage:0,ending:-1,time:0,hour:18.42,story:true,model:0,
  unlocked:[0],kit:0,closet:owned(null),colors:cars.map(c=>c.color),tune:cars.map(()=>0),found:[],awards:[],pictures:readPictures(null),
  finishes:cars.map(()=>0),reels:['','',''],inbox:[],callsign:'林岚',fieldbook:readJournal(),chess:readChess(),slide:readSlide(),flat:restoreHome(),spiral:readBook(),passport:0,flavors:0,skies:skyRecords(),river:readAlbum(),pins:readPins(),booth:readBooth(),dispatch:readShift(),marquee:restoreCard(),bill:readBill(),aquatic:readSwim(),cowries:readLedger(),swings:rallyLog(),rides:readPeloton(),outing:readOutings(),night:readService(),ceramics:readCeramics(),wakes:wakeRecords(),chaseBest:[0,0,0,0,0],
  stripTimes:Array(30).fill(0),stripGold:[],cabs:Array(12).fill(0),roofCards:[],roofBest:[0,0,0],sleeves:[],tideBest:[0,0,0,0],
  servings:foodRecords(),tasted:foodRecords(),vaults:0,quiet:0,yardBest:0,baskets:courtStats(),
  seaBest:0,seaWins:0,rescueBest:0,rescues:0,
  concertBest:0,encores:0,busBest:0,riders:0,glides:glideRecord(),relayBest:0,relayRuns:0,relayClean:0,bikeBest:0,airTricks:0,quay:0,sparBest:0,sparWins:0,parries:0,
  top:0,distance:0,jump:0,passes:0,escapes:0,taxi:0,orders:0,drift:0,traps:[0,0,0,0,0,0],records:[0,0,0],ghosts:[[],[],[]]}
}
const number=(n:unknown,d=0,hi=1e9)=>typeof n==='number'&&Number.isFinite(n)?clamp(n,0,hi):d
export function readProfile(data:string):Profile{
 const obj=JSON.parse(data)
 if(!obj||obj.version!==1||typeof obj.chapter!=='number'||!Array.isArray(obj.unlocked))throw Error('存档格式不正确')
 const p=cleanProfile()
 p.spiral=readBook(obj.spiral)
 p.skies=skyRecords(obj.skies)
 p.ceramics=readCeramics(obj.ceramics)
 p.river=readAlbum(obj.river)
 p.pins=readPins(obj.pins)
 p.booth=readBooth(obj.booth)
 p.dispatch=readShift(obj.dispatch)
 p.marquee=restoreCard(obj.marquee)
 p.bill=readBill(obj.bill)
 p.aquatic=readSwim(obj.aquatic)
 p.cowries=readLedger(obj.cowries)
 p.swings=rallyLog(obj.swings)
 p.rides=readPeloton(obj.rides)
 p.outing=readOutings(obj.outing)
 p.night=readService(obj.night);p.wakes=wakeRecords(obj.wakes)
 p.passport=Math.floor(number(obj.passport,0,511))
 p.flavors=Math.floor(number(obj.flavors,0,255))
 p.closet=owned(obj.closet);p.kit=p.closet.includes(obj.kit)?obj.kit:0
 for(const k of ['money','time','top','distance','jump','passes','escapes','taxi','orders','drift'] as const)p[k]=number(obj[k],p[k])
 if(number(obj.detained,0)>0)p.detained=Math.min(14,number(obj.detained,0))
 p.proceeds=Math.floor(Math.max(0,Math.min(p.money,number(obj.proceeds,0))))
 p.hour=mod(number(obj.hour,18.42),24)
 p.chapter=Math.floor(number(obj.chapter,0,chapters.length))
 p.stage=Math.floor(number(obj.stage,0,(chapters[p.chapter]?.stages.length||1)-1))
 p.story=typeof obj.story==='boolean'?obj.story:true
 p.ending=p.chapter===chapters.length?Number(obj.ending===1):-1
 p.unlocked=modelsForSale.filter(v=>v===0||obj.unlocked.includes(v))
 p.model=p.unlocked.includes(obj.model)?obj.model:0
 p.finishes=p.finishes.map((_,i)=>i!==bikeModel&&modelsForSale.includes(i)&&validFinish(obj.finishes?.[i])?obj.finishes[i]:0)
 p.colors=p.colors.map((c,i)=>Math.floor(number(obj.colors?.[i],c,paint.length-1)))
 p.stripTimes=p.stripTimes.map((_,i)=>{
  const ms=Math.floor(number(obj.stripTimes?.[i]))
  return ms>=6700&&ms<=45000?ms:0
 })
 p.stripGold=Array.isArray(obj.stripGold)?p.stripTimes.map((_,i)=>i).filter(k=>p.stripTimes[k]&&modelsForSale.includes(k%10)&&obj.stripGold.includes(k)):[]
 p.roofCards=Array.isArray(obj.roofCards)?Array.from({length:8},(_,i)=>i).filter(i=>obj.roofCards.includes(i)):[]
 p.sleeves=Array.isArray(obj.sleeves)?[0,1,2,3,4,5].filter(i=>obj.sleeves.includes(i)):[]
 p.tideBest=p.tideBest.map((_,i)=>{
  const s=obj.tideBest?.[i]
  return Number.isInteger(s)&&s>0&&s<=10000?s:0
 })
 p.roofBest=p.roofBest.map((_,i)=>{
  const t=number(obj.roofBest?.[i])
  return t>=[8,15,18][i]&&t<=[85,119,145][i]?t:0
 })
 p.cabs=p.cabs.map((_,i)=>{
  const rating=obj.cabs?.[i]
  return Number.isInteger(rating)&&rating>=10&&rating<=50?rating:0
 })
 p.tune=p.tune.map((_,i)=>Math.floor(number(obj.tune?.[i],0,3)))
 p.pictures=readPictures(obj.pictures)
 p.fieldbook=readJournal(obj.fieldbook)
 p.chess=readChess(obj.chess)
 p.slide=readSlide(obj.slide)
 p.flat=restoreHome(obj.flat,p.time)
 p.chaseBest=p.chaseBest.map((_,i)=>{
  const n=number(obj.chaseBest?.[i],0,86401)
  return n>=5&&n<86401?n:0
 })
 p.servings=foodRecords(obj.servings);p.tasted=foodRecords(obj.tasted)
 p.baskets=courtStats(obj.baskets)
 p.vaults=Math.floor(number(obj.vaults))
 p.quiet=Math.floor(number(obj.quiet,0,p.vaults))
 p.yardBest=number(obj.yardBest,0,3600)
 p.seaBest=number(obj.seaBest,0,5400);p.rescueBest=number(obj.rescueBest,0,3600)
 p.seaWins=Math.floor(number(obj.seaWins));p.rescues=Math.floor(number(obj.rescues))
 p.concertBest=Math.floor(number(obj.concertBest,0,10000));p.encores=Math.floor(number(obj.encores))
 p.busBest=Math.floor(number(obj.busBest,0,50));p.riders=Math.floor(number(obj.riders))
 p.glides=glideRecord(obj.glides)
 p.relayRuns=Math.floor(number(obj.relayRuns));p.relayBest=Math.floor(number(obj.relayBest,0,20000));p.relayClean=Math.floor(number(obj.relayClean,0,p.relayRuns))
 p.bikeBest=Math.floor(number(obj.bikeBest,0,10000));p.airTricks=Math.floor(number(obj.airTricks,0,3))
 p.quay=Math.floor(number(obj.quay,0,31))
 p.sparBest=Math.floor(number(obj.sparBest,0,500000));p.sparWins=Math.floor(number(obj.sparWins));p.parries=Math.floor(number(obj.parries,0,999))
 p.found=tapes.filter(t=>obj.found?.includes?.(t.id)).map(t=>t.id)
 p.awards=challenges.map((_,i)=>i).filter(i=>obj.awards?.includes?.(i))
 p.traps=p.traps.map((_,i)=>number(obj.traps?.[i],0,500))
 p.records=p.records.map((_,i)=>number(obj.records?.[i],0,5400))
 p.callsign=typeof obj.callsign==='string'&&signature(obj.callsign)||'林岚'
 p.reels=p.reels.map((_,i)=>inbox([obj.reels?.[i]])[0]||'')
 p.inbox=inbox(obj.inbox)
 p.ghosts=p.ghosts.map((_,i)=>{
  const a=obj.ghosts?.[i]
  if(!Array.isArray(a)||!a.every(f=>Array.isArray(f)&&f.length===4&&f.every(v=>Number.isFinite(v)&&Math.abs(v)<30000)))return []
  return a.slice(0,6500)
 })
 return p
}
const key='equator.run.1',prefs=key+'.settings'
export class Storage{
 available=true
 load(){
  try{const s=localStorage.getItem(key);return s?readProfile(s):null}
  catch{this.available=false;return null}
 }
 save(p:Profile){
  try{localStorage.setItem(key,JSON.stringify(p));this.available=true;return true}
  catch{this.available=false;return false}
 }
 options(){
  const p=defaultOptions()
  try{
   const o=JSON.parse(localStorage.getItem(prefs)||'{}')
   p.quality=Math.floor(number(o.quality,3,3));p.radio=Math.floor(number(o.radio,1,5))
   p.volume=number(o.volume,.62,1);p.songs=number(o.songs,.63,1)
   p.weather=Math.floor(number(o.weather,0,3))
   for(const k of ['shake','hud','touch','autoTime','assist'] as const)if(typeof o[k]==='boolean')p[k]=o[k]
  }catch{}
  return p
 }
 setOptions(p:Preferences){try{localStorage.setItem(prefs,JSON.stringify(p))}catch{}}
}
