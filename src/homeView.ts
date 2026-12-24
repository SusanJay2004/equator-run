import * as T from 'three'
import {Batch,color} from './geometry'
import {at,clamp,decay,dist,dist2,heading,lerp,offset,sin,cos,smooth} from './math'
import {building105 as base,high,encounter,inside,where} from './apartment'
import {furnishings,growing,trophies} from './address'
import {paws} from './kitten'
import type {Display} from './render'
import type {Flat} from './flat'
import type {HomeHost} from './flat'
import tilemasters from '../assets/tilemasters.webp'
import {HomeMaterial,A} from './homeMaterial'
import {rooms,fan,collection} from './homeRooms'
import {grow,rooftop} from './homeRoof'
import {cream,teal,ink,gold,brass,peach,half} from './homePieces'
import {Ginger} from './catRig'

export const closeToBlock=(d:Display)=>{
 const v=d.camera.position
 return dist2(v,base)<367**2&&v.y>19
}

function scenic(b:Batch){
 b.box(-2.7,1.666,1.8,16.066,3.338,15.146,teal)
 b.box(-2.7,3.527,1.8,16.91,.286,16.034,0xb94c32,A.roof)
 for(let i=-1;i<=1;i++){
  b.box(-2.7+i*5.013,1.768,9.391,3.604,1.776,.127,0xe8994b,A.light)
  b.box(-2.5+i*6.51,.744,-9.408,5.812,.372,3.279,ink,A.metal)
 }
 b.box(0,-.118,0,58.127,.204,24,0xb2a996,A.roof)
 b.box(-24.966,1.33,-7.65,5.47,2.66,5.53,teal)
 for(let k=-1;k<=1;k++)b.box(-19.722+4.303*k,.616,3.75,1.871,1.237,6.774,0x30784d)
 for(const s of [-1,1])b.box(0,.619,s*11.943,57.97,1.164,.112,teal)
 b.box(21.51,3.468,4.465,5.938,.181,8.366,0xa56542)
 for(const x of [18.857,24.177])for(const z of [.45,8.36])b.box(x,1.684,z,.195,3.39,.193,ink)
}
export class HomeView{
 root=new T.Group()
 private deck=new T.Group()
 private source:HomeMaterial
 private ginger?:Ginger
 private far:T.Mesh
 private cut?:T.Mesh
 private wheel?:T.Mesh
 private shelf?:T.Mesh
 private fruits:(T.Mesh|undefined)[]=[]
 private ripeness=[-1,-1,-1]
 private earned=''
 private choice=-1
 private flash?:T.Mesh
 private fish?:T.Mesh
 private rod?:T.Mesh
 private aim?:T.Mesh
 private zoom=0
 private last?:Flat
 private step=-1
 readonly mat:T.ShaderMaterial
 private mesh(build:(b:Batch)=>void,replace?:T.Mesh){
  if(replace){
   replace.removeFromParent()
   replace.geometry.dispose()
  }
  const b=new Batch();build(b)
  const obj=b.mesh(this.mat,true)
  this.deck.add(obj)
  return obj
 }
 constructor(private d:{camera:T.PerspectiveCamera;scene:T.Object3D;uniforms:Record<string,T.IUniform>}){
  this.root.position.set(base.x,high,base.z)
  d.scene.add(this.root)
  this.source=new HomeMaterial(d,tilemasters)
  this.mat=this.source.mat
  this.root.add(this.deck)
  this.far=this.mesh(scenic)
  this.root.add(this.far)
 }
 private furniture(g:HomeHost){
  if(!this.wheel){
   this.mesh(rooftop)
   this.wheel=this.mesh(fan)
   this.wheel.position.set(-7.53,2.813,5.42)
   this.ginger=new Ginger(this.mat)
   this.deck.add(this.ginger.root)
   this.aim=this.mesh(b=>{
    b.ring([0,.007,0],.204,.027,0xfff087,A.light,24)
    b.cyl(0,.043,0,.094,.047,0xff4529,A.light,16)
   })
   this.fish=this.mesh(b=>{
    b.oval(0,0,0,.309,.125,.16,0xff7934,A.light,12,7)
    b.tri([.191,0,0],[.489,.062,-.195],[.489,.062,.195],0xe74719,A.light)
    b.oval(-.179,.105,0,.043,.027,.038,ink,A.base,7,4)
    b.ring([0,-.171,0],.506,.057,0x73ffe8,A.light,36)
    for(const s of [-1,1])b.oval(.014,.033,.133*s,.071,.052,.079,gold,A.light,7,4)
   })
   this.flash=this.mesh(b=>{
    for(let i=0;i<7;i++)b.oval(.497*sin(i*.898),.213,.497*cos(i*.898),.071,.079,.073,i%2?peach:cream,A.light,5,3)
   })
  }
  const h=g.home,f=h?.design??g.profile.flat.design
  if(this.choice!==f){
   this.choice=f
   const current=furnishings[f]
   this.source.finish(color(current.paint),color(current.trim))
   this.cut=this.mesh(b=>rooms(b,current),this.cut)
  }
  const stamp=trophies(g.profile).map(q=>q.earned?'1':'0').join('')
  if(this.earned!==stamp){this.shelf=this.mesh(b=>collection(b,g.profile),this.shelf);this.earned=stamp}
  this.source.gallery(g.profile)
  this.wheel.rotation.y=g.t*2.14
  g.profile.flat.garden.forEach((v,i)=>{
   const stage=v.time<0?0:1+Math.floor(growing(v,i,g.profile.time)*8)
   if(this.ripeness[i]===stage)return
   if(this.ripeness[i]>0||stage)this.fruits[i]=this.mesh(b=>grow(b,i,stage>0?(stage+1)*.1:0),this.fruits[i])
   this.ripeness[i]=stage
  })
 }

