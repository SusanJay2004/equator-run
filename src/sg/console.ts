import * as T from 'three'
import {cars} from '../motion'
import {L,Optics,vec,value} from './optics'
import {atWheel,wheelH} from './cabin'
import type {CarPosture} from './superSport'
import {actorLayers} from './costume'

const vertexShader=`
varying vec2 tex;
void main(){
 tex=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}
`
const fragmentShader=`
varying vec2 tex;
uniform sampler2D source;
uniform vec4 area;
uniform float feed;
void main(){
 vec2 q=tex;
 vec2 d=max(abs((q-.5)*vec2(1.,feed>.5?.31:.60))-vec2(.481,feed>.5?.135:.28),vec2(0.));
 if(length(d)>.019)discard;
 vec2 sampleUV=area.xy+q*area.zw;
 vec3 colour=texture2D(source,sampleUV).rgb;
 if(feed>.5){
  colour=colour*vec3(.64,.84,.956)+vec3(.006,.011,.016);
  colour*=1.-.42*dot(q-.5,q-.5);
 }else{
  colour=pow(colour,vec3(2.23))*1.11;
 }
 gl_FragColor=vec4(colour,1.);
}
`

// A second view of the streamed city is shared by the two wing mirrors
// and centre display. Drawing at a reduced rate keeps it practical on
// laptop GPUs. Its view is fixed to the car when looking sideways.
export class Console{
 group=new T.Group()
 private target=new T.WebGLRenderTarget(512,132,{depthBuffer:true})
 private camera=new T.PerspectiveCamera(26.,512/132,.336,865)
 private axis=vec()
 private rot=new T.Quaternion().setFromAxisAngle(vec(0,1,0),Math.PI)
 private pan=new T.Quaternion().setFromAxisAngle(vec(1,0,0),-.056)
 private display:T.CanvasTexture
 private canvas:CanvasRenderingContext2D
 private panels:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[]
 private sample=-1
 private speed=-100
 private last=0
 constructor(private d:Optics,private car:T.Group,private chassis:T.Group,private fast:boolean,private cabin?:{id:number;cluster:T.Vector3;wing:T.Vector3;rear:number;z:number}){
  this.camera.layers.enableAll()
  this.camera.layers.disable(L.halo);this.camera.layers.disable(L.ui)
  this.camera.layers.disable(L.onlyShadow);this.camera.layers.disable(L.ghost)
  const plate=document.createElement('canvas')
  plate.width=512;plate.height=306
  this.canvas=plate.getContext('2d')!
  this.display=new T.CanvasTexture(plate)
  this.display.anisotropy=4
  const show=(x:number,y:number,z:number,w:number,h:number,feed:boolean,shift=0,span=1,oval=false)=>{
   const geo=oval?new T.CircleGeometry(1,23):new T.PlaneGeometry(w,h)
   if(oval)geo.scale(w*.5,h*.5,1)
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{source:value(feed?this.target.texture:this.display),area:value(feed?new T.Vector4(1-shift,0,-span,1):new T.Vector4(0,0,1,1)),feed:value(+feed)}})
   const m=new T.Mesh(geo,mat)
   m.position.set(x,y,z)
   this.panels.push(m)
   this.group.add(m)
   return m
  }
  const custom=this.cabin
  show(custom?.cluster.x??0,custom?.cluster.y??wheelH(fast)-.011,custom?.cluster.z??atWheel(fast)-.034,custom?.265:.282,custom?.139:.169,false)
  const y=custom?.rear??(fast?1.054:1.108),z=custom?.z??(fast?-.327:-.252)
  const inner=show(0,y,z,custom?.212:.289,custom?.064:.081,true,.066,.868)
  inner.rotation.y=custom?0:.083
  for(const side of [-1,1]){
   const wing=custom?.wing,open=custom?.id===12
   const m=show((wing?.x??1.055)*side,wing?.y??(fast?.837:.879),wing?.z??-.492,open?.135:wing?.207:.172,
    open?.132:custom&&(custom.id===1||custom.id===7)?.161:.078,true,side===1?.578:.0,.422,true)
   m.rotation.y=wing?0:-.188*side
  }
  actorLayers(this.group)
  chassis.add(this.group)
 }
 read(p:CarPosture){
  const speed=Math.round(p.speed*3.6)
  if(this.speed===speed&&this.d.time-this.last<.17)return
  this.speed=speed
  this.last=this.d.time
  const ctx=this.canvas
  const white='#fafaff',dim='#b1d2e1',cyan=this.fast?'#ff6856':'#59d4ff'
  ctx.fillStyle='#070e1f';ctx.fillRect(0,0,512,306)
  ctx.lineWidth=3;ctx.strokeStyle='#324363';ctx.strokeRect(6,6,500,294)
  ctx.fillStyle='#13213b';ctx.fillRect(8,10,496,58)
  const text=(t:string,x:number,y:number,size:number,col=white,bold=700)=>{
   ctx.font=bold+' '+size+'px Arial'
   ctx.fillStyle=col;ctx.fillText(t,x,y)
  }
  text(this.cabin?cars[this.cabin.id].name.toUpperCase():this.fast?'O R C H I D':'K E S T R E L',27,48,24)
  text(this.cabin?'ER':this.fast?'V12':'GT',417,48,26,cyan)
  text(Math.abs(speed).toString().padStart(3,'0'),26,184,121)
  text('KM / H',244,177,25,dim)
  text(speed<0?'R':speed===0?'P':'D',392,184,99,cyan)
  for(let i=0;i<34;i++){
   const f=i/34
   ctx.fillStyle=f<.021+Math.abs(speed)/(this.fast?327:297)?(f>.8?'#f42c1a':cyan):'#22354f'
   ctx.fillRect(29+i*13.55,207-9*f,10,22+9*f)
  }
  text('EQUATOR   /   70',29,276,24,dim)
  text(p.brake?'BRAKE':'ROAD',376,276,24,p.brake?'#ff5e4b':white)
  this.display.needsUpdate=true
 }
 active(on:boolean){
  if(on){
   if(!this.group.visible)this.sample=-1
   this.d.rearView=this
  }else if(this.d.rearView===this)this.d.rearView=undefined
  this.group.visible=on
 }
 render(){
  const {r,scene,time,quality}=this.d
  if(time>=this.sample&&time-this.sample<1/[12,20,30,60][quality]-.001)return
  this.sample=time
  const c=this.camera
  this.chassis.updateWorldMatrix(true,false)
  c.position.copy(this.axis.set(0,1.121,1.812).applyMatrix4(this.chassis.matrixWorld))
  this.chassis.getWorldQuaternion(c.quaternion)
  c.quaternion.multiply(this.rot).multiply(this.pan)
  c.updateMatrixWorld()
  const before=this.car.visible
  this.car.visible=false
  try{
   r.setRenderTarget(this.target)
   r.render(scene,c)
  }finally{this.car.visible=before}
 }
 dispose(){
  this.active(false)
  this.group.removeFromParent()
  this.display.dispose()
  for(const a of this.panels){a.geometry.dispose();a.material.dispose()}
  this.target.dispose()
 }
}
