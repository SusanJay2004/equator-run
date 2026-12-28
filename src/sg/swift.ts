import * as T from 'three'
import {Batch,type V} from '../geometry'
import {B} from './cut'
import {gauntlet} from './gauntlet'
import {actorLayers} from './costume'
import type {Optics} from './optics'
import {type Performer} from './performer'
import {K,Lacquer} from './lacquer'
import {pistolBias} from './gesture'
import {blade,brass,copper,dark,graphite,light,loft,sides,silver,slate,teal,titanium,tube} from './kiteForm'

type Shape=[number,number][]
const inset=0x152437,ivory=0xe2e4de
function plate(b:Batch,side:number,width:number,depth:number,points:Shape,c:number,m:number){
 const edge:V[]=points.map(([z,y])=>[side*width*.001,y*.001,z*.001])
 blade(b,edge,[side*depth*.001,0,0],c,m,K.black,.066)
}
export function mount(){
 const b=new Batch()
 for(const k of sides){
  plate(b,k,19,19,[[-25,47],[-21,28],[-11,-61],[-6,-69],[25,-67],[18,-8],[12,34],[30,46]],graphite,K.carbon)
  plate(b,k,20,2.9,[[-16,23],[-8,-58],[17,-58],[14,-11],[8,19]],inset,K.rubber)
  for(let i=0;i<10;i++){
   const z=-13+i*.881,y=11-i*7
   plate(b,k,20.77,1.6,[[z,y],[z,y-2],[z+20,y-6],[z+20,y-3]],slate,K.rubber)
  }
  plate(b,k,21,20.9,[[-190,51],[-185,26],[-171,23],[-96,24],[-75,31],[-22,28],[24,39],[34,47],[29,62],[-171,61]],slate,K.alloy)
  plate(b,k,22,4,[[-174,44],[-171,33],[-103,32],[-94,43]],inset,K.mesh)
  for(let j=0;j<5;j++){
   const z=-165+11*j
   plate(b,k,23,2,[[z,42],[z+4,34],[z+8,34],[z+4,42]],titanium,K.alloy)
  }
  plate(b,k,21,21,[[-76,33],[-66,33],[-62,1],[-46,-5],[-6,-8],[-8,-16],[-49,-14],[-69,-3]],graphite,K.gloss)
  plate(b,k,22,2,[[-69,1],[-60,-6],[-31,-10],[-48,-11]],teal,K.display)
  plate(b,k,23,23,[[-15,-59],[24,-58],[29,-65],[26,-72],[-11,-72]],slate,K.black)
  plate(b,k,23.7,2,[[-12,-63],[26,-63],[26,-66],[-11,-67]],teal,K.display)
  plate(b,k,22,2,[[-64,33],[-58,23],[-11,23],[7,38],[-51,38]],graphite,K.alloy)
  for(const z of [-89,-13,7]){
   b.tube([k*.021,.044,z*.001],[k*.023,.044,z*.001],.0036,dark,K.liner,9)
   b.tube([k*.023,.044,z*.001],[k*.0237,.044,z*.001],.0021,silver,K.alloy,6)
  }
 }
 tube(b,[[0,.036,-.041],[0,.021,-.037],[0,.007,-.045]],.004,brass,K.alloy,4,7)
 b.box(0,.026,-.136,.032,.026,.084,graphite,K.gloss)
 b.box(0,.028,-.18,.019,.009,.005,teal,K.display)
 return b
}
export function shroud(){
 const b=new Batch()
 loft(b,[[-.207,.073,.001,.003,.003],[-.204,.073,.018,.018,.018],[-.184,.074,.023,.021,.022],
  [-.102,.075,.023,.022,.022],[.007,.075,.023,.022,.022],[.027,.075,.022,.021,.022],
  [.033,.076,.017,.015,.016],[.034,.076,.001,.002,.001]],inset,K.carbon,.38,24)
 b.tube([0,.074,-.192],[0,.074,-.21],.017,slate,K.alloy,24)
 b.tube([0,.074,-.21],[0,.074,-.212],.013,copper,K.alloy,24)
 b.tube([0,.074,-.212],[0,.074,-.213],.009,dark,K.liner,24)
 b.tube([0,.074,-.213],[0,.074,-.214],.006,teal,K.display,24)
 b.box(0,.078,.032,.028,.029,.007,graphite,K.gloss)
 for(let j=0;j<4;j++)b.box(0,.069+j*.005,.036,.018,.0029,.002,j===0?teal:ivory,K.display)
 for(const k of sides){
  plate(b,k,24,7,[[-197,78],[-188,94],[-146,97],[-94,97],[-74,79],[-82,58],[-175,58],[-193,66]],ivory,K.ceramic)
  plate(b,k,24.6,2,[[-182,85],[-164,91],[-92,91],[-87,86],[-102,74],[-175,74]],graphite,K.black)
  for(let j=0;j<5;j++){
   const z=-173+j*13
   plate(b,k,25.3,2,[[z,86],[z+5,86],[z+11,78],[z+3,78]],j<4?teal:light,K.display)
  }
  plate(b,k,25,6,[[-93,97],[16,96],[24,89],[21,59],[-73,58],[-63,77]],titanium,K.alloy)
  plate(b,k,26,3,[[-54,90],[12,89],[17,79],[-4,68],[-61,68]],dark,K.gloss)
  for(let j=0;j<6;j++){
   const z=-51+j*9
   plate(b,k,27,2,[[z+6,88],[z+11,88],[z+4,69],[z,69]],slate,K.black)
  }
  plate(b,k,27,2,[[-82,60],[-27,62],[-34,67],[-83,64]],copper,K.alloy)
  b.box(k*.013,.101,.007,.009,.012,.037,graphite,K.black)
  b.box(k*.013,.102,.026,.005,.006,.002,teal,K.display)
  b.box(k*.013,.095,-.125,.007,.007,.132,slate,K.alloy)
 }
 b.box(0,.099,-.169,.006,.011,.019,dark,K.black)
 b.box(0,.101,-.159,.005,.007,.002,light,K.display)
 b.box(0,.097,-.067,.017,.004,.081,slate,K.alloy)
 b.box(0,.099,-.062,.003,.003,.05,teal,K.display)
 return b
}

