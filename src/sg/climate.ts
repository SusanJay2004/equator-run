import {clamp,cos,decay,lerp,mod,P,sin,smooth,TAU} from '../math'
import {gps,xy} from './atlas'

// Singapore standard time is UTC+8 year-round. Derive the local calendar
// day from the instant rather than the timezone of the browser.
const hourMs=3600000,dayMs=24*hourMs,rad=Math.PI/180
export function singapore(now=Date.now()){
 const stamp=now+8*hourMs,d=new Date(stamp),year=d.getUTCFullYear(),start=Date.UTC(year,0,1)
 return {day:Math.floor((stamp-start)/dayMs)+1,year,hour:mod(stamp,dayMs)/hourMs,days:(Date.UTC(year+1,0,1)-start)/dayMs,date:d.toISOString().slice(0,10)}
}
export function hhmm(hour:number,includeSeconds=false){
 const t=Math.floor(mod(hour,24)*3600+1e-6)
 const n=(a:number)=>('0'+Math.floor(a)).slice(-2)
 return n(t/3600)+':'+n(t/60%60)+(includeSeconds?':'+n(t%60):'')
}
// NOAA fractional year approximation. Positive z faces south. The planning
// year is 2070, while real mode uses today's declination and equation of time.
export function solar(hour:number,p:P={x:0,z:0},date=singapore()){
 const a=TAU/date.days*(date.day-1+(hour-12)/24)
 const eq=229.18*(.000075+.001868*cos(a)-.032077*sin(a)-.014615*cos(2*a)-.040849*sin(2*a))
 const d=.006918-.399912*cos(a)+.070257*sin(a)-.006758*cos(2*a)+.000907*sin(2*a)-.002697*cos(3*a)+.00148*sin(3*a)
 const {latitude,longitude}=gps(p),lat=latitude*rad
 const noon=20-(eq+4*longitude)/60
 const hourAngle=15*(hour-noon)*rad
 const x=-cos(d)*sin(hourAngle),y=sin(lat)*sin(d)+cos(lat)*cos(d)*cos(hourAngle),z=sin(lat)*cos(d)*cos(hourAngle)-cos(lat)*sin(d)
 const span=Math.acos(clamp((sin(-.833*rad)-sin(lat)*sin(d))/(cos(lat)*cos(d)),-1,1))/(15*rad)
 return {x,y,z,noon,sunrise:noon-span,sunset:noon+span,alt:Math.asin(clamp(y,-1,1))/rad,azimuth:mod(Math.atan2(x,-z)/rad,360)}
}
export const agencies=['https://api-open.data.gov.sg/v2/real-time/api/rainfall','https://api-open.data.gov.sg/v2/real-time/api/two-hr-forecast'] as const
export type WeatherKind='live'|'clear'|'cloud'|'after'|'rain'|'storm'|'mist'
export const skies:Record<WeatherKind,string>={live:'同步实况',clear:'晴空',cloud:'积云',after:'雨过天晴',rain:'阵雨',storm:'雷暴',mist:'晨雾'}
export type Synoptic={rain:number;wet:number;cloud:number;haze:number;storm:boolean;label:string}
export const presets:Record<Exclude<WeatherKind,'live'>,Synoptic>={
 clear:{rain:0,wet:.025,cloud:.09,haze:.08,storm:false,label:'晴朗'},
 cloud:{rain:0,wet:.18,cloud:.57,haze:.22,storm:false,label:'多云'},
 after:{rain:0,wet:.91,cloud:.28,haze:.21,storm:false,label:'雨后'},
 rain:{rain:.47,wet:.9,cloud:.93,haze:.48,storm:false,label:'阵雨'},
 storm:{rain:1,wet:1,cloud:1,haze:.8,storm:true,label:'雷暴'},
 mist:{rain:0,wet:.47,cloud:.58,haze:.91,storm:false,label:'薄雾'}
}
export type Station=P & {name:string,mm:number,time:number}
export type Forecast=P & {name:string,text:string,from:number,until:number}
type Snapshot=Synoptic&{source:'local'|'forecast'|'gauge'|'offline',area:string,gauge?:string,mm?:number,time?:number}
type Json=Record<string,any>
const record=(o:any):Json=>o&&typeof o==='object'?o:{}
function region(a:any){
 const {latitude,longitude}=record(a)
 if(!Number.isFinite(latitude)||!Number.isFinite(longitude)||latitude<.99||latitude>1.55||longitude<103||longitude>105)return null
 return xy(longitude,latitude)
}
export function observations(r:any):Station[]{
 const d=record(r?.data)
 if(r?.code!==0||!Array.isArray(d.readings)||!Array.isArray(d.stations)||d.readingUnit!=='mm')return []
 const stations=new Map<string,Json>()
 for(const s of d.stations)if(typeof s?.id==='string')stations.set(s.id,s)
 const list:Station[]=[]
 const row=d.readings.filter((q:any)=>typeof q?.timestamp==='string'&&Array.isArray(q?.data)).sort((a:any,b:any)=>Date.parse(b.timestamp)-Date.parse(a.timestamp))[0]
 const time=Date.parse(row?.timestamp)
 if(!Number.isFinite(time))return list
 for(const sample of row.data){
  const station=stations.get(sample?.stationId),mm=sample?.value
  if(!station||typeof station.name!=='string'||!Number.isFinite(mm)||mm<0||mm>200)continue
  const p=region(station.location)
  if(p)list.push({...p,name:station.name.slice(0,80),mm,time})
 }
 return list
}
export function forecasts(r:any):Forecast[]{
 const d=record(r?.data)
 if(r?.code!==0||!Array.isArray(d.items)||!Array.isArray(d.area_metadata))return []
 const locations=new Map<string,P>()
 for(const s of d.area_metadata){
  const p=region(s?.label_location)
  if(p&&typeof s?.name==='string')locations.set(s.name,p)
 }
 const list:Forecast[]=[]
 for(const item of d.items){
  const from=Date.parse(item?.valid_period?.start),until=Date.parse(item?.valid_period?.end)
  if(!(until>from)||until-from>4*hourMs||!Array.isArray(item?.forecasts))continue
  for(const s of item.forecasts){
   const p=locations.get(s?.area)
   if(p&&typeof s.forecast==='string')list.push({...p,name:s.area.slice(0,48),text:s.forecast.slice(0,60),from,until})
  }
 }
 return list
}
function predicted(text:string):Synoptic{
 const s=text.toLowerCase()
 if(/thunder|heavy rain/.test(s))return {...presets.storm,rain:/heavy/.test(s)?.78:.46,storm:s.includes('thunder'),label:s.includes('thunder')?'雷阵雨':'大雨'}
 if(/shower|rain|drizzle/.test(s))return {...presets.rain,rain:/light|passing/.test(s)?.23:.44}
 if(/haze|mist|fog|hazy/.test(s))return presets.mist
 if(/partly|fair.*cloud/.test(s))return {...presets.cloud,cloud:.32,haze:.15,label:'晴间多云'}
 if(/cloud|overcast/.test(s))return {...presets.cloud,cloud:/overcast/.test(s)?.91:.71}
 return presets.clear
}
const sq=(a:P,b:P)=>(a.x-b.x)**2+(a.z-b.z)**2
export function sampleWeather(p:P,gauges:Station[],predict:Forecast[],now:number):Snapshot{
 let f:Forecast|undefined,g:Station|undefined
 for(const v of predict)if(v.from<=now&&v.until>now&&(!f||sq(v,p)<sq(f,p)||v.name===f.name&&v.from>f.from))f=v
 for(const v of gauges)if(now>=v.time-90000&&now-v.time<20*60000&&sq(v,p)<7400**2&&(!g||sq(v,p)<sq(g,p)))g=v
 const sky=f?predicted(f.text):presets.cloud
 if(g){
  const rain=g.mm===0?0:clamp(.13+.37*Math.sqrt(g.mm))
  return {...sky,source:'gauge',area:f?.name||'',gauge:g.name,mm:g.mm,time:g.time,rain,
   storm:rain>.25&&sky.storm,
   label:rain>=.83?'强降雨':rain>0?'阵雨':sky.rain>0?'阴天':sky.label,
   wet:rain?clamp(.54+rain):sky.rain>0?.38:sky.wet,cloud:Math.max(sky.cloud,.86*smooth(0,.25,rain)),haze:Math.max(.6*rain,sky.haze*.82)}
 }
 if(f)return {...sky,area:f.name,source:'forecast',time:f.from}
 // Offline mode is explicitly marked. Use a changing, local atmosphere only.
 const drift=now/580000+p.x*.0001+p.z*.00006
 const v=.48+.29*sin(drift)+.18*cos(drift*.66)
 const rain=.48*smooth(.74,.93,v)
 return {...presets.after,source:'offline',area:'',rain,cloud:v,haze:.13+v*.24,wet:.31+.58*v,label:rain>.08?'阵雨':v>.55?'多云':'晴间多云'}
}
export class WeatherFeed{
 gauges:Station[]=[]
 areas:Forecast[]=[]
 fetching=false
 next=0
 lastTime=0
 private controller?:AbortController
 stop(){
  this.controller?.abort()
  this.controller=undefined;this.fetching=false
 }
 // Only the two island-wide public feeds are requested. Forecast matching
 // runs on-device with the avatar's coordinates, never browser geolocation.
 async poll(now=Date.now(),get:typeof fetch=fetch){
  if(now<this.next&&now>=this.lastTime||this.fetching)return
  this.fetching=true;this.lastTime=now
  const c=this.controller=new AbortController()
  const timeout=setTimeout(()=>c.abort(),8200)
  try{
   const jobs=agencies.map(async(url,i)=>{
    const res=await get(url,{signal:c.signal,referrerPolicy:'no-referrer',cache:'no-store',credentials:'omit'})
    if(!res.ok)throw Error('unavailable')
    const obj=await res.json()
    if(this.controller!==c)return
    if(i===0){const readings=observations(obj);if(readings.length)this.gauges=readings}
    else{const f=forecasts(obj);if(f.length)this.areas=f}
   })
   await Promise.allSettled(jobs)
  }finally{
   clearTimeout(timeout)
   if(c===this.controller){
    this.fetching=false;this.controller=undefined
    this.next=now+(this.gauges.length||this.areas.length?300000:120000)
   }
  }
 }
}
export type ClockMode='sg'|'hold'|'cycle'
export class Atmosphere{
 mode:ClockMode='sg'
 weather:WeatherKind='live'
 epoch=Date.now()
 hour=singapore(this.epoch).hour
 private cycleDay?:number
 sun=solar(this.hour)
 feed=new WeatherFeed()
 snap:Snapshot=sampleWeather({x:0,z:0},[],[],Date.now())
 rain=0;wet=.6;cloud=.37;haze=.19;flash=0;bolt=0
 private flashIn=8
 private first=true
 private check=0
 private lastKind:WeatherKind='live'
 private lastGauge=0
 setTime(mode:ClockMode,h=this.hour){
  if(mode!=='cycle')this.cycleDay=undefined
  this.mode=mode
  this.hour=mode==='sg'?singapore().hour:mod(h,24)
 }
 step(p:P,dt:number,now=Date.now(),force=false){
  const date=singapore(now)
  if(this.mode==='sg')this.hour=date.hour
  const midnight=now-date.hour*hourMs
  if(this.mode==='cycle'){
   const advance=this.hour+dt*.021
   this.cycleDay=(this.cycleDay??midnight)+Math.floor(advance/24)*dayMs
   this.hour=mod(advance,24)
  }
  this.epoch=this.mode==='sg'?now:(this.cycleDay??midnight)+Math.round(this.hour*hourMs)
  this.sun=solar(this.hour,p,this.mode==='cycle'?singapore(this.epoch):date)
  const fresh=this.weather!==this.lastKind
  const live=this.weather==='live'
  if(live){
   if(now>=this.feed.next||now<this.feed.lastTime)void this.feed.poll(now)
  }else if(this.feed.fetching)this.feed.stop()
  if(force||fresh||this.first||this.check<=0||this.lastGauge!==this.feed.gauges[0]?.time&&this.feed.gauges.length){
   this.snap=live?sampleWeather(p,this.feed.gauges,this.feed.areas,now):{...presets[this.weather as Exclude<WeatherKind,'live'>],source:'local',area:''}
   this.check=.8
   this.lastKind=this.weather;this.lastGauge=this.feed.gauges[0]?.time||0
  }
  this.check-=dt
  const snap=force||this.first||fresh
  const goal=this.snap
  this.rain=snap?goal.rain:decay(this.rain,goal.rain,.5,dt)
  this.cloud=snap?goal.cloud:decay(this.cloud,goal.cloud,.21,dt)
  this.haze=snap?goal.haze:decay(this.haze,goal.haze,.21,dt)
  this.wet=snap?goal.wet:decay(this.wet,goal.wet,goal.wet>this.wet?.21:.0072,dt)
  this.first=false
  this.flash=goal.storm?decay(this.flash,0,5.5,dt):0
  if(goal.storm){
   this.flashIn-=dt
   if(this.flashIn<=0){this.bolt=TAU*Math.random();this.flash=.681;this.flashIn=11+Math.random()*20}
  }
 }
}
