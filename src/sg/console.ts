import * as T from 'three'
import {cars} from '../motion'
import {L,Optics,vec,value} from './optics'
import {atWheel,wheelH,hipX} from './cabin'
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
 private steer=0
 private speed=-100
 private last=0
 private braking=false
 private twin=false
 constructor(private d:Optics,private car:T.Group,private chassis:T.Group,private fast:boolean,private cabin?:{id:number;cluster:T.Vector3;wing:T.Vector3;rear:number;z:number;dials?:T.Vector3}){
  this.camera.layers.enableAll()
  this.camera.layers.disable(L.halo);this.camera.layers.disable(L.ui)
  this.camera.layers.disable(L.onlyShadow);this.camera.layers.disable(L.ghost)
  const plate=document.createElement('canvas')
  this.twin=!cabin||!!cabin.dials
  plate.width=this.twin?1024:512;plate.height=306
  this.canvas=plate.getContext('2d')!
  this.display=new T.CanvasTexture(plate)
  this.display.anisotropy=4
  const show=(x:number,y:number,z:number,w:number,h:number,feed:boolean,shift=0,span=1,oval=false)=>{
   const geo=oval?new T.CircleGeometry(1,23):new T.PlaneGeometry(w,h)
   if(oval)geo.scale(w*.5,h*.5,1)
   const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{source:value(feed?this.target.texture:this.display),area:value(feed?new T.Vector4(1-shift,0,-span,1):new T.Vector4(shift,0,this.twin?.5:1,1)),feed:value(+feed)}})
   const m=new T.Mesh(geo,mat)
   m.position.set(x,y,z)
   this.panels.push(m)
   this.group.add(m)
   return m
  }
  const custom=this.cabin
  show(custom?.cluster.x??0,custom?.cluster.y??wheelH(fast)-.011,custom?.cluster.z??atWheel(fast)-.034,custom?.265:.282,custom?.139:.169,false)
  const dials=custom?.dials
  if(dials)show(dials.x,dials.y,dials.z,.365,.114,false,.5)
  if(!custom)show(hipX,wheelH(fast)+.024,atWheel(fast)-.088,.41,.162,false,.5)
  const y=custom?.rear??(fast?1.054:1.108),z=custom?.z??(fast?-.327:-.252)
  const inner=show(0,y,z,custom?.212:.289,custom?.064:.081,true,.066,.868)
  inner.rotation.y=custom?0:.083
  for(const side of [-1,1]){
   const wing=custom?.wing,open=custom?.id===12
   const m=show((wing?.x??1.055)*side,wing?.y??(fast?.837:.879),wing?.z??-.492,open?.135:wing?.179:.172,
    open?.132:custom?.088:.078,true,side===1?.578:.0,.422,true)
   m.rotation.y=wing?0:-.188*side
  }
  actorLayers(this.group)
  chassis.add(this.group)
 }
 read(p:CarPosture){
  const speed=Math.round(p.speed*3.6),braking=(p.brake??0)>.04
  if(this.braking===braking&&this.speed===speed&&Math.abs(this.steer-p.steering)<.028&&this.d.time-this.last<.17)return
  this.braking=braking
  this.steer=p.steering
  this.speed=speed
  this.last=this.d.time
  const ctx=this.canvas
  const id=this.cabin?.id??(this.fast?3:0)
  const white='#fafaff',dim='#b1d2e1',cyan=['#59d4ff','#ffbd76','#86ffcb','#ff6856','#ff9969','#5ff7dc','#90caff','#95deed'][id]??'#6ad7ff'
  const maximum=Math.ceil(cars[id].limit*3.6/40)*40+40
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
   ctx.fillStyle=f<.021+Math.abs(speed)/maximum?(f>.8?'#f42c1a':cyan):'#22354f'
   ctx.fillRect(29+i*13.55,207-9*f,10,22+9*f)
  }
  text('EQUATOR   /   70',29,276,24,dim)
  text(braking?'BRAKE':'ROAD',376,276,24,braking?'#ff5e4b':white)
  if(this.twin){
   // A separate instrument binnacle is packed on the same dynamic atlas
   // as the passenger-facing centre display. Needle and steering follow
   // simulation inputs, including reverse gear.
   ctx.save()
   ctx.translate(512,0)
   ctx.fillStyle='#060b13';ctx.fillRect(0,0,512,306)
   const dial=(x:number,t:number,tone:string,direction:boolean)=>{
    ctx.save()
    ctx.translate(x,151)
    ctx.scale(this.cabin?.715:.872,1.26)
    const gauge=(u:number)=>Math.PI*(.748+1.502*u)
    const arc=(hi:number,r:number,weight:number,colour:string)=>{
     ctx.beginPath();ctx.arc(0,0,r,gauge(0),gauge(hi))
     ctx.lineWidth=weight;ctx.strokeStyle=colour;ctx.stroke()
    }
    arc(1,82,8,'#293955');arc(1,56,1.4,'#444e66')
    arc(t,82,7,tone)
    for(let j=0;j<37;j++){
     const a=gauge(j/36),h=j%6===0?56:64
     ctx.beginPath();ctx.moveTo(Math.cos(a)*h,Math.sin(a)*h)
     ctx.lineTo(Math.cos(a)*73,Math.sin(a)*73)
     ctx.lineWidth=j%6?2:4
     ctx.strokeStyle=j>31&&!direction?'#ff6048':dim;ctx.stroke()
    }
    ctx.save();ctx.rotate(gauge(t))
    ctx.fillStyle=tone;ctx.fillRect(-9,-2.3,90,4.6)
    ctx.beginPath();ctx.arc(0,0,8,0,2*Math.PI);ctx.fill()
    ctx.restore()
    ctx.textAlign='center'
    text(direction?'STEER':'KM / H',0,51,15,tone)
    ctx.restore()
   }
   dial(132,Math.min(1,Math.abs(speed)/maximum),cyan,false)
   dial(380,.5+.5*p.steering,'#ff934b',true)
   ctx.textAlign='center'
   text(speed<0?'REV':speed===0?'PARK':'DRIVE',256,73,23,braking?'#ff6054':white)
   text(String(Math.abs(speed)),256,120,40,cyan)
   text('KM / H',256,184,19,dim)
   for(let i=0;i<14;i++){
    ctx.fillStyle=i<Math.abs(speed)*14/maximum?cyan:'#233356'
    ctx.fillRect(211+6.6*i,134,4.3,18)
   }
   ctx.restore()
  }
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
