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

test('counter staff shift their hands in front of the waist, inside the serving aisle',()=>{
 const pose=new Parade(),ground={put(){}} as unknown as GroundContacts
 let two=0,n=0
 const missed:number[]=[]
 for(let model=0;model<16;model++){
  const p={seed:810413+12*729+61*model,x:0,y:0,z:0,yaw:0,phase:0,speed:0,look:0,role:'clerk' as const}
  let seen=0
  for(let j=0;j<360;j++){
   pose.pose(p,0,model,2,j/20,ground,0)
   const a=pose.data
   let up=0
   const hands=[]
   for(const k of [5,9]){
    const o=k*12
    const x=a[o+3]-.303*a[o+1],y=a[o+7]-.303*a[o+5],z=a[o+11]-.303*a[o+9]
    if(-z>.15&&y>a[7]+.013)up++
    assert.ok(z>-.473,'reaches through the front of the counter')
    hands.push({x,y,z})
   }
   const [l,r]=hands
   assert.ok(Math.hypot(l.x-r.x,l.y-r.y,l.z-r.z)>.063,'hands intersect')
   seen+=Number(up>0)
   two+=Number(up===2);n++
  }
  if(seen<113)missed.push(model)
 }
 assert.deepEqual(missed,[])
 assert.ok(two>n*.289)
})
