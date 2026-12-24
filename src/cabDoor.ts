import * as T from 'three'
import {linings} from './cabTrim'
import {carBody} from './otherCar'
import {separate} from './separate'
let taxiParts:ReturnType<typeof splitTaxi>|undefined
function splitTaxi(){
 const taxi=carBody(5),[panel,frame]=linings()
 return {taxi,paint:separate(taxi.shell),glass:separate(taxi.glass),panel,frame}
}
export class CabDoor{
 private hinge=new T.Group()
 private skin:T.Mesh
 private jamb:T.Mesh
 private parts
 private open=false
 constructor(private body:T.Mesh,private window:T.Mesh,trim:T.Material){
  const a=this.parts=taxiParts??=splitTaxi()
  this.hinge.position.set(-.926,0,-.846)
  const moving=this.skin=new T.Mesh(a.paint.moving,body.material),glass=new T.Mesh(a.glass.moving,window.material)
  glass.renderOrder=window.renderOrder
  moving.position.copy(this.hinge.position).negate()
  const lining=new T.Mesh(a.panel,trim)
  lining.position.copy(moving.position)
  moving.add(glass)
  this.hinge.add(moving,lining)
  this.jamb=new T.Mesh(a.frame,trim)
  body.add(this.hinge,this.jamb)
  this.jamb.visible=this.skin.visible=false
 }
 move(k:number){
  const show=k>.009
  if(show!==this.open){
   this.open=this.skin.visible=this.jamb.visible=show
   const a=this.parts
   this.body.geometry=show?a.paint.fixed:a.taxi.shell
   this.window.geometry=show?a.glass.fixed:a.taxi.glass
  }
  this.hinge.rotation.y=-1.19*k
 }
}
