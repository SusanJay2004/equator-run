import {Batch} from './geometry'
import {DETAIL,FINE,GROUND} from './render'
import {wakeHouse} from './wakeHouse'
import {riverTables} from './riverTables'
import {riverHall} from './riverHall'
import {waterfrontRow} from './riverRows'
import {lanternLane} from './riverLanterns'
import {embankment} from './riverSpans'
import {reed} from './riverPlan'
import type {StreetBuilder} from './roads'

export function buildRiver(sc:StreetBuilder){
 const g=new Batch()
 // Keep the clock, riverside and roof structures in separate visibility
 // sectors. There is no need to process a distant shutter from street level.
 const add=(x:number,z:number,r:number,build:(s:StreetBuilder,b:Batch,m:Batch,f:Batch,g:Batch)=>void)=>{
  const b=new Batch(),m=new Batch(),f=new Batch()
  build(sc,b,m,f,g)
  sc.attach(b,0,1221,x,z)
  sc.attach(m,DETAIL,204+r,x,z)
  sc.attach(f,FINE,78+r,x,z)
 }
 add(reed.x,reed.z,67,embankment)
 add(reed.x,-267.35,24,riverHall)
 add(-134.6,-184.14,21,wakeHouse)
 add(-40.073,-196.842,79,lanternLane)
 waterfrontRow(sc)
 riverTables(sc)
 sc.attach(g,GROUND,760,reed.x,reed.z)
}
