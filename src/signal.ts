import * as T from 'three'
import {Batch,S} from './geometry'
import {exhibits,Infiltration,pulseRadius,Scanner,vision} from './harbor'
import {Display,FX} from './render'
import {sin,cos,TAU,P} from './math'
import type {Game} from './game'

const dark=0x192832,white=0xedede2,yellow=0xffb915,orange=0xfe632b,metal=0x516371,cyan=0x37ffed
const segments=44

function flyer(d:Display){
 const rig=new T.Group(),b=new Batch()
 b.oval(0,0,0,.467,.274,.59,dark,S.chrome,12,8)
 b.box(0,.185,.06,.68,.184,.89,white)
 b.box(0,.285,.06,.34,.028,.64,orange)
 b.box(0,-.133,.353,.491,.057,.358,0xff3418,S.neon)
 b.cyl(0,-.264,-.18,.162,.18,metal,S.chrome)
 b.oval(0,-.37,-.25,.221,.204,.243,dark,S.window)
 b.tube([0,-.37,-.41],[0,-.37,-.53],.159,metal,S.chrome,10)
 b.tube([0,-.37,-.532],[0,-.37,-.55],.126,0xff8038,S.neon,12)
 const props:T.Mesh[]=[]
 const rotor=new Batch()
 for(const s of [-1,1]){
  rotor.box(.214*s,0,0,.45,.022,.066,dark,0,.12)
  rotor.box(.433*s,.003,.022*s,.072,.024,.065,yellow)
  b.beam([s*.321,.132,0],[s*.524,-.45,0],.057,metal)
  b.tube([s*.524,-.45,-.304],[s*.524,-.45,.304],.042,dark)
  for(const k of [-1,1]){
   const x=.738*s,z=.62*k
   b.tube([.242*s,0,0],[x,.085,z],.086,white,0,8,.069)
   b.cyl(x,.094,z,.123,.235,dark,S.chrome)
   b.ring([x,.224,z],.533,.056,metal,0,18)
   b.cyl(x,.194,z,.124,.076,k>0?0xff201b:0x99ffff,S.neon)
   b.cyl(x,.265,z,.091,.144,orange,0,8,.049)
  }
 }
 const geom=rotor.geometry()
 for(const x of [-.738,.738])for(const z of [-.62,.62]){
  const r=new T.Mesh(geom,d.mat)
  r.position.set(x,.262,z);rig.add(r);props.push(r)
 }
 rig.add(b.mesh(d.mat))
 const eye=new T.Mesh(new T.SphereGeometry(.108,10,6),new T.MeshBasicMaterial({color:0xffb443}))
 eye.position.set(0,-.37,-.559);rig.add(eye)
 return {rig,props,eye}
}

