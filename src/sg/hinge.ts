import * as T from 'three'
import {linings} from '../cabTrim'
import {separate} from '../separate'
import {enamel} from './workshop'
import {actorLayers} from './costume'

/** Split already enamelled panels once, preserving plate decals, tint
 * and individual window normals. The pivot sits at the left B-pillar. */
export function hinge(body:T.Mesh,windows:T.Mesh){
 const pivot=new T.Group()
 const paint=separate(body.geometry),glass=separate(windows.geometry)
 const [inside,jamb]=linings()
 body.geometry.dispose();windows.geometry.dispose()
 body.geometry=paint.fixed;windows.geometry=glass.fixed
 const shell=new T.Mesh(paint.moving,body.material),screen=new T.Mesh(glass.moving,windows.material)
 const frame=new T.Mesh(enamel(jamb),body.material),panel=new T.Mesh(enamel(inside),body.material)
 pivot.position.set(-.926,0,-.846)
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
