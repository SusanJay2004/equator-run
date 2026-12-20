import * as T from 'three'
import {Batch,S} from './geometry'
import {markUV} from './marks'
import {Display,FX,SMALL,PLAYER} from './render'
import {panel,screen,wheel,vent} from './cockpit'
import {fares} from './fares'
import {abs,dist2,fmtTime,lerp,meters,offset,sin,smooth} from './math'
import type {Game} from './game'

const amber=0xffb72f,ink=0x172938
function ranks(){
 const b=new Batch()
 for(const a of fares){
  const p=a.pick
  b.place(p.x,0,p.z,p.yaw,()=>{
   const x=-3.024,z=-2.789
   for(const s of [-1,1]){
    b.tile(s*1.38,.04,0,.096,8.41,0xeeba4d,S.mark)
    for(let i=0;i<5;i++)b.tile(i*.55-1.101,.04,s*4.2,.408,.114,0xeeb849,S.mark)
   }
   b.tile(.09,.043,-3.13,2.14,.619,0xffffff,S.print,0,markUV(59))
   b.tube([x,.17,z],[x,3.22,z],.064,ink,S.chrome)
   b.tube([x,.18,z],[x,.63,z],.134,ink,S.matte,8,.091)
   b.box(x,2.938,z,1.55,.59,.16,ink)
   for(const s of [-1,1]){
    b.panel(x,2.94,z+.085*s,1.494,.439,s>0?Math.PI:0,0xffeea7,S.print,markUV(59))
    b.box(x,2.929+s*.249,z,1.51,.026,.173,amber,S.lamp)
    b.box(x+.728*s,2.65,z,.057,.067,.109,0xffd892,S.lamp)
   }
   b.box(x,2.27,z,.445,.702,.131,0x0d3137)
   b.panel(x,2.316,z+.07,.405,.513,Math.PI,0xffecbe,S.lit)
   b.box(x,2.179,z+.076,.296,.118,.015,0x0a4348)
   b.box(x,2.027,z+.076,.345,.042,.015,0x84e3d6,S.led)
   for(let i=0;i<3;i++)b.tube([x,.741+i*.363,z],[x,.91+i*.363,z],.071,amber,S.mark)
  })
 }
 return b
}
function parking(){
 const b=new Batch()
 for(const s of [-1,1]){
  b.tile(s*1.55,.062,0,.085,9.45,amber,S.guide)
  for(const f of [-1,1]){
   b.tile(s*1.08,.065,4.78*f,1.02,.154,amber,S.guide)
   b.tile(1.542*s,.065,4.25*f,.167,1.001,amber,S.guide)
  }
  for(let i=0;i<3;i++)b.tile(.326*s,.067,i*.69-.632,.81,.178,amber,S.guide,-s*.53)
 }
 return b
}
export class CabView{
 private place:T.Mesh
 private ranks:T.Mesh
 private console?:TaxiConsole
 constructor(private d:Display){
  this.ranks=ranks().mesh(d.mat,true)
  this.ranks.layers.set(SMALL)
  this.place=parking().mesh(d.mat,true)
  this.place.layers.set(FX)
  d.scene.add(this.ranks,this.place)
 }
 draw(g:Game|undefined,photo:boolean){
  this.d.cabLive=false
  const a=g?.cab,c=this.d.camera
  this.ranks.visible=fares.some(q=>dist2(c.position,q.pick)<145**2)
  this.place.visible=!!a&&!a.locked&&!photo
  if(!a||!g||photo)return false
  const p=g.p
  if(this.place.visible){
   this.place.position.set(a.target.x,0,a.target.z)
   this.place.rotation.y=-a.target.yaw
  }
  if(!a.locked||a.phase==='parking'){
   if(!a.wideView)return false
   this.d.cabLive=true
   const eye=offset(p,p.yaw,-.179,0),aim=offset(p,p.yaw,10.2)
   c.position.set(eye.x,p.y+1.239+.003*sin(g.t*3),eye.z)
   c.lookAt(aim.x,p.y+.637,aim.z)
   c.fov=c.aspect<.98?83:68
   c.rotateZ(.42*p.roll)
   c.updateProjectionMatrix();c.updateMatrixWorld()
   return true
  }
  const talk=a.choosing||a.phase==='errand'
  const alight=a.phase==='leave'||a.phase==='bye'
  const z=alight?a.phase==='bye'?0:3.87-a.t:a.t
  const pan=smooth(0,3.95,z),narrow=c.aspect<.98
  if(talk){
   const q=offset(p,p.yaw,.414,.222),at=offset(p,p.yaw,.057,-.44)
   c.position.set(q.x,1.242+sin(g.t*1.62)*.0032,q.z)
   c.lookAt(at.x,narrow?1.031:1.147,at.z)
   c.fov=narrow?74:52
  }else{
   const h=pan
   const eye=offset(p,p.yaw,lerp(-3.56,-2.321,h),lerp(-4.758,-3.024,h))
   const at=offset(p,p.yaw,-.31,lerp(-2.45,-.786,h))
   c.position.set(eye.x,lerp(1.502,1.089,h),eye.z)
   c.lookAt(at.x,alight?.717:.948,at.z)
   c.fov=narrow?72:lerp(48,41,h)
  }
  c.updateProjectionMatrix();c.updateMatrixWorld()
  return true
 }
 cabin(g:Game|undefined,body:T.Mesh,photo:boolean){
  if(!g?.cab||!this.d.cabLive||photo){
   if(this.console)this.console.group.visible=false
   return
  }
  ;(this.console??=new TaxiConsole(this.d)).show(g,body)
 }
}

