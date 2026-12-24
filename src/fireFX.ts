import * as T from 'three'
import {clamp,cos,dist2,floor,min,mod,sin,smooth,TAU} from './math'
import {COACH,FX} from './layers'
import type {BlazeDisplay as Display} from './blazePort'
import {acrossWall,offWall,onWall,writeJet,type XYZ} from './swiftRig'
import type {FireShift} from './fireShift'

// All transients share the city's light and turbulence textures. Work in
// camera space for the ribbons so even a thin tail remains visible against
// a bright facade. The jet follows each water packet's actual flight.
const vertex=`
 attribute vec4 cell;
 attribute vec4 rect;
 varying vec2 v;
 varying vec3 spec;
 void main(){
  spec=vec3(cell.w,rect.z,rect.w);
  v=position.xy;
  vec2 s=vec2(sin(rect.w),cos(rect.w));
  vec2 offset=mat2(s.y,s.x,-s.x,s.y)*(position.xy*rect.xy);
  vec4 q=viewMatrix*vec4(cell.xyz,1.);
  q.xy+=offset;
  gl_Position=projectionMatrix*q;
 }`
const fragment=`
 varying vec2 v;
 varying vec3 spec;
 uniform sampler2D noiseMap;
 uniform float tick,uDay;
 float field(vec2 q){
  vec2 noise=texture2D(noiseMap,q).rb;
  vec2 n=texture2D(noiseMap,q*2.871+noise*.058).gr;
  return noise.x*.56+n.y*.248+noise.y*.114+n.x*.078;
 }
 void main(){
  float r=dot(v,v),type=spec.x,d=spec.y,theta=spec.z;
  vec3 rgb;float alpha;
  if(type<.5){
   if(r>1.)discard;
   float f=field(.083*v+.105*theta+vec2(tick*.015,-.033*tick));
   float thick=1.-smoothstep(.23,.98,r+.43-.85*f);
   rgb=mix(vec3(.056,.054,.066),vec3(.278,.297,.321),clamp(f*.84+.12*v.y,0.,1.))*(.711+.68*uDay);
   rgb+=vec3(.173,.032,.005)*max(0.,.48-.813*v.y)*f;
   alpha=thick*.693*d;
  }else if(type<1.5){
   float y=.5+.5*v.y;
   vec2 q=vec2(v.x*.095,.083*y)+vec2(.225*theta,-.232*tick);
   float g=field(q);
   float h=field(1.617*q+vec2(.111,.091*tick));
   float width=1.-abs(v.x+.41*(g-.5)*y);
   float edge=(g*.6+h*.4-.45)*2.14;
   float f=width+.642*edge-pow(y,1.35)*.985-.296;
   f*=smoothstep(.0,.176,y);
   alpha=(.32*width*smoothstep(0.,.213,y)+.911*smoothstep(.037,.214,f))*d;
   alpha*=1.-smoothstep(.79,1.,r*.74+y*.26);
   rgb=mix(vec3(.861,.016,.003),vec3(1.87,.343,.004),smoothstep(-.04,.254,f));
   rgb=mix(rgb,vec3(2.86,1.438,.098),smoothstep(.263,.534,f));
   rgb=mix(rgb,vec3(3.18,2.469,1.024),smoothstep(.545,.877,f));
  }else if(type<2.5){
   if(r>1.)discard;
   float f=field(v*.128-.119*theta+vec2(0.,-.063*tick));
   alpha=(1.-smoothstep(.024,.987,r+(.52-f)*.941))*.563*d;
   rgb=mix(vec3(.512,.668,.734),vec3(.929,.97,1.),f)*(.714+.253*uDay);
  }else if(type<3.5){
   alpha=(1.-smoothstep(.09,1.,r))*d;
   rgb=vec3(2.17,.43,.018)+vec3(1.36,.998,.38)*alpha;
  }else if(type<4.5){
   alpha=(1.-smoothstep(.038,1.,r))*d;
   rgb=vec3(.741,.918,1.069)+alpha*.361;
  }else{
   alpha=.328*pow(max(0.,1.-r),2.)*d;
   rgb=vec3(1.28,.217,.019);
  }
  if(alpha<.012)discard;
  gl_FragColor=vec4(rgb,alpha);
 }`
const count=1456
const random=(x:number)=>mod(sin(x*31.2884)*24371.71,1)
class Plume{
 private coords=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 private shape=new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
 private geo=new T.InstancedBufferGeometry()
 private clock={value:0}
 private n=0
 constructor(d:Display,root:T.Group){
  const {uNoise,uDay}=d.uniforms
  const b=this.geo
  b.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  b.setAttribute('cell',this.coords);b.setAttribute('rect',this.shape)
  b.setIndex([0,1,2,0,2,3]);b.instanceCount=0
  const m=new T.ShaderMaterial({uniforms:{tick:this.clock,noiseMap:uNoise,uDay},
   vertexShader:vertex,fragmentShader:fragment,transparent:true,depthWrite:false})
  const group=new T.Mesh(b,m)
  group.frustumCulled=false;group.layers.set(FX);group.layers.enable(COACH);group.renderOrder=76
  root.add(group)
 }
 add(x:number,y:number,z:number,type:number,w:number,h:number,a:number,r:number){
  const n=this.n
  if(n>=count||a<.019)return
  this.coords.setXYZW(n,x,y,z,type)
  this.shape.setXYZW(n,w,h,a,r)
  this.n++
 }
 submit(t:number){
  this.geo.instanceCount=this.n
  this.clock.value=t
  const used=this.n*4
  for(const attr of [this.coords,this.shape]){
   attr.clearUpdateRanges();attr.addUpdateRange(0,used);attr.needsUpdate=true
  }
  this.n=0
 }
}

