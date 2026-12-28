import './paper'
import * as T from 'three'
import {mount,shroud} from '../../src/sg/swift'
import {pistolBias} from '../../src/sg/gesture'
import {gauntlet} from '../../src/sg/gauntlet'
import {capture} from '../Sim/capture'

export function handheld(){
 const paint=new T.MeshBasicMaterial()
 const placement=new T.Matrix4().compose(new T.Vector3(-.026,-.089,-.005),pistolBias.clone().invert(),new T.Vector3(1,1,1))
 const keep=(name:string,source:T.BufferGeometry,matrix=new T.Matrix4())=>{
  const mesh=capture(source,matrix,paint)
  source.dispose()
  return {name,mesh}
 }
 const entries=[
  keep('Swift',mount().geometry(true),placement),
  keep('Casing',shroud().geometry(true),placement)
 ]
 for(const ready of [false,true])for(const right of [false,true]){
  const part=gauntlet(right,ready,paint)
  entries.push(keep((ready?'Grasp':'Guard')+(right?'R':'L'),part.geometry))
 }
 paint.dispose()
 return entries
}
