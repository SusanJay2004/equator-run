import './paper'
import {motorSlot,streetModels} from '../../src/motion'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {Batch,type V} from '../../src/geometry'
import {atWheel,wheelH,hipX} from '../../src/sg/cabin'
import {cityShell} from '../../src/sg/streetBody'
import {signage} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {saveProp} from './prop'

const library=join(process.env.EQUATOR_WORK!,'..','Equator','Content','IsleData')
const rigs=JSON.parse(readFileSync(join(library,'Fleet.json'),'utf8'))
const {words}=signage(loadCity())
const other:Record<number,[V,number]>={
 '-1':[[.138,1.687,-1.093],.454],
 '-3':[[0,1.344,-2.278],.637],
 '-2':[[.214,1.292,-2.345],.683],
 8:[[.613,1.47,-5.446],.656],
 13:[[.665,1.912,-4.216],.549]
}
for(const {id,view} of rigs){
 if(process.argv.includes('street')&&!streetModels.includes(id))continue
 if(id>=9&&id<=11||process.argv.includes('plane')&&id!==-3)continue
 const dials=new Batch(),glass=new Batch()
 function add(pos:V,w:number,h:number,code:number,yaw=0,pitch=0){
  const axis=new T.Euler(pitch,yaw,0)
  const normal=new T.Vector3(0,0,1).applyEuler(axis)
  const at=(x:number,y:number):V=>new T.Vector3(x*w*.5,y*h*.5,.0009).applyEuler(axis).add(new T.Vector3(...pos)).toArray()
  const b=code<10?glass:dials
  b.quad(at(-1,-1),at(1,-1),at(1,1),at(-1,1),0xffffff,code,[0,0,1,1],normal.toArray())
 }
 if(other[id]){
  const [origin,width]=other[id]
  add(origin,width,width/2.8,248,id===-1?.124:0,id===-1?-.146:0)
 }else{
  const fast=id===3,sport=id===0||fast
  const c=view.pilot
  const wing:V=sport?[1.055,fast?.837:.879,-.492]:id===12?[1.073,1.028,-.477]:cityShell(id,words).wing
  if(sport){
   add([0,wheelH(fast)-.011,atWheel(fast)-.034],.282,.169,247)
   add([hipX,wheelH(fast)+.024,atWheel(fast)-.088],.41,.162,248)
  }else{
   add(c?.cluster??[0,.898,-.409],.265,.139,c?247:248)
   if(c)add(c.dials,.365,.114,248)
  }
  const rear:V=sport?[0,fast?1.054:1.108,fast?-.327:-.252]:c?.rear??[0,1.258,-.381]
  add(rear,sport?.289:.212,sport?.081:.064,1,sport?.083:0)
  for(const side of [-1,1]){
   add([side*wing[0],wing[1],wing[2]],id===12?.135:sport?.172:.179,
       id===12?.132:sport?.078:.088,side>0?3:2,sport?-.188*side:0)
  }
 }
 const parts=[{name:'Cluster',mesh:dials.pack()}]
 if(!other[id])parts.push({name:'Rear',mesh:glass.pack()})
 saveProp('Panels'+motorSlot(id),[{screen:1,parts}])
}