 update(g:HomeHost,dt:number){
  this.root.visible=true
  const h=g.home,uniforms=this.mat.uniforms
  this.deck.visible=!!h||dist2(this.d.camera.position,base)<151**2
  this.far.visible=!this.deck.visible
  if(!this.deck.visible)return
  this.furniture(g)
  const cat=this.ginger!,lure=this.aim!,fish=this.fish!,stars=this.flash!
  cat.root.visible=!!h
  lure.visible=fish.visible=stars.visible=false
  if(!h){uniforms.uFeet.value.y=uniforms.uPaws.value.y=0;return}
  const q=h.cat,a=h.area
  cat.animate(q,h.stroking>0,dt)
  uniforms.uFeet.value.set(a.x,h.seated||h.page==='toy'?0:1,a.z)
  uniforms.uPaws.value.set(q.x,1-q.pounce*.573,q.z)
  const r=h.toy
  if(r){
   const p=r.now
   if(p){
    fish.visible=true
    fish.position.set(p.x,.246+.056*sin(h.elapsed*4.41),p.z)
    fish.rotation.y=.651*sin(h.elapsed*2.829)
   }
   lure.visible=!r.done
   lure.position.set(r.lure.x,.063,r.lure.z)
   stars.visible=r.hold>0
   stars.position.set(q.x,.24+(.51-r.hold)*1.39,q.z)
   stars.rotation.y=h.elapsed*8
   stars.scale.setScalar(Math.max(.03,r.hold*2))
  }
 }
 private shot(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number){
  const cam=this.d.camera
  cam.position.set(base.x+x,high+y,base.z+z)
  cam.lookAt(base.x+tx,high+ty,base.z+tz)
  cam.fov=fov;cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }

