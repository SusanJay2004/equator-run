import * as T from 'three'
import {Batch,type V} from '../../geometry'
import {sin,lerp,smooth} from '../../math'
import {wingColors} from '../../wingCloth'
import type {Wings} from '../../glide'
import {B} from '../cut'
import {F} from '../fabric'
import {Performer} from '../performer'
import {L} from '../optics'
import type {Stage} from './stage'
import {rig,reins} from './sailShot'

const width=10,length=12,rest:V=[0,0,0]
// Narrow fabric ribs sewn between the wrists, hips and shins. Each panel
// is recomputed from the live skeleton, with its profile lifted by air
// pressure. Let the web fold as the pilot reaches for the risers.
class Membrane{
 readonly skin:T.Mesh
 private knots=Array.from({length:19},()=>new T.Vector3())
 private inv=new T.Matrix4()
 private a=new T.Vector3()
 private b=new T.Vector3()
 private c=new T.Vector3()
 private tmp=new T.Vector3()
 private grid=Array.from({length:width+1},()=>Array.from({length:length+1},()=>new T.Vector3()))
 constructor(s:Stage,index:number){
  const b=new Batch()
  for(let k=0;k<3;k++)for(let j=0;j<width;j++)for(let i=0;i<length;i++){
   const band=k<2?i:Math.min(j,width-1-j)+5
   const ink=band===4||band>=10?0x172032:band<4||band===9?wingColors[index]:band===7?0xf3fff9:0x1a2c43
   b.quad(rest,rest,rest,rest,ink,band===7?F.strip:F.woven,[0,0,1,1],[0,0,1])
  }
  this.skin=s.model(b)
  this.skin.frustumCulled=false
 }
 update(actor:Performer,time:number,spread:number){
  this.skin.visible=spread>.095
  if(!this.skin.visible)return
  const {inv,knots:a,grid}=this
  actor.group.updateWorldMatrix(true,true)
  inv.copy(actor.group.matrixWorld).invert()
  for(let i=0;i<a.length;i++)a[i].setFromMatrixPosition(actor.flex[i].matrixWorld).applyMatrix4(inv)
  const g=this.skin.geometry
  const pos=g.getAttribute('position'),norm=g.getAttribute('normal')
  let u=0
  for(let k=0;k<3;k++){
   const arm=B.armL+4*k,leg=B.thighL+3*k
   for(let j=0;j<=width;j++){
    const t=j/width,trough=.036*sin(t*Math.PI)
    const curve=(v:T.Vector3,n:number,r=t)=>r<.5?
     v.lerpVectors(a[n],a[n+1],r*2):v.lerpVectors(a[n+1],a[n+2],r*2-1)
    if(k===2){
     curve(this.a,B.thighL)
     curve(this.b,B.thighR)
    }else{
     curve(this.a,arm)
     if(t<.34)this.b.lerpVectors(a[B.chest],a[leg],t/.34)
     else curve(this.b,leg,.852*(t-.34)/.66)
    }
    for(let i=0;i<=length;i++){
     const r=i/length,p=grid[j][i].lerpVectors(this.a,this.b,r)
     p.z+=spread*sin(r*Math.PI)*(.019+trough+.0056*sin(j*2.6+time*17.1)+.013*sin(i*2.59))
    }
   }
   for(let j=0;j<width;j++)for(let i=0;i<length;i++){
    const p=grid[j][i],q=grid[j+1][i],r=grid[j+1][i+1],s=grid[j][i+1]
    const n=this.c.subVectors(q,p).cross(this.tmp.subVectors(s,p)).normalize()
    if(n.z<0)n.negate()
    for(const k of [p,q,r,s]){
     pos.setXYZ(u,k.x,k.y,k.z)
     norm.setXYZ(u++,n.x,n.y,n.z)
    }
   }
  }
  pos.needsUpdate=true
 }
}

export class WingSuit{
 readonly actor:Performer
 readonly swing=new T.Group()
 readonly frame=new T.Group()
 private skin:Membrane
 private grips:T.Mesh[]=[]
 constructor(readonly s:Stage,id:number){
  const c=s.a.r.v.cast
  const actor=this.actor=new Performer(s.a.i.active,c.f,c.words,c.data)
  actor.wear(s.a.i.profile.kit??0,c.words,c.data)
  const pack=s.model(rig(id),true)
  this.skin=new Membrane(s,id)
  actor.group.add(pack,this.skin.skin)
  this.swing.add(actor.group)
  this.frame.add(this.swing)
  s.scene.add(this.frame)
  for(const k of [-1,1]){
   const b=new Batch()
   b.tube([-.083,0,0],[.083,0,0],.02,0x112033,F.rubber)
   b.beam([-.083,0,0],[.031*k,.162,.018],.019,wingColors[id],F.woven)
   b.beam([.083,0,0],[.031*k,.162,.018],.019,wingColors[id],F.woven)
   const m=s.model(b,true)
   this.frame.add(m)
   this.grips.push(m)
  }
  this.frame.traverse(m=>{if(m instanceof T.Mesh&&m.layers.mask===1)m.layers.set(L.people)})
 }
 pose(g:Wings,settle:number){
  const {actor}=this,t=g.time,k=g.bank
  const pressure=smooth(.015,.4,t)*(1-smooth(.01,.88,g.inflate))
  const open=smooth(.032,.938,g.inflate)
  const air=open*(1-settle)
  const pitch=pressure*(-Math.PI/2+g.pitch*.963)
  this.swing.rotation.set(pitch-.127*air,0,(.512*pressure+.12*air)*k,'ZXY')
  this.swing.position.y=.958*actor.scale
  actor.group.position.y=-.958*actor.scale
  actor.pose({clock:t,phase:t*2,speed:0,seated:air,look:-.237*k,pitch:.418*pressure})
  const b=actor.flex
  b[B.pelvis].rotation.x=lerp(b[B.pelvis].rotation.x,.183,pressure)
  b[B.chest].rotation.x=lerp(b[B.chest].rotation.x,-.073,pressure)
  b[B.neck].rotation.x+=pressure*.43
  for(let j=0;j<2;j++){
   const side=j?1:-1,arm=B.armL+j*4,leg=B.thighL+j*3,grip=this.grips[j]
   const mix=(v:number,w:number)=>lerp(v,w,pressure)
   const a=b[arm].rotation,x=b[arm+1].rotation
   a.set(mix(a.x,-.137+k*side*.054),mix(a.y,side*.122),mix(a.z,side*1.203),'ZXY')
   x.set(mix(x.x,.112),mix(x.y,.011*side),mix(x.z,-.057*side))
   const h=b[leg].rotation,y=b[leg+1].rotation,z=b[leg+2].rotation
   h.x=mix(lerp(h.x,.721+side*(.171+.077*sin(t*3)),air),-.136)
   h.z=mix(h.z,side*.265)
   y.x=mix(lerp(y.x,-.493-.047*side,air),-.087)
   z.x=mix(lerp(z.x,-.189,air),-.863)
   grip.position.set(.315*side,1.591-.318*air*Math.max(0,k*side+g.flap),-.256)
   grip.visible=open>.67&&settle<.68
  }
  if(this.grips[0].visible)reins(actor,this.grips)
  this.skin.update(actor,t,pressure)
 }
 dispose(){
  this.actor.group.remove(this.skin.skin)
  this.s.scene.add(this.skin.skin)
  for(const m of this.actor.group.children.slice())if(m instanceof T.Mesh&&m!==this.actor.body)this.s.scene.add(m)
  this.actor.group.removeFromParent()
  this.actor.dispose()
 }
}
