import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Parade,wardrobe} from '../../src/sg/parade'
import type {GroundContacts} from '../../src/sg/contacts'

test('passengers rest their palms just above the thighs while the opposite hand can hold a phone',()=>{
 const pose=new Parade()
 const ground={put(){}} as unknown as GroundContacts
 for(let seed=0;seed<130;seed++){
  const p={seed,x:0,y:0,z:0,yaw:0,phase:0,speed:0,look:0,seat:[.421,.484,.457][seed%3],phone:seed%4===1}
  pose.pose(p,0,wardrobe(p),2,14.565,ground,0)
  const a=pose.data
  for(let n=0;n<2;n++){
   if(n&&p.phone)continue
   const k=(5+n*4)*12
   const x=(n?1:-1)*(a[k+3]-.283*a[k+1])
   const y=a[k+7]-.283*a[k+5]-p.seat,z=-(a[k+11]-.283*a[k+9])
   assert.ok(x>.03&&x<.213&&y>.102&&y<.261&&z>.142&&z<.365,JSON.stringify({seed,x,y,z}))
   const elbow=(3+n*4)*12
   const handY=a[k+7]-.331*a[k+5]
   assert.ok(handY-a[elbow+7]>.038,'hand avoids kneecap')
  }
 }
})
