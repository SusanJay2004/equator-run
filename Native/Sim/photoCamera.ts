import {Vector3} from 'three'
import {clamp,offset} from '../../src/math'
import {B} from '../../src/sg/cut'
import type {Driver} from './driver'
import type {Frame} from './desk'
import {hulls} from './framing'
import {JOINTS} from './actor'

// The bridge carries a north, east, up camera in cm, angles in radians and
// a vertical angle of view in degrees. UE takes its focal plane in cm.
type Aim=[number,number,number]
const stops=[0,1.8,2.8,4,8]
export function projectedDepth(lens:ArrayLike<number>,point:Aim){
 const x=point[0]-lens[0],y=point[1]-lens[1],z=point[2]-lens[2]
 const horizontal=x*Math.cos(lens[3])+y*Math.sin(lens[3])
 const depth=(horizontal*Math.cos(lens[4])+z*Math.sin(lens[4]))*.01
 return depth>.115&&Number.isFinite(depth)?Math.min(depth,500):undefined
}

export function layoutPhoto(eye:Aim,az:number,pose:number,ratio:number,body?:number){
 const kind=pose-1
 let turn=[.287,-.351,1.135][kind],range=[92,132,356][kind]
 let lift=[2.9,.3,-62][kind],drop=[4.15,12.4,73][kind],fov=[26,31,37.6][kind]
 if(body!==undefined){
  const hull=hulls[body]
  const size=hull?Math.max(hull[3]-hull[0],(hull[5]-hull[2])*1.52):body===-3?1360:body===-2?1120:541
  const extent=Math.max(289,size)
  turn=[.668,-1.255,Math.PI+.631][kind]
  range=extent*[1.23,1.6,1.21][kind]*Math.max(1,1.633/ratio)
  lift=extent*[.064,.179,.246][kind]
  drop=0
  fov=[34,33.7,36][kind]
 }
 // Shift an environmental portrait horizontally without tilting the
 // verticals. Preserve room for the subject on narrow displays.
 const side=pose===2?clamp(ratio-.875,0,1)*.456:0
 const shift=Math.atan(Math.min(.277,side*ratio*Math.tan(fov*Math.PI/360)))
 const yaw=az+turn
 return [eye[0]+range*Math.cos(yaw),eye[1]+range*Math.sin(yaw),eye[2]+lift,
    yaw+Math.PI-shift,-Math.atan2(lift+drop,range*Math.cos(shift)),0,fov]
}

function subject(g:Driver,a:Frame){
 if(!a.foot){
  const v=a.view,id=a.motor?.bp.id??0
  const h=hulls[id]?.[5]??203
  const eye:Aim=[-100*v.z,100*v.x,100*v.y+(id===9?96:h*.491)]
  return {eye,az:v.yaw,body:id}
 }
 // Bind-space centre of the corneas. Walk through the live head hierarchy
 // to keep the focus distance valid while crouching or on an uneven road.
 const actor=g.resolve().actor
 const p=actor.group.worldToLocal(actor.flex[B.crown].localToWorld(new Vector3(0,.1129,-.089)))
 const at=a.place,az=2*Math.atan2(at[5],at[6]),c=Math.cos(az),s=Math.sin(az)
 const scale=100*at[7]
 const eye:Aim=[at[0]-scale*(c*p.z+s*p.x),at[1]+scale*(c*p.x-s*p.z),at[2]+scale*p.y]
 return {eye,az,body:undefined}
}
export class PhotoCamera{
 private home=new Float64Array(7)
 readonly lens=new Float64Array(7)
 private portrait=false
 private preset=0
 private aperture=0
 optics?:{focusM:number,fStop:number}
 enter(lens:ArrayLike<number>){
  this.home.set(lens)
  if(!this.home[6])this.home[6]=56
  this.reset()
 }
 reset(){this.portrait=false;this.lens.set(this.home);this.preset=this.aperture=0;this.optics=undefined}
 key(k:string,canCompose:boolean){
  if(k==='Left')this.lens[5]-=.025
  if(k==='Right')this.lens[5]+=.025
  if(k==='R'){this.reset();return true}
  if(!canCompose)return false
  if(k==='F')this.aperture=(this.aperture+1)%stops.length
  if(k==='1'||k==='2'||k==='3'){
   this.preset=Number(k)
   this.aperture=this.preset
   return true
  }
  return false
 }
 move(held:number,dx:number,dy:number,dt:number,scroll:number,indoor:boolean){
  if(this.preset)return
  const t=(flag:number)=>Number(!!(held&flag))
  const l=this.lens,home=this.home,r=indoor?720:7750
  l[3]+=dx
  l[4]=clamp(l[4]+dy,-1.514,1.514)
  const rate=dt*100*(t(16)?13:t(64)?.69:3.95)
  const d=offset({x:l[1],z:-l[0]},l[3],rate*(t(1)-t(2)),rate*(t(8)-t(4)))
  l[0]=clamp(-d.z,home[0]-r,home[0]+r)
  l[1]=clamp(d.x,home[1]-r,home[1]+r)
  l[2]=clamp(l[2]+rate*(t(512)-t(256)),home[2]-r*.4,home[2]+r)
  l[6]=clamp(l[6]*Math.exp(scroll*.00062),14,96)
 }
 apply(g:Driver,a:Frame){
  this.optics=undefined
  if(!g.tour&&(this.preset||this.aperture)){
   const {eye,az,body}=subject(g,a)
   if(this.preset){
    this.portrait=body===undefined
    this.lens.set(layoutPhoto(eye,az,this.preset,g.camera.aspect,body))
    this.preset=0
   }
   const d=projectedDepth(this.lens,eye)
   if(d&&this.aperture)this.optics={focusM:d,fStop:stops[this.aperture]}
  }
  // A paused blink would lock both lids shut indefinitely. Only pose the
  // outgoing frame, leaving the simulation and the free camera untouched.
  if(this.portrait&&a.foot&&!g.tour)a.rig[JOINTS*7]=0
  a.lens.set(this.lens)
  if(!g.tour)a.hide=false
  a.cockpit=false
 }
}
