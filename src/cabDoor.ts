import * as T from 'three'
import {Batch,S} from './geometry'
import {carBody} from './otherCar'
import {separate} from './separate'
import {panel} from './steel'

function linings(){
 const interior=new Batch(),jamb=new Batch()
 const dark=0x1b2836,trim=0x4a6171
 panel(interior,[-.852,.648,-.366],.092,.628,.865,.029,dark,S.rubber)
 panel(interior,[-.796,.669,-.353],.073,.399,.753,.028,trim,S.cloth)
 interior.box(-.779,.687,-.219,.115,.054,.522,0x1b232b,S.rubber)
 interior.box(-.72,.706,-.194,.014,.017,.372,0xf4b35e,S.lamp)
 interior.box(-.761,.815,-.37,.028,.027,.172,0xc1d7db,S.chrome)
 interior.box(-.825,.975,-.381,.146,.03,.923,0x10181e,S.rubber)
 for(const z of [-.824,.069])interior.box(-.911,.652,z,.164,.645,.033,0x354457,S.rubber)
 interior.box(-.902,.314,-.379,.114,.043,.909,dark,S.rubber)
 interior.box(-.834,.436,-.247,.054,.052,.381,0x131c2d,S.rubber)
 interior.beam([-.853,1.002,.083],[-.783,1.391,.083],.039,0x203237)
 interior.beam([-.802,1.388,-.397],[-.783,1.391,.083],.028,0x203237)
 interior.beam([-.89,1.003,-.832],[-.802,1.388,-.397],.022,0x1e2d3a)
 jamb.box(-.789,.287,-.365,.326,.062,1.037,dark,S.rubber)
 jamb.box(-.884,.317,-.382,.064,.026,.76,0xbdced5,S.chrome)
 jamb.box(0,.261,-.21,1.658,.044,1.341,0x152135,S.rubber)
 for(const z of [-.862,.111])jamb.box(-.852,.625,z,.197,.688,.071,dark,S.rubber)
 return [interior.geometry(),jamb.geometry()]
}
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
