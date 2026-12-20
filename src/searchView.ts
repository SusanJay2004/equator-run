import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,dist2,lerp,max,min,mix,offset,sin,TAU} from './math'
import {FX,SMALL,Display} from './render'
import type {Game} from './game'
import {firstCover,Eye} from './urbanSight'
import {echoTime} from './nightwatch'

const navy=0x17263b,carbon=0x101a25,ivory=0xdfebdd,metal=0x596a78,gold=0xffae26
const arms=[[-1.97,-1.536],[1.97,-1.536],[-2.53,.39],[2.53,.39],[-1.627,2.38],[1.627,2.38]]
const shaft=([x,z]:number[]):V=>[x,.475,z]
function airframe(){
 const b=new Batch()
 b.oval(0,.09,.16,1.125,.716,2.138,navy,S.paint,28,15)
 b.oval(0,.223,-1.014,.885,.511,1.133,carbon,S.window,24,12)
 b.oval(0,.413,-.293,.907,.406,1.531,ivory,S.paint,32,9)
 b.oval(0,-.138,.436,.956,.533,1.491,metal,S.paint,24,12)
 b.box(0,-.354,-1.242,.85,.315,.937,navy,S.rubber)
 b.tube([0,.331,1.33],[0,.698,3.1],.449,ivory,S.paint,12,.154)
 b.box(0,.685,2.86,.334,.107,.392,gold,S.paint)
 b.tube([0,.688,3.08],[0,1.355,3.29],.164,navy,S.paint,10,.074)
 b.box(0,1.395,3.3,.16,.103,.245,0xf94436,S.red)
 for(const s of [-1,1]){
  b.box(s*.946,.119,.009,.102,.133,1.739,gold,S.paint)
  b.box(s*1.023,.072,.141,.041,.384,1.248,navy,S.paint)
  b.label(s*1.05,.135,.248,.899,.237,s*Math.PI/2,36,false)
  b.beam([s*.806,.441,-.171],[s*.296,.686,-1.403],.061,navy,S.rubber)
  b.tube([s*.646,-.286,-1.19],[s*1.129,-1.047,-.816],.061,ivory,S.paint,10)
  b.tube([s*.646,-.271,1.26],[s*1.129,-1.047,.796],.061,ivory,S.paint,10)
  b.tube([s*1.129,-1.042,-1.275],[s*1.129,-1.042,1.203],.069,carbon,S.rubber,10)
  b.tube([s*1.129,-1.044,-1.26],[s*1.129,-.911,-1.507],.063,metal,S.chrome,8,.056)
  b.tube([s*.419,-.11,-1.932],[s*.382,-.115,-2.093],.102,0xe2fcff,S.front,10,.083)
  for(let j=0;j<4;j++)b.box(s*(.377-j*.034),.452,1.51+j*.137,.448,.143,.065,carbon,S.grate)
  b.oval(s*.793,.365,-1.089,.112,.064,.41,s>0?0x146dff:0xff441d,s>0?S.blue:S.red,12,6)
  b.tube([s*.554,.49,1.417],[s*.666,1.086,1.446],.029,carbon,S.matte,6,.012)
 }
 for(const arm of arms){
  const [x,z]=arm,s=Math.sign(x),a=shaft(arm),base:V=[s*.312,.171,z*.536]
  b.tube(base,a,.196,navy,S.paint,10,.147)
  b.tube([s*.658,.036,z*.581+.386],a,.084,metal,S.paint,8,.046)
  b.cyl(x,.433,z,.252,.296,carbon,S.rubber,14,.184)
  b.cyl(x,.539,z,.216,.112,gold,S.paint,14)
  b.cyl(x,.646,z,.128,.142,metal,S.chrome,12)
  // Closed composite rotor guards with strips of aviation lights.
  for(let j=0;j<32;j++){
   const at=(i:number,y:number,r=.965):V=>[x+r*cos(i*TAU/32),y,z+r*sin(i*TAU/32)]
   const m=abs(j-(s>0?0:16)),color=m<=2||m>=30?gold:ivory
   b.quad(at(j,.528),at(j,.677),at(j+1,.677),at(j+1,.528),color,S.paint)
   if(m<=2||m>=30)b.quad(at(j,.602,.974),at(j,.652,.974),at(j+1,.652,.974),at(j+1,.602,.974),s>0?0x47fff4:0xff4521,s>0?S.blue:S.red)
   if(j%8===0)b.tube(a,at(j,.531),.027,carbon,S.rubber,6)
  }
 }
 return b.geometry()
}
function blade(){
 const b=new Batch()
 b.oval(0,0,0,.176,.061,.176,navy,S.paint,12,6)
 for(let j=0;j<3;j++){
  const h=j*TAU/3
  const p=(r:number,w:number,y:number):V=>[cos(h)*r-sin(h)*w,y,sin(h)*r+cos(h)*w]
  b.quad(p(.08,-.051,.012),p(.863,.06,.014),p(.841,.219,-.014),p(.132,.083,-.041),carbon,S.rubber)
  b.quad(p(.843,.064,.014),p(.914,.084,.014),p(.892,.212,-.012),p(.837,.216,-.014),gold,S.paint)
 }
 return b.geometry()
}
function optic(){
 const b=new Batch()
 b.oval(0,0,0,.436,.401,.442,carbon,S.paint,18,10)
 b.cyl(0,-.233,0,.349,.319,metal,S.paint,20,.41)
 b.cyl(0,-.391,0,.374,.113,gold,S.paint,20)
 b.cyl(0,-.436,0,.329,.059,carbon,S.rubber,20)
 b.cyl(0,-.464,0,.293,.042,0xfcffff,S.neon,20)
 return b.geometry()
}

