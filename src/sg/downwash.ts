import * as T from 'three'
import {L,type Optics} from './optics'
import {seaLevel} from './ground'
import type {Traveller} from './traveller'

const field=`
 varying vec2 st;
 uniform float sec,span,energy;
 uniform vec2 wind;
 float hash(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
  a+=dot(a,a.yzx+19.19);
  return fract((a.x+a.y)*a.z);
 }
 float noise(vec2 p){
  vec2 i=floor(p),f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);
 }
 void main(){
  vec2 q=st*2.-1.;
  float r=length(q);
  if(r>=1.)discard;
  vec2 radial=q/(r+.0001);
  vec2 pos=q*span-radial*sec*3.2+wind;
  float t=noise(pos*.48+sec*.45)+.46*noise(pos*1.6)-.729;
  float v=r+.052*t;
  float ring=.5+.5*cos(116.*v-16.5*sec);
  float pattern=smoothstep(.21,.436,v)*(1.-smoothstep(.38,.924,v));
  float foam=clamp(pattern*(.47+1.12*t+ring*.29+.5*noise(pos*8.)-.38),0.,1.);
  float streak=.5+.5*cos(252.*r-27.*sec+7.*t);
  float a=(.23*pattern*streak+.084*ring*(1.-r)+foam*.746)*energy;
  gl_FragColor=vec4(mix(vec3(.19,.413,.471),vec3(.93,1.,1.),foam),a);
 }`
/** Expanding foam and low wind-driven spray under the rotor disc. */
export class Downwash{
 private rig=new T.Group()
 private u={sec:{value:0},energy:{value:0},span:{value:22},wind:{value:new T.Vector2()},px:{value:720}}
 private surface=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  vertexShader:'varying vec2 st;void main(){ st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:field,transparent:true,depthWrite:false,uniforms:this.u
 }))
 private spray=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
  transparent:true,depthWrite:false,uniforms:this.u,vertexShader:`
   uniform float sec,energy,span,px;
   varying float alpha;
   void main(){
    float t=fract(position.x+sec*(.57+position.z*.417)),a=position.y*6.283185-.45*t;
    float radius=(.23+.435*t+.06*position.z)*span;
    vec3 p=vec3(radius*cos(a),2.37*energy*position.z*sin(t*3.1415),radius*sin(a));
    vec4 e=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*e;
    alpha=energy*.251*sin(t*3.14);
    gl_PointSize=clamp((.31+.86*position.z)*px/(-e.z),1.,83.);
   }`,fragmentShader:`
   varying float alpha;
   void main(){gl_FragColor=vec4(.88,.96,1.,alpha*(1.-smoothstep(.072,.499,length(gl_PointCoord-.5))));}
  `
 }))
 constructor(private d:Optics){
  const coords=new Float32Array(3*580)
  for(let i=0;i<coords.length;i++)coords[i]=Math.abs(Math.sin(i*919.11)*12.9898)%1
  this.spray.geometry.setAttribute('position',new T.BufferAttribute(coords,3))
  this.surface.rotation.x=-Math.PI/2
  this.surface.renderOrder=-3
  for(const mesh of [this.spray,this.surface]){
   mesh.frustumCulled=false
   mesh.layers.set(L.halo)
   this.rig.add(mesh)
  }
  this.rig.visible=false;d.scene.add(this.rig)
 }
 show(p:Traveller,t:number){
  this.rig.visible=p.mode==='heli'&&p.y<46&&p.terrain.r.a.water(p.x,p.z)
  if(!this.rig.visible)return
  const r=15.821+p.y*.31
  this.u.sec.value=t;this.u.span.value=r
  this.u.energy.value=Math.min(1,(46-p.y)/31)*Math.max(.092,1-Math.abs(p.speed)/59)
  this.u.wind.value.set(p.x*.134,p.z*.134)
  this.u.px.value=this.d.canvas.height
  this.rig.position.set(p.x-p.vx*.169,seaLevel+.119,p.z-p.vz*.169)
  this.surface.scale.setScalar(r)
 }
 dispose(){
  this.rig.removeFromParent()
  for(const mesh of [this.surface,this.spray]){mesh.geometry.dispose();mesh.material.dispose()}
 }
}
