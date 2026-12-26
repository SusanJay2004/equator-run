import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../src/sg/facialMesh'
import {headForm} from '../src/sg/portrait'
import {residentFace} from '../src/sg/resident'
import {M} from '../src/sg/costume'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
test('lashes attach to individual upper and lower lid edges on the hero and pedestrian rigs',()=>{
 for(const hero of [false,true])for(const fine of [false,true])for(const id of [0,1,2,3]){
  const geometries=hero?headForm(id,data,fine):[residentFace(id,data,fine)]
  const g=geometries[+hero],a=g.getAttribute('position'),uv=g.getAttribute('uv'),k=g.getAttribute('surface')
  const anchors=new Set<string>()
  let longest=0,short=0,edges=0
  for(let i=0;i<a.count;i++){
   const code=k.getX(i)
   if(code!==M.lash&&code!==M.waterline&&code!==M.liner)continue
   const y=uv.getX(i),z=uv.getY(i)
   assert.ok(y>106&&y<120&&Math.abs(z)>84&&Math.abs(z)<106,'eyelid root in head space '+[id,y,z])
   const dy=a.getY(i)*1000-y,dz=a.getZ(i)*1000+Math.abs(z)
   const length=Math.hypot(dy,dz)
   if(code===M.lash){
    anchors.add(Math.sign(a.getX(i))+' '+y+' '+z)
    if(z<0)longest=Math.max(longest,length)
    else short=Math.max(short,length)
    assert.ok(length<8.2)
   }else{
    if(code===M.waterline)assert.ok(z>0&&length<.85)
    edges++
   }
  }
  assert.ok(anchors.size>=(fine?100:40))
  assert.ok(longest>3.32&&(!fine||short>1.69))
  assert.ok(edges>550)
  for(const part of geometries)part.dispose()
 }
})
