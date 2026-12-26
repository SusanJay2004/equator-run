// node --import tsx tools/sg/distance.ts
// The normal build uses this offline table. No simplifier or WASM is
// loaded into the game. Regenerate after changing clothing, hair or cars.
import * as T from 'three'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {readFileSync,writeFileSync} from 'node:fs'
import {unpackFaces,surfaceMesh} from '../../src/sg/facialMesh'
import {Performer} from '../../src/sg/performer'
import {Touring} from '../../src/sg/touring'
import {forging} from '../../src/sg/rims'
import {SuperSport} from '../../src/sg/superSport'
import {C} from '../../src/sg/cut'
import {K} from '../../src/sg/lacquer'
import {M} from '../../src/sg/costume'
import type {Fabric} from '../../src/sg/fabric'
import type {Lettering} from '../../src/sg/wordmarks'

await simplify.ready
const faces=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const material={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric
const words={map:{get:()=>[.1,.2,.6,.9]}} as unknown as Lettering
const bytes=[0x45,0x52,0x4c,0x01]
function unsigned(n:number){
 while(n>=128){bytes.push(n&127|128);n>>>=7}
 bytes.push(n)
}
function bake(g:T.BufferGeometry,key:number,error:number,ratio:number){
 const p=g.getAttribute('position'),normal=g.getAttribute('normal'),code=g.getAttribute('surface')
 const w=g.getAttribute('skinWeight'),ink=g.getAttribute('tint')
 const xyz=new Float32Array(p.count*3),attr=new Float32Array(p.count*7)
 const groups=new Map<number,number[]>()
 const source=g.index!.array
 // Store source corners, not welded vertex IDs. Changing the printed UV
 // rectangle or dye can split vertices while preserving triangle order.
 const corner=new Uint32Array(p.count)
 for(let j=0;j<source.length;j+=3){
  const s=code.getX(source[j])
  if(!groups.has(s))groups.set(s,[])
  const part=groups.get(s)!
  for(let k=0;k<3;k++){
   const i=source[j+k]
   part.push(i)
   corner[i]=j+k
  }
 }
 for(let i=0;i<p.count;i++){
  xyz.set([p.getX(i),p.getY(i),p.getZ(i)],3*i)
  attr.set([normal.getX(i),normal.getY(i),normal.getZ(i),w?.getX(i)??0,ink.getX(i),ink.getY(i),ink.getZ(i)],7*i)
 }
 const reduced:number[]=[]
 for(const [code,group] of groups){
  let indices=new Uint32Array(group)
  const protect=[C.print,K.label,K.plate,K.licence,K.labelMark,M.eye,M.liner].includes(code)
  if(!protect&&indices.length>120){
   const spread=code===M.hair||code===M.braid?.086:.022
   const chroma=code===C.glow||code===K.driving?.061:.012
   const e=code===M.brow||code===M.lash?.027:error
   const [result]=simplify.simplifyWithAttributes(indices,xyz,3,attr,7,
    [spread,spread,spread,.019,chroma,chroma,chroma],null,
    3*Math.ceil(group.length*ratio/3),e,['Prune','Permissive','RegularizeLight','Sparse'])
   indices=result
  }
  for(const i of indices)reduced.push(corner[i])
 }
 console.log('detail',key,source.length/3,'->',reduced.length/3)
 unsigned(key);unsigned(source.length);unsigned(reduced.length)
 let prev=0
 for(const i of reduced){
  const delta=i-prev
  unsigned((delta<<1)^(delta>>31))
  prev=i
 }
}
for(let id=0;id<4;id++){
 const a=new Performer(id,material,words,faces)
 bake(a.body.geometry,id*4,.0033,.146)
 bake(a.face.meshes[0].geometry,id*4+1,.0037,.108)
 bake(a.face.meshes[1].geometry,id*4+2,.0255,.038)
 a.dispose()
 const guest=surfaceMesh(faces.heads.points[id],faces.heads.quads,0xffffff,M.face)
 bake(guest,32+id,.012,.252)
 bake(guest,36+id,.054,.058)
 guest.dispose()
}
for(const id of [0,3]){
 const car=new SuperSport(material.d,words,id,0xff1111)
 bake(car.shell.geometry,20+id*2,.0014,.232)
 bake(car.cabin.geometry,21+id*2,.0054,.179)
 car.dispose()
}
for(const id of [1,2,4,5,6,7,12]){
 const car=new Touring(material.d,words,id,0xff1111)
 // A moving taxi door owns a clipped shell. Its index buffer must stay
 // intact until the passenger boards, with no overlapping index ranges.
 if(id!==5)bake(car.shell.geometry,42+id*2,.0038,.267)
 bake(car.cabin.geometry,43+id*2,.0067,.149)
 if(id===1)bake(car.helm.geometry,72,.0072,.216)
 car.dispose()
}
for(let rim=0;rim<4;rim++)for(const side of [-1,1]){
 const wheel=forging({r:.356,z:1.369,track:.804,width:.222,arch:.425},side,rim,false)
 bake(wheel.rim,90+rim*2+(side>0?1:0),.007,.244)
 wheel.rim.dispose();wheel.caliper.dispose()
}
writeFileSync('assets/sg/distance.mesh',Uint8Array.from(bytes))
console.log(bytes.length,'bytes')
