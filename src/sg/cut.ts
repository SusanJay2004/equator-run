import * as T from 'three'
import {V,Batch,cross,add,sub,unit,scale,between,tone} from '../geometry'
import {RNG,lerp,clamp,cos,sin,smooth,TAU} from '../math'
import {sculpt,pi,pipe,xyz,arc,changeY,smoothChain,plus,up} from './loft'
import {Silhouette,castStyles} from './costume'

export const C={nylon:161,leather:162,foil:163,knit:164,ceramic:165,glow:166,crest:167,mesh:168,sole:169,chrome:170,trim:171,print:172,web:173,skin:174,glove:175}

export const B={
 pelvis:0,waist:1,chest:2,neck:3,crown:4,
 elbowL:6,elbowR:10,wristL:7,wristR:11,
 armL:5,armR:9,fingerL:8,fingerR:12,
 thighL:13,thighR:16,kneeL:14,kneeR:17,ankleL:15,ankleR:18,
 tailL:19,tailR:20
}
export type Piece='leg'|'sleeve'|'coat'|'shirt'|'glove'|number
type Joint={parent:number,point:V}
export class Cut{
 cfg:Silhouette
 male:number
 // Distances in metres, model in rest pose with the arms by the sides.
 ax:number
 pelvis=.963
 shoulder=1.482
 knee=.531
 ankle=.113
 wrist=.902
 elbow=1.181
 hip:number
 rig:Joint[]=[]
 parts:{part:Piece,g:T.BufferGeometry}[]=[]
 add(part:Piece,obj:Batch|T.BufferGeometry){
  if(obj instanceof Batch&&!obj.count)return
  this.parts.push({part,g:obj instanceof Batch?obj.geometry():obj})
 }
 constructor(public id:number,public fine=true){
  this.cfg=castStyles[id];this.male=id%2
  this.ax=.201*this.cfg.shape
  this.hip=.092*(this.male?1.052:1)
  const j=(parent:number,x:number,y:number,z:number)=>this.rig.push({parent,point:[x,y,z]})
  j(-1,0,this.pelvis,0)
  j(B.pelvis,0,1.106,.012)
  j(B.waist,0,1.31,.012)
  j(B.chest,0,1.504,.005)
  j(B.neck,0,1.571,-.016)
  for(let i=0;i<2;i++){
   const x=this.ax*(i?1:-1)
   const k=5+i*4
   j(B.chest,x,this.shoulder,.001)
   j(k,x,this.elbow,.003)
   j(k+1,x,this.wrist,0)
   j(k+2,x,this.wrist-.084,0)
  }
  for(let i=0;i<2;i++){
   const x=this.hip*(i?1:-1)
   const k=13+i*3
   j(B.pelvis,x,this.pelvis,.001)
   j(k,x,this.knee,-.021)
   j(k+1,x,this.ankle,.006)
  }
  j(B.waist,-.078,1.014,.097)
  j(B.waist,.078,1.014,.097)
 }
 bind(){
  let count=0,index=0
  for(const {g} of this.parts){count+=g.getAttribute('position').count;index+=g.index!.count}
  const idx=count>65535?new Uint32Array(index):new Uint16Array(index)
  const vertices=new Float32Array(12*count),joints=new Uint8Array(4*count),weights=new Float32Array(4*count)
  let first=0,t=0
  for(const {part,g} of this.parts){
   const p=g.getAttribute('position'),n=g.getAttribute('normal'),pigment=g.getAttribute('tint'),code=g.getAttribute('surface'),uv=g.getAttribute('uv')
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const base=12*(first+i),anchor=4*(first+i)
    vertices[base]=x;vertices[base+1]=y;vertices[base+2]=z
    vertices[base+3]=n.getX(i);vertices[base+4]=n.getY(i);vertices[base+5]=n.getZ(i)
    vertices[base+6]=pigment.getX(i);vertices[base+7]=pigment.getY(i);vertices[base+8]=pigment.getZ(i)
    vertices[base+9]=code.getX(i);vertices[base+10]=uv.getX(i);vertices[base+11]=uv.getY(i)
    const arm=x>0?9:5,leg=x>0?16:13
    let j=0,k=0,q=0
    if(typeof part==='number')j=part
    else if(part==='leg'){
     if(y>.785){j=leg;k=0;q=smooth(.876,1.024,y)}
     else if(y>.265){j=leg+1;k=leg;q=smooth(.442,.605,y)}
     else{j=leg+2;k=leg+1;q=smooth(.063,.196,y)}
    }else if(part==='sleeve'){
     if(y<1.053){j=arm+2;k=arm+1;q=smooth(.864,.964,y)}
     else if(y<1.342){j=arm+1;k=arm;q=smooth(1.097,1.269,y)}
     else{j=arm;k=B.chest;q=smooth(1.403,1.545,y)*(1.-smooth(this.ax-.056,this.ax+.005,Math.abs(x)))}
    }else if(part==='glove'){
     j=arm+2;k=arm+3;q=1-smooth(.797,.849,y)
    }else if(part==='coat'&&y<1.041){
     j=x>0?B.tailR:B.tailL;k=0;q=smooth(.882,1.012,y)
    }else if(y<1.105){
     j=0;k=1;q=smooth(.98,1.103,y)
    }else if(y<1.365){
     j=1;k=2;q=smooth(1.156,1.371,y)
    }else{j=B.chest}
    joints[anchor]=j;joints[anchor+1]=k
    weights[anchor]=1-q;weights[anchor+1]=q
   }
   for(const j of g.index!.array)idx[t++]=j+first
   first+=p.count
   g.dispose()
  }
  this.parts=[]
  const g=new T.BufferGeometry()
  const inter=new T.InterleavedBuffer(vertices,12)
  for(const [name,size,offset] of [['position',3,0],['normal',3,3],['tint',3,6],['surface',1,9],['uv',2,10]] as const)
   g.setAttribute(name,new T.InterleavedBufferAttribute(inter,size,offset))
  g.setIndex(new T.BufferAttribute(idx,1))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(joints,4))
  g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
  g.computeBoundingSphere()
  return g
 }
}
