import type {BayShow} from '../bay'
import {LightLetters} from '../lightletters'
import {dist,mod,offset,heading,sin,cos,clamp,smooth,TAU} from '../math'
import {L} from './optics'
import type {Monuments} from './atelier'
import {seaLevel} from './ground'
import type {Exposure} from './follow'

// Sight line from the south apron of Merlion Park to the three towers
// across the reservoir. The water-jet bases lie at actual sea level.
export const apron={x:277.14,z:-48.31}
const yaw=heading(apron,{x:949,z:254})
const span=2.164
export const arena={...offset(apron,yaw,177.16),y:seaLevel+1.327*span,yaw,span}
export function marinaShow(m:Monuments){
 // This is the same 28,196 fountain particles and 32,000 light slots
 // every time the driver approaches the bay. Keep one hidden group in
 // the initial shader batch. Leaving the district only stops its ticks.
 const d=m.d
 const lanterns=m.bayLights??=new LightLetters({scene:d.scene,camera:d.camera,get height(){return d.stats.height},get quality(){return d.quality}},arena)
 lanterns.basin(.77,.61,.632)
 lanterns.group.traverse(o=>o.layers.set(L.far))
 lanterns.group.visible=false
 m.site(arena.x,arena.z,1375,q=>{
  q.chunk.cleanup(()=>{m.clearSky=0;lanterns.group.visible=false})
  q.tick.push((t,p)=>{
   const show=m.letters,time=show?.t??mod(t+21,214)
   const nearby=dist(p,arena)
   const evening=(m.hour>=19.83||m.hour<5.4)&&m.rain<.66&&m.interior!=='boat'
   m.clearSky=show?1:evening?clamp((94-time)/14)+clamp((time-200)/14):0
   const active=show||time<80&&nearby<1050&&evening
   if(!active){lanterns.group.visible=false;return}
   lanterns.draw(time,show,!show,show?1:1-smooth(890,1050,nearby))
  })
 })
}
export function showTime(b:BayShow,aspect:number,steady=false):Exposure{
 const t=steady?3:b.t,u=t*.134
 let x=-6+6*cos(u),z=174.11+1.723*sin(u),y=4.973+1.37*sin(.812*u),fov=57.36-2.04*cos(u),focus=85.31
 if(b.view===1){
  x=122*sin(u*.765);z=269+31*cos(u);y=105+45*sin(u*.853);fov=50.93;focus=83.1
 }else if(b.view===2){
  x=58*cos(.58*u);y=1.237+.43*sin(t*1.24);z=143+14*sin(u*.81);focus=95.68;fov=61.27
 }
 const target=offset(arena,yaw,53*span,3.8*span)
 const camera=offset(arena,yaw,-z,x)
 const portrait=clamp((1.3-aspect)/.762)
 const xFov=2*Math.atan(Math.tan(fov*TAU/720)*Math.max(1,1.249/aspect))*360/TAU
 return {...camera,y,yaw:heading(camera,target),pitch:Math.atan2(focus+31*portrait-y,dist(camera,target)),roll:0,fov:xFov}
}
