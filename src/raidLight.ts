import * as T from 'three'
import {abs,cos,max,sin} from './math'
import type {Burst,Vec} from './wardens'
import {FX} from './render'

const up=new T.Vector3(0,1,0)
const material=(opacity=1)=>new T.MeshBasicMaterial({
 color:0xffffff,transparent:opacity<1,side:T.DoubleSide,blending:opacity<1?T.AdditiveBlending:T.NormalBlending,depthWrite:opacity>=1,opacity
})
export const colors={fire:0xff3c1e,amber:0xffb452,mint:0x34ffe4,cold:0x4296ff,white:0xffffef}
function sheet(tint:number){
 return new T.Mesh(new T.SphereGeometry(1,28,20),new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  uniforms:{time:{value:0},tint:{value:new T.Color(tint)}},
  vertexShader:`
   varying vec3 v;
   varying float edge;
   void main(){
    v=position;
    vec4 p=modelViewMatrix*vec4(position,1.);
    edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(p.xyz)));
    gl_Position=projectionMatrix*p;
   }`,
  fragmentShader:`
   varying float edge;
   varying vec3 v;
   uniform float time;
   uniform vec3 tint;
   void main(){
    vec3 seam=abs(fract(4.21*v+.5)-.5);
    float f=smoothstep(.473,.497,max(max(seam.x,seam.y),seam.z));
    float wave=.5+.5*cos(time*5.5-v.y*14.);
    gl_FragColor=vec4(tint,.016+.041*f+.023*wave+pow(max(edge,0.),3.)*.96);
   }`
 }))
}
// A bounded instance pool survives every restart. All rays and emblems use
// world depth, including around the two pieces of movable-looking cover.
export class RaidLight{
 group=new T.Group()
 private pieces:T.InstancedMesh[]=[]
 private beams=this.make(new T.CylinderGeometry(1,1,1,5),512)
 private halos=this.make(new T.CylinderGeometry(1,1,1,8),156,.135)
 private balls=this.make(new T.SphereGeometry(1,9,7),110)
 private lamps=this.make(new T.SphereGeometry(1,10,7),160,.136)
 private rings=this.make(new T.TorusGeometry(1,.022,5,64),41)
 private cones=this.make(new T.CylinderGeometry(.018,1,1,21,1,true),12,.072)
 private o=new T.Object3D()
 private v=new T.Vector3()
 private tint=new T.Color()
 shield=sheet(colors.mint)
 field=sheet(colors.amber)
 constructor(){
  this.group.add(this.shield,this.field)
  this.group.traverse(o=>o.layers.set(FX))
 }
 private make(geometry:T.BufferGeometry,n:number,opacity=1){
  const m=new T.InstancedMesh(geometry,material(opacity),n)
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.pieces.push(m);this.group.add(m)
  return m
 }
 private add(m:T.InstancedMesh,tint:number,level=1.43){
  if(m.count>=m.instanceMatrix.count)return
  this.o.updateMatrix()
  m.setMatrixAt(m.count,this.o.matrix)
  m.setColorAt(m.count++,this.tint.setHex(tint).multiplyScalar(level))
 }
 start(t:number){
  for(const m of this.pieces)m.count=0
  this.shield.visible=this.field.visible=false
  this.shield.material.uniforms.time.value=this.field.material.uniforms.time.value=t
 }
 finish(){
  for(const m of this.pieces){
   m.visible=m.count>0
   if(!m.visible)continue
   m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
 ray(a:Vec,b:Vec,w:number,c:number,haze=0,cone=false){
  const o=this.o,v=this.v
  v.set(a.x-b.x,a.y-b.y,a.z-b.z)
  const d=v.length()
  if(d<.0001)return
  o.position.set((a.x+b.x)*.5,(a.y+b.y)*.5,(a.z+b.z)*.5)
  o.quaternion.setFromUnitVectors(up,v.multiplyScalar(1/d));o.scale.set(w,d,w)
  this.add(cone?this.cones:this.beams,c)
  if(haze>0){
   o.scale.set(w*haze,d,w*haze)
   this.add(this.halos,c,1)
  }
 }
 ball(p:Vec,r:number,c:number,haze=0){
  const o=this.o
  o.position.set(p.x,p.y,p.z);o.scale.setScalar(r)
  this.add(this.balls,c,2.091)
  if(haze){
   o.scale.setScalar(haze*r)
   this.add(this.lamps,c,.925)
  }
 }
 ring(p:Vec,r:number,c:number,yaw?:number,brightness=1.39){
  const o=this.o
  o.position.set(p.x,p.y,p.z)
  o.rotation.set(yaw===undefined?Math.PI*.5:0,-(yaw||0),0)
  o.scale.setScalar(r);this.add(this.rings,c,brightness)
 }
 burst(e:Burst){
  const scale=e.kind==='pop'?1:e.kind==='guard'?.687:.356,t=e.t/e.life
  const c=e.kind==='pop'?colors.fire:e.kind==='guard'||e.kind==='echo'?colors.mint:colors.amber
  if(t<.32)this.ball(e,scale*(.756-t*1.88),colors.white,2.9)
  if(t<.68)this.ring(e,(.3+3.4*t)*scale,c,undefined,1.857*(1-t))
  const count=e.kind==='pop'?42:12
  for(let i=0;i<count;i++){
   const a=e.seed*3.3245+i*2.39996,spread=(2.1+2.3*abs(sin(i*7.716)))*scale
   const vy=i/count*1.64-.797
   const end=(u:number)=>({
    x:e.x+cos(a)*u*spread,
    z:e.z+sin(a)*u*spread,
    y:e.y+u*spread*vy-u*u*1.857*scale
   })
   this.ray(end(max(0,t-.085)),end(t),scale*(1-t)*.071,i%5?c:colors.white)
  }
 }
}
