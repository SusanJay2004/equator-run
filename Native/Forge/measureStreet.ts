import './paper'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../../src/sg/facialMesh'
import {streetDress} from '../../src/sg/resident'

const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
for(let id=0;id<16;id++){
 const v=[0,1,2].map(q=>{
  const g=streetDress(id,q,faces),j=g.getAttribute('joint'),s=g.getAttribute('surface'),surfaces=new Set<number>()
  let mixed=0
  const ix=g.index!
  for(let i=0;i<ix.count;i+=3){
   if(j.getX(ix.getX(i))!==j.getX(ix.getX(i+1))||j.getX(ix.getX(i))!==j.getX(ix.getX(i+2)))mixed++
   surfaces.add(s.getX(ix.getX(i)))
  }
  if(mixed)throw Error('Mixed skin joints: '+mixed)
  return [ix.count/3,j.count,[...surfaces].sort((a,b)=>a-b).join(',')]
 })
 console.log(id,v.map(k=>k[0]).join('/'),v[2][1],v[2][2])
}
