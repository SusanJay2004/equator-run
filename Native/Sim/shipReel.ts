import type {Driver} from './driver'
import {Voyage} from './voyage'
import {stepKeys} from '../../src/backbeat'
import {visit} from './itinerary'
import {byId} from '../../src/sg/places'

// Deterministic, non-saving offscreen rehearsals. Reach each setup
// through the production controls so later shots retain the real state.
export function shipReel(g:Driver,n:number){
 const {i}=g
 visit(g,byId('liner')!)
 const t=new Voyage(g,n>5,n<=5?[-1,0,6,7,8,12][n]:-1)
 g.board(t)
 const advance=(k:number)=>{i.clock+=1/60;t.step(g.input(k),1/60)}
 if(n<=5){
  if(n===0){for(let j=0;j<340;j++)advance(1)}
  else for(let j=0;j<6300&&t.guide?.active;j++)advance(16)
  if(n===2)t.key('E')
 }else{
  const target=['prologue','invite','groove','wire','tune','fight','needle','choice','chase','chase','finale','clear','needle','fight'][n-6]
  const r=t.raid!
  for(let j=0;j<22900;j++){
   const h=r.phase
   if(h===target&&(n!==18||r.age>3.15)&&(n!==19||r.age>2.62))break
   let held=16
   if(r.movie){if(h!==target)t.key('E')}
   else if(r.card)t.key(h==='invite'?(n===9||n===10?'2':'1'):n===15?'2':'1')
   else if(h==='groove'){
    const b=r.dance!
    if(Math.abs(b.lead)<.028&&b.step>=0)t.key(stepKeys[b.step])
   }else if(h==='tune'){
    if(r.dial!.moving&&r.dial!.caught)t.key('E')
   }else if(h==='fight'){
    const w=r.fight!
    held=256
    if(w.nearBolt<.33&&w.cool<=0)t.key('K')
   }else if(h==='chase'){
    const c=r.chase!
    if(!c.coPilot)t.key('U')
    if(c.window&&!c.flare)t.key('J')
    held=17
   }else if(h==='down')throw Error('Deck rehearsal: '+r.broken)
   else if(r.near(t.trip.p))t.key('E')
   else if(h==='wire'){
    if(!t.trip.p.crouch)t.key('X')
    held=1
   }else if(!r.pilot.active)t.key('U')
   advance(held)
  }
  if(r.phase!==target)throw Error('Missed scene '+target)
  if(target==='chase'){t.key('U');for(let j=0;j<361;j++)advance(17)}
 }
 i.sync();i.populate();i.sky.step(i.p,0,Date.now(),true)
 if(n<6)i.follow.set(i.p.yaw)
 g.notify('')
}
