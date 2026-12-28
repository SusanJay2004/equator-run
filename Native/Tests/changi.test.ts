import test from 'node:test'
import assert from 'node:assert/strict'
import {Harbour} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {F} from '../../src/sg/fabric'

test('forest valley seats, tile floor and pools leave the three pedestrian rings free',()=>{
 const h=new Harbour(loadCity())
 const group=h.city.acts.find(v=>v.x===15323&&v.z===-8207&&v.r===668)!
 const packet=h.draw({x:15323,z:-8207,side:group.r,group:'site',weight:1,key:'site_'+h.city.acts.indexOf(group)})
 let tile=0,seat=0
 const planted=packet.guests??[]
 for(const {batch} of packet.surfaces){
  const {coords:c,tags}=batch
  for(let i=0;i<c.length/5;i++){
   const k=tags[4*i+3]
   if(k===F.concourse)tile++
   if(k!==F.seatCove)continue
   const r=Math.hypot(c[i*5]-15326,c[i*5+2]+8196)
   for(const [path,margin] of [[11.503,.84],[16.458,1.338],[21.5,1.12]]){
    assert.ok(Math.abs(r-path)>margin,[r,path].join(' '))
   }
   seat++
  }
 }
 assert.ok(tile>600)
 assert.ok(seat>300)
 assert.ok(planted.filter(p=>p.seat).length>=12)
 assert.ok(packet.bulbs.length>55)
})
