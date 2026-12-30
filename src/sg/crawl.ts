import * as T from 'three'
import {cos,lerp,mod,sin,smooth,TAU} from '../math'
import type {Action,Performer} from './performer'
import {B} from './cut'

// One revolution contains a stroke on each side. Measure it directly on
// the simulation clock so slowing down never rewinds the recovering arm.
export const swimRate=(speed:number)=>TAU*(.377+.224*smooth(.28,1.69,speed)+.222*smooth(1.69,2.72,speed))

// Directions in the swimmer's rib cage frame. +X is out to the right,
// +Y towards the head and +Z towards the back. Track the two links
// separately, never interpolate a wrapped shoulder angle. In particular
// the elbow leads the hand from the exit through the forward recovery.
const catchPath=[
 // upper arm          forearm             pronation
 [ .135,.935,-.329,    -.08,.975,-.234,     1.38],
 [ .117,.953,-.279,    -.078,.971,-.229,    1.41],
 [ .213,.948,-.207,    -.153,.847,-.492,    1.34],
 [ .539,.757,-.371,    -.351,.329,-.874,    1.183],
 [ .713,.195,-.664,    -.477,-.287,-.841,   .905],
 [ .503,-.524,-.686,   -.557,-.668,-.484,   .648],
 [ .257,-.887,-.387,   -.418,-.893,-.138,   .416],
 [ .288,-.926,.196,    -.224,-.911,-.328,   .278],
 [ .681,-.326,.683,    .203,-.717,-.516,   .218],
 [ .686,.191,.744,     .225,.167,-.821,    .487],
 [ .627,.729,.306,     -.319,.814,-.423,    .857],
 [ .317,.934,-.174,    -.291,.896,-.278,   1.21]
]
const u=new T.Vector3(),v=new T.Vector3(),axis=new T.Vector3()
const roll=new T.Quaternion(),turn=new T.Quaternion(),vertical=new T.Vector3(0,1,0)
const shoulder=[-1,1].map(s=>new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),s*Math.PI*.5))
const at=(i:number)=>catchPath[(i+catchPath.length)%catchPath.length]
function blade(q:T.Quaternion,d:T.Vector3,s:number,angle:number){
 // Swing out past the shoulder instead of flipping around the antipodal
 // reaching direction. Rotate the palm about the actual long axis.
 q.setFromUnitVectors(axis.set(s,0,0),d.normalize()).multiply(shoulder[s>0?1:0])
 q.multiply(roll.setFromAxisAngle(vertical,-s*angle))
}

export class Stroke{
 upper=new T.Quaternion()
 fore=new T.Quaternion()
 effort=0
 beat=0
 phase=0
 lean=0
 roll=0
 breathe=0
 hips=0
 reach=0
 thigh=0
 knee=0
 ankle=0
 out=0
 hand=0
 begin(phase:number,clock:number,speed:number){
  const d=this.effort=smooth(.081,1.173,speed)
  this.beat=clock*4.27
  this.phase=phase
  this.roll=lerp(.061*sin(this.beat),.492*cos(phase-.807),d)
  this.breathe=d*smooth(-.266,.867,-cos(phase-.727))
  this.lean=lerp(-.264+.043*sin(this.beat),-1.268+.014*cos(2*phase-.68),d)
  this.hips=lerp(-.514+.014*sin(2*this.beat),-.136+.009*cos(2*phase-.97)+.009*this.breathe,d)
  return this
 }
 side(i:number){
  const s=2*i-1,d=this.effort,w=this.phase+(1-i)*Math.PI,t=this.beat+s*1.27
  const h=mod(w/TAU,1)*catchPath.length
  const j=Math.floor(h),x=h-j,x2=x*x
  const a=at(j-1),b=at(j),c=at(j+1),e=at(j+2)
  const value=(k:number)=>b[k]+.5*x*(c[k]-a[k]+x*(2*a[k]-5*b[k]+4*c[k]-e[k])+x2*(3*(b[k]-c[k])+e[k]-a[k]))
  // When treading, scull outward with both forearms and alternate the
  // legs underneath the body. Keep the wrist submerged on the in-sweep.
  const wave=sin(this.beat),spread=cos(this.beat)
  u.set(s*(.84+.071*spread),-.424+.067*wave,-.287-.131*wave).normalize()
   .lerp(axis.set(s*value(0),value(1),value(2)),d)
  v.set(s*(.623*spread-.173),.038-.097*wave,-.968+.164*wave).normalize()
   .lerp(axis.set(s*value(3),value(4),value(5)),d)
  blade(this.upper,u,s,lerp(.356,value(6)*.654,d))
  blade(this.fore,v,s,lerp(.613-.281*wave,value(6),d))
  this.fore.premultiply(turn.copy(this.upper).invert())
  this.reach=d*(.021*cos(w-.84)+.011)
  this.hand=lerp(.171*spread,.08+.128*sin(w-.827),d)
  const kick=3*w+1.123
  this.thigh=lerp(.653+.272*sin(t),-.112+.168*sin(kick),d)
  this.knee=lerp(-.976-.32*sin(t-.937),-.213-.165*sin(kick+.957),d)
  this.ankle=lerp(-.439+.161*cos(t),-1.105+.098*sin(kick-1.07),d)
  this.out=lerp(.329+.17*cos(t),.034+.018*cos(kick),d)
  return this
 }
}
const crawl=new Stroke(),euler=new T.Euler(),target=new T.Quaternion()
export function strokes(m:Performer,p:Action){
 const mix=p.swim||0
 if(mix<.001)return
 const speed=Math.abs(p.speed),b=m.flex
 const c=crawl.begin(p.phase,p.clock,speed),d=c.effort
 const pose=(j:number,x:number,y=0,z=0)=>{
  b[j].quaternion.slerp(target.setFromEuler(euler.set(x,y,z,'XYZ')),mix)
 }
 const hip=b[B.pelvis].position
 const depth=.663-.208*smooth(.262,1.927,speed)
 hip.set(hip.x*(1-mix),lerp(hip.y,c.hips+depth/m.scale,mix),hip.z*(1-mix))
 pose(B.pelvis,c.lean,c.roll*.537)
 pose(B.waist,-.043*d,c.roll*.217)
 pose(B.chest,.057*(1-d),c.roll*.246)
 // Let the trunk roll first. Keep the downhill ear in the water, then
 // return the face before the recovering hand re-enters.
 const breathe=c.breathe,turn=-c.roll*.827*(1-breathe)-.995*breathe
 const look=lerp(.232,.164+.169*breathe,d)
 pose(B.neck,look*.592,turn*.389)
 pose(B.crown,look*.408,turn*.611,.057*breathe)
 for(let i=0;i<2;i++){
  const s=2*i-1,arm=B.armL+i*4,leg=B.thighL+i*3
  c.side(i)
  b[arm].position.y+=c.reach*mix
  b[arm].quaternion.slerp(c.upper,mix)
  b[arm+1].quaternion.slerp(c.fore,mix)
  pose(arm+2,c.hand,-s*.146,-s*.061)
  pose(arm+3,.016,0,-s*.066)
  pose(leg,c.thigh,-s*.04,s*c.out)
  pose(leg+1,c.knee)
  pose(leg+2,c.ankle,s*.041)
  // The lower coat streams astern, with a muted response to the kick.
  // On land its free swing would lift half a metre of cloth like a sail.
  pose(B.tailL+i,lerp(-.247,.049+.152*c.thigh,d),s*(.093-.07*d),.017*s)
 }
}
