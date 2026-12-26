import {test} from 'node:test'
import assert from 'node:assert/strict'
import {cuts} from '../src/wardrobe'
import {Batch} from '../src/geometry'
import {npcLook} from '../src/silhouette'
import {Parade,type Walker} from '../src/sg/parade'
import {cityWear} from '../src/sg/cityWear'
import {streetHair} from '../src/sg/streetHair'
import type {GroundContacts} from '../src/sg/contacts'

test('residents / align the jaw with the collar in all three distance bands',()=>{
 const r=new Parade(),ground={put(){}} as unknown as GroundContacts
 for(let model=0;model<16;model++)for(const speed of [0,1.48,4.71])for(let j=0;j<24;j++){
  const p:Walker={x:1,y:2,z:-3,yaw:2,phase:j*.352,look:Math.cos(j)*.7,speed,seed:model*617+3}
  if(j>=8&&j<21)p.response={
   kind:'fall',age:(j-8)*.207,duration:2.6,delay:0,home:p,source:{x:0,z:1},direction:0,
   turn:j%2?1:-1,power:.9,distance:.9,air:0,lift:0,vx:0,vz:0,wait:0,speed:1.24,look:0
  }
  for(let lod=0;lod<=2;lod++){
   r.pose(p,0,model,lod,3.6,ground,cuts[model][2]?0:1)
   const f=r.data
   const delta=[f[15]-f[3],f[19]-f[7],f[23]-f[11]]
   const along=(col:number)=>delta.reduce((v,x,i)=>v+x*f[4*i+col],0)/(f[col]**2+f[4+col]**2+f[8+col]**2)
   assert.ok(along(1)>.51&&along(1)<.524,'head datum '+along(1))
   assert.ok(along(2)<-.021&&along(2)>-.033,'neutral neck leans forward')
   assert.ok(Math.abs(along(0))<.00001)
  }
 }
})
test('residents / greeting moves the jaw, alarm lifts the brows and reused rows relax',()=>{
 const r=new Parade(),ground={put(){}} as unknown as GroundContacts
 const p:Walker={x:0,y:0,z:1,yaw:1,seed:273,phase:0,look:0,speed:0}
 p.response={
  kind:'hello',age:0,duration:2.43,delay:0,home:p,source:{x:0,z:0},direction:0,
  turn:1,power:.63,distance:.9,air:0,lift:0,vx:0,vz:0,wait:0,speed:0,look:0
 }
 const sample=(t:number)=>{
  if(p.response)p.response.age=t
  r.pose(p,0,0,2,t,ground,0)
  return [...r.data.subarray(52*4,53*4)]
 }
 const sequence=Array.from({length:24},(_,k)=>sample(k/14))
 assert.ok(Math.max(...sequence.map(x=>x[0]))>.39,'open vowels')
 assert.ok(sequence.filter(x=>x[0]<.21).length>6,'closed syllables')
 assert.ok(sample(.91)[1]>.56,'smile')
 p.response.kind='flee'
 assert.ok(sample(.24)[2]>.7,'startled')
 delete p.response
 assert.deepEqual(sample(3).slice(0,3),[0,0,0])
})

test('residents / sleeve caps run over the deltoid into the shoulder yoke',()=>{
 for(const id of [0,1,3,4,5,8,11,12,13,15]){
  const chest=cityWear(npcLook(id,2),new Batch())
  for(const [side,g] of chest){
   if(side!==4&&side!==8)continue
   const p=g.getAttribute('position')
   let yoke=0
   for(let j=0;j<p.count;j++){
    if(p.getY(j)>.039&&p.getX(j)*(side===4?-1:1)<-.049)yoke++
   }
   assert.ok(yoke>8,'short sleeve cap '+id)
  }
 }
})
test('residents / the hairline has tapered coverage on both sides of the forehead',()=>{
 for(const id of [0,1,2,3,4,5,10,11,12,13,14]){
  const b=new Batch()
  streetHair(b,npcLook(id,2))
  const {tags,coords}=b.pack()
  const slots=new Set<number>()
  let n=0
  for(let j=0;j<tags.length;j+=4){
   if(tags[j+3]!==2)continue
   n++
   const i=j/4*5,x=coords[i],y=coords[i+1],z=coords[i+2]
   if(y<.153||y>.179||z>-.076||Math.abs(x)>.045||coords[i+4]>.32)continue
   slots.add(Math.floor(x/.004))
  }
  assert.ok(slots.size>=17,id+' hairline coverage '+slots.size)
  assert.ok(n<48100,'limited cost for people sharing an outfit '+id+' '+n)
 }
})

test('residents / headgear has layered hair at the temple and nape',()=>{
 for(const id of [6,8,9,15]){
  const b=new Batch()
  streetHair(b,npcLook(id,2))
  const {tags,coords}=b.pack()
  let left=0,right=0,back=0
  for(let j=0;j<tags.length;j+=4){
   if(tags[j+3]!==2)continue
   const i=j/4*5
   if(coords[i+1]>.157)continue
   if(coords[i]>.052)right++
   if(coords[i]<-.052)left++
   if(coords[i+2]>.057)back++
  }
  assert.ok(left>80&&right>80&&back>80,id+' under hat '+[left,right,back])
 }
})
