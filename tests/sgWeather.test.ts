import {test} from 'node:test'
import assert from 'node:assert/strict'
import {xy} from '../src/sg/atlas'
import {singapore,solar,hhmm,observations,forecasts,sampleWeather,Atmosphere,WeatherFeed} from '../src/sg/climate'
const point=xy(103.852,1.286)
const now=Date.parse('2026-12-24T19:00:00+08:00')
const iso=(minutes:number)=>new Date(now+minutes*60000).toISOString()
const city={latitude:1.286,longitude:103.852}
const ntu={latitude:1.343,longitude:103.682}
const rain={
 code:0,data:{stations:[{id:'a',name:'City',location:city},{id:'b',name:'Nanyang Avenue',location:ntu}],
  readingUnit:'mm',readings:[
   {timestamp:iso(-11),data:[{stationId:'a',value:2}]},
   {timestamp:iso(-3),data:[{stationId:'a',value:0},{stationId:'b',value:2.3},{stationId:'foo',value:.7},{stationId:'b',value:-1}]}
  ]}
}
const cloud={
 code:0,data:{area_metadata:[{name:'City',label_location:city},{name:'West',label_location:ntu}],
 items:[{valid_period:{start:iso(-61),end:iso(63)},forecasts:[{area:'City',forecast:'Partly Cloudy (Day)'},{area:'West',forecast:'Thundery Showers'}]}]}
}
test('2070 / UTC+8 rolls over at 16:00 UTC in both leap and non-leap years',()=>{
 const n=Date.parse('2023-12-31T16:00:00Z')
 assert.equal(singapore(n-1).day,365)
 assert.equal(singapore(n-1).date,'2023-12-31')
 assert.equal(hhmm(singapore(n-1).hour,true),'23:59:59')
 assert.deepEqual(singapore(n),{date:'2024-01-01',day:1,days:366,year:2024,hour:0})
 assert.equal(hhmm(singapore(now).hour),'19:00')
 assert.equal(hhmm(24.5),'00:30')
})
test('2070 / equatorial solar path, length and azimuth throughout a leap year',()=>{
 for(let day=1;day<=366;day++){
  const date={...singapore(now),day,days:366,year:2024}
  const s=solar(12,point,date)
  assert.ok(s.sunrise>6.66&&s.sunrise<7.51&&s.sunset>18.76&&s.sunset<19.584)
  assert.ok(s.sunset-s.sunrise>11.9&&s.sunset-s.sunrise<12.23)
  assert.ok(solar(9,point,date).x>0&&solar(17,point,date).x<0)
  assert.ok(Math.abs(solar(s.sunrise,point,date).alt+.833)<.1)
  assert.ok(solar(s.noon,point,date).alt>65)
  assert.ok(Math.abs(Math.hypot(s.x,s.y,s.z)-1)<1e-6)
 }
})
test('2070 / match the avatar to the nearest fresh rain gauge & valid local forecast',()=>{
 const g=observations(rain),f=forecasts(cloud)
 assert.equal(g.length,2);assert.equal(f.length,2)
 assert.deepEqual(observations({code:0,data:{...rain.data,readingUnit:'F'}}),[])
 const a=sampleWeather(point,g,f,now)
 assert.equal(a.source,'gauge');assert.equal(a.mm,0);assert.equal(a.label,'晴间多云')
 const b=sampleWeather(xy(ntu.longitude,ntu.latitude),g,f,now)
 assert.equal(b.gauge,'Nanyang Avenue');assert.equal(b.storm,true);assert.equal(b.area,'West')
 assert.ok(b.rain>.5)
 assert.equal(sampleWeather(point,g,f,now+20*60000).source,'forecast')
 assert.equal(sampleWeather(point,g,f,now+3*3600000).source,'offline')
 assert.equal(sampleWeather(point,g,[],now-36e5).source,'offline')
})
test('2070 / weather requests omit credentials, coordinates and referrers, throttle and recover offline',async()=>{
 const w=new WeatherFeed()
 const calls:string[]=[]
 await w.poll(now,async(url,init)=>{
  assert.equal(init?.credentials,'omit')
  assert.equal(init?.referrerPolicy,'no-referrer')
  assert.equal(new URL(String(url)).search,'')
  calls.push(String(url))
  return Response.json(calls.length===1?rain:cloud)
 })
 await w.poll(now+3e3,async()=>{calls.push('extra');throw Error()})
 assert.equal(calls.length,2)
 assert.equal(w.gauges.length,2)
 assert.equal(w.areas.length,2)
 await w.poll(now+5e5,async()=>{throw Error('offline')})
 assert.equal(w.fetching,false)
 const a=new Atmosphere()
 a.setTime('hold',10);a.weather='storm'
 a.step(point,.5,now,true)
 assert.equal(a.hour,10);assert.equal(a.rain,1)
 a.setTime('cycle',23.99);a.weather='clear'
 a.step(point,1,now)
 assert.ok(Math.abs(a.hour-.011)<1e-8)
 assert.equal(a.rain,0)
 a.setTime('sg');a.step(point,1,now)
 assert.equal(a.hour,19)
})