class TaxiConsole{
 group=new T.Group()
 private screen=screen(544,282)
 private last=-1
 private ring:T.Mesh
 constructor(d:Display){
  const b=new Batch()
  for(const s of [-1,1]){
   vent(b,.221*s,1.02,-.613)
   b.box(.332*s,.942,-.617,.322,.009,.009,0x50e3c2,S.lamp)
   b.box(.369*s,1.054,-.645,.383,.011,.017,0xa5bdc4,S.chrome)
   b.box(.196*s,1.124,-.921,.34,.014,.043,0x111821)
   for(let k=0;k<5;k++)b.box(s*(.032+k*.021),.963,-.591,.016,.018,.015,k===2?0xff7634:0x405465,S.led)
  }
  this.ring=wheel().mesh(d.mat)
  this.ring.position.set(.391,1.114,-.226);this.ring.rotation.x=-.162
  this.group.add(panel(d.rearView.texture,0,1.4,-.53,.206,.061,true),
   panel(this.screen.tex,0,1.052,-.592,.268,.141),this.ring,b.mesh(d.mat))
  this.group.traverse(o=>o.layers.set(PLAYER))
 }
 show(g:Game,body:T.Mesh){
  this.group.visible=true
  if(this.group.parent!==body)body.add(this.group)
  this.ring.rotation.z=-g.p.steering*.592
  if(abs(this.last-g.t)<.093)return
  this.last=g.t
  const c=this.screen.ctx,f=g.cab!
  c.fillStyle='#051720';c.fillRect(0,0,544,282)
  c.fillStyle='#32c5b7';c.fillRect(0,0,544,6)
  c.fillStyle='#ffa331';c.font='italic 800 32px Drive';c.fillText('NIGHT TAXI',25,51)
  c.font='600 30px Space';c.fillStyle='#93bfcd';c.fillText(fmtTime(f.seconds),384,50)
  c.fillStyle='#ffbd58';c.font='800 98px "Barlow Condensed"';c.fillText(f.picking?'HIRED':'S$ '+f.baseFare,21,161,254)
  c.font='600 64px Space';c.fillStyle='#40c6c1';c.fillText(String(g.p.kmh).padStart(3,'0'),310,153)
  c.font='600 27px Space';c.fillStyle='#7fa6be';c.fillText('km/h',450,153)
  c.fillStyle='#0b343d';c.fillRect(0,190,544,94)
  c.font='700 36px "Microsoft YaHei",sans-serif';c.fillStyle='#d1ead9'
  const turn=abs(g.turn)>2.3?'↶':g.turnDistance>0&&g.turnDistance<132?g.turn>0?'↱':'↰':'↑'
  c.fillText(turn+'   '+f.target.name.split(' · ').at(-1),20,247,285)
  c.font='600 38px Space';c.textAlign='right';c.fillStyle='#52dec7'
  c.fillText(meters(g.remaining),512,249,167);c.textAlign='left'
  this.screen.tex.needsUpdate=true
 }
}
