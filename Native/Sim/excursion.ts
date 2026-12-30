import type {Driver,ControlFrame} from './driver'
import type {Motion} from './actor'
import type {Frame} from './desk'
import type {Moment} from '../../src/sg/moment'
import type {Input} from '../../src/motion'
import type {Exposure} from '../../src/sg/follow'
import type {SceneProps} from './sceneProps'
import {places,gelamSites,type Waypoint} from '../../src/sg/places'
import {dist2,type P} from '../../src/math'
import {skyCall,highStops,lobbyStops} from '../../src/sg/skyPath'
import {monsoon,terraces} from '../../src/sg/airspace'
import {hoopAt} from '../../src/sg/venues/grounds'
import {dockEntry} from '../../src/sg/port'
import {nearestBay} from '../../src/sg/busLine'

import {surfLink} from '../../src/sg/sportsWater'
import {mailStop,nearMarket,travelLink} from '../../src/sg/islandGuide'
import {quayCounters,quayTableAt} from '../../src/sg/quayCounters'
import {atCounter} from '../../src/sg/venues/stalls'
import {mileLink,mileAt,nearMile} from '../../src/sg/goldenMile'
import {aliases} from '../../src/amberVisit'
import {deckVisit} from '../../src/sg/baySpace'
import {emberLink} from '../../src/sg/hillStreet'
const sites=['rivoli','mix','concert','pearl','boat','prints','letters','amber','spiral','ember','chess','jade','tides','dragon','home','island','hawker','peony','relay','roofs','wake','liner','tide','wing','pool','shuttle','delta','marine','spar']
const stations=places.filter(p=>['高架','巴士','缆车','动物'].includes(p.group)||sites.includes(p.id)||p.id.startsWith('court=')||p.id.startsWith('post=')||monsoon.some(t=>t.id===p.id))
export const station=(id:string)=>stations.find(t=>t.id===id)??mileLink(id)??emberLink(id)??surfLink(id)??travelLink(id)??gelamSites.find(t=>t.id===id)??quayCounters.find(t=>t.spot.id===id)?.spot
export function stationAt(g:Driver){
 const p=g.i.p
 if(g.room||g.tour||g.shifts.run||g.career.live)return
 if(!p.air&&(p.mode==='foot'||p.mode==='car')&&deckVisit(p))return station('spiral')
 if(p.mode==='foot'&&!p.air&&nearMile(p.x,p.z)){
  const index=mileAt(p.pose())
  if(index>=0)return station(aliases[index])
 }
 if(dockEntry(p))return station('liner')
 if(p.air||p.mode!=='foot'||p.swim>.12)return
 const quay=quayTableAt(p)
 if(quay)return quay
 const market=nearMarket(p)
 if(market)return market.spot
 if(atCounter(p)&&Math.abs(p.y)<2)return station('hawker')
 const letter=mailStop(p,(x,z)=>g.i.atlas.height.y(x,z))
 if(letter)return letter.spot
 const court=hoopAt(p)
 if(court)return court
 const lift=skyCall(p)
 if(lift)return lift
 for(const t of [...highStops,...lobbyStops,...terraces])if(Math.abs((t.y??0)-p.y)<2.43&&dist2(t,p)<5.97**2)return t
 const on=nearestBay(p)
 if(on)return on
 let nearest:Waypoint|undefined,d=6.08**2
 for(const t of [...stations,gelamSites[2],gelamSites[3]]){
  if(t.id==='tide'||t.id==='liner')continue
  const r=dist2(t,p)
  if(r<d&&Math.abs((t.y??g.i.pavement.at(t.x,t.z,p.y,.77,1.8))-p.y)<2.2){d=r;nearest=t}
 }
 return nearest
}
export type Ticket={title:string;latin:string;detail:string;rows:{head:string;tag:string;note?:string;after?:()=>void;model?:number;photo?:boolean;go:()=>Excursion|Waypoint}[]}
export const lens=(a:Frame,t:Exposure)=>{
 a.lens.set([-100*t.z,100*t.x,100*t.y,t.yaw,t.pitch,t.roll,t.fov])
}
export abstract class Excursion{
 protected restore?:()=>void
 constructor(readonly g:Driver){}
 readonly retry:boolean=false
 readonly eyes:boolean=false
 readonly players:{model:Motion;kit:number}[]=[]
 outfit?:number
 split=false
 buttons=0
 abstract start():void
 abstract key(k:string):void
 abstract step(i:Input,dt:number):void
 abstract compose(a:Frame,dt:number):void
 abstract status():Moment
 abstract exit():Waypoint|undefined
 look(_f:ControlFrame){}
 props(_s:SceneProps){}
 get roomTone():import('../../src/sg/soundCues').Cue|undefined{return}
 get quietRadar(){return this.studio}
 get studio(){return false}
 get shelter(){return false}
 get immersion(){return 0}
 get cable():{id:number;time:number;period:number}|undefined{return}
 get scorecard():object|undefined{return}
 get paper():number|undefined{return}
 showCard():{copy?:string;paste?:boolean}|undefined{return}
 receive(_subject:string){}
 get truckPaint():number|undefined{return}
 get jetSki():{power:number;speed:number;airborne:boolean}|undefined{return}
 get wildlife():import('../../src/fieldwork').Fieldwork|undefined{return}
 get optics():{focusM:number;fStop:number}|undefined{return}
 get nightExpress():number|undefined{return}
 get railClock():number|undefined{return}
 protected aim(a:Frame,eye:P,y:number,target:P,height:number,fov:number,roll=0){
  const dx=target.x-eye.x,dz=target.z-eye.z
  lens(a,{x:eye.x,z:eye.z,y,yaw:Math.atan2(dx,-dz),pitch:Math.atan2(height-y,Math.hypot(dx,dz)),fov,roll})
 }
 protected cut(){
  const {g}=this
  g.i.traffic.clear();g.i.crowd.clear()
  g.i.sync();g.i.populate()
  g.warp++
 }
 leave(){this.restore?.();this.restore=undefined}
}
