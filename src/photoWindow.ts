import * as T from 'three'
import {Batch,S} from './geometry'
import {type Album} from './riverFilm'
import {photoWindow} from './riverPlan'
import {dist2,type P} from './math'

// A real display inside the west-facing branch of the photo shop. Only
// the chosen print is uploaded and the texture is reused after each swap.
export class PhotoWindow{
 private source=''
 private image=document.createElement('canvas')
 private paper:T.CanvasTexture
 readonly group=new T.Group()
 constructor(d:{model:(b:Batch,compact:boolean)=>T.Mesh},private at:P&{y:number}=photoWindow,angle=-Math.PI/2){
  this.image.width=720;this.image.height=480
  this.paper=new T.CanvasTexture(this.image);this.paper.anisotropy=4
  const holder=new Batch()
  holder.box(0,0,-.084,3.931,2.698,.133,0x2b1f1b,S.teak)
  holder.box(0,0,-.019,3.841,2.63,.034,0xd19b47,S.gilt)
  holder.box(0,0,.009,3.779,2.571,.041,0x1a2832,S.enamel)
  holder.box(0,0,.022,3.697,2.507,.023,0xfbf1d7,S.stucco)
  for(const side of [-1,1]){
   holder.box(side*1.273,-1.314,-.079,.113,.259,.119,0xb28e65,S.gilt)
   for(const h of [-1,1])holder.tube([side*1.861,h*1.261,.018],[side*1.861,h*1.261,.052],.014,0xd19b47,S.gilt,5)
  }
  holder.box(0,1.363,-.041,3.989,.091,.312,0x303138,S.enamel)
  holder.box(0,1.317,.064,3.826,.023,.058,0xffcd8f,S.strip)
  const surface=new T.Mesh(new T.PlaneGeometry(3.505,2.337),new T.MeshBasicMaterial({map:this.paper}))
  surface.position.set(0,0,.038)
  const {x,y,z}=this.at
  this.group.position.set(x,y,z);this.group.rotation.y=angle
  this.group.add(d.model(holder,true),surface);this.group.visible=false
 }
 dispose(shared:T.Material){
  this.source=''
  this.paper.dispose()
  this.group.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   o.geometry.dispose()
   if(o.material!==shared)o.material.dispose()
  })
 }
 update(eye:P,a?:Album){
  const src=a?.window||a?.photos[a.pick]||''
  const near=dist2(eye,this.at)<106**2
  if(!src||!near){
   this.group.visible=false
   if(!src)this.source=''
   return
  }
  if(src===this.source){this.group.visible=this.image.dataset.ready==='yes';return}
  this.source=src;this.group.visible=false;this.image.dataset.ready=''
  const photo=new Image()
  photo.onload=()=>{
   if(this.source!==src)return
   const p=this.image.getContext('2d')!
   p.imageSmoothingQuality='high'
   p.drawImage(photo,0,0,this.image.width,this.image.height)
   this.image.dataset.ready='yes';this.paper.needsUpdate=true
  }
  photo.src=src
 }
}
