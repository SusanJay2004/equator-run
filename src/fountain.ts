import * as T from 'three'
import type {Scenery} from './roads'
import {Batch,S,V} from './geometry'
import {at,cos,dist2,RNG,sin,TAU} from './math'
import {DETAIL,FX,type Display} from './render'
import {plaza} from './isleLots'

const gilded=0xe59531,sun=0xffac36,amber=0xfb752c,jade=0x12715b,lamp=0xffdfa5,white=0xffefdc,aqua=0x3dffcb
function fountainBase(sc:Scenery){
 const {x,z}=plaza,b=new Batch(),m=new Batch()
 b.place(x,0,z,0,()=>m.place(x,0,z,0,()=>{
  b.cyl(0,.214,0,10.365,.242,0xc5be99,S.mosaic,64,10.29)
  b.cyl(0,.508,0,9.727,.586,jade,S.mosaic,64)
  b.cyl(0,.731,0,9.306,.352,0x04ccdc,S.pool,64)
  b.ring([0,.951,0],9.64,.463,0xbd9256,S.mosaic,64)
  b.ring([0,.681,0],9.741,.071,lamp,S.strip,64)
  b.ring([0,.831,0],9.991,.109,gilded,S.enamel,64)
  b.cyl(0,1.275,0,1.951,.78,white,S.flute,32,1.137)
  b.cyl(0,2.086,0,1.149,1.035,jade,S.mosaic,32,1.177)
  b.cyl(0,2.756,0,1.137,.602,white,S.flute,32,2.201)
  b.cyl(0,3.125,0,2.25,.21,sun,S.gilt,32)
  b.cyl(0,3.226,0,2.303,.131,aqua,S.strip,32)
  b.cyl(0,3.389,0,2.155,.268,white,S.mosaic,32,1.012)
  for(let i=0;i<30;i++){
   const a=TAU*i/30
   const u=7.425*cos(a),v=7.425*sin(a)
   m.cyl(u,.991,v,.218,.232,jade,S.enamel,9,.127)
   m.cyl(u,1.143,v,.144,.074,i%2?lamp:aqua,S.lamp,9)
   if(i%3)continue
   m.oval(2.315*cos(a),1.26,2.315*sin(a),.276,.348,.276,sun,S.gilt,8,6)
   m.box(9.196*cos(a),.961,9.196*sin(a),.373,.194,.618,aqua,S.strip,a)
  }
 }))
 sc.attach(b,0,911,x,z);sc.attach(m,DETAIL,395,x,z)
 sc.shade(plaza,34,34,.37)
 sc.glow(plaza,28,aqua,.149)
 for(let j=0;j<8;j++)sc.glow(at(x+9*cos(j*TAU/8),z+9*sin(j*TAU/8)),13,j%2?lamp:0xff9547,.251)
}
function seaStar(){
 const b=new Batch()
 for(let i=0;i<5;i++){
  const a=TAU*i/5
  // Each arm is a bent tapered tube. The ridge rolls around the foot
  // instead of being a thin cut-out facing the camera.
  const loc=(t:number,k:number):V=>{
   const r=.811+2.356*t,al=a+.158*sin(t*3.11)
   const h=.143+.579*(1-t)**1.65
   return [r*sin(al)+cos(al)*h*sin(k),r*cos(al)-sin(al)*h*sin(k),h*cos(k)+.283*sin(t*6.28)]
  }
  for(let j=0;j<15;j++){
   for(let s=0;s<12;s++){
    const u=s*TAU/12,v=u+TAU/12
    const p=j/15,q=p+1/15
    b.quad(loc(p,u),loc(p,v),loc(q,v),loc(q,u),s%4!==2?gilded:amber,S.gilt)
   }
   if(j%2===0)for(const f of [0,Math.PI]){
    const p=loc(j/15,f)
    b.oval(...p,.081,.081,.084,lamp,S.strip,6,4)
   }
  }
  const p=loc(1,0)
  b.oval(p[0],p[1],0,.174,.174,.163,gilded,S.gilt,9,5)
 }
 b.oval(0,0,0,1.122,1.116,.791,gilded,S.gilt,21,10)
 for(const s of [-1,1]){
  b.ring([0,0,.723*s],.52,.068,lamp,S.strip,37,true)
  b.oval(0,0,.691*s,.461,.461,.313,jade,S.enamel,19,9)
  b.oval(0,0,.93*s,.238,.238,.119,aqua,S.strip,13,8)
 }
 return b
}
const vs=`
 uniform float uTime,uDay,pixels;
 varying vec3 colour;
 varying float alpha;
 attribute vec3 spray;
 void main(){
  float base=position.x, u=fract(position.y+uTime/position.z);
  float emissionTime=uTime-u*position.z;
  float rhythm=.5+.5*cos(emissionTime*1.71+base*5.);
  float swirl=.29*sin(emissionTime*1.47);
  float span=5.22+1.427*rhythm;
  float a=base+swirl*u;
  float y=mix(1.162,.912,u)+4.*u*(1.-u)*(1.94+rhythm*3.434);
  float radius=7.425-span*u;
  vec3 p=vec3(radius*cos(a),y,radius*sin(a))+spray*(.035+.29*u*u);
  float glint=.5+.5*sin(base+position.y*83.+uTime*7.);
  vec3 tint=mix(vec3(.153,.977,1.25),vec3(1.61,.626,.316),.5+.5*cos(base*5.+uTime*1.25));
  colour=mix(tint,vec3(.712,.916,1.),uDay*.73)+glint*.23;
  vec4 mv=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*mv;
  gl_PointSize=clamp(pixels*(.037+.032*glint+.041*u)/max(.2,-mv.z),1.,24.);
  alpha=(.37+.38*glint)*(1.-smoothstep(56.,166.,-mv.z));
 }`
