import './paper'
import * as T from 'three'
import {kestrel,hurricane,spindle} from './responseEquipment'
import {pistolBias} from '../../src/sg/gesture'
import {gauntlet} from '../../src/sg/gauntlet'
import {capture} from '../Sim/capture'

export function handheld(){
 const paint=new T.MeshBasicMaterial()
 const placement=new T.Matrix4().compose(new T.Vector3(-.026,-.089,-.005),pistolBias.clone().invert(),new T.Vector3(1,1,1))
 const keep=(name:string,source:T.BufferGeometry,matrix=new T.Matrix4())=>{
  // Lay out the finish before changing from the prop frame to the
  // wrist frame, so highlights on the stock follow the length of the grain.
  const tags=source.getAttribute('surface'),uv=source.getAttribute('uv'),p=source.getAttribute('position')
  for(let j=0;j<p.count;j++){
   const k=tags.getX(j)
   if(k>=205&&k<=207)uv.setXY(j,p.getZ(j)+.13*p.getX(j),p.getX(j)+.731*p.getY(j))
  }
  const mesh=capture(source,matrix,paint)
  source.dispose()
  return {name,mesh}
 }
 const entries=[
  keep('Kestrel',kestrel().geometry(true),placement),
  keep('Hurricane',hurricane().geometry(true),placement),
  keep('Spindle',spindle().geometry(true),new T.Matrix4().makeRotationFromQuaternion(pistolBias.clone().invert()))
 ]
 for(const ready of [false,true])for(const right of [false,true]){
  const part=gauntlet(right,ready,paint)
  entries.push(keep((ready?'Grasp':'Guard')+(right?'R':'L'),part.geometry))
 }
 paint.dispose()
 return entries
}
