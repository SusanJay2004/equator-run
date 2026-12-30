import * as T from 'three'
import {Batch} from '../geometry'
import {separate,type Mount} from '../separate'
import {K} from './lacquer'
import {actorLayers} from './costume'

// Singapore taxis load passengers at the left kerb. Carry the complete
// front leaf, including the service livery and the outside mirror.
const outline=[
 (x:number)=>-.519-x,
 (_:number,y:number)=>y-.193,
 (_:number,y:number)=>1.288-y,
 (_:number,y:number,z:number)=>z+.92+.059*y,
 (_:number,y:number,z:number)=>-.004-z-.107*y,
 (_:number,y:number,z:number)=>z+.974-1.476*(y-.921)
]
export function hinge(body:T.Mesh,windows:T.Mesh,panel:T.Mesh,mounts:readonly Mount[]){
 const pivot=new T.Group()
 const paint=separate(body.geometry,outline,mounts),glass=separate(windows.geometry,outline,mounts)
 const b=new Batch()
 b.box(-.798,.196,-.48,.251,.039,.973,0x191d26,K.black)
 b.box(-.841,.219,-.48,.088,.009,.683,0x848996,K.alloy)
 for(const z of [-.955,-.09])b.box(-.791,.533,z,.111,.639,.052,0x171820,K.leather)
 body.geometry.dispose();windows.geometry.dispose()
 body.geometry=paint.fixed;windows.geometry=glass.fixed
 const shell=new T.Mesh(paint.moving,body.material),screen=new T.Mesh(glass.moving,windows.material)
 const frame=new T.Mesh(b.geometry(true),body.material)
 pivot.position.set(-.893,0,-.947)
 shell.position.copy(pivot.position).negate()
 screen.renderOrder=windows.renderOrder
 shell.add(screen,panel)
 pivot.add(shell);body.add(frame,pivot)
 actorLayers(body)
 return (n:number)=>{
  screen.visible=windows.visible
  frame.visible=n>.004
  pivot.rotation.y=-1.19*n
 }
}