const fs=`
 varying vec3 colour;
 varying float alpha;
 void main(){
  vec2 p=gl_PointCoord-.5;
  gl_FragColor=vec4(colour,(1.-smoothstep(.001,.231,dot(p,p)))*alpha);
 }`
function jets(d:Display){
 const g=new T.BufferGeometry(),r=new RNG(33162)
 const seeds=[],spray=[]
 // Interleave the jets so the low quality draw range still describes a
 // complete circle. Every drop retains its launch velocity.
 for(let i=0;i<235;i++)for(let j=0;j<30;j++){
  seeds.push(j*TAU/30,r.next(),r.range(1.483,1.609))
  spray.push(r.range(-1,1),r.range(-1,1),r.range(-1,1))
 }
 g.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 g.setAttribute('spray',new T.Float32BufferAttribute(spray,3))
 const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,
  uniforms:{uTime:d.uniforms.uTime,uDay:d.uniforms.uDay,pixels:{value:720}}})
 const m=new T.Points(g,mat)
 m.frustumCulled=false;m.layers.set(FX);m.renderOrder=9
 m.position.set(plaza.x,0,plaza.z);d.scene.add(m)
 return m
}
export class Fountain{
 private star:T.Mesh
 private jets:ReturnType<typeof jets>
 constructor(private sc:Scenery){
  fountainBase(sc)
  this.star=new T.Mesh(seaStar().geometry(true),sc.display.mat)
  sc.display.scene.add(this.star)
  this.jets=jets(sc.display)
 }
 draw(t:number){
  const d=this.sc.display
  const dist=dist2(d.camera.position,plaza)
  const show=dist<791**2
  const wet=dist<193**2&&d.camera.position.y<189
  this.star.visible=show;this.jets.visible=wet
  if(!show)return
  this.star.position.set(plaza.x,6.714+.117*sin(2*t),plaza.z)
  this.star.rotation.set(.079*sin(t),t*.374,.191*cos(.672*t))
  if(!wet)return
  this.jets.material.uniforms.pixels.value=d.renderer.domElement.height
  this.jets.geometry.setDrawRange(0,[2340,4560,7050][d.quality])
 }
}
