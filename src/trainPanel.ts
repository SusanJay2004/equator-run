import * as T from 'three'
import {abs,clamp,round} from './math'
import {Batch,S} from './geometry'
import {PLAYER} from './layers'
import {coachGap,stations,trackHeight,Train} from './rail'

function dashboard(){
 const b=new Batch()
 const steel=0x444f58,black=0x1d242d,lit=0xb7ffc5
 b.box(8.904,1.61,0,.703,.327,2.151,black,S.enamel)
 b.box(8.851,1.774,0,.729,.085,2.143,steel,S.railSteel)
 b.box(8.866,1.928,0,.208,.386,1.443,0x12191c,S.enamel)
 b.box(8.891,2.129,0,.321,.036,1.448,0x394449,S.enamel)
 for(const s of [-1,1]){
  b.box(9.297,1.81,s*1.154,.821,.133,.449,steel,S.enamel)
  b.box(9.069,1.889,s*1.154,.326,.042,.362,black,S.grate)
  for(let j=0;j<4;j++){
   b.box(8.636,1.827,s*(.249+j*.115),.076,.024,.089,black,S.enamel)
   b.box(8.636,1.848,s*(.249+j*.115),.062,.019,.067,j>0?0xd2daee:lit,j?S.enamel:S.strip)
  }
  for(let j=0;j<3;j++){
   b.box(8.896,1.843,s*(.785+.091*j),.27,.023,.074,black,S.railSteel)
   b.box(8.896,1.871,s*(.785+.091*j),.061,.029,.053,j===0?0xffcf5f:j===1?lit:0xfc7859,S.strip)
  }
  b.cyl(8.641,1.836,.882*s,.091,.04,black,S.enamel,14)
  b.cyl(8.641,1.873,.882*s,.063,.044,s>0?0xf24329:0xffcf60,S.enamel,14)
  b.box(8.83,1.571,1.294*s,.297,.917,.071,0x7d8e8d,S.railSteel)
 }
 return b
}

export class TrainPanel{
 private texture:T.CanvasTexture
 private c:CanvasRenderingContext2D
 private group=new T.Group()
 private key=''
 constructor(private d:{mat:T.Material;scene:T.Scene},layer:number=PLAYER){
  const canvas=document.createElement('canvas')
  canvas.width=960;canvas.height=208
  const map=this.texture=new T.CanvasTexture(canvas)
  map.minFilter=T.LinearFilter;map.generateMipmaps=false
  this.c=canvas.getContext('2d')!
  const face=new T.Mesh(new T.PlaneGeometry(1.339,.297),new T.ShaderMaterial({
   uniforms:{image:{value:map}},
   vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec2 v;uniform sampler2D image;void main(){gl_FragColor=texture2D(image,v);}'
  }))
  face.position.set(8.751,1.932,0)
  face.rotation.y=-Math.PI*.5
  this.group.add(dashboard().mesh(d.mat),face)
  this.group.traverse(o=>o.layers.set(layer))
  d.scene.add(this.group)
 }
 dispose(){
  this.group.removeFromParent()
  this.texture.dispose()
  for(const o of this.group.children)if(o instanceof T.Mesh){
   o.geometry.dispose()
   if(o.material!==this.d.mat)o.material.dispose()
  }
 }
 update(q?:Train,frame?:{x:number;y:number;z:number;yaw:number;pitch:number}){
  this.group.visible=!!q
  if(!q)return
  if(frame){
   this.group.position.set(frame.x,frame.y,frame.z)
   this.group.rotation.set(0,Math.PI/2-frame.yaw,frame.pitch,'YXZ')
  }else{
   this.group.position.set(q.x+coachGap*q.service.dir,trackHeight,q.z)
   this.group.rotation.y=q.service.dir===1?0:Math.PI
  }
  const s=stations[q.stop!==-1?q.stop:q.next]||stations[q.last]
  if(!s)return
  const speed=round(q.speed*3.6),meters=5*round(abs(q.service.legs[q.service.order.indexOf(s.id)].b-q.x)/5)
  const key=[q.service.id,s.id,speed,meters,q.stop>=0,q.door>.91].join()
  if(key===this.key)return
  this.key=key
  const c=this.c
  c.fillStyle='#091a25';c.fillRect(0,0,960,208)
  const color=s.line?'#ff9966':'#56ecc5',mid='#acccdd',white='#feffe7'
  const word=(x:number,y:number,size:number,s:string,ink:string,max=500)=>{
   c.fillStyle=ink;c.font='bold '+size+'px "Space", Arial, "Microsoft YaHei"'
   c.textAlign='center';c.textBaseline='middle';c.fillText(s,x,y,max)
  }
  const gauge=(f:number,hue:string)=>{
   c.beginPath();c.lineCap='round';c.strokeStyle=hue;c.lineWidth=12
   c.arc(134,118,94,.86*Math.PI,(.86+f*1.28)*Math.PI)
   c.stroke()
  }
  gauge(1,'#273848');gauge(clamp(speed/(frame?310:100)),color)
  word(134,110,86,String(speed),white)
  word(134,171,28,'km/h',mid)
  const x=425
  word(x,38,29,q.stop>=0?'STATION    站 台':'NEXT    下 一 站',mid,293)
  word(x,103,68,s.name,white,283)
  word(x,169,39,s.english,color,297)
  c.fillStyle=color;c.fillRect(603,29,95,69)
  word(650,66,37,s.code,'#091522')
  word(809,66,42,q.stop>=0?q.door>.91?'OPEN':'STOP':meters>4999?(meters/1000).toFixed(1)+' km':meters+' m',white,217)
  for(let i=0;i<5;i++){
   const t=q.service.order[i]
   c.fillStyle=t===s.id?white:color
   c.fillRect(603+i*62,132,55,12)
   word(631+i*62,174,24,stations[t].code,t===s.id?white:mid)
  }
  this.texture.needsUpdate=true
 }
}