// Integrate the illuminated volume along the viewer's ray. The closest
// approach to the beam axis bounds the samples, so looking up the shaft from
// below is brighter than catching it at the edge of the frame.
const column=`
uniform vec3 start,axis;
uniform float extent,width,strength,uTime,uDay,uRain;
uniform vec3 hue;
varying vec3 world;
void main(){
 vec3 o=cameraPosition-start;
 vec3 unitRay=normalize(world-cameraPosition);
 float c=dot(unitRay,axis);
 float h=dot(o,axis);
 vec3 d=unitRay-c*axis;
 vec3 radial=o-h*axis;
 float safeC=abs(c)<.00001?.00001:c;
 float u0=-h/safeC,u1=(extent-h)/safeC;
 float lo=max(0.,min(u0,u1)),hi=max(u0,u1);
 float taper=width/max(.01,extent),base=h*taper+.115;
 float A=dot(d,d)-c*c*taper*taper;
 float B=dot(radial,d)-base*c*taper;
 float C=dot(radial,radial)-base*base;
 float D=B*B-A*C;
 if(D<=0.&&A>=0.)discard;
 if(D>0.){
  float k=sqrt(D);
  if(A>.00001){
   lo=max(lo,(-B-k)/A);
   hi=min(hi,(-B+k)/A);
  }else if(A<-.00001){
   if(c>0.)lo=max(lo,(-B-k)/A);
   else hi=min(hi,(-B+k)/A);
  }
 }
 if(lo>=hi)discard;
 float scatter=0.;
 for(int i=0;i<12;i++){
  float q=mix(lo,hi,(float(i)+.5)/12.);
  float y=clamp((h+c*q)/max(extent,.01),0.,1.);
  float r=max(.04,width*y+.115);
  float edge=length(radial+q*d)/r;
  float haze=1.-smoothstep(.54,1.,edge);
  float mask=1.-smoothstep(.922,1.,y);
  vec3 cell=cameraPosition+unitRay*q;
  float cloud=.912+.088*sin(cell.x*.637+cell.y*.331+cell.z*.247+uTime*1.19);
  scatter+=haze*mask*cloud/(.26+1.52*y);
 }
 float ratio=clamp((hi-lo)/max(.23,width),0.,3.);
 float alpha=clamp(scatter/12.*ratio*strength*(.327+.106*uRain)*(.98-.49*uDay),.0,.313);
 gl_FragColor=vec4(hue,alpha);
}`
const up=new T.Vector3(0,1,0)
const down=new T.Vector3(0,-1,0)
class Column{
 mesh:T.Mesh<T.CylinderGeometry,T.ShaderMaterial>
 constructor(d:Display,warm=false){
  const surface=new T.ShaderMaterial({
   uniforms:{start:{value:new T.Vector3()},axis:{value:new T.Vector3()},extent:{value:0},width:{value:0},strength:{value:0},
    hue:{value:warm?new T.Vector3(1,.883,.58):new T.Vector3(.626,.827,1)},
    uTime:d.uniforms.uTime,uRain:d.uniforms.uRain,uDay:d.uniforms.uDay},
   vertexShader:`varying vec3 world;
   void main(){
    vec4 q=modelMatrix*vec4(position,1.);
    world=q.xyz;
    gl_Position=projectionMatrix*viewMatrix*q;
   }`,
   fragmentShader:column,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide
  })
  surface.forceSinglePass=true
  this.mesh=new T.Mesh(new T.CylinderGeometry(1,.018,1,42,1,false).translate(0,.5,0),surface)
  this.mesh.renderOrder=24;this.mesh.layers.set(FX);d.scene.add(this.mesh)
 }
 hide(){this.mesh.visible=false}
 light(from:Eye,to:Eye,width:number,power:number){
  const m=this.mesh,u=m.material.uniforms,v:T.Vector3=u.axis.value
  m.visible=power>.02
  if(!m.visible)return
  m.position.set(from.x,from.y,from.z)
  u.start.value.copy(m.position)
  v.set(to.x,to.y,to.z).sub(m.position)
  const h=u.extent.value=v.length()
  v.normalize()
  u.width.value=width
  u.strength.value=power*.647
  m.scale.set(width,h,width)
  m.quaternion.setFromUnitVectors(up,v)
 }
}
export class SearchView{
 private frame:T.Mesh
 private optic:T.Mesh
 private blade:T.InstancedMesh
 private beam:Column
 private torch:Column
 private orient=new T.Object3D()
 private dir=new T.Vector3()
 constructor(private display:Display){
  this.frame=new T.Mesh(airframe(),display.mat)
  this.optic=new T.Mesh(optic(),display.mat)
  this.blade=display.copies(blade(),arms.length)
  this.frame.add(this.blade);this.blade.frustumCulled=false
  for(const part of [this.optic,this.frame,this.blade])part.layers.set(SMALL)
  display.scene.add(this.frame,this.optic)
  this.beam=new Column(display);this.torch=new Column(display,true)
 }
 update(g?:Game){
  const d=this.display,u=d.uniforms,cam=d.camera.position
  this.beam.hide();this.torch.hide()
  this.frame.visible=this.optic.visible=false
  for(const item of [u.uGimbal,u.uWatchA,u.uWatchB,u.uTorch,u.uPulse])item.value.set(0,0,0,0)
  if(!g?.heat)return
  const patrol=g.patrol,a=patrol.air
  const closest=patrol.units.slice().sort((b,c)=>dist2(cam,b)-dist2(cam,c))
  for(let i=0;i<2;i++){
   const q=closest[i]
   if(q)(i?u.uWatchB:u.uWatchA).value.set(q.x,q.y+1.881,q.z,.93)
  }
  const pt=patrol.echoAt
  if(pt)u.uPulse.value.set(pt.x,pt.y,pt.z,clamp(1-(echoTime-patrol.pulse)*1.12))
  for(const c of closest)if(c.agent){
   const q=c.agent
   const yaw=q.yaw+.68*q.scan
   const origin={...offset(q,yaw,.174,-.074),y:q.y+1.443+.025*sin(q.step)}
   const end=offset(origin,yaw,14.8)
   const target={...end,y:g.w.ground(end)-.41}
   const cut=min(1,firstCover(g.w,origin,target,g.parked))
   if(cut<.04)continue
   const light={...mix(origin,target,cut),y:lerp(origin.y,target.y,cut)}
   u.uTorch.value.set(origin.x,origin.y,origin.z,.947)
   u.uTorchEnd.value.set(light.x,light.y,light.z)
   this.torch.light(origin,light,2.5*cut,.731);break
  }
  if(!a)return
  const o=this.frame
  o.visible=this.optic.visible=true
  o.position.set(a.x,a.y,a.z)
  o.rotation.set(-.008*(a.vx*sin(a.yaw)-a.vz*cos(a.yaw))+.013*sin(g.t*3.2),-a.yaw,clamp(-.009*(a.vx*cos(a.yaw)+a.vz*sin(a.yaw)),-.26,.26)+.018*sin(g.t*2.77),'YXZ')
  for(let i=0;i<arms.length;i++){
   const arm=arms[i]
   this.orient.position.set(arm[0],.729,arm[1])
   this.orient.rotation.y=(i%2===0?1:-1)*a.t*(26+i*1.45)
   this.orient.updateMatrix()
   this.blade.setMatrixAt(i,this.orient.matrix)
  }
  this.blade.instanceMatrix.needsUpdate=true
  const b=a.lamp,e=a.spot
  const dir=this.dir.set(e.x-b.x,e.y-b.y,e.z-b.z).normalize()
  this.optic.position.set(b.x,b.y,b.z)
  this.optic.quaternion.setFromUnitVectors(down,dir)
  const start={x:b.x+dir.x*.482,y:b.y+dir.y*.482,z:b.z+dir.z*.482}
  u.uGimbal.value.set(b.x,b.y,b.z,a.power)
  u.uAxisEnd.value.set(e.x,e.y,e.z)
  u.uAim.value.set(a.aim.x,a.aim.y,a.aim.z,a.radius)
  const ratio=clamp((b.y-e.y)/max(.1,b.y-a.aim.y))
  this.beam.light(start,e,a.radius*ratio,a.power)
 }
}
