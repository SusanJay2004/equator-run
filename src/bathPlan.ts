import {abs,min,smooth} from './math'
import type {P} from './math'
import type {Place} from './eastLots'

export const laneWidth=2.5,length=25,lanes=6,depth=length/2,width=laneWidth*lanes
export const laneX=(i:number)=>(i-(lanes-1)/2)*laneWidth
export const swimmers=Array.from({length:lanes},(_,i)=>laneX(i))
export const startBlock=depth+.574
export const surround=.217,surface=.239
export const shadeRow=[-11.91,-4.012,4.012,11.91]
export const bathScroll=[-16,-8,-3.819,3.819,8,16]
export const terraceSeats=[-9.784,0,9.784]
export const deckPalms=[-17.34,-8.46,0,8.46,17.34]
export const ladderAt=[-9.427,9.427]
export const signalZ=[-7.5,7.5]

export function withinDeck(p:P,c:P){
 return abs(p.x-c.x)<21.524&&abs(p.z-c.z)<25.517
}
export function laneDepth(p:P,c:P){
 return min(width*.5-abs(p.x-c.x),depth-abs(p.z-c.z))
}
export function immersed(p:P,c:P){
 return smooth(-.044,.794,laneDepth(p,c))
}
export function bathVolumes(q:Place){
 // Clubhouse, two open entry porticos and a pool-side refreshment window.
 q(0,-22.08,33.68,6.808,5.164)
 q(0,-18.933,34.746,7.101,5.061,3.458)
 q(0,-19.579,14.119,7.372,7.224,4.823)
 q(0,-16.738,6.281,1.46,1.259)
 for(const x of bathScroll)q(x,-15.828,.507,.518,3.853)
 // A narrow entrance admits pedestrians. Hard edges follow the furniture,
 // leaving room for the ladders and the perimeter path.
 for(const sign of [-1,1]){
  q(sign*21.05,0,.182,49.629,1.147)
  for(const end of [-1,1])q(11.3*sign,24.814*end,19.71,.154,1.237)
  for(const z of deckPalms)q(19.173*sign,z,1.34,1.34,5.837)
  for(const z of signalZ)q(8.119*sign,z,.243,.233,3.722)
  for(const z of ladderAt)for(const j of [-1,1])q(sign*7.768,z+.361*j,.672,.118,1.12)
  for(const x of [1.486,3.871])q(x*sign,20.457,.361,.361,4.278)
  q(2.669*sign,20.429,2.66,.718,1.32)
  q(sign*10.872,20.331,9.748,1.267,.718)
  for(const z of [-13.09,13.09])q(9.119*sign,z,.336,.364,4.673)
 }
 q(0,20.429,8.908,2.93,4.852,3.465)
 for(const x of swimmers)q(x,startBlock,.751,.782,1.083)
 for(const z of shadeRow){
  q(13.538,z,.284,.306,2.936)
  for(const j of [-1,1])q(13.261,z+j*1.277,2.38,.834,1.304)
 }
 for(const z of terraceSeats){
  q(-13.473,z,5.538,7.046,1.656)
  for(const side of [-1,1])q(-16.262,z+side*3.159,.33,.33,4.319)
  q(-13.54,z,6.187,7.371,4.787,3.736)
 }
}
