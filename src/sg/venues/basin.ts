import {roofArea,lip} from '../skyPath'
import {gardenLevel,skyPool} from '../highTide'
// Three basin footprints from Katong Swimming Complex (OSM ways
// 111818198, 111818167 and 111818174). The eastern tank contains
// a 2070 raised 25 m short course with six lanes.
export const katong={x:3849.703,y:1.391,z:-1741.1}
export const waterLine=katong.y+.239
export const basins=[
 {x:katong.x,z:katong.z,width:15,length:25,lanes:6},
 {x:3800.84,z:-1746.895,width:50,length:16.277,lanes:7},
 {x:3802.536,z:-1723.588,width:50,length:20.52,lanes:8}
]
export const onDeck=(x:number,z:number)=>x>3765&&x<3875&&z> -1769&&z< -1709
export function inBaths(x:number,z:number){
 return onDeck(x,z)&&basins.some(t=>Math.abs(t.x-x)<t.width*.5&&Math.abs(t.z-z)<t.length*.5)
}

export const poolLevel=(x:number,y:number,z:number)=>onDeck(x,z)?waterLine:gardenLevel(x,y,z)?skyPool.y:roofArea(x,y,z)?lip:undefined
