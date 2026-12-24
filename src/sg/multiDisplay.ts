import * as T from 'three'
import {L,Optics,value} from './optics'
import type {CarPosture} from './superSport'
import {gps} from './atlas'
import {mod,TAU} from '../math'

const vert=`
varying vec2 q;
void main(){
 q=uv;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const frag=`
uniform sampler2D tex;
varying vec2 q;
void main(){
 vec2 edge=max(abs(q-.5)*vec2(2.8,1.)-vec2(1.373,.473),vec2(0.));
 if(length(edge)>.027)discard;
 vec3 colour=texture2D(tex,q).rgb;
 gl_FragColor=vec4(pow(colour,vec3(2.18))*1.213,1.);
}`
const white='#faffff',steel='#98afc9',slate='#102033',cyan='#52eff4',ochre='#ffb551'
const compass=['N','NE','E','SE','S','SW','W','NW']
type Panel='boat'|'heli'|'fire'|'bus'
export class MultiDisplay{
 private context:CanvasRenderingContext2D
 private texture:T.CanvasTexture
 private mat:T.ShaderMaterial
 private cache=-1
 readonly screen:T.Mesh
 constructor(private d:Optics,private vehicle:T.Group,private kind:Panel,width:number){
  const panel=document.createElement('canvas')
  panel.width=784;panel.height=280
  this.context=panel.getContext('2d')!
  this.texture=new T.CanvasTexture(panel)
  this.texture.anisotropy=4
  this.mat=new T.ShaderMaterial({uniforms:{tex:value(this.texture)},vertexShader:vert,fragmentShader:frag})
  this.screen=new T.Mesh(new T.PlaneGeometry(width,width/2.8),this.mat)
  this.screen.layers.set(L.people)
 }
 display(p:CarPosture){
  if(this.d.time>=this.cache&&this.d.time-this.cache<.041)return
  this.cache=this.d.time
  const ctx=this.context,kind=this.kind,marine=kind==='boat',flying=kind==='heli'
  const heading=mod(-this.vehicle.rotation.y*360/TAU,360)
  const speed=Math.round(Math.abs(p.speed)*(marine?1.94384:3.6))
  const coord=gps(this.vehicle.position)
  const text=(s:string,x:number,y:number,h:number,c=white,w=600)=>{
   ctx.fillStyle=c;ctx.font=w+' '+h+'px Arial';ctx.fillText(s,x,y)
  }
  const block=(x:number,y:number,w:number,h:number,c:string)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  block(0,0,784,280,'#060e1b')
  for(let j=0;j<3;j++){
   block(8+258*j,7,252,264,slate)
   block(8+258*j,7,252,41,'#182f44')
  }
  ctx.textAlign='center'
  const title=marine?'M A K O   /   3 8':flying?'S W I F T   /   H 6':kind==='fire'?'R E S C U E':'V I S T A'
  text(title,134,37,25,cyan)
  text(flying?'ATTITUDE':'BEARING',392,37,25,steel)
  text(flying?'ALTITUDE':marine?'POSITION':'TRANSIT',650,37,25,steel)
  text(speed.toString().padStart(3,'0'),134,161,101)
  text(marine?'KNOTS':'KM / H',134,206,25,steel)
  for(let j=0;j<16;j++)block(27+j*13.48,227,10,22,j/16<speed/(marine?93:flying?235:128)?j<14?cyan:ochre:'#25405a')
  ctx.save()
  ctx.translate(392,152)
  ctx.beginPath();ctx.arc(0,0,97,0,TAU);ctx.clip()
  if(flying){
   ctx.rotate(-(p.roll||0))
   ctx.translate(0,(p.pitch||0)*171)
   block(-130,-166,260,166,'#28557e');block(-130,0,260,166,'#965336')
   block(-112,-1,224,3,white)
   for(let j=-4;j<=4;j++)if(j){
    const b=j%2?14:28
    block(-b,j*21-1,b*2,2,steel)
   }
   ctx.restore()
   block(326,150,43,5,ochre);block(415,150,43,5,ochre);block(388,149,8,7,ochre)
   const y=Math.round(this.vehicle.position.y)
   text(String(y),650,158,85)
   text('M',650,193,24,steel);text('HDG   '+heading.toFixed(0)+'°',650,237,28,cyan)
  }else{
   ctx.rotate(-heading*TAU/360)
   for(let i=0;i<48;i++){
    const a=i%6===0
    block(-1,-97,a?5:2,a?13:7,a?cyan:steel)
    if(a)text(compass[i/6],0,-60,19,i?white:ochre)
    ctx.rotate(TAU/48)
   }
   ctx.restore()
   block(390,76,5,29,ochre)
   text(Math.round(heading%360)+'°',392,164,37)
   if(marine){
    text(coord.latitude.toFixed(4)+'° N',650,116,35)
    text(coord.longitude.toFixed(4)+'° E',650,171,35)
    text('WGS 84',650,235,23,cyan)
   }else{
    text(p.speed<-.18?'R':speed===0?'P':'D',650,163,100)
    text(p.siren?'PRIORITY':p.brake?'BRAKE':'S I N G A P O R E',650,226,24,p.siren||p.brake?ochre:cyan)
   }
  }
  this.texture.needsUpdate=true
 }
 dispose(){this.texture.dispose();this.mat.dispose()}
}
