import './paper'
import {readFileSync} from 'node:fs'
import {unpackFaces} from '../../src/sg/facialMesh'
import {vehicleRig} from '../../src/sg/cast'
import {loadCity} from '../../tools/sg/read'
import {signage} from '../Sim/harbour'
import {collect} from '../Sim/capture'
import type {Optics} from '../../src/sg/optics'
import * as T from 'three'

const faces=unpackFaces(new Uint8Array(readFileSync('assets/sg/portraits.mesh')))
const {words}=signage(loadCity())
for(let id=-2;id<=13;id++){
 try{
  const vehicle:any=vehicleRig({u:{weather:{value:new T.Vector4()}},maps:{},time:0} as unknown as Optics,words,id,0x777777,0,faces)
  vehicle.pose({speed:0,steering:0,wheel:0})
  const parts:string[]=[]
  const names=new Map<T.Object3D,string>()
  for(const [k,o] of Object.entries(vehicle))if(o instanceof T.Object3D)names.set(o,k)
  const types=new Set<number>()
  let count=0
  collect(vehicle.group,(o,g,m,a)=>{
   let q:any=o,s=''
   while(q){s=(names.get(q)??'_')+'.'+s;q=q.parent}
   const v=g.getAttribute('surface')
   if(v)for(let i=0;i<v.count;i++)types.add(v.getX(i))
   count+=(g.index?.count||v?.count||0)/3
   parts.push(s+(a.transparent?'G':'B')+Math.round((g.index?.count||0)/3)+(v?'':'x'))
  })
  console.log(id,count,parts.join(' '),[...types].sort().join(','))
 }catch(e){console.log('FAIL',id,String(e),(e as Error).stack?.split('\n')[1])}
}
