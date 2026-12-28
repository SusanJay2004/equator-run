import {Raw,outward} from './skeletal'
/** Transfer the original rig to UE. Positions are baked in centimetres,
 * local material coordinates remain in metres for consistent yarn scale. */
import './paper'
import {BufferGeometry} from 'three'
import {readFileSync} from 'node:fs'
import {loadCity} from '../../tools/sg/read'
import {signage} from '../Sim/harbour'
import {Batch} from '../../src/geometry'
import {smooth} from '../../src/math'
import {unpackFaces} from '../../src/sg/facialMesh'
import {jewellery,pendant} from './jewellery'
import {B,C,Cut} from '../../src/sg/cut'
import {selection} from '../../src/wardrobe'
import {detailing} from './atelier'
import {jacket,setPalette} from '../../src/sg/jacket'
import {trousers} from '../../src/sg/trousers'
import {swimmingCap,teamKit} from '../../src/sg/teamKit'
import {teamStyle} from '../Sim/sportStyles'
import {castStyles} from '../../src/sg/costume'

const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
let lettering:ReturnType<typeof signage>['words']|undefined
export const aliases=['Lan','Hami','Mia','Du']
export function joints(id:number){
 const names=Object.fromEntries(Object.entries(B).map(([n,i])=>[i,n])) as Record<number,string>
 return new Cut(id).rig.map(({point:[x,y,z],parent},k)=>({pos:[-z*100||0,x*100||0,y*100||0],parent,name:names[k]}))
}
// Passive pivots use the exact parent bind transform. Split the weight
// of each original joint between it and its own textile follower, so
// setting the helper to identity recovers the authored suit exactly.
const parents=[B.pelvis,B.waist,B.chest,B.armL,B.elbowL,B.armR,B.elbowR,
 B.thighL,B.kneeL,B.thighR,B.kneeR,B.tailL,B.tailR]
const channel=Array.from({length:27},(_,i)=>parents.indexOf(i))
function clothWeight(j:number,x:number,y:number,z:number){
 const width=Math.abs(x)
 const radial=Math.hypot(.8*x,z)
 switch(j){
  case 0:return smooth(.974,1.053,y)*smooth(.082,.12,radial)*.505
  case 1:return .71*smooth(.064,.104,radial)
  case 2:return .472*smooth(.082,.124,radial)*(1.-smooth(1.397,1.509,y))
  case 3:case 5:return (1.-smooth(1.29,1.472,y))*.738*smooth(.121,.143,width)
  case 4:case 6:return smooth(.926,1.018,y)*.89
  case 7:case 9:return .749*(1.-smooth(.717,.927,y))
  case 8:case 10:return .835*smooth(.171,.262,y)
  case 11:case 12:return 1.-smooth(.53,.928,y)
  default:return 0
 }
}
export function garb(id:number,kit=0){
 const c=new Cut(id)
 lettering??=signage(loadCity()).words
 const team=kit>=8?teamStyle(kit):undefined
 if(team)teamKit(c,faces,team)
 else{
  setPalette(c,kit)
  jacket(c,lettering,faces,kit?((b,s,h)=>detailing(kit,c,b,s,h)):undefined)
  trousers(c,true,kit?selection(kit).swatch:undefined)
 }
 const suit=c.bind()
 const ornaments=new Batch()
 if(team?.kit==='pool')swimmingCap(ornaments,team)
 else jewellery(ornaments,id,kit)
 const tech=ornaments.geometry()
 const bones=joints(id)
 for(const parent of parents)bones.push({name:'air_'+bones[parent].name,parent,pos:bones[parent].pos})
 if(id===2&&kit<8)for(const side of [-1,1]){
  const [x,y,z]=bones[B.crown].pos
  bones.push({name:side<0?'drop_R':'drop_L',parent:B.crown,pos:[x+.6,y+side*8.6,z+5.9]})
 }
 const streams=[suit,tech]
 const buf=new Raw()
 buf.write(Buffer.from('EAR6'))
 buf.name('Suit'+aliases[id]+(kit?'K'+kit:''))
 buf.u(bones.length,0,2)
 for(const b of bones){buf.name(b.name);buf.u(b.parent);buf.f(b.pos)}
 const affected=new Set<number>()
 const bounds=[Infinity,-Infinity]
 let tris=0,labels=0
 function part(g:BufferGeometry,fixed:boolean){
  const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv')
  const dye=g.getAttribute('tint'), code=g.getAttribute('surface')
  const joints=g.getAttribute('skinIndex'),weights=g.getAttribute('skinWeight')
  const idx=g.index!
  if(idx.count%3!==0)throw Error('incomplete triangles')
  buf.name(fixed?'Accessory':'Suit')
  buf.u(p.count,idx.count/3)
  tris+=idx.count/3
  const binary=Buffer.alloc(p.count*84)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const origin=fixed?bones[B.crown].pos:[0,0,0]
   const px=-100*z+origin[0],py=100*x+origin[1],pz=100*y+origin[2]
   bounds[0]=Math.min(bounds[0],pz);bounds[1]=Math.max(bounds[1],pz)
   const raw=code.getX(i)
   const hinge=fixed&&kit<8&&id===2&&raw>=pendant
   const surface=hinge?raw-32:raw
   if(surface===C.print&&!fixed)labels++
   const pos=i*84
   const values=[px,py,pz,-n.getZ(i),n.getX(i),n.getY(i),
    uv.getX(i),uv.getY(i),fixed?1:0,surface,x,y,z,id+kit*4]
   for(let k=0;k<14;k++){
    if(!Number.isFinite(values[k]))throw Error('nonfinite '+i+' '+k)
    binary.writeFloatLE(values[k],pos+4*k)
   }
   for(let k=0;k<3;k++)binary[pos+56+k]=Math.min(255,Math.max(0,Math.round(255*dye.getComponent(i,k))))
   binary[pos+59]=255
   let total=0
   const cloth=!fixed&&surface!==C.skin&&surface!==C.palm&&surface!==C.glove&&surface!==C.sole
   if(!fixed&&(weights.getZ(i)>0||weights.getW(i)>0))throw Error('Unexpected extra influences')
   for(let k=0;k<4;k++){
    const driver=hinge?(x<0?40:41):fixed?B.crown:joints.getComponent(i,k%2)
    const strength=fixed?(k%2===0?1:0):weights.getComponent(i,k%2)
    const layer=channel[driver]
    const follow=layer>=0&&cloth&&team?.kit!=='pool'?clothWeight(layer,x,y,z):0
    const joint=k>1&&follow>0?27+layer:driver
    const w=strength*(k>1?follow:1.-follow)
    if(w>0)affected.add(joint)
    if(!(joint>=0&&joint<bones.length&&w>=0&&w<=1))throw Error('skin data')
    total+=w
    binary.writeUInt16LE(joint,pos+60+k*2)
    binary.writeFloatLE(w,pos+68+k*4)
   }
   if(Math.abs(1-total)>1e-5)throw Error('Unbound '+i)
  }
  buf.write(binary)
  const ix=Uint32Array.from(idx.array)
  for(const ii of ix)if(ii>=p.count)throw Error('Bad index '+ii)
  // Older garment patches were lit by a custom two-sided shader. UE
  // flips normals based on winding. Orient every patch consistently.
  outward(binary,p.count,ix)
  buf.write(Buffer.from(ix.buffer))
 }
 for(const [i,g] of streams.entries()){part(g,i===1);g.dispose()}
 return {payload:Buffer.concat(buf.blocks),affected,bounds,labels,tris,bones,scale:castStyles[id].height}
}
