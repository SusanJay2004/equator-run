import * as T from 'three'
import {Imprints} from './imprints'
import {onSand} from './tracks'
import {camSlope} from './spiral'
import {abs,along,at,clamp,cos,decay,dist,dist2,floor,heading,lerp,max,min,mix,mod,offset,P,Pose,RNG,sin,smooth,TAU,turn,wrap} from './math'
import {Batch,S,V,Ink,color} from './geometry'
import {docks,garages,helipads,ramps,stations,water,World} from './world'
import {Game} from './game'
import {tapes} from './content'
import {stalls} from './food'
import {kitchens,dining} from './streetLife'
import {awnings} from './eastLots'
import {nearBoutique} from './atelier'
import {Display,FX} from './render'
import {place} from './actors'
import {carShell} from './models'
import {streetBike} from './motorcycle'
import {bikeModel} from './vehicles'
import {rafts,seaGates,seaWidth} from './strait'
import {hall} from './airfield'

class Sprites{
 geo=new T.BufferGeometry()
 pos:T.BufferAttribute
 data:T.BufferAttribute
 rgba:T.BufferAttribute
 count=0
 obj:T.Points
 mat:T.ShaderMaterial
 constructor(public d:Display,additive:boolean,public max=1024){
  this.pos=new T.BufferAttribute(new Float32Array(max*3),3).setUsage(T.DynamicDrawUsage)
  this.data=new T.BufferAttribute(new Float32Array(max*2),2).setUsage(T.DynamicDrawUsage)
  this.rgba=new T.BufferAttribute(new Float32Array(max*4),4).setUsage(T.DynamicDrawUsage)
  this.geo.setAttribute('position',this.pos);this.geo.setAttribute('props',this.data);this.geo.setAttribute('rgba',this.rgba)
  this.mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending,
   uniforms:{screen:{value:900}},
   vertexShader:`attribute vec2 props;attribute vec4 rgba;uniform float screen;varying vec4 tint;varying float shape;
    void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(props.x*screen/max(0.01,-p.z),1.,255.);tint=rgba;shape=props.y;}`,
   fragmentShader:`varying vec4 tint;varying float shape;
    void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float a=1.-smoothstep(.02,1.,d);
     if(shape<.5){a=exp(-5.*d*d)*.7+exp(-22.*d*d)*.35;}
     else if(shape>1.5){a=exp(-d*d*6.)*.48+exp(-24.*abs(q.y))*(1.-smoothstep(0.,.5,abs(q.x)));}
     gl_FragColor=vec4(tint.rgb,a*tint.a);}`
  })
  this.obj=new T.Points(this.geo,this.mat);this.obj.frustumCulled=false;this.obj.layers.set(FX);this.obj.renderOrder=12;d.scene.add(this.obj)
 }
 put(x:number,y:number,z:number,r:number,c:Ink,alpha:number,shape=0){
  if(this.count>=this.max)return
  const i=this.count++,[red,g,b]=color(c)
  this.pos.setXYZ(i,x,y,z);this.data.setXY(i,r,shape);this.rgba.setXYZW(i,red,g,b,alpha)
 }
 upload(){
  this.geo.setDrawRange(0,this.count)
  this.mat.uniforms.screen.value=this.d.height
  this.pos.needsUpdate=this.rgba.needsUpdate=this.data.needsUpdate=true;this.count=0
 }
}
type Puff={fall?:number;x:number;y:number;z:number;vx:number;vy:number;vz:number;size:number;life:number;initial:number;c:number;alpha:number;glow:boolean}
export class Effects{
 flames:Sprites;smoke:Sprites
 particles:Puff[]=[]
 private rng=new RNG(8501)
 private rain:T.LineSegments
 private tyre:T.LineSegments
 private tyreData:T.BufferAttribute
 private tyreIndex=0
 private last:P[]=[]
 private prevDamage=0
 private shore:Imprints
 private ghost:T.Mesh<T.BufferGeometry,T.ShaderMaterial>
 private ghostId=0
 private markers:T.InstancedMesh
 private gate:T.Group
 private arrow:T.Mesh
 private tapes:T.Mesh[]=[]
 private guide:T.InstancedMesh
 private time=0
 private lights:V[]=[]
 private lastX=1e6;private lastZ=1e6
 private poles:V[]=[]
 constructor(public d:Display,public w:World){
  this.shore=new Imprints(d)
  this.flames=new Sprites(d,true);this.smoke=new Sprites(d,false,384)
  const b=new Batch()
  b.box(0,0,0,1.14,.74,.158,0xffae42,S.strip)
  for(const s of [-1,1]){
   b.box(0,0,s*.086,.98,.45,.024,0x1a2e39)
   for(const x of [-.27,.27])b.tube([x,.018,s*.09],[x,.018,s*.107],.109,0xc6fff1,S.neon,10)
   b.box(0,.29,s*.095,1.035,.073,.043,0xff5343,S.lamp)
  }
  const tape=b.mesh(d.mat)
  for(const a of tapes){
   const obj=tape.clone();obj.layers.set(FX);obj.position.set(a.x,a.sea?-.48:w.ground(a)+1.31,a.z)
   this.tapes.push(obj);d.scene.add(obj)
  }
  const m=new Batch()
  m.ring([0,0,0],3.6,.18,0x18d3c9,S.guide,30)
  m.ring([0,0,0],3.82,.061,0x9ee7d5,S.guide,30)
  this.markers=d.copies(m.geometry(),38)
  this.markers.layers.set(FX);this.markers.frustumCulled=false;d.scene.add(this.markers)
  const gate=this.gate=new T.Group()
  const a=new Batch()
  for(const s of [-1,1]){
   a.box(s*7.6,1.77,0,.178,3.51,.2,0xffad36,S.neon)
   a.box(s*7.6,3.53,0,.23,.54,.23,0xffefab,S.neon)
   for(let i=0;i<3;i++)a.beam([s*7.56,i*.61+.67,0],[s*7.08,i*.61+.47,0],.138,0xffb32c,S.neon)
  }
  a.box(0,.065,0,15.3,.064,.21,0xffb635,S.guide)
  const frame=a.mesh(d.mat);gate.add(frame)
  const curtain=new T.Mesh(new T.PlaneGeometry(15.2,3.82),new T.ShaderMaterial({
   vertexShader:`varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 t;void main(){float a=pow(1.-t.y,3.)*.31+pow(abs(t.x-.5)*2.,7.)*(1.-t.y)*.36;gl_FragColor=vec4(1.,.46,.045,a);}`,
   side:T.DoubleSide,transparent:true,blending:T.AdditiveBlending,depthWrite:false
  }))
  curtain.position.y=1.93;gate.add(curtain)
  const ar=new Batch()
  for(const s of [-1,1]){
   ar.beam([s*1.26,.75,0],[0,-.178,0],.25,0xffae27,S.neon)
   ar.beam([s*.93,1.08,0],[0,.394,0],.12,0xffedbd,S.guide)
  }
  this.arrow=ar.mesh(d.mat);gate.add(this.arrow)
  gate.traverse(o=>o.layers.set(FX));d.scene.add(gate)
  const chevron=new Batch()
  for(const sign of [-1,1])chevron.quad([sign*.57,0,.16],[sign*.57,0,.47],[0,0,.054],[0,0,-.32],0xffcf69,S.guide)
  this.guide=d.copies(chevron.geometry(),38)
  this.guide.frustumCulled=false;this.guide.layers.set(FX);d.scene.add(this.guide)
  this.ghost=new T.Mesh(carShell(0,0x2ffcef,false).geometry(),new T.ShaderMaterial({
   transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   uniforms:{phase:{value:0},opacity:{value:1}},
   vertexShader:`varying float rim;varying vec3 point;
    void main(){
     vec4 q=modelViewMatrix*vec4(position,1.);
     point=position;
     rim=pow(1.-abs(dot(normalize(normalMatrix*normal),normalize(q.xyz))),2.);
     gl_Position=projectionMatrix*q;
    }`,
   fragmentShader:`uniform float opacity,phase;varying float rim;varying vec3 point;
    void main(){
     float roll=fract(point.y*.65-phase*.48);
     float scan=smoothstep(.91,.99,roll);
     float lines=.5+.5*sin(point.y*145.-phase*6.);
     vec3 glow=mix(vec3(.003,.42,.62),vec3(.25,2.8,2.4),rim+.3*scan);
     gl_FragColor=vec4(glow,opacity*(.093+.13*lines+.21*scan+.56*rim));
    }`
  }))
  this.ghost.layers.set(FX);d.scene.add(this.ghost)
  const g=new T.BufferGeometry(),base=new T.BufferAttribute(new Float32Array(2700*6),3)
  for(let i=0;i<2700;i++){
   const x=this.rng.range(-29,29),y=this.rng.range(-14,14),z=this.rng.range(-29,29)
   base.setXYZ(i*2,x,y,z);base.setXYZ(i*2+1,x,y,z)
  }
  g.setAttribute('position',base)
  this.rain=new T.LineSegments(g,new T.ShaderMaterial({uniforms:{time:{value:0},weight:{value:0},numRoofs:{value:0},roofs:{value:new Float32Array(32*4)}},
   vertexShader:`uniform float time,weight;
   uniform int numRoofs;
   uniform vec4 roofs[32];
   varying float a;void main(){
   vec3 p=position+vec3(time*3.2,-time*28.,time*2.1);
   p=mod(p-cameraPosition+vec3(29.,14.,29.),vec3(58.,28.,58.))-vec3(29.,14.,29.);
   p+=float(gl_VertexID%2)*vec3(.097,-.86,.061);
   a=weight*(1.-smoothstep(14.,29.,length(p)))*.42;
   vec3 q=cameraPosition+p;
   if(q.y<4.16){
    for(int i=0;i<32;i++){
     if(i>=numRoofs)break;
     vec4 roof=roofs[i];
     if(all(greaterThan(q.xz,roof.xy))&&all(lessThan(q.xz,roof.zw))){a=0.;break;}
    }
   }
   gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}`,
   fragmentShader:`varying float a;void main(){gl_FragColor=vec4(.64,.82,1.,a);}`,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
  this.rain.frustumCulled=false;this.rain.layers.set(FX);d.scene.add(this.rain)
  const tracks=new T.BufferGeometry()
  this.tyreData=new T.BufferAttribute(new Float32Array(1800*6),3).setUsage(T.DynamicDrawUsage)
  tracks.setAttribute('position',this.tyreData)
  this.tyre=new T.LineSegments(tracks,new T.LineBasicMaterial({color:0x080b11,opacity:.45,transparent:true,depthWrite:false}))
  this.tyre.frustumCulled=false;this.tyre.layers.set(FX);d.scene.add(this.tyre)
  for(const e of w.road.edges){
   if(e.kind===2)continue
   for(let s=29;s<e.length-16;s+=30)for(const i of [-1,1]){
    const q=offset(e.a,e.yaw,s,i*(e.kind?7:8.66))
    this.poles.push([q.x,w.ground(q)+9.55,q.z])
   }
  }
 }
 hide(){
  this.shore.clear()
  this.markers.count=this.guide.count=0
  this.gate.visible=this.rain.visible=this.tyre.visible=this.ghost.visible=false
  this.flames.obj.visible=this.smoke.obj.visible=false
  for(const m of this.tapes)m.visible=false
 }
 update(g:Game,dt:number,photo=false,rain=g.rain){
  this.tyre.visible=this.flames.obj.visible=this.smoke.obj.visible=true
  const p=g.p,t=g.t
  const darkness=1-this.d.uniforms.uDay.value*.86
  this.time=t
  const camera=this.d.camera.position
  const shelter=dist2(camera,hall)<59**2&&camera.y<24||nearBoutique(camera)&&camera.y<5.5||p.rail?.aboard&&p.rail.view<3
  this.rain.visible=rain>.06&&!shelter
  const shader=this.rain.material as T.ShaderMaterial
  shader.uniforms.time.value=t;shader.uniforms.weight.value=rain
  // Suppress individual drops under the arcades. From a shop doorway the
  // storm should still be visible on the other side of the kerb.
  let nearby=0
  if(this.rain.visible&&camera.x>1460&&camera.y<19)for(const a of awnings){
   if(camera.x<a[0]-31||camera.x>a[2]+31||camera.z<a[1]-31||camera.z>a[3]+31)continue
   shader.uniforms.roofs.value.set(a,4*nearby++)
   if(nearby===32)break
  }
  shader.uniforms.numRoofs.value=nearby
  this.rain.geometry.setDrawRange(0,2*floor(2700*rain))
  this.ghost.visible=!!g.ghost
  if(g.ghost){
   if(this.ghostId!==g.ghostModel){
    this.ghostId=g.ghostModel
    this.ghost.geometry.dispose()
    this.ghost.geometry=(this.ghostId===bikeModel?streetBike(0x2ffcef,true):carShell(this.ghostId,0x2ffcef,false)).geometry()
   }
   place(this.ghost,g.ghost)
   this.ghost.rotation.order='YXZ';this.ghost.rotation.x=g.lab?camSlope(g.ghost,g.ghost.y,g.ghost.yaw,1):0
   const u=this.ghost.material.uniforms
   u.phase.value=t
   u.opacity.value=smooth(.6,4.2,dist(p,g.ghost))
  }
  const cam=this.d.camera.position
  const factor=clamp(dt*42,.2,2.3)
  if((cam.x-this.lastX)**2+(cam.z-this.lastZ)**2>34*34){
   this.lastX=cam.x;this.lastZ=cam.z
   this.lights=this.poles.filter(q=>(q[0]-cam.x)**2+(q[2]-cam.z)**2<228**2)
  }
  for(const [x,y,z] of this.lights)this.flames.put(x,y-.16,z,7,0xffca83,.41*darkness,2)
  for(const q of kitchens){
   if(dist2(q,cam)>112**2)continue
   for(const side of [-1,1]){
    const pot=offset(q,q.yaw,1.79,-1.85+side*.48)
    for(let i=0;i<7;i++){
     const f=mod(t*.87+i/7,1)
     this.smoke.put(pot.x+sin(t*3+f*4)*f*.19,1.74+f*1.13,pot.z+.13*f,.65+f*.53,0xfff3ed,.16*(1-f),1)
    }
    const lamp=offset(q,q.yaw,2.1,side*3.42)
    this.flames.put(lamp.x,2.34,lamp.z,2.15,0xff8834,.67*darkness)
   }
  }
  for(const q of dining)if(dist2(q,cam)<22**2){
   for(let i=0;i<8;i++){
    const f=mod(t*.841+i*.441,1)
    const x=q.x+(i%2?1:-1)*.377,z=q.z+(i%4<2?-1:1)*.377
    this.smoke.put(x+.047*f*sin(t*5+f*4),1.22+f*.51,z+f*.06,.193+f*.206,0xfff2dd,.137*(1-f),1)
   }
  }
  const car=p.mode==='car',boat=p.mode==='boat'&&!p.ski,heli=p.mode==='heli'
  this.shore.update(p,t,dt>0)
  const sand=!p.deck&&p.y<1&&onSand(p)
  if(p.mode==='foot'&&p.swim>.17){
   const pace=clamp(p.speed/2.8),y=p.deck?p.y+.068:p.y>-.143?p.y+.027:-1.676
   for(const side of [-1,1]){
    const phase=p.step+(side===1?0:Math.PI),hand=offset(p,p.yaw,.233+.373*cos(phase),side*.473)
    const strength=pace*(.5+.5*sin(phase))**2*p.swim
    for(let j=0;j<6;j++){
     const k=t*1.386+j*1.723
     const q=offset(hand,p.yaw,-j*.112+.078*sin(4*k),.186*cos(k*3))
     this.smoke.put(q.x,y+.029+.083*sin(k)**2,q.z,.113+.223*strength,0xddffff,(.14+.427*strength)*p.swim,1)
    }
    if(dt&&this.rng.chance(.95*factor*strength))for(let j=0;j<4;j++){
     const r=this.rng
     this.particles.push({...hand,y,life:.49,initial:.49,size:r.range(.032,.094),c:0xf1ffff,glow:false,alpha:.942,
      vx:r.range(-1.08,1.08),vy:r.range(1.432,3.264),vz:r.range(-1.08,1.08),fall:11.34})
    }
   }
  }
  if(car&&!p.air){
   const curr:P[]=[]
   if(p.bicycle){
    const lamp=offset(p,p.yaw,-.258,-.875*sin(p.roll))
    const strength=g.braking>.2?.83:sin(g.t*13)>.034?.421:.093
    this.flames.put(lamp.x,p.y+.884*cos(p.roll),lamp.z,.431,0xff2d11,strength,2)
   }else for(const side of [-1,1]){
    const q=p.sidecar?offset(p,p.yaw,side<0?-.218:-.641,side<0?-.859:.431):offset(p,p.yaw,p.bike?-.727:-1.48,side*(p.bike?.037:.87))
    curr.push(q)
    if(sand){
     if((!p.bike||side>0)&&dt&&p.kmh>9&&this.rng.chance(.786*factor)){
      const high=clamp(p.kmh/91)
      this.puff(q,p.y+.157,.391+.731*high,0xe4cca3,(.183+.319*high)*(1-.521*g.wet),false)
     }
    }else if(p.skid>.26){
     if(dt&&this.rng.chance(factor*.78))this.puff(q,p.y+.28,.78,0xb9c4cc,.41,false)
     const last=this.last[side<0?0:1]
     if(last&&dist(last,q)<5){
      for(let i=0;i<4;i++){
       const a=offset(q,p.yaw,0,(i-1.5)*.047),b=offset(last,p.yaw,0,(i-1.5)*.047)
       this.tyreData.setXYZ(this.tyreIndex++%3600,a.x,p.y+.08,a.z)
       this.tyreData.setXYZ(this.tyreIndex++%3600,b.x,p.y+.08,b.z)
      }
      this.tyreData.needsUpdate=true
     }
    }else if(g.wet>.48&&p.kmh>70&&dt&&this.rng.chance(.47*factor))this.puff(q,p.y+.12,.43,0xb0cede,.25,false)
    if(p.sidecar){
     const right=side>0,tail=offset(p,p.yaw,-.95,right?.431:-.377)
     this.flames.put(tail.x,p.y+(right?.561:.49),tail.z,.523,0xe93b0a,.32+.6*g.braking,2)
     if(right&&p.boosting)for(let i=0;i<4;i++){
      const a=offset(p,p.yaw,-1-.123*i,.602)
      this.flames.put(a.x,p.y+.227,a.z,.366-.053*i,i<2?0xecfaef:0x53e6ce,.82-.123*i,0)
     }
     continue
    }
    const tail=offset(p,p.yaw,p.bus?-6.09:p.bike?-.932-.84*p.wheelie:-2.43,(p.bus?.991:p.bike?.063:.648)*side-(p.bike?.86*sin(p.roll):0))
    if(!p.bike||side>0)this.flames.put(tail.x,p.y+(p.bike?.938*cos(p.roll)-.117*p.wheelie:.883),tail.z,p.bike?.92:1.67,0xff1f0a,.38+.61*g.braking,2)
    if(p.bike&&side<0)continue
    if(p.boosting)for(let i=0;i<5;i++){
     const a=p.bike?offset(p,p.yaw,-.82-.142*i-.58*p.wheelie,.261-.56*sin(p.roll)):offset(tail,p.yaw,-.19*i)
     this.flames.put(a.x,p.y+(p.bike?.573*cos(p.roll)-(.12+.151*i)*p.wheelie+.03*i+.25*sin(p.roll):.31),a.z,(.85-i*.12)*(p.bike?.63:1),i<2?0xc1fafa:0x22a5ff,.92-i*.13,0)
    }
   }
   this.last=sand?[]:curr
  }else this.last=[]
  if(boat&&!g.matinee&&abs(p.speed)>1)for(const s of [-1,1]){
   for(let i=0;i<2;i++){
    const q=offset(p,p.yaw,-2.1-i*1.44,s*1.17)
    if(dt)this.puff(q,-1.45,1.58,0xccf5ff,.79,false,true)
   }
  }
  const race=g.job?.sea,rescue=g.job?.rescue
  if(race){
   for(const v of race.rivals)if(!v.finish&&v.p.speed>1&&dist2(v.p,p)<212**2)for(const s of [-1,1]){
    const q=offset(v.p,v.p.yaw,-3.26,s*1.19)
    if(dt)this.puff(q,-1.41,1.68,0xc6f6ff,.762,false,true)
   }
   const gate=seaGates[g.job!.index]
   if(gate)for(const side of [-1,1]){
    const q=offset(gate,gate.yaw,0,seaWidth*side)
    this.flames.put(q.x,4.2,q.z,10,0xffbd4a,.74,2)
    if(race.surge>0){
     const a=offset(p,p.yaw,-3.57,side*.841)
     this.flames.put(a.x,-.86,a.z,2.98,0x49fff2,race.surge*.58)
    }
   }
  }
  if(rescue&&!rescue.home){
   const q=rafts[rescue.saved]
   if(dist2(p,q)<560**2){
    const a=offset(q,-.31*sin(t*.45),0,-1.61)
    this.flames.put(a.x,.67,a.z,6.8,0xff371b,.91+.09*sin(31*t),2)
    this.flames.put(a.x,.735,a.z,3.5,0xffad47,1)
    for(let i=0;i<54;i++){
     const f=mod(.226*t+i/54,1),dx=sin(f*18+t)*.52+.14*cos(i*77)
     this.smoke.put(a.x+f*(dx+2.74),.727+f*12.9,a.z+f*(1.29+cos(f*11-t)*.62),.49+f*3.78,0xff3213,.66*(1-f),1)
    }
   }
  }
  if(heli){
   for(const side of [-1,1]){
    const q=offset(p,p.yaw,-5.84,1.57*side)
    this.flames.put(q.x,p.y+2,q.z,2.02,side<0?0xff3021:0x38ff9d,.61,2)
   }
   const tail=offset(p,p.yaw,-7.16)
   if(sin(t*8)>.04)this.flames.put(tail.x,p.y+3.91,tail.z,2.97,0xff2314,.82)
   if(!water(p.x,p.z)&&p.y<7&&dt)for(let i=0;i<3;i++)this.puff(offset(p,this.rng.range(0,TAU),3.5),.41,1.41,0xccbfa3,.34,false)
  }
  if(g.damage>this.prevDamage+.12)for(let i=0;i<20;i++)this.puff(offset(p,p.yaw,1.87,this.rng.range(-1,1)),p.y+.6,.13,0xffa037,.97,true)
  this.prevDamage=g.damage
  if(p.durability<35&&car&&dt&&this.rng.chance(.67*factor))this.puff(offset(p,p.yaw,1.37),p.y+1,.68,0x4a4951,.72,false)
  const sentry=g.patrol.air
  if(sentry&&g.heat){
   const light=sentry.lamp
   this.flames.put(light.x,light.y-.517,light.z,6.871,0xe7ffff,sentry.power*.962)
   for(const side of [-1,1])if(sin(t*17)*side>0){
    const q=offset(sentry,sentry.yaw,-.43,side*3.412)
    this.flames.put(q.x,sentry.y+.59,q.z,5.61,side<0?0xff3213:0x4c8eff,.97,2)
   }
   if(sin(t*5.8)>.51){
    const q=offset(sentry,sentry.yaw,-3.28)
    this.flames.put(q.x,sentry.y+1.38,q.z,3.1,0xff3752,1,2)
   }
  }
  if(!g.job?.bike)for(const a of [...g.traffic.vehicles,...g.traffic.police]){
   if(('visible' in a&&!a.visible)||dist2(a,cam)>180**2)continue
   for(const s of [-1,1]){
    const f=offset(a,a.yaw,2.42,s*.72),b=offset(a,a.yaw,-2.48,s*.71)
    this.flames.put(f.x,a.y+.624,f.z,a.model===6?2.34:3.15,0xffecd2,darkness*(a.model===6?.416:.76),2)
    this.flames.put(b.x,a.y+.77,b.z,2.03,0xff2107,darkness*.67,2)
    if(a.model===6&&sin(g.t*17)*s<0){
     const q=offset(a,a.yaw,0,s*.47)
     this.flames.put(q.x,a.y+1.743,q.z,5.86,s<0?0x287aff:0xff2147,.79,2)
    }
   }
  }
  this.particles=this.particles.filter(q=>q.life>0)
  for(const q of this.particles){
   q.life-=dt;q.x+=dt*q.vx;q.z+=dt*q.vz;q.y+=dt*q.vy
   const f=q.life/q.initial
   if(q.glow||q.fall)q.vy-=dt*(q.fall||13)
   const stream=q.glow?this.flames:this.smoke
   stream.put(q.x,q.y,q.z,q.size*(2.26-1.62*f),q.c,q.alpha*f,q.glow?0:1)
  }
  this.nav(g,photo)
  this.flames.upload();this.smoke.upload()
 }
 private nav(g:Game,photo:boolean){
  const p=g.p,o=g.current,cam=this.d.camera.position
  const mat=new T.Matrix4(),t=g.t
  this.guide.count=this.markers.count=0
  this.gate.visible=!!o&&!photo&&!g.cycle&&!g.job?.rescue&&!g.wake&&!g.soar&&!g.flight&&!g.job?.bike&&!g.cab&&!g.chase
  if(!photo&&o&&!g.job?.rescue&&!g.wake&&!g.soar&&!g.flight&&!g.job?.bike){
   const gate=this.gate
   gate.position.set(o.x,o.alt|| (p.mode==='boat'?-1.59:this.w.ground(o)+.06),o.z)
   const airborne=p.mode==='heli'
   gate.rotation.y=g.job?.bus?-g.job.bus.target.yaw:g.job?.sea?-seaGates[g.job.index].yaw:-heading(p,o)
   gate.scale.setScalar(o.radius<8?.38:airborne?3.9:p.mode==='boat'?1.64:1)
   if(g.job?.sea)gate.scale.x=seaWidth/7.6
   this.arrow.position.y=5.73+sin(t*3.2)*.42
   const scale=clamp(dist(p,o)/90,1,3)
   this.arrow.scale.set(scale*gate.scale.y/gate.scale.x,scale,scale)
   if(!g.cab&&!g.chase)for(const s of [-1,1]){
    const q=offset(o,-gate.rotation.y,0,7.58*s*gate.scale.x)
    this.flames.put(q.x,gate.position.y+3.6*gate.scale.y,q.z,7*gate.scale.y,0xffbb43,.7)
   }
   if(g.prefs.assist&&!airborne&&g.gps.length>1){
    const d=g.remaining
    for(let i=0;i<35;i++){
     const s=g.stealth||g.chase?.onFoot?1.75+i*2.5+mod(t*1.88,2.5):7+i*7.5+mod(t*4.5,7.5)
     if(s>d-2)break
     const q=along(g.gps,s),q2=along(g.gps,s+(g.stealth?1:3)),a=heading(q,q2)
     const relay=g.chase?.gates[g.chase.pass]
     const loc=relay?offset(q,a,0,relay.side*3.9*clamp((s-3)/26)):p.mode==='car'&&!p.bus&&s>11&&d-s>16?offset(q,a,0,-2.4):q
     const h=p.mode==='boat'?-1.46:this.w.ground(loc)+.112
     mat.makeRotationY(-a).setPosition(loc.x,h,loc.z)
     this.guide.setMatrixAt(this.guide.count++,mat)
    }
   }
  }
  if(!photo&&!g.inRun){
   for(const q of [...garages,...docks.map(a=>a.land),...stations,...helipads,...stalls]){
    if(dist2(cam,q)>156**2)continue
    mat.makeTranslation(q.x,this.w.ground(q)+.131,q.z)
    this.markers.setMatrixAt(this.markers.count++,mat)
   }
  }
  this.markers.instanceMatrix.needsUpdate=this.guide.instanceMatrix.needsUpdate=true
  this.tapes.forEach((m,i)=>{
   const q=tapes[i]
   m.visible=!photo&&!g.quarter&&!g.job?.bike&&!g.profile.found.includes(i)&&dist2(cam,q)<147**2
   if(m.visible){
    m.rotation.y=t*1.43;m.rotation.z=.12*sin(t*1.7)
    m.position.y=(q.sea?-.48:this.w.ground(q)+1.31)+.166*sin(t*2.88)
    this.flames.put(q.x,m.position.y,q.z,4.6,0xffc741,.36)
   }
  })
 }
 private puff(p:P,y:number,size:number,c:number,alpha:number,glow:boolean,splash=false){
  const speed=glow?6:splash?4:1.7,life=this.rng.range(.52,1.15)
  this.particles.push({...p,y,vx:this.rng.range(-speed,speed),vz:this.rng.range(-speed,speed),vy:this.rng.range(.12,speed),size,life,initial:life,c,alpha,glow})
 }
}
