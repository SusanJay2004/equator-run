import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unpackFaces,glove} from '../src/sg/facialMesh'
import {residentFace,streetDress} from '../src/sg/resident'
import {M} from '../src/sg/costume'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
test('street / all resident head types keep UVs, occlusion and articulated lids across LODs',()=>{
 for(let id=0;id<4;id++){
  let base=0
  for(const close of [false,true]){
   const g=residentFace(id,data,close)
   const pos=g.getAttribute('position'),tex=g.getAttribute('uv'),kind=g.getAttribute('surface')
   const tint=g.getAttribute('tint'),part=g.getAttribute('joint')
   let brows=0,eye=0,skin=0,max=0
   for(let i=0;i<pos.count;i++){
    const m=kind.getX(i)
    assert.equal(part.getX(i),1)
    if(m===M.face){
     skin++
     assert.ok(tex.getX(i)>0&&tex.getX(i)<1&&tex.getY(i)>0&&tex.getY(i)<1)
     max=Math.max(max,tint.getX(i))
    }
    if(m===M.brow)brows++
    if(m===M.eye)eye++
   }
   assert.ok(skin>=data.heads.points[id].length&&max>.67,'face with its own cavity mask')
   assert.ok(brows>350&&eye>140,'lids, brows and corneas')
   if(close)assert.ok(skin>base*3)
   else base=skin
   g.dispose()
  }
 }
})
test('street / reflected left and right hands both have outward normals',()=>{
 for(const male of [true,false])for(const side of [-1,1]){
  const g=glove(data,male,side,0,1)
  const pos=g.getAttribute('position'),normal=g.getAttribute('normal')
  let sum=0,count=0
  for(let i=0;i<pos.count;i++){
   const z=pos.getZ(i)
   if(Math.abs(z)<.018)continue
   sum+=normal.getZ(i)*Math.sign(z)
   count++
  }
  assert.ok(sum/count>.17,'outward facing knuckles on both sides')
  g.dispose()
 }
})
test('street / every near outfit has a valid joint table and produces a distinct silhouette',()=>{
 const counts=new Set()
 for(let style=0;style<16;style++){
  const g=streetDress(style,2,data)
  const pos=g.getAttribute('position'),joint=g.getAttribute('joint')
  const parts=new Set()
  for(let i=0;i<pos.count;i++){
   assert.ok(Number.isFinite(pos.getX(i)+pos.getY(i)+pos.getZ(i)))
   parts.add(joint.getX(i))
  }
  for(let j=0;j<12;j++)assert.ok(parts.has(j),'missing limb on '+style+' / '+j)
  const mat=g.getAttribute('surface')
  const wear=new Set<number>()
  let cuff=0,hem=0,hands=0
  for(let j=0;j<pos.count;j++){
   const m=mat.getX(j),k=joint.getX(j)
   if(m>=30&&m<50)wear.add(m)
   if((k===4||k===8)&&pos.getY(j)<-.404)cuff++
   if((k===2||k===6)&&pos.getY(j)<-.634)hem++
   if(m===1&&(k===5||k===9))hands++
  }
  assert.ok(wear.size>=3,'distinct fabric, sole and outerwear finishes')
  assert.ok(cuff>=120&&hem>=150,'continuous sleeves and trousers span both hinges')
  assert.ok(hands>2600,'anatomical hands')
  const seams=[new Set<number>(),new Set<number>()]
  for(let j=0;j<pos.count;j++){
   const k=joint.getX(j),h=pos.getY(j)
   if((k===2||k===6)&&Math.abs(h+.081)<.00002&&Math.abs(Math.abs(pos.getX(j))-.088)<1e-5)
    seams[k===2?0:1].add(Math.round(1e5*pos.getZ(j)))
  }
  assert.ok(seams[0].size>=7,'both trouser legs meet on the same inseam')
  assert.deepEqual(seams[0],seams[1])
  if([0,1,2,3,4,5,10,11,12,13,14].includes(style)){
   let locks=0,faceClear=true
   for(let j=0;j<pos.count;j++){
    if(joint.getX(j)!==1||mat.getX(j)!==2)continue
    if(pos.getY(j)>.151)locks++
    if(Math.abs(pos.getX(j))<.043&&pos.getY(j)<.125&&pos.getY(j)>.038&&pos.getZ(j)<-.106)faceClear=false
   }
   assert.ok(locks>=1180,'formed locks over the scalp on '+style)
   assert.ok(faceClear,'hair obscures the eye or mouth on '+style)
  }
  counts.add(pos.count)
  g.dispose()
 }
 assert.ok(counts.size>=14)
})
