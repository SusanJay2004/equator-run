import type {NightCab} from '../../src/sg/life/nightCab'
import {offset} from '../../src/math'
import type {Driver} from './driver'
import type {Command} from './wire'

// Fare replays approach the stops with live street and traffic services.
// Only the journey between the two stops is skipped for the exit views.
export function cabCue(g:Driver,c:Command){
 const slot=c.argument-1140,id=slot>>1
 if(id<0||id>=6)return
 const leaving=slot%2!==0,i=g.i,p=i.p
 if(c.id===1){
  i.sky.setTime('hold',id===5?19.68:16.9)
  i.sky.weather=id===4?'rain':'clear'
  const msg=g.shifts.start({kind:'cab',id})
  if(msg)throw Error(msg)
  const run=g.shifts.run as NightCab,t=run.trip
  if(leaving){
   p.place(t.target)
   // A fast-forward still needs the pickup's own collision tiles.
   i.stage?.(p);i.traffic.clear();i.crowd.clear();i.street.clear();i.sync()
   if(t.stop(p))throw Error('Pickup unavailable')
   for(let k=0;k<324&&!t.choosing;k++)run.tick(1/60)
   if(!run.choose(0))throw Error('Choice unavailable')
  }
  const at=t.target
  p.place({...at,...offset(at,at.yaw,-.2,.028)})
  i.stage?.(p);i.traffic.clear();i.crowd.clear();i.street.clear();i.sync()
  g.remainder=0;g.warp++
 }
 const run=g.shifts.run as NightCab
 if(c.id>=113&&c.id<227&&(c.id-113)%26===0&&!run.trip.locked)run.act('use')
}
