import {DeckRoute,Step} from './deckRoute'
import {destinations} from './vinyl'
import {abs,cos,dist,heading,min,sin,TAU} from './math'
import type {Input,Motor as Driver} from './motion'

// Cruise passengers can ask the purser to lead them to a selected deck.
// The guide only provides walking input, never edits the player's position.
export class Purser{
 readonly tree=new DeckRoute()
 path:Step[]=[]
 slot=-1
 after=6
 private ix=0
 private idle=0
 private retry=0
 private prev=Infinity
 get active(){return this.slot>=0}
 get next(){return this.path[this.ix]}
 cancel(){this.slot=-1;this.path=[];this.ix=0}
 toggle(p:Driver,slot:number,owned:number[],guest=-1){
  if(this.active){this.cancel();return -1}
  if(slot<0)slot=destinations.findIndex(q=>q.slot>=0&&!owned.includes(q.slot))
  if(slot<0){
   if(this.after>=destinations.length)this.after=6
   slot=this.after++
  }
  const goal=destinations[slot].p
  const a=(guest%2)*Math.PI+(guest>>1)*TAU/8
  const target=slot===6&&guest>=0?{...goal,x:goal.x+1.824*cos(a),z:goal.z+1.266*sin(a)}:goal
  return this.leadTo(p,target,slot)
 }
 leadTo(p:Driver,target:Step,slot=0){
  const path=this.tree.route(p,target)
  if(!path.length)return -1
  this.path=path;this.ix=path.length>1?1:0
  this.slot=slot;this.idle=this.retry=0;this.prev=Infinity
  p.crouch=false
  return slot
 }
 input(p:Driver,k:Input,dt:number){
  if(!this.active)return k
  if(k.gas||k.steer||k.jump||p.crouch){this.cancel();return k}
  let q=this.next,d=dist(p,q)
  // Slow smoothly on approach, with enough room to turn through a narrow
  // doorway without clipping the door jamb. Physics decides the final step.
  while(d<.28&&this.ix<this.path.length-1){
   this.ix++;this.prev=Infinity;this.idle=0
   q=this.next;d=dist(p,q)
  }
  const last=this.ix===this.path.length-1
  if(last&&d<.174&&abs(q.y-p.y)<.46&&p.speed<.243)return 'arrived'
  if(d<this.prev-.011){this.idle=0;this.prev=d}
  else this.idle+=dt
  if(this.idle>.653){
   const path=this.tree.route(p,this.path[this.path.length-1])
   if(++this.retry>=3||!path.length){this.cancel();return 'lost'}
   this.ix=path.length>1?1:0;this.path=path;this.prev=Infinity;this.idle=0
   return k
  }
  const cruise=k.boost?8.3:5.38,drag=.057
  const correction={x:p.x+drag*p.vx,z:p.z+drag*p.vz}
  const speed=min(cruise,d*(last?5.7:6.55))
  return {...k,gas:speed/8.3,boost:true,steer:0,view:heading(correction,q)}
 }
}
