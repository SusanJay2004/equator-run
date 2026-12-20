import * as T from 'three'
import {abs,clamp,cos,dist2,max,offset,P,sin,smooth} from './math'
import {Display,FX} from './render'
import {Matinee,readFrame} from './matinee'
import type {Driver} from './vehicles'

// Each strip is left in world space, so the V curves behind a turning hull.
const sections=76,duration=2.85
type Row=P&{yaw:number;weight:number;t:number}
export class Wake{
 private geometry=new T.BufferGeometry()
 private at=new T.BufferAttribute(new Float32Array(sections*2*3),3).setUsage(T.DynamicDrawUsage)
 private data=new T.BufferAttribute(new Float32Array(sections*2*3),3).setUsage(T.DynamicDrawUsage)
 private history:Row[]=[]
 mesh:T.Mesh
 constructor(d:Display){
  const triangles:number[]=[]
  for(let i=0;i<sections-1;i++){const a=2*i;triangles.push(a,a+1,a+2,a+2,a+1,a+3)}
  this.geometry.setAttribute('position',this.at);this.geometry.setAttribute('crest',this.data)
  this.geometry.setIndex(triangles)
  this.mesh=new T.Mesh(this.geometry,new T.ShaderMaterial({
   uniforms:d.uniforms,
   vertexShader:`attribute vec3 crest;varying vec3 v;varying vec2 world;
    void main(){v=crest;world=position.xz;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;varying vec2 world;uniform float uTime;uniform sampler2D uNoise;
    void main(){
     vec3 n=texture2D(uNoise,world*vec2(.084,.078)+vec2(uTime*.026,.0)).rgb;
     float x=abs(v.x)+.16*(n.g-.5);
     float edge=smoothstep(.35,.7,x)*(1.-smoothstep(.73,.98,x));
     float center=(1.-smoothstep(.31,.95,x))*(1.-smoothstep(.0,.6,v.y));
     float foam=smoothstep(.08,.94,n.r*.41+n.g*.52+n.b*.64-.32);
     float body=(center*.67+edge*.88)*(.28+foam);
     float opacity=v.z*(1.-smoothstep(.18,.96,v.y))*body;
     gl_FragColor=vec4(mix(vec3(.17,.72,.74),vec3(.93,.997,1.),foam+.21),min(.91,opacity));
    }`,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true
  }))
  this.mesh.frustumCulled=false;this.mesh.layers.set(FX);this.mesh.renderOrder=4;d.scene.add(this.mesh)
 }
 update(p:Driver|undefined,t:number){
  const h=this.history
  if(!p){h.length=0;this.mesh.visible=false;return}
  const row={...offset(p,p.yaw,-2.19),yaw:p.yaw,weight:smooth(.88,23,p.speed),t}
  if(h.length&&(dist2(row,h[0])>250||t<h[0].t||t-h[0].t>.35))h.length=0
  if(h.length<2||t-h[1].t>duration/sections){
   h.unshift(row)
   if(h.length>sections)h.pop()
  }else h[0]=row
  while(h.length&&t-h[h.length-1].t>duration)h.pop()
  this.paint(h,t)
 }
 // Restore the last few seconds from the recorded line for every cut,
 // including the first frame after a rewind. Airborne craft leave a gap.
 film(f:Matinee){
  const t=f.elapsed,h=this.history,track=f.strip!
  const frames=f.source?.frames||f.rushes
  h.length=0
  if(frames.length>1)for(let i=0;i<sections;i++){
   const time=t-i*duration/sections
   if(time<0)break
   const a=readFrame(time,frames),q=track.at(time,a.bias)
   const yaw=q.yaw+clamp(a.speed*q.width/q.v,-.377,.377)
   const event=f.span(time)
   let weight=smooth(0,.097,time)*smooth(0,.123,f.limit-time)
   if(event?.cue==='leap'&&f.event(event.n)){
    const delta=time-f.leapAt(event)
    weight*=smooth(.52,.692,abs(delta-.652))
   }
   h.push({...offset(q,yaw,-2.414),yaw,weight,t:time})
  }
  this.paint(h,t)
 }
 private paint(h:Row[],t:number){
  this.mesh.visible=h.length>1&&h.some(r=>r.weight>.001)
  if(!this.mesh.visible)return
  for(let i=0;i<h.length;i++){
   const a=h[i],age=clamp((t-a.t)/duration),width=1.76+age*19*a.weight**.53
   for(let k=0;k<2;k++){
    const s=k*2-1
    this.at.setXYZ(i*2+k,a.x+cos(a.yaw)*width*s,-1.678,a.z+sin(a.yaw)*width*s)
    this.data.setXYZ(i*2+k,s,age,a.weight)
   }
  }
  this.at.needsUpdate=this.data.needsUpdate=true
  this.geometry.setDrawRange(0,(h.length-1)*6)
 }
}
