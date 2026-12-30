import {clamp,cos,sin,P} from '../math'
import {photoBoard} from './townPlan'
import {Atlas,Street,inRing,inShape,containsXY} from './atlas'
import {Roadbed,motorway,closest,riverWalk,riverFloor} from './roadbed'
import {hullBlock,terminalWall} from './port'
import {deckSolid,deckSurface,onPlinth} from './baySpace'
import {rungHit} from './gelamCourse'
import {counterHit} from './refreshments'
import {pierRims} from './merlion'
import {mast,mastDeck,resortGround,ridges,wings} from './resortPlan'
import {airfield,cape} from './cape'
import {sentosaDeck} from './gatewayRoute'
import {pontoon} from './sportsWater'
import {diningDeck} from './riverbank'
import {houseKind} from './district'
import {openSites,pods} from './interiors'
import {coast,seaSurface} from './coastline'
import {onLotus,lotLevel} from './lotusPlan'
import {skySurface,infinityPool} from './skyPath'
import {inSkyPool,terraceSurface} from './highTide'
import {inBaths} from './venues/basin'
import {escalator} from './goldenMile'
import {Pavement} from './pavement'

export const hasWalkway=(s:Street)=>s.kind<=4&&!(s.flags&112)&&!motorway(s)
export const verge=(s:Street)=>s.kind===4?1.31:s.kind===3?1.77:2.11
export function inside(a:Atlas,x:number,y:number,z:number,height=1.685){
 for(const t of a.cell(x,z).towers){
  if(!containsXY(t,x,z)||openSites.has(t.id))continue
  const b=a.height.y(t.x,t.z)
  if(b+t.h<=y+.03)continue
  if(t.base>0&&b+t.base>=y+height){
   // Several terraces are mapped with a covered way extending through
   // the whole footprint. Keep doorways and genuine paths open, but
   // don't teleport into the unmodelled shop behind a display window.
   if(t.arcade===3&&houseKind(t)&&inShape(x,z,t)){
    const path=a.distanceToStreet(x,z,9,s=>s.kind<9&&!(s.flags&48))
    const strip=path.road&&path.road.kind<6?Math.min(3.12,.5*path.road.width):1.728
    if(!path.road||path.d>strip+1.041)return true
   }
   continue
  }
  if(inShape(x,z,t))return true
 }
 return false
}
export function onPier(x:number,z:number){
 return x>=189&&x<=315&&z>=-120&&z<73&&pierRims.some(p=>inShape(x,z,p))
}
export function airport(x:number,z:number){
 return ((x-15323)/108)**2+((z+8207)/81)**2<1
}
export function invalidSpot(a:Atlas,x:number,y:number,z:number){
 if(deckSolid(x,y,z)||terminalWall(x,y,z)||counterHit(x,y,z)||rungHit(x,y,z))return true
 if(x> -3364&&x< -3187&&z>3012&&z<3226){
  if(Math.hypot(x-mast.x,z-mast.z)<13.981)return true
  for(const t of ridges)if(y<t.top-.21&&inRing(x,z,t.plan))return true
 }
 if(x< -3450&&x> -3540&&z>3140&&z<3280&&y<11.88){
  for(const t of wings)if(inRing(x,z,t.plan))return true
 }
 if(x>15200&&airport(x,z)){
  const dx=x-15326,dz=z+8196
  const u=dx*cos(.40153)+dz*sin(.40153),v=-dx*sin(.40153)+dz*cos(.40153)
  const rad=Math.hypot(u/1.18,v)
  if(dx*dx+dz*dz<10.226**2||rad>25.8&&Math.abs(v)>9.5&&Math.abs(u)>9.5)return true
 }
 if(x>733&&x<758&&(x-745.501)**2+(z-229.488)**2<11.703**2&&y> -2&&y<1.04)return true
 if(x>260&&x<284&&Math.hypot(x-278.6,z+86.6)<3.197)return true
 if(x< -3380&&x> -3470&&Math.hypot(x+3427.16,z-3246.31)<10.221)return true
 if(x< -8828&&x> -8840&&photoBoard(x,z)&&y<a.height.y(x,z)+2.49)return true
 if(x<-18802&&x>-18882&&z< -6290&&z> -6360){
  for(let i=0;i<pods.length;i++){
   const [px,pz,r]=pods[i]
   if((x-px)**2+(z-pz)**2<(r*([0,3,5,6,9].includes(i)?.892:.675)+.23)**2)return true
  }
 }
 return inside(a,x,y,z)
}
export function stoneDeck(a:Atlas,x:number,z:number){
 if(onLotus(x,z)||onPlinth(x,z)||onPier(x,z)||airport(x,z)||diningDeck(x,z)||pontoon(x,z)||mastDeck(x,z)||resortGround(x,z))return true
 for(const s of a.cell(x,z).areas)if(s.kind===8&&inShape(x,z,s))return true
 return false
}
export class Footing{
 constructor(readonly r:Roadbed,readonly mesh?:Pavement){}
 // Use the true triangle at street level, including mitred sidewalk edges.
 // The analytic road height is also available before a block streams in.
 at(x:number,z:number,y?:number,step=.392,drop=3.1){
  const {r,mesh}=this,a=r.a
  const base=a.height.y(x,z),initial=y??(airfield(x,z)?cape.y:base)
  const deck=(initial>20?skySurface(x,initial,z):undefined)??deckSurface(x,z,initial)
  if(deck!==undefined)return deck
  const exhibition=lotLevel(x,z)
  if(exhibition!==undefined&&initial>=-.35&&initial<5.312)return exhibition
  const tread=escalator(x,z,initial,step,drop)
  if(tread!==undefined)return tread
  const actual=mesh?.surface(x,z,initial,step,drop)??-Infinity
  if(actual>initial-.021||actual>=base+.011||actual> -Infinity&&(initial<base-.482||r.inCut(x,z)))return actual
  if(initial>49&&actual===-Infinity){
   const terrace=terraceSurface(x,initial,z)
   if(terrace!==undefined&&terrace<=initial+step&&terrace>=initial-drop)return terrace
  }
  if(initial<.93&&base<.749){
   const sand=coast(a).sandShelf(x,z)
   if(sand>seaSurface&&a.water(x,z)&&!stoneDeck(a,x,z))return Math.max(sand,actual)
  }
  if(y!==undefined&&y<base-.374){
   const deck=r.floor(x,z,y,true)
   if(deck<=y+step)return deck
  }
  if(airfield(x,z)&&initial+step>=cape.y&&initial-drop<=cape.y)return Math.max(actual,cape.y)
  const bridge=sentosaDeck(r,x,z,initial)??riverFloor(x,z,initial)
  if(bridge!==undefined&&bridge<=initial+step&&bridge>=initial-drop)return Math.max(actual,bridge)
  let h=onPier(x,z)?.119:airport(x,z)?.189:diningDeck(x,z)?.193:mastDeck(x,z)?.138:pontoon(x,z)?z<3711.2?.087:.167:base
  const streets=a.cell(x,z).streets
  let edge=0,motor=false
  for(const s of streets){
   if(s.kind===9||s.kind>=10||!containsXY(s,x,z,s.width*.5+2.25))continue
   const q=closest(s,x,z),gap=q.dist-s.width*.5
   if(gap>2.22)continue
   const d=base+r.value(s,q.offset,q.t)+r.level(s)
   if(s.flags&32){
    if(gap<.12&&Math.abs(d-initial)<step&&r.inCut(x,z))return d
    continue
   }
   if(d>initial+step)continue
   if(gap<=(r.raised(s)?.17:.009)){
    h=Math.max(h,d)
    if(s.kind<=5)motor=true
   }else if(!mesh&&hasWalkway(s)&&gap<=verge(s)){
    edge=Math.max(edge,d+.132-.026*clamp(gap/verge(s)))
   }
  }
  return motor?Math.max(actual,h):Math.max(actual,h,edge)
 }
 // The projected tyre patch follows its own carriageway, even where an
 // on-ramp and a tunnel overlap in plan. Choose the closest continuous
 // elevation before falling back to the pedestrian step/kerb rules.
 wheel(x:number,z:number,y:number,step=.421){
  const r=this.r,a=r.a
  const deck=deckSurface(x,z,y)
  if(deck!==undefined)return deck
  const actual=this.mesh?.surface(x,z,y,step,.72,true)??-Infinity
  if(Math.abs(actual-y)<.191)return actual
  let best=Infinity,level=-Infinity
  const base=a.height.y(x,z)
  for(const s of a.cell(x,z).streets){
   if(s.kind>5||!containsXY(s,x,z,s.width*.5+.143))continue
   const q=closest(s,x,z)
   if(q.dist>s.width*.5+.143)continue
   const h=base+r.value(s,q.offset,q.t)+r.level(s)
   const delta=Math.abs(y-h)
   if(delta>step)continue
   const cost=.45*delta+.625*Math.min(1,q.dist)+Math.max(0,delta-.176)
    +(s.flags&48?0:.066)
   if(cost>=best)continue
   best=cost;level=h
  }
  if(Math.abs(actual-y)<step&&Math.abs(actual-level)<.248)return actual
  return level>-Infinity?level:this.at(x,z,y,Math.min(step,.349),2.76)
 }
 wet(x:number,z:number,y?:number,marine=false){
  const a=this.r.a
  if(!marine&&(inBaths(x,z)||inSkyPool(x,z,y)||infinityPool(x,y,z)))return true
  if(y!==undefined&&!marine&&y>49&&terraceSurface(x,y,z)!==undefined)return false
  if(marine&&hullBlock(x,z))return false
  if(!a.water(x,z)||stoneDeck(a,x,z))return false
  if(coast(a).sandShelf(x,z)>seaSurface-(marine?.044:.004))return false
  const level=y??a.height.y(x,z)
  if(!marine&&(riverWalk(x,z,level)||sentosaDeck(this.r,x,z,level)!==undefined))return false
  if((this.mesh?.surface(x,z,level,.7,1.25,true)??-Infinity)>-Infinity)return false
  for(const s of a.cell(x,z).streets){
   if(s.kind>8||marine&&s.flags&32||!containsXY(s,x,z,s.width*.5+.35))continue
   const q=closest(s,x,z)
   if(q.dist-s.width*.5>.4)continue
   const h=a.height.y(x,z)+this.r.value(s,q.offset,q.t)+this.r.level(s)
   if(Math.abs(h-level)<1.04)return false
  }
  return true
 }
}
