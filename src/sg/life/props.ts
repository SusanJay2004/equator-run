import type {Batch} from '../../geometry'
import type {CityScene} from '../cityScene'
import {L} from '../optics'
import type {Walker} from '../parade'
import type {P} from '../../math'

/** Props belonging to the current activity share the city lighting and
 * pedestrian batches. They live and expire independently of streamed tiles. */
export class Props{
 protected people:Walker[]=[]
 protected frame:((clock:number,p:P)=>void)[]=[]
 protected cleanup:(()=>void)[]=[]
 constructor(readonly scene:CityScene){
  scene.landmarks.hosts.add(this.people)
 }
 protected mesh(b:Batch,layer:number=L.solid){
  const mesh=b.mesh(this.scene.f.standard,true)
  mesh.layers.set(layer);this.scene.d.scene.add(mesh)
  this.cleanup.push(()=>{mesh.removeFromParent();mesh.geometry.dispose()})
  return mesh
 }
 update(){
  this.people.length=0
  const {p,clock}=this.scene.sim
  for(const f of this.frame)f(clock,p)
 }
 dispose(){
  this.scene.landmarks.hosts.delete(this.people)
  for(const f of this.cleanup)f()
  this.cleanup.length=this.frame.length=this.people.length=0
 }
}
