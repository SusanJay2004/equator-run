import type {Display} from './render'
import type {Game} from './game'
import type {ChaseCam} from './actors'
import {SeaMesh} from './seaMesh'
import {WakeShot} from './wakeShot'

export class WakeView{
 private shot:WakeShot
 sea:SeaMesh
 constructor(public d:Display){
  this.sea=new SeaMesh(d)
  this.shot=new WakeShot(d)
 }
 get spray(){return this.shot.spray}
 get root(){return this.shot.root}
 get course(){return this.shot.course}
 get pilots(){return this.shot.pilots}
 update(g:Game|undefined,cam:ChaseCam,dt:number,photo:boolean,snap:boolean){
  this.sea.update(g?.wake)
  const yaw=this.shot.update(g?.wake,dt,!!g?.prefs.shake,photo,snap)
  if(yaw!==undefined)cam.yaw=yaw
 }
}
