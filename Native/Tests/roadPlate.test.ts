import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import {roadPlate} from '../../src/sg/roadPlate'
import {forging} from '../../src/sg/rims'

test('the full plate and its mounting face point outward and match at both LODs',()=>{
 for(const side of [-1,1])for(const slim of [false,true]){
  const b=new Batch()
  roadPlate(b,[0,.51,2.12*side],side,false,slim)
  const {tags,coords,dirs}=b.pack(),list=[]
  for(let i=0;i<tags.length/4;i++)if(tags[i*4+3]===(side<0?249:250)){
   const u=coords[5*i+3],v=coords[5*i+4]
   assert.ok(Math.abs(dirs[3*i+2]/127-side)<.00001)
   assert.equal(coords[5*i]>0,u===Number(side>0))
   assert.equal(coords[5*i+1]>.51,v===1)
   list.push([u,v])
  }
  assert.deepEqual(list,[[0,0],[1,0],[1,1],[0,1]])
 }
})


test('sidewall moulds follow the rolling hubs with outward faces and mirrored winding',()=>{
 for(const side of [-1,1])for(const r of [.312,.341]){
  const wheel=forging({z:1.43,r,width:.217,track:.788,arch:r+.07},side,0,true)
  const g=wheel.rim
  const k=g.getAttribute('surface'),n=g.getAttribute('normal')
  const p=g.getAttribute('position'),uv=g.getAttribute('uv')
  let lettering=0
  for(let i=0;i<k.count;i++)if(k.getX(i)===252){
   const radius=Math.hypot(p.getY(i),p.getZ(i))
   assert.ok(p.getX(i)*side>.1085&&p.getX(i)*side<.111)
   assert.ok(radius<r-.03&&radius>r-.062)
   assert.ok(n.getX(i)*side>.98)
   assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1)
   lettering++
  }
  assert.ok(lettering>=64)
  g.dispose();wheel.caliper.dispose()
 }
})
