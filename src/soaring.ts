import {hotSpots,finals,routeNames,runways,tracks} from './wingRoutes'
import {World,water} from './world'
import {onStar} from './star'

import {WingFlight,type AirCourse} from './aerodynamics'
export {skyRecords,grade,type SkyRecord,type SkyGate,type Pass} from './aerodynamics'

const shore:AirCourse<World>={
 hotSpots,finals,routeNames,runways,tracks,
 surface:(w,p)=>{
  const sea=water(p.x,p.z)
  return {sea,ground:sea?-1.73:w.ground(p)}
 },
 inside:(w,p)=>!!w.inside(p,.519,p.y+.19),
 land:p=>onStar(p.x,p.z),
 outside:p=>p.z<1040||p.x< -856||p.x>1485||p.z>2280,
 boundary:'飞出星沙空域'
}
export class Soaring extends WingFlight<World>{
 constructor(id:number,manual=false,free=false){super(shore,id,manual,free)}
}