// Every link is a narrow core plus a soft shell. Adjacent links are
// disconnected at gaps in the spray and during a rapid pan between windows.
class WaterMesh{
 private b=new T.BufferGeometry()
 private pos=new T.BufferAttribute(new Float32Array(82*16*3),3).setUsage(T.DynamicDrawUsage)
 private last=new T.Vector3()
 private next=new T.Vector3()
 private normal=new T.Vector3()
 private toEye=new T.Vector3()
 private mesh:T.Mesh
 private n=0
 private seen=false
 constructor(parent:T.Group){
  const b=this.b
  b.setAttribute('position',this.pos)
  const idx:number[]=[],tint:number[]=[]
  for(let j=0;j<82;j++)for(let k=0;k<4;k++){
   const i=j*16+k*4,core=k===0
   idx.push(i,i+1,i+2,i+2,i+3,i)
   for(let a=0;a<4;a++)tint.push(core?1.163:.557,core?1.339:.858,core?1.481:.987,core?.918:.185)
  }
  b.setIndex(idx);b.setAttribute('color',new T.Float32BufferAttribute(tint,4))
  b.setDrawRange(0,0)
  this.mesh=new T.Mesh(b,new T.MeshBasicMaterial({
   vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true
  }))
  this.mesh.frustumCulled=false
  this.mesh.layers.set(FX);this.mesh.layers.enable(COACH);this.mesh.renderOrder=77
  parent.add(this.mesh)
 }
 line(q:XYZ,eye:T.Vector3,width:number){
  this.next.set(q.x,q.y,q.z)
  const distance=this.next.distanceToSquared(this.last)
  if(this.seen&&distance<1.836&&distance>.000008&&this.n<82){
   const n=this.normal.subVectors(this.next,this.last).cross(this.toEye.subVectors(eye,this.last)).normalize()
   const push=(i:number,q:T.Vector3,r:number)=>this.pos.setXYZ(i,q.x+n.x*r,q.y+n.y*r,q.z+n.z*r)
   for(let k=0;k<4;k++){
    const w=width*(k===0?.557:1.6+k*.39)
    const j=this.n*16+k*4
    push(j,this.last,w);push(j+1,this.last,-w);push(j+2,this.next,-w);push(j+3,this.next,w)
   }
   this.n++
  }
  this.last.copy(this.next)
  this.seen=true
 }
 submit(){
  this.b.setDrawRange(0,this.n*24);this.mesh.visible=this.n>0
  this.pos.needsUpdate=this.n>0
  this.n=0;this.seen=false
 }
}
export class FireFX{
 private clouds:Plume
 private hose:WaterMesh
 private group=new T.Group()
 private temp={x:0,y:0,z:0}
 private weights=new Float32Array(3)
 constructor(private d:Display){
  this.clouds=new Plume(d,this.group)
  this.hose=new WaterMesh(this.group)
  d.scene.add(this.group)
 }
 show(a?:FireShift){
  const lamps=this.d.uniforms.uBlaze.value as T.Vector4[]
  for(const l of lamps)l.set(0,0,0,0)
  const eye=this.d.camera.position
  this.group.visible=!!a&&dist2(eye,a.call.wall)<684**2
  if(!a||!this.group.visible)return
  const q=this.clouds,t=a.clock,wall=a.call.wall,breeze=a.breeze
  const near=dist2(eye,wall)<128**2,cap=this.d.quality>0
  const fuel=clamp(a.currentHeat*.5)
  this.weights.fill(0)
  for(let i=0;i<a.spots.length;i++){
   const v=a.spots[i]
   const p=onWall(wall,v,.821)
   const wake=v.out<0?0:t-v.out
   const life=clamp(v.heat*1.43+.162)*v.size
   const j=clamp(floor((v.u/a.call.width+.5)*3),0,2)
   const flicker=(.927+.152*sin(21.532*t+i*15.551)+.078*sin(37.161*t-i*3.601))
   const weight=flicker*v.heat
   lamps[j].x+=p.x*weight;lamps[j].y+=p.y*weight;lamps[j].z+=p.z*weight
   this.weights[j]+=weight
   if(v.out<0||wake<8){
    const n=near?(cap?13:7):4
    // Smoke rises for several seconds after the last flame dies.
    for(let k=0;k<n;k++){
     const seed=i*17+k,phase=mod(t*.173+(i*1.39+k*.61803),1)
     const age=phase*5.78
     if(wake>age)continue
     const lift=phase*phase*4+phase*12.69,theta=TAU*random(seed+7)
     const r=(.491+phase*3.339)*(.814+.483*random(seed+44.991))
     const x=p.x+r*.584*sin(theta+.742*t)+breeze*phase*phase*2.624
     const y=p.y+lift+.873
     const z=p.z+r*.423*cos(theta+.462*t)-.376*breeze*phase*phase*2.624
     const f=(.52+.396*life)*(1-smooth(.624,1,phase))*(cap?.758:.817)
     q.add(x,y,z,0,r*1.236,r,f,theta+t*.327)
    }
   }
  }
  for(let i=0;i<3;i++){
   const l=lamps[i],w=this.weights[i]
   if(w>.0001){
    l.multiplyScalar(1/w)
    l.x+=sin(wall.yaw)*1.82;l.y+=.362;l.z-=cos(wall.yaw)*1.82
    l.w=min(1.311,w*.791)
   }
  }
  if(fuel>0&&lamps[0].w<=0)lamps[0].w=.000001
  for(let i=0;i<a.spots.length;i++){
   const v=a.spots[i],p=onWall(wall,v,.872)
   if(v.heat>0){
    const r=v.size*(.381+.629*Math.sqrt(v.heat))
    q.add(p.x,p.y+.37,p.z,5,r*2.975,r*3.102,.95,0)
    for(let j=0;j<(near?4:2);j++){
     const id=i*11+j,theta=.049*sin(t*4.64+id*4.124)-breeze*.021
     const y=r*(.836+.746*random(id+.4)+.176*sin(9.896*t+13.368*id))
     const pos=onWall(wall,{u:v.u+((j%3)-1)*.645*r,y:v.y-.861+y},.676+.112*j)
     q.add(pos.x,pos.y,pos.z,1,r*(j===3?1.116:.859),y+.171,.963,theta)
    }
    if(near)for(let j=0;j<(cap?14:5);j++){
     const k=14*i+j,u=mod(k*.678423+t*(.709+random(k+14.811)*.524),1),s=.19+random(1.788+k)
     const x=p.x+2.61*(random(k+1083)-.5)+.247*sin(u*6+k)+breeze*u*.812
     const z=p.z+2.07*(random(k+235)-.5)-.113*breeze*u
     q.add(x,p.y+.342+u*s*4.589,z,3,.008+.008*s,.025+.052*s,clamp((1-u)*1.51),.435*sin(t*4.3+k))
    }
   }
   const steam=v.out<0?v.wet*.721:1-smooth(0,2.47,t-v.out)
   if(steam>0)for(let k=0;k<6;k++){
    const u=mod(t*.8+i*.34+k*.164,1)
    const r=.23+u
    q.add(p.x+(k%2-.5)*.584+breeze*.211*u,p.y+u*3.23,p.z+.26*cos(i+k*1.31+t),2,r,r,steam*(1-u),k*1.861+u*.412)
   }
  }
  this.spray(a,eye,cap)
  q.submit(t);this.hose.submit()
 }
 private spray(a:FireShift,eye:T.Vector3,cap:boolean){
  const q=this.clouds,t=a.clock,w=a.call.wall
  for(const s of a.water.shots){
   const age=s.age,z=age-s.duration
   const path=clamp(age/s.duration)
   const p=writeJet(s,min(age,s.duration),this.temp)
   if(z<.017)this.hose.line(p,eye,(.063+.021*path)*s.size)
   const seed=floor((t-age)*60+4096)
   if(z<=0){
    for(let j=0;j<(cap?3:2);j++){
     const v=random(seed+31*j),theta=(seed*.7832+j*.27)*TAU
     const r=(.038+path*path*.31)*v*s.size
     const size=(.041+path*.053)*s.size
     q.add(p.x+sin(theta)*r,p.y+cos(theta)*r,p.z+.897*r*sin(theta*.628),4,size,size*(1.3+v),1.112-v*.332,theta)
    }
   }else{
    const pos=s.end,u=acrossWall(w,pos),d=offWall(w,pos)
    const k=clamp(z/.464),fade=1-k
    for(let j=0;j<(cap?6:3);j++){
     const b=seed+j*91.413,angle=random(b)*TAU,r=Math.sqrt(k)*(.33+1.131*random(b+1.916))*s.size
     const pt=onWall(w,{u:u+r*cos(angle),y:p.y-w.y+r*sin(angle)-k*k*1.12},d+random(13.5+b)*k*.913)
     const size=.037+.073*random(b+8.176)
     q.add(pt.x,pt.y,pt.z,4,size*.571,size,fade*.846,angle)
    }
    q.add(p.x,p.y+.23*k,p.z,2,.08+.765*k,.143+.604*k,.223*fade,s.age*1.312)
   }
  }
  if(a.stream&&a.rig.flow>.01)this.hose.line(a.stream.start,eye,.054*a.rig.flow)
 }
}
