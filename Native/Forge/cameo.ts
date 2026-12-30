import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {MeshoptSimplifier} from 'meshoptimizer'
import {compact} from './grade'
import {saveProp} from './prop'

export function cameo(id:number,reduced=724){
 const data=readFileSync(join(process.env.EQUATOR_WORK!,'Cast','Cameo'+id+'.cage'))
 const n=data.readUInt32LE(0),m=data.readUInt32LE(4)
 if(data.length!==8+n*27+4*m||m%3!==0)throw Error('Truncated portrait')
 const coords=new Float32Array(n*5),dirs=new Int8Array(n*3),tags=new Uint8Array(n*4)
 const indices=new Uint32Array(m)
 const attrs=new Float32Array(n*6)
 let offset=8
 for(let i=0;i<n;i++)for(let j=0;j<3;j++,offset+=4)coords[5*i+j]=data.readFloatLE(offset)
 for(let i=0;i<n;i++)for(let j=0;j<2;j++,offset+=4){
  const u=data.readFloatLE(offset)
  coords[5*i+3+j]=attrs[6*i+3+j]=u
  const o=((id>>j)&1)*.5
  if(u<o||u>o+.5)throw Error('Atlas bleed')
 }
 for(let i=0;i<n;i++)for(let j=0;j<3;j++){
  dirs[i*3+j]=data.readInt8(offset++)
  attrs[6*i+j]=dirs[i*3+j]/127
 }
 tags.set(data.subarray(offset,offset+4*n))
 offset+=4*n
 for(let i=0;i<n;i++)attrs[6*i+5]=tags[4*i]/255
 for(let i=0;i<m;i++,offset+=4)indices[i]=data.readUInt32LE(offset)
 return [[1,2480],[.0182,reduced]].map(([screen,goal])=>{
  const [out]=MeshoptSimplifier.simplifyWithAttributes(indices,coords,5,attrs,6,
   [.0016,.0016,.0016,.025,.025,.007],null,goal*3,.013,['ErrorAbsolute','RegularizeLight'])
  const {mesh}=compact({coords,dirs,tags,indices},out)
  if(mesh.indices.length<goal*2.72||mesh.indices.length>3.47*goal)throw Error('Bad decimation count')
  return {screen,parts:[{name:'MidFace',mesh,group:1}]}
 })
}
export function saveHeads(){
 for(let id=0;id<16;id++)saveProp('Cameo'+id,cameo(id))
}