export class Swift{
 readonly group=new T.Group()
 private lacquer:Lacquer
 private frame:T.Mesh
 private slide:T.Mesh
 private end=new T.Vector3()
 private sets=new Map<number,T.Mesh[]>()
 private actor?:Performer
 gloves:T.Mesh[]=[]
 constructor(d:Optics){
  this.lacquer=new Lacquer(d);this.lacquer.paint(ivory)
  this.frame=mount().mesh(this.lacquer.enamel,true)
  this.slide=shroud().mesh(this.lacquer.enamel,true)
  this.group.add(this.frame,this.slide)
  this.group.position.set(-.026,-.089,-.005)
  this.group.quaternion.copy(pistolBias).invert()
  actorLayers(this.group)
 }
 hold(a:Performer,gain:number,recoil:number,guard=0){
  const mode=gain>.404?2:guard>.38?1:0
  if(this.actor&&this.actor!==a)this.actor.material.uniforms.clench.value=0
  this.actor=a
  a.material.uniforms.clench.value=mode
  if(mode&&!this.sets.has(mode)){
   const gear=[false,true].map(side=>gauntlet(side,mode===2,this.lacquer.enamel))
   for(const g of gear)actorLayers(g)
   this.sets.set(mode,gear)
  }
  const next=this.sets.get(mode)
  if(this.gloves.length&&this.gloves!==next){
   for(const g of this.gloves)g.removeFromParent()
   this.gloves=[]
  }
  if(next){
   this.gloves=next
   for(let j=0;j<2;j++){
    const w=a.flex[j?B.wristR:B.wristL]
    if(next[j].parent!==w)w.add(next[j])
   }
  }
  const w=a.flex[B.wristR]
  if(!gain){this.group.removeFromParent();return}
  if(this.group.parent!==w)w.add(this.group)
  this.slide.position.z=.018*recoil
  this.group.scale.setScalar(Math.min(1,gain*2.2))
 }
 muzzle(){
  this.group.updateWorldMatrix(true,false)
  return this.end.set(0,.074,-.215).applyMatrix4(this.group.matrixWorld)
 }
 dispose(){
  this.group.removeFromParent()
  for(const set of this.sets.values())for(const g of set){g.removeFromParent();g.geometry.dispose()}
  this.sets.clear()
  this.frame.geometry.dispose();this.slide.geometry.dispose()
  this.lacquer.dispose()
 }
}