class SearchLight{
 private data=new T.BufferAttribute(new Float32Array(segments*6*3),3).setUsage(T.DynamicDrawUsage)
 private shader:T.ShaderMaterial
 mesh:T.Mesh
 constructor(){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',this.data)
  this.shader=new T.ShaderMaterial({
   uniforms:{tint:{value:new T.Vector3(1,.37,.04)},center:{value:new T.Vector2()},time:{value:0}},
   vertexShader:`varying vec3 v;void main(){
    v=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`uniform vec3 tint;uniform vec2 center;uniform float time;varying vec3 v;
    void main(){
     float r=distance(v.xz,center);
     float f=r/${vision}.;
     float wash=1.-smoothstep(.8,1.,f);
     float ring=1.-smoothstep(.03,.105,abs(fract(f-time*.74)-.5));
     float beam=mix(.39,.08,smoothstep(.232,.282,v.y));
     gl_FragColor=vec4(tint,beam*wash*(.97+ring*.73)+.03);
    }`,
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending
  })
  this.mesh=new T.Mesh(geo,this.shader)
  this.mesh.frustumCulled=false;this.mesh.renderOrder=3
 }
 update(y:Infiltration,a:Scanner,t:number){
  this.mesh.visible=!a.stun
  if(a.stun)return
  const uniforms=this.shader.uniforms
  uniforms.tint.value.set(1,a.locked?.045:.55,a.locked?.088:.06)
  uniforms.center.value.set(a.x,a.z);uniforms.time.value=t
  const polygon=y.fan(a,segments)
  let cursor=0
  const point=(p:P,height=.222)=>this.data.setXYZ(cursor++,p.x,height,p.z)
  for(let i=1;i<polygon.length-1;i++){
   const l=polygon[i],r=polygon[i+1]
   point(a);point(l);point(r)
   point(a,a.y-.352);point(l);point(r)
  }
  this.data.needsUpdate=true
 }
}
function evidence(id:number){
 const b=new Batch()
 b.box(0,.498,0,1.646,.704,1.092,0x456075,S.grate)
 b.box(0,.921,0,1.721,.153,1.151,dark)
 for(const s of [-1,1]){
  b.box(0,.842,.58*s,1.394,.058,.036,yellow,S.strip)
  for(const k of [-1,1])b.box(s*.75,.576,k*.523,.189,.896,.11,metal,S.chrome)
  b.box(0,.67,s*.554,.68,.224,.037,0x2d4244)
  for(let i=0;i<=id;i++)b.box((i-id*.5)*.12,.68,s*.58,.065,.166,.021,cyan,S.neon)
  b.box(s*.6,.967,0,.081,.119,.95,yellow)
 }
 if(id===0){
  for(let i=0;i<4;i++)b.box(.021*i,1.05+i*.045,0,.584,.043,.72,i%2?white:yellow,0,i*.16)
  for(let i=0;i<5;i++)b.box(.065,1.213,-.25+i*.087,.344,.013,.034,dark,0,.616)
 }else if(id===1){
  for(let i=-1;i<=1;i++){
   b.box(.324*i,1.026,.071*i,.27,.032,.37,white,0,-.15*i)
   b.box(.324*i,1.042,.071*i,.211,.018,.252,i===0?0x221723:0x355877,0,-.15*i)
  }
  b.cyl(.31,1.155,-.21,.096,.294,yellow,0,10)
  b.cyl(.31,1.301,-.21,.096,.048,metal,0,10)
 }else{
  b.box(0,1.327,0,1.038,.617,.166,orange,S.strip)
  for(const s of [-1,1]){
   b.box(0,1.352,.091*s,.965,.3,.019,dark)
   for(const k of [-1,1])b.tube([.24*k,1.348,.094*s],[.24*k,1.348,.118*s],.11,cyan,S.lamp)
  }
 }
 b.ring([0,.239,0],2.84,.047,yellow,S.guide,44)
 return b
}

function antenna(){
 const b=new Batch()
 for(const i of [-1,1]){
  const x=i*9.6
  b.box(x,3.57,0,.55,7.14,.59,dark)
  b.box(x,1,0,.985,2,.943,metal)
  b.box(x,4.36,0,.61,4.18,.639,cyan,S.neon)
  b.box(x,7.11,0,.81,.393,.84,white)
  b.box(x,7.536,0,.25,.639,.19,orange,S.neon)
  b.beam([x,5.51,0],[x-i*1.63,7.13,0],.232,dark)
  for(let j=1;j<19;j++)b.box(j*.471*i,7.073,0,.27,j<5?1.022/j:.361+.334*cos(j*1.4),.581,cyan,S.neon)
 }
 b.box(0,7.085,0,19.4,.477,.294,dark)
 b.box(0,7.08,0,.193,1.73,.533,cyan,S.neon)
 return b
}
export class YardFX{
 private root=new T.Group()
 private units:ReturnType<typeof flyer>[]=[]
 private cones:SearchLight[]=[]
 private crates:T.Mesh[]=[]
 private pulse:T.Mesh
 private portal:T.Mesh
 constructor(d:Display){
  for(let i=0;i<4;i++){
   const unit=flyer(d),cone=new SearchLight()
   this.units.push(unit);this.cones.push(cone)
   this.root.add(unit.rig,cone.mesh)
  }
  for(const [i,q] of exhibits.entries()){
   const m=evidence(i).mesh(d.mat)
   m.position.set(q.x,0,q.z);this.crates.push(m);this.root.add(m)
  }
  this.portal=antenna().mesh(d.mat);this.root.add(this.portal)
  const pulse=new T.Mesh(new T.RingGeometry(.928,1,96),new T.MeshBasicMaterial({color:cyan,side:T.DoubleSide,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
  pulse.rotation.x=-Math.PI/2
  this.pulse=pulse;this.root.add(pulse)
  this.root.traverse(o=>o.layers.set(FX))
  d.scene.add(this.root);this.root.visible=false
 }
 update(g?:Game){
  const j=g?.job,y=j?.yard
  this.root.visible=!!y
  if(!g||!j||!y)return
  const foot=!!g.stealth,t=g.t
  for(const [i,a] of y.guards.entries()){
   const {rig,props,eye}=this.units[i],cone=this.cones[i]
   rig.visible=cone.mesh.visible=foot
   if(!foot)continue
   rig.position.set(a.x,a.y,a.z)
   rig.rotation.set(a.stun?.22:-.067,-a.yaw,a.stun?.29:.04*sin(t*2.21+i),'YXZ')
   eye.material.color.setHex(a.stun?cyan:a.locked?0xff2712:0xffac3d)
   props.forEach((r,k)=>r.rotation.y=t*(a.stun?2.5:52)*(k===0||k===3?1:-1))
   cone.update(y,a,t)
  }
  this.crates.forEach((m,i)=>m.visible=i>=j.index)
  const goal=g.current
  this.portal.visible=goal?.kind==='relay'
  if(this.portal.visible&&goal){
   this.portal.position.set(goal.x,0,goal.z)
   this.portal.rotation.y=y.tuned?Math.PI/2:0
  }
  this.pulse.visible=y.waveAge<1
  if(this.pulse.visible){
   this.pulse.scale.setScalar(pulseRadius*(1-(1-y.waveAge)**2))
   this.pulse.position.set(y.wave.x,.47+sin(y.waveAge*Math.PI)*.43,y.wave.z)
   ;(this.pulse.material as T.MeshBasicMaterial).opacity=(1-y.waveAge)*.99
  }
 }
}
