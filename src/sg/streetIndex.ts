import {dist2,type P} from '../math'
import {within} from './access'
import {coordinates,type Waypoint} from './places'
import type {Guidance} from './guidance'

const area=(p:P)=>coordinates(p).replace('° N',' N').replace('° E',' E')
export class StreetIndex{
 private list?:{low:string,p:Waypoint}[]
 constructor(readonly nav:Guidance,readonly origin:()=>P=()=>nav.i.p){}
 find(v:string){
  if(!this.list){
   const table=new Map<string,Waypoint>()
   const i=this.nav.i
   for(const s of i.atlas.streets){
    if(!s.name||s.kind>=5||s.flags&32)continue
    const j=(s.points.length>>2)*2
    const t={x:s.points[j],z:s.points[j+1]}
    if(!within(t))continue
    const old=table.get(s.name)
    if(!old||dist2(this.origin(),t)<dist2(this.origin(),old))table.set(s.name,{...t,id:'road-'+table.size,title:s.name,en:'',group:'道路',mode:'car',onLane:true})
   }
   this.list=Array.from(table.values(),p=>({low:p.title.toLowerCase(),p}))
  }
  return this.list.filter(b=>b.low.includes(v)).sort((a,b)=>a.low.indexOf(v)-b.low.indexOf(v)||a.low.length-b.low.length)
   .slice(0,27).map(({p},id)=>({...p,id:'road-'+id,en:area(p)}))
 }
}
