import * as T from 'three'
import {V,Batch,cross,add,sub,unit,scale,between,tone} from '../geometry'
import {RNG,lerp,clamp,cos,sin,smooth,TAU} from '../math'
import {sculpt,pi,pipe,xyz,arc,changeY,smoothChain,plus,up} from './loft'
import {seatWeight} from './waistband'
import {shareSeams} from './shareSeams'
import {Silhouette,castStyles} from './costume'

export const C={nylon:161,leather:162,foil:163,knit:164,ceramic:165,glow:166,crest:167,mesh:168,sole:169,chrome:170,trim:171,print:172,web:173,skin:174,glove:175,palm:176}

export const B={
 pelvis:0,waist:1,chest:2,neck:3,crown:4,
 elbowL:6,elbowR:10,wristL:7,wristR:11,
 armL:5,armR:9,fingerL:8,fingerR:12,
 thighL:13,thighR:16,kneeL:14,kneeR:17,ankleL:15,ankleR:18,
 tailL:19,tailR:20,
 pipL:21,dipL:22,thumbL:23,pipR:24,dipR:25,thumbR:26
}
export type Piece='boot'|'trouser'|'sleeve'|'coat'|'shirt'|'glove'|number
type Joint={parent:number,point:V}
export class Cut{
 cfg:Silhouette
 male:number
 // Distances in metres, model in rest pose with the arms by the sides.
 ax:number
 pelvis=.963
 shoulder=1.461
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
  this.ax=.182*this.cfg.shape+.005*this.male
  this.hip=.092*(this.male?1.052:1)
  const j=(parent:number,x:number,y:number,z:number)=>this.rig.push({parent,point:[x,y,z]})
  j(-1,0,this.pelvis,0)
  j(B.pelvis,0,1.106,.012)
  j(B.waist,0,1.31,.012)
  j(B.chest,0,1.504,.005)
  j(B.neck,0,1.574,-.016)
  for(let i=0;i<2;i++){
   const x=this.ax*(i?1:-1)
   const k=5+i*4
   j(B.chest,x,this.shoulder,.001)
   j(k,x,this.elbow,.003)
   j(k+1,x,this.wrist,0)
   j(k+2,x-(i?1:-1)*.0095,this.wrist-(this.male?.089:.081),0)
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
  // Two further shared flexion axes for the four fingers. The thumb
  // branches off the wrist and has a separate opposition pose.
  for(let i=0;i<2;i++){
   const side=i?1:-1,x=this.ax*side
   const a=B.pipL+i*3
   j(B.fingerL+i*4,x-side*(this.male?.019:.016),this.male?.779:.793,.002)
   j(a,x-side*(this.male?.029:.025),this.male?.748:.767,.003)
   j(B.wristL+i*4,x-side*.016,.863,-.018)
  }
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
    // Drop the acromion and the attached cloth together. Applying this
    // once to all layers keeps patches and stitching on the outer panel.
    const slope=.031*smooth(.046,.212,Math.abs(x))*smooth(1.241,1.463,y)
    vertices[base]=x;vertices[base+1]=y-slope;vertices[base+2]=z
    vertices[base+3]=n.getX(i);vertices[base+4]=n.getY(i);vertices[base+5]=n.getZ(i)
    vertices[base+6]=pigment.getX(i);vertices[base+7]=pigment.getY(i);vertices[base+8]=pigment.getZ(i)
    vertices[base+9]=code.getX(i);vertices[base+10]=uv.getX(i);vertices[base+11]=uv.getY(i)
    const arm=x>0?9:5,leg=x>0?16:13
    let j=0,k=0,q=0
    if(typeof part==='number')j=part
    else if(part==='boot'){
     // The collar and the trousers enclose the same hinge. Let only
     // the upper follow the calf, leaving the toe box and tread rigid.
     j=leg+2;k=leg+1
     q=code.getX(i)===C.sole?0:smooth(.063,.196,y)*smooth(-.144,-.061,z)
    }else if(part==='trouser'){
     if(y>.746){j=leg;k=0;q=seatWeight(x,y)}
     else if(y>.265){j=leg+1;k=leg;q=smooth(.442,.605,y)}
     else{j=leg+2;k=leg+1;q=smooth(.063,.196,y)}
    }else if(part==='sleeve'||(part==='glove'&&code.getX(i)===C.skin&&y>.9)){
     if(y<1.053){j=arm+2;k=arm+1;q=smooth(part==='glove'?.9:.864,.964,y)}
     else if(y<1.342){j=arm+1;k=arm;q=smooth(1.055,1.307,y)}
     else{j=arm;k=B.chest;q=smooth(1.364,1.518,y)*(1.-.754*smooth(this.ax-.052,this.ax+.069,Math.abs(x)))}
    }else if(part==='glove'){
     const height=.9-y,a=x>0?B.pipR:B.pipL
     const thumb=z<(this.male?-.035:-.029)&&height<.106
     const start=this.male?.121:.107,tip=this.male?.152:.133
     if(thumb){
      j=arm+2;k=a+2
      q=smooth(.024,.063,height)*smooth(this.male?.033:.026,this.male?.047:.04,-z)
     }else if(height<start-.012){
      j=arm+2;k=arm+3;q=smooth(start-.049,start-.021,height)
     }else if(height<tip-.012){
      j=arm+3;k=a;q=smooth(start-.012,start+.012,height)
     }else{
      j=a;k=a+1;q=smooth(tip-.012,tip+.012,height)
     }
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
  return shareSeams(g)
 }
}
