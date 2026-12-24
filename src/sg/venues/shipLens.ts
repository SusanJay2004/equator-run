import * as T from 'three'
import {berth} from '../../liner'
import {wrap,turn,sin,clamp} from '../../math'
import {TideView} from '../../tideView'
import {DeckBoard} from '../../deckBoard'
import {RaidBoard} from '../../raidBoard'
import {cruiseAngle,landward,pier,shipward} from '../port'
import type {Performer} from '../performer'
import type {Exposure} from '../follow'
import {L} from '../optics'
import {B} from '../cut'
import {Stage} from './stage'
import type {Sailing} from './sailing'

// The crew, trip beams, sights and captions all use metres in the ship's
// frame. The camera receives a single rigid transform, unchanged by FOV,
// portrait mode or dynamic resolution. Air and sea routes use island axes.
export class ShipLens{
 readonly display
 readonly actorLayer=L.people
 readonly arrowLayer=L.ui
 readonly bow='北 ↖'
 readonly cam={yaw:Math.PI,pitch:.1,walkView:0,lookTime:0}
 readonly people={gripPoint:new T.Vector3(),otherHand:new T.Vector3()}
 readonly deck?:DeckBoard
 readonly board?:RaidBoard
 readonly tide?:TideView
 private world=false
 private pose?:Exposure
 private grab=(e:PointerEvent)=>{if(!this.g.paused)this.board?.pick(e)}
 constructor(private g:Sailing){
  this.display=new Stage(g.a,pier.x,0,pier.z,{...berth,y:0},cruiseAngle)
  if(g.tide){
   this.board=new RaidBoard()
   this.tide=new TideView(this)
   this.display.canvas.addEventListener('pointerdown',this.grab)
  }else this.deck=new DeckBoard()
 }
 get open(){return !!(this.board?.open||this.deck?.open)}
 key(s:string){return this.deck?.key(s)??this.board?.key(s,this.g,this)}
 dispose(){
  const d=this.display
  d.canvas.removeEventListener('pointerdown',this.grab);d.canvas.style.cursor=''
  this.deck?.dispose();this.board?.hide();this.tide?.dispose()
  d.dispose()
 }
 private hold=(body:Performer)=>{
  const g=this.g,r=g.tide!,w=r.fight,b=body.flex
  // Close the hands around the prop after the step and crouch pose.
  // The wrists and master disc follow the actual skinned skeleton.
  const angle=w&&r.phase==='fight'?w.lift:0
  const kick=w&&r.phase==='fight'?w.kick*.239-.571*sin(Math.PI*clamp(w.charge/1.235)):0
  for(const i of [0,1]){
   const k=i?1:-1,j=i?B.armR:B.armL
   const disc=r.phase==='needle'
   b[j].rotation.set(disc?.459:i?1.075+angle+kick:.578,-k*(disc?.303:.186),.046*k,'ZXY')
   b[j+1].rotation.set(disc?1.198:i?.821:1.611+angle,-k*.202,-k*.252)
   b[j+2].rotation.set(-.24,.196*k,-.036*k)
   b[j+3].rotation.z=-k*.983
   const pos=i?this.people.gripPoint:this.people.otherHand
   const finger=b[j+3]
   finger.updateWorldMatrix(true,false)
   pos.set(0,-.01,.022).applyMatrix4(finger.matrixWorld)
   this.display.scene.worldToLocal(pos)
  }
  this.tide!.weapon(g)
 }
 private shot(away:boolean):Exposure{
  const c=this.display.camera
  const a=new T.Euler().setFromQuaternion(c.quaternion,'YXZ')
  const {x,y,z}=c.position,p={x,y,z,yaw:-a.y}
  return {...away?p:landward(p),pitch:a.x,roll:a.z,fov:c.fov}
 }
 private project(){
  const c=this.display.camera,d=this.g.a.r.d.camera
  const a=new T.Euler().setFromQuaternion(d.quaternion,'YXZ')
  const {x,y,z}=d.position,p={x,y,z,yaw:-a.y}
  const q=this.world?p:shipward(p)
  c.position.set(q.x,q.y,q.z);c.rotation.set(a.x,-q.yaw,a.z,'YXZ')
  c.fov=d.fov;c.aspect=d.aspect;c.updateProjectionMatrix();c.updateMatrixWorld()
  this.cam.yaw=q.yaw
 }
 draw(dt:number){
  const g=this.g,{a,tide:r}=g,m=this.cam,f=a.i.follow,s=this.display
  const cut=r?.snapped
  if(cut){r.snapped=false;f.set(a.point.yaw);m.lookTime=0;a.r.d.invalidate()}
  const away=g.trip.offshore
  if(away&&!this.world){
   this.world=true
   s.scene.rotation.set(0,0,0);s.scene.position.set(0,0,0)
   a.i.parked.length=0
  }
  const guided=r?.pilot.active||g.guide?.active
  m.lookTime=Math.max(0,m.lookTime-dt)
  if(!m.lookTime&&guided)f.yaw=turn(f.yaw,a.point.yaw,4.62,dt)
  m.yaw=g.yaw;m.pitch=-f.tilt;m.walkView=f.mode
  s.reflow()
  let hide=false,hold=false
  this.pose=undefined
  if(r){
   this.tide!.update(g,r,dt,false)
   const fight=r.phase==='fight'||r.phase==='down'&&r.failure==='fight'
   if(fight||r.card||r.movie||r.phase==='groove'||r.phase==='tune'||r.gameOver){
    this.pose=this.shot(away)
    hide=fight&&m.walkView===2
    hold=r.phase==='fight'||r.phase==='needle'&&r.age>=2.9
    if(fight){f.yaw=wrap(m.yaw+cruiseAngle);f.tilt=-m.pitch}
   }
  }else this.deck!.before(g,this,true)
  const frozen=g.paused||this.open
  a.r.render(dt,{pose:this.pose,steady:!g.prefs.shake,hide,freeze:frozen,
   routine:r?.step||g.dance,act:hold?this.hold:undefined})
  if(!this.pose)this.project()
  if(!r?.gameOver)this.board?.update(g,this,a.touch)
  else this.board?.hide()
 }
}
