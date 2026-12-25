import * as T from 'three'
import {L,Optics} from './optics'
import type {Horizon} from './sight'

export type PlantCell={box:T.Box3;count:number;data:Float32Array;inks?:Float32Array}

type Pass=(mask:number,view:T.Frustum,skyline?:Horizon)=>void
/** Keep the per-cell visibility test but join the surviving instances.
 * Reuse the previous draw buffer when its ordered cell list is unchanged. */
abstract class Rows{
 protected capacity=0
 private all=new Set<PlantCell>()
 private resident:PlantCell[]=[]
 private pass:Pass
 constructor(protected d:Optics,mask:number){
  this.pass=(active,view,sky)=>{if(active&mask)this.gather(view,sky)}
  d.visibility.collectors.add(this.pass)
 }
 add(s:PlantCell){this.all.add(s)}
 remove(s:PlantCell){this.all.delete(s)}
 protected abstract resize(n:number):void
 protected abstract write(s:PlantCell,index:number):void
 protected abstract draw(count:number,update:boolean):void
 private gather(view:T.Frustum,h?:Horizon){
  let n=0,j=0,dirty=false
  const keep=this.resident
  for(const field of this.all){
   const b=field.box,lo=b.min,hi=b.max
   if(!view.intersectsBox(b)||h?.hidden(lo.x,lo.y,lo.z,hi.x,hi.y,hi.z))continue
   n+=field.count
   if(keep[j]!==field){dirty=true;keep[j]=field}
   j++
  }
  keep.length=j
  if(n>this.capacity){
   this.capacity=2**Math.ceil(Math.log2(Math.max(64,n*1.26)))
   this.resize(this.capacity);dirty=true
  }
  if(dirty){
   let i=0
   for(const row of keep){this.write(row,i);i+=row.count}
  }
  this.draw(n,dirty)
 }
 close(){this.d.visibility.collectors.delete(this.pass);this.resident.length=0;this.all.clear()}
}
function changed(attribute:T.BufferAttribute,n:number){
 attribute.clearUpdateRanges()
 attribute.addUpdateRange(0,n*attribute.itemSize)
 attribute.needsUpdate=true
}
export class TreeBatch extends Rows{
 private trunk:T.InstancedMesh
 private leaf:T.InstancedMesh
 private attr:T.InstancedBufferAttribute
 constructor(d:Optics,level:number,b:T.BufferGeometry,g:T.BufferGeometry,wood:T.Material,leaves:T.Material){
  const layer=level===2?L.ghost:L.solid,shade=level===2?L.ghost:L.garden
  super(d,(1<<layer)|(1<<shade))
  const t=this.trunk=new T.InstancedMesh(b,wood,0)
  const c=this.leaf=new T.InstancedMesh(g,leaves,0)
  this.attr=c.instanceMatrix=t.instanceMatrix
  t.frustumCulled=c.frustumCulled=false
  t.visible=c.visible=false
  t.matrixAutoUpdate=c.matrixAutoUpdate=false
  t.layers.set(layer);c.layers.set(shade);c.renderOrder=21
  d.scene.add(t,c)
 }
 protected resize(n:number){
  this.trunk.dispose();this.leaf.dispose()
  const attr=new T.InstancedBufferAttribute(new Float32Array(n*16),16)
  this.attr=this.trunk.instanceMatrix=this.leaf.instanceMatrix=attr.setUsage(T.DynamicDrawUsage)
 }
 protected write(s:PlantCell,index:number){this.attr.array.set(s.data,index*16)}
 protected draw(count:number,update:boolean){
  this.trunk.visible=this.leaf.visible=count>0
  this.trunk.count=this.leaf.count=count
  if(count&&update)changed(this.attr,count)
 }
 override close(){
  super.close()
  this.d.scene.remove(this.trunk,this.leaf)
  this.trunk.dispose();this.leaf.dispose()
 }
}
export class TreeLine extends Rows{
 private clouds:T.Points<T.BufferGeometry,T.Material>
 private positions!:T.BufferAttribute
 private tones!:T.BufferAttribute
 constructor(d:Optics,material:T.Material){
  super(d,1<<L.ghost)
  const c=this.clouds=new T.Points(new T.BufferGeometry(),material)
  c.layers.set(L.ghost);c.renderOrder=43
  c.visible=false;c.frustumCulled=false;c.matrixAutoUpdate=false
  d.scene.add(c)
 }
 protected resize(n:number){
  const g=this.clouds.geometry
  g.dispose()
  this.positions=new T.BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage)
  this.tones=new T.BufferAttribute(new Float32Array(n*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',this.positions);g.setAttribute('shade',this.tones)
 }
 protected write(s:PlantCell,index:number){
  this.positions.array.set(s.data,index*3)
  this.tones.array.set(s.inks!,index*4)
 }
 protected draw(count:number,update:boolean){
  this.clouds.visible=count>0
  this.clouds.geometry.setDrawRange(0,count)
  if(count&&update){changed(this.positions,count);changed(this.tones,count)}
 }
 override close(){
  super.close()
  this.clouds.removeFromParent();this.clouds.geometry.dispose()
 }
}
