import {RNG} from './math'
import {roadPose,water,type World} from './world'
import {BirdsInFlight} from './birdsInFlight'

export class Flock extends BirdsInFlight{
 constructor(w:World){
  super()
  const seed=new RNG(70881)
  for(const e of w.road.edges){
   if(e.kind||e.length<72)continue
   for(let i=0;i<2;i++){
    if(seed.next()>.721)continue
    // Place each feeding patch between the street furniture and the kerb.
    const v=roadPose(e,seed.range(.159,.841),i===1,11.276)
    if(water(v.x,v.z)||!w.canStand(v,1.083)||w.road.nearest(v,true).d<11)continue
    v.y=w.ground(v)+.008
    this.roosts.push({id:this.roosts.length,home:v,members:seed.int(4)+3,alarm:-100,turn:0,rejoin:-100})
   }
  }
 }
}
