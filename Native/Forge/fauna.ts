import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {animals,rigFor} from '../Sim/wildlife'
import {pile} from './pile'
import {Raw,outward} from './skeletal'
import {writeProp} from './kitWriter'
import {Batch,S} from '../../src/geometry'
import {habitatMesh} from '../../src/wildbank'
import {refuges} from '../../src/sg/refuges'
const out=join(process.env.EQUATOR_WORK!,'Cast')
mkdirSync(out,{recursive:true})
for(const [id,species] of animals.entries()){
 const {plan}=rigFor(species),base=plan.geometry(),g=id<2?pile(base,id===1):base,order=plan.order,ids=order.map(o=>o.index)
 const buf=new Raw(),key='Fauna'+id
 buf.write(Buffer.from('EAR6'));buf.name(key);buf.u(order.length,0,1)
 for(const o of order){
  const [x,y,z]=o.anchor
  buf.name('joint_'+o.index);buf.u(ids.indexOf(o.parent));buf.f([-100*z,100*x,100*y])
 }
 const p=g.getAttribute('position'),n=g.getAttribute('normal'),uv=g.getAttribute('uv')
 const tint=g.getAttribute('tint'),mark=g.getAttribute('surface'),bones=g.getAttribute('jointPair')
 const ix=Uint32Array.from(g.index!.array)
 const data=Buffer.alloc(p.count*84)
 buf.name('Coat');buf.u(p.count,ix.length/3)
 for(let j=0;j<p.count;j++){
  const o=j*84,x=p.getX(j),y=p.getY(j),z=p.getZ(j)
  const values=[-100*z,100*x,100*y,-n.getZ(j),n.getX(j),n.getY(j),uv.getX(j),uv.getY(j),id,mark.getX(j),x,y,z,0]
  for(let k=0;k<14;k++){
   if(!Number.isFinite(values[k]))throw Error('Invalid '+species+' point '+j)
   data.writeFloatLE(values[k],o+k*4)
  }
  for(let k=0;k<3;k++)data[o+56+k]=Math.round(255*tint.getComponent(j,k))
  data[o+59]=255
  const a=ids.indexOf(bones.getX(j)),b=ids.indexOf(bones.getY(j)),w=bones.getZ(j)
  if(a<0||b<0||!(w>=0&&w<=1))throw Error('Unlinked '+species+' joint')
  data.writeUInt16LE(a,o+60);data.writeUInt16LE(b,o+62)
  data.writeFloatLE(a===b?1:1-w,o+68);data.writeFloatLE(a===b?0:w,o+72)
 }
 outward(data,p.count,ix);buf.write(data);buf.write(Buffer.from(ix.buffer))
 writeFileSync(join(out,key+'.era'),Buffer.concat(buf.blocks))
 console.log(species+' '+order.length+' joints, '+ix.length/3+' faces')
}
for(const h of refuges)writeProp(184+h.id,[habitatMesh(h)])
const wing=new Batch()
wing.oval(.027,0,-.019,.036,.003,.023,0x35281b,S.cloth,12,5)
wing.oval(.022,.001,.014,.024,.002,.02,0x2c201c,S.cloth,10,5)
wing.oval(.027,.002,-.017,.027,.003,.017,0xff8731,S.cloth,12,5)
wing.oval(.019,.002,.013,.018,.003,.013,0xffb446,S.cloth,10,5)
for(let j=0;j<4;j++)wing.oval(.054,.002,-.032+.006*j,.0024,.0016,.0019,0xffe397,S.paint,6,4)
writeProp(190,[wing])
