/** Recover authoring curves, before the legacy ribbon approximation.
 * This is only run by the offline compiler. All fibres in the Win64
 * renderer live in UGroomAsset and receive UE's strand shading. */
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {Batch,type V} from '../../src/geometry'
import {scalp} from '../../src/sg/scalp'
import {conform,refine,unpackFaces} from '../../src/sg/facialMesh'
import {Salon,groom} from '../../src/sg/groom'

const out=join(process.env.EQUATOR_WORK!,'Cast')
mkdirSync(out,{recursive:true})
const library=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
const buffer:object[]=[]
const lock=Salon.prototype.lock
Salon.prototype.lock=function(chain,spread,depth,pigment,twist=0,steps=0,span=.943,under=false){
 if(chain.some(x=>x.some(t=>!Number.isFinite(t))))throw Error('Invalid guide')
 buffer.push({p:chain.map(v=>v.map(t=>Number(t.toFixed(4))) as V),spread,depth,pigment,twist,steps,span,under})
 return lock.call(this,chain,spread,depth,pigment,twist,steps,span,under)
}
const tags=['Lan','Hami','Mia','Du']
for(const [i,name] of tags.entries()){
 buffer.length=0
 const {points,faces}=refine(library.heads.points[i],library.heads.quads)
 const surface=scalp(points,faces)
 const metal=new Batch()
 groom(i,new Batch(),metal,conform(points,faces),true,surface)
 writeFileSync(join(out,name+'.curves.json'),JSON.stringify(buffer))
 console.log(name,buffer.length,'guides',metal.vertices,'ornament vertices')
}
Salon.prototype.lock=lock
