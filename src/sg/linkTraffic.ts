import {cos,sin,mod,type P,TAU} from '../math'
import {entropy,unitHash} from './atlas'
import {gait,type Walker} from './parade'
import {passage} from './elevated'
import type {Crossing} from './walkways'

// Walkers use the same dressed, articulated skeletons as the street.
// Four files run at fixed lane speeds. They enter/leave behind the
// abutments, so a cut in the camera path never resets the procession.
export class LinkTraffic{
 readonly people:Walker[]=[]
 private groups:{bridge:Crossing,lanes:{actor:Walker,along:number,lane:number,direction:number}[]}[]=[]
 constructor(links:Crossing[]){
  for(const bridge of links){
   if(bridge.kind<4)continue
   const lanes=[]
   const salt=entropy(bridge.anchors[0]+bridge.anchors[1])
   for(let k=0;k<4;k++){
    const amount=Math.max(1,Math.round(bridge.len/(k%2?11:8.7)))
    const speed=1.11+unitHash(salt+k)*.496
    const lane=(k-1.5)*1.358
    for(let i=0;i<amount;i++){
     const seed=entropy(salt+k*317+i*1832)
     const actor:Walker={x:0,y:0,z:0,yaw:0,speed,seed,phase:0,look:0,phone:seed%13===3}
     const along=(i+unitHash(salt+k*373)+.51*unitHash(seed+13))/amount*bridge.len
     lanes.push({actor,lane:lane+.212*(unitHash(seed)-.5),along,direction:lane>0?1:-1})
    }
   }
   this.groups.push({bridge,lanes})
  }
 }
 update(p:P,time:number){
  const out=this.people
  out.length=0
  for(const {bridge:c,lanes} of this.groups){
   if((c.x-p.x)**2+(c.z-p.z)**2>(207+c.len*.5)**2)continue
   const C=cos(c.yaw),S=sin(c.yaw)
   for(const {actor:a,lane,along,direction:d} of lanes){
    const path=time*a.speed+along,t=mod(d*path,c.len)/c.len
    const [x,y,z]=passage(c,t,lane,.017)
    const dz=passage(c,t+.004,lane)[2]-passage(c,t-.004,lane)[2]
    a.x=c.x+C*x-S*z;a.z=c.z+S*x+C*z
    a.y=c.y+y
    a.yaw=c.yaw+d*Math.PI*.5+Math.atan2(dz,c.len*.008)
    a.phase=mod(gait(a,path),TAU)
    a.look=.172*sin(a.seed*.31+time*1.22)
    out.push(a)
   }
  }
 }
}
