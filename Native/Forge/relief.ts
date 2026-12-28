import './paper'
import {loadCity} from '../../tools/sg/read'
import {Roadbed} from '../../src/sg/roadbed'
import {coast} from '../../src/sg/coastline'
import {canvas,coverMap,mapBox} from '../../src/sg/mapInk'
import {closeSync,openSync,writeFileSync,writeSync} from 'node:fs'
import {join} from 'node:path'
const a=loadCity(),w=process.env.EQUATOR_WORK!
new Roadbed(a) // seed tunnel entrance cuts before shoreline clipping
const co=coast(a)
const field=a.areas.filter(b=>b.kind<=1).map(q=>({kind:q.kind,rings:[q.points,...q.holes||[]].map(x=>Array.from(x))}))
writeFileSync(join(w,'shores.json'),JSON.stringify({field,cuts:a.cuts}))
const side=512,step=4,n=side/step+1
const c=canvas(n,n,true),out=openSync(join(w,'parks.raw'),'w')
const banks=[] as number[][]
for(let i=-55;i<56;i++)for(let k=-41;k<25;k++){
 const x=i*side,z=k*side,b=mapBox(x+side*.5,z+side*.5,n*step,n*step)
 c.clearRect(0,0,n,n)
 coverMap(c,a,b)
 const img=c.getImageData(0,0,n,n).data
 const red=Buffer.allocUnsafe(n*n)
 for(let n=0;n<red.length;n++)red[n]=img[n*4+1]
 writeSync(out,red)
 const edges=co.tile(i,k)
 if(edges)for(const {a:q,b:t} of edges)banks.push([q.x,q.z,q.u,q.v,q.sand,t.x,t.z,t.u,t.v,t.sand])
}
closeSync(out)
writeFileSync(join(w,'banks.json'),JSON.stringify(banks))
console.log('Relief data',a.height.w,a.height.h,a.height.step,'shorelines',banks.length,'shapes',field.length,'cuts',a.cuts.length)