 camera(h:Flat,dt:number){
  const a=h.area,t=h.elapsed,c=this.d.camera
  const u=clamp(c.aspect/1.61,.5,1.72)
  const change=this.last!==h||this.step!==h.signal
  if(change){this.step=h.signal;this.last=h}
  const shot=this.shot.bind(this)
  const yaw=h.roomYaw,pitch=h.pitch
  h.showBody=false
  if(h.intro>0){
   const t=smooth(0,2.46,2.319-h.intro)
   shot(33-8.51*t,2.46+t*9.769,41.61-20.732*t,-3.23+t*4.11,.147,2.166+t*1.178,43.7-5.61*t)
   return
  }
  if(h.walking||h.page==='plan'){
   const first=h.view===1&&!h.steering
   const bob=.024*clamp(h.moving/3.1)*sin(h.g.p.step*2)
   const eye=1.627+bob
   const indoor=inside(a)
   const aim=first?eye:1.448+bob*.491
   const radius=first?0:indoor?2.771:3.958
   const target=offset(a,yaw,-radius)
   const height=radius*Math.tan(clamp(pitch,-.283,.471))+.327
   const top=Math.min(2.957,aim+height)
   const blocked=encounter(a,target,.136,aim,top)
   const m=radius*Math.max(0,blocked-.031)
   this.zoom=change?m:Math.min(m,decay(this.zoom,m,5.883,dt))
   const wide=smooth(.31,1.712,this.zoom)
   const distance=first?0:this.zoom*wide
   const cam=offset(a,yaw,-distance)
   const camY=lerp(eye,aim+(top-aim)*distance/Math.max(.001,radius),wide)
   const look=offset(a,yaw,4.87)
   const y=camY-(distance+4.87)*Math.tan(pitch)-.357*wide
   h.showBody=distance>.894
   shot(cam.x,camY,cam.z,look.x,y,look.z,(first?76:65.213+5.831*(1-wide))+(1-u)*9)
   return
  }
  if(h.page==='toy'){
   const distance=Math.max(6.659,12.738/(2*Math.tan(.456)*c.aspect))
   shot(paws.x,distance*.892,paws.z+distance*.452,paws.x,0,paws.z,52.27)
   return
  }
  if(h.page==='scope'){
   const q=offset(at(-7.823,12.16),yaw,31.0)
   shot(-7.823,1.723,12.16,q.x,1.723-31*Math.tan(pitch),q.z,61.58/h.zoom)
   return
  }
  if(h.seated){
   const bench=h.page==='bench'
   h.showBody=true
   if(h.view===1){
    h.showBody=false
    const x=bench?14.7:-5.67,z=bench?11.29:5.57
    const q=offset(at(x,z),yaw,6)
    shot(x,1.381,z,q.x,1.381-Math.tan(pitch)*6,q.z,69.78)
   }else if(bench){
    const w=clamp(yaw-Math.PI,-1.291,1.291)
    const cam=offset(at(14.443,11.062),Math.PI+w,-3.41)
    shot(cam.x,2.023+pitch*2.67,cam.z,14.265,1.34,11.814,56.65)
   }else{
    const k=clamp(yaw+half,-1.56,1.56)
    const cam=offset(at(-5.51,5.59),-half+k,-3.293)
    shot(cam.x,2.056+pitch*2.28,cam.z,-6.73,1.149,5.53,58.19)
   }
   return
  }
  if(h.page==='salon'){
   const s=smooth(0,9,h.previewTime)
   shot(3.986-s*2.49,1.62+s*.852,3.336+s*.516,-5.312,1.397,5.383,68.961)
  }else if(h.page==='desk'){
   shot(-5.019,1.629,3.889,-9.934,1.568,5.359,42.56)
  }else if(h.page==='cabinet'){
   shot(-3.823,1.28,-2.178,-.54,1.13,-1.833,46.1)
  }else if(h.page==='kitchen'){
   shot(3.412,1.781,-2.388,1.883,1.199,-.547,49.5)
  }else if(h.page==='bed'){
   shot(-5.252,1.782,.868,-7.638,1.061,-3.248,53.13)
  }else if(h.page==='wardrobe'){
   h.showBody=true
   shot(-9.438,1.25,-.263,-7.68,.937,-.191,65.462)
  }else if(h.page==='vinyl'){
   shot(-7.786,1.647,3.872,-8.526,1.32,1.916,50.1)
  }else if(h.page==='garden'){
   shot(-18.477,7.901,11.814,-19.829,.641,3.726,63.492)
  }else if(h.page==='cat'){
   const pet=h.cat,near=dist2(a,pet)<1.831**2
   if(near){
    const y=heading(pet,a)
    let side=offset(pet,y,1.26,-.632)
    if(encounter(pet,side,.046,.501,.787)<.951)side=offset(pet,y,1.047,.418)
    const k=encounter(pet,side,.084,.51,.826)
    shot(lerp(pet.x,side.x,k),.764,lerp(pet.z,side.z,k),pet.x,.393,pet.z,48.7)
   }else shot(-3.123,1.259,5.959,-1.161,.578,7.681,61.6)
  }
  if(c.aspect>1.17){
   c.projectionMatrix.elements[8]=.291
   c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  }
  else{
   const stretch=h.page==='cat'?2.474:h.page==='wardrobe'?1.63:1.935
   c.fov=360/Math.PI*Math.atan(Math.tan(c.fov*Math.PI/360)*stretch)
   c.updateProjectionMatrix()
   c.projectionMatrix.elements[9]=-.401
   c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  }
  c.updateMatrixWorld()
 }
}
