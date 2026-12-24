import * as T from 'three'
import {Batch,type V} from '../../geometry'
import {clamp,cos,sin,smooth,lerp,TAU} from '../../math'
import {LineRide,pendant,type Basket} from '../lineRide'
import type {Stage} from './stage'
import {arc,lathe,pi,sculpt} from '../loft'
import {L} from '../optics'
import {F} from '../fabric'
import {sunlightFunctions} from '../helios'

const ink=0x1c2937,pearl=0xe9e7d8,chrome=0xcedbdf,dark=0x131922,gold=0xeaaa47,ice=0x71ecfa
const profile=[[.007,.927],[.112,1.062],[.322,1.234],[.573,1.388],[.868,1.497],[1.199,1.553],[1.518,1.54],[1.839,1.461],[2.156,1.298],[2.329,1.151]]
const opening=.412
const radius=(y:number)=>{
 let i=1
 while(i<profile.length-1&&profile[i][0]<y)i++
 const a=profile[i-1],b=profile[i]
 return lerp(a[1],b[1],clamp((y-a[0])/(b[0]-a[0])))
}
function cushion(b:Batch,origin:V,w:number,h:number,d:number,colour:number){
 // Padded edges, gentle crown and contrast piping on a tight woven cover.
 const s=(p:number)=>Math.sign(p)*Math.pow(Math.abs(p),.365)
 sculpt(b,(u,v)=>{
  const ang=TAU*u,rise=pi*(v-.5)
  const k=s(cos(rise))
  return [origin[0]+w*k*s(cos(ang)),origin[1]+h*s(sin(rise)),origin[2]+d*k*s(sin(ang))]
 },28,12,colour,F.woven,true)
}
function dome(s:Stage){
 const g=new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:s.a.r.d.u,
  vertexShader:`varying vec3 pos,nm;
  void main(){
   pos=(modelMatrix*vec4(position,1.)).xyz;
   nm=mat3(modelMatrix)*normal;
   gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(pos-cameraPosition),1.);
  }`,
  fragmentShader:sunlightFunctions+`
  varying vec3 pos,nm;
  void main(){
   vec3 n=normalize(nm),v=normalize(cameraPosition-pos);
   float gaze=dot(n,v),inside=step(gaze,0.);
   vec3 ref=reflect(-v,n);
   float fresnel=power5(1.-sat(abs(gaze)));
   vec3 sky=reflectSky(ref,.19);
   if(ref.y>-.05)sky=highSky(ref,1.);
   vec3 city=reflectedCity(pos,ref,.082,sky,.873);
   float rim=pow(max(dot(ref,keyDir),0.),431.);
   vec3 col=city*(.649+.44*fresnel)+.15*hemi(n)*vec3(.28,.76,.98)+sunlight*rim;
   col+=vec3(.023,.148,.199)*(.78-.48*day);
   col+=vec3(.437,.317,.19)*pow(1.-abs(ref.y),68.);
   float alpha=mix(.269+.63*fresnel,.033+.094*fresnel,inside);
   gl_FragColor=vec4(col,alpha);
  }`
 })
 g.forceSinglePass=true
 return g
}

export class PanoramaPod{
 private root=new T.Group()
 private sliding:T.Group[]=[]
 private restore=0
 private turn=0
 private inclination=0
 private visor=false
 private prior=-1
 private seat=new T.Vector3()
 constructor(readonly s:Stage,readonly trip:LineRide){
  const outer=new Batch(),glass=new Batch(),fixture=new Batch()
  const clear=dome(s),col=trip.link.line?0x13b7bf:0xf37131
  const addWindow=(b:Batch,p:T.Group)=>{
   const wind=b.mesh(clear,true)
   wind.layers.set(L.ghost)
   wind.renderOrder=80
   p.add(wind)
  }
  // Curved laminated walls and a transparent viewing disk are separate
  // from the door glass. Leaves travel in two concentric runners.
  lathe(glass,[0,0,0],profile.slice(2),64,pearl,F.paint,opening,TAU-opening)
  lathe(outer,[0,0,0],profile.slice(0,3),64,col,F.paint)
  lathe(outer,[0,0,0],[[.317,1.249],[.367,1.291]],64,gold,F.brass)
  lathe(outer,[0,0,0],[[.29,1.229],[.323,1.257]],64,ice,F.led)
  lathe(outer,[0,0,0],[[2.303,1.192],[2.384,1.167],[2.463,1.117],[2.638,.869],[2.761,.516],[2.797,.131]],48,col,F.paint)
  lathe(outer,[0,0,0],[[2.269,1.235],[2.321,1.192]],48,pearl,F.strip)
  lathe(outer,[0,0,0],[[2.349,1.184],[2.435,1.15]],48,chrome,F.silver)
  lathe(outer,[0,0,0],[[2.397,1.023],[2.503,.681],[2.545,.035]],48,0x293949,F.woven)
  lathe(outer,[0,0,0],[[2.321,1.103],[2.351,1.068]],48,0xffd598,F.led)
  lathe(outer,[0,0,0],[[.123,.659],[.156,.69],[.176,.952],[.17,1.081]],48,0x553023,F.wood)
  lathe(outer,[0,0,0],[[.14,.662],[.172,.688]],48,gold,F.strip)
  lathe(outer,[0,0,0],[[.096,.645],[.119,.729]],48,ink,F.steel)
  glass.cyl(0,.131,0,.678,.029,ice,F.glass,42)
  outer.cyl(0,2.667,0,.313,.323,ink,F.flute,24)
  outer.cyl(0,3.119,0,.141,.971,chrome,F.silver,8,.108)
  outer.box(0,3.699,0,.263,.333,.647,dark,F.steel)
  for(const k of [-1,1]){
   outer.tube([-.142,pendant-.07,k*.188],[.142,pendant-.07,k*.188],.111,chrome,F.silver,12)
   outer.beam([k*.522,2.743,0],[k*.051,3.617,0],.054,chrome,F.steel)
  }
  const rib=(b:Batch,a:number,size:number,offset=0)=>{
   for(let i=2;i<profile.length-1;i++){
    const p=(j:number):V=>arc([0,profile[j][0],0],profile[j][1]+offset,a)
    b.tube(p(i),p(i+1),size,chrome,F.silver,7)
    b.tube(arc([0,profile[i][0],0],profile[i][1]-.023+offset,a),arc([0,profile[i+1][0],0],profile[i+1][1]-.023+offset,a),size*.791,ink,F.rubber,6)
   }
  }
  for(const a of [opening,pi-opening,pi+opening,TAU-opening,1.103,2.031,TAU-2.031,TAU-1.103])rib(outer,a,.032)
  for(const k of [-1,1]){
   const pane=new Batch(),edge=new Batch(),door=new T.Group()
   const p=profile.slice(2).map(([y,r])=>[y,r+.022])
   lathe(pane,[0,0,0],p,11,chrome,F.glass,k<0?-opening:0,k<0?0:opening)
   rib(edge,0,.022,.032)
   rib(edge,opening*k,.018,.032)
   edge.box(1.521,.948,.071*k,.088,.42,.054,ink,F.rubber)
   edge.box(1.565,.93,.071*k,.014,.268,.03,ice,F.strip)
   door.add(s.model(edge,true))
   addWindow(pane,door)
   this.sliding.push(door)
   this.root.add(door)
   // Bench seats follow the inside of the globe and leave an unobstructed floor.
   for(let j=-1;j<=1;j++){
    const x=.519*j,z=(.858-.113*j*j)*k
    fixture.place(x,0,z,-.328*j*k,()=>{
     fixture.box(0,.369,0,.504,.42,.479,ink,F.rubber)
     fixture.box(0,.531,0,.514,.068,.492,0x4b332a,F.wood)
     cushion(fixture,[0,.608,-.018*k],.262,.067,.251,0xa2603b)
     fixture.box(0,.871,.255*k,.511,.56,.114,dark,F.rubber)
     cushion(fixture,[0,.901,.184*k],.257,.27,.067,0x894c31)
     cushion(fixture,[0,1.133,.172*k],.244,.07,.073,0xb37748)
     for(let v=-3;v<=3;v++){
      const t=v*.052
      fixture.tube([t,.706,.117*k],[t,1.043,.117*k],.003,0x452c25,F.woven,4)
      fixture.tube([t,.676,-.201*k],[t,.676,.129*k],.0028,0x77482f,F.woven,4)
     }
     fixture.box(0,.504,-.249*k,.469,.041,.027,gold,F.brass)
     fixture.box(0,.451,-.247*k,.433,.016,.021,ice,F.strip)
     for(const r of [-1,1])fixture.tube([r*.196,.186,-.21*k],[r*.211,.49,-.248*k],.012,chrome,F.silver,6)
    })
   }
   for(const r of [-1,1]){
    fixture.tube([.813*r,.48,k*.696],[.935*r,1.973,k*.69],.018,chrome,F.silver,9)
    fixture.tube([.935*r,1.973,k*.69],[.492*r,2.372,k*.69],.018,gold,F.silver,9)
   }
  }
  for(let i=0;i<18;i++){
   const a=TAU*i/18,b=a+TAU/18
   const p=(v:number)=>arc([0,.174,0],.73,v)
   fixture.beam(p(a+.039),p(b-.039),.014,i%3?chrome:ice,i%3?F.silver:F.strip)
  }
  for(let i=0;i<7;i++){
   const y=.683+i*.03
   const r=radius(y)+.02
   lathe(outer,[0,0,0],[[y,r],[y+.008,r+.004]],27,i%3?chrome:col,F.silver,pi-.963,pi+.963)
  }
  this.root.add(s.model(outer,true),s.model(fixture,true))
  addWindow(glass,this.root)
  s.scene.add(this.root)
 }
 drag(dx:number,dy:number){
  this.restore=5.4
  this.turn+=dx*.004
  this.inclination=clamp(this.inclination+dy*.0034,-1.12,1.47)
 }
 private camera(b:Basket,dir:number,dt:number){
  const t=this.trip,c=this.s.camera
  if(this.prior!==t.view){
   this.restore=this.turn=0
   this.inclination=t.view===1?.197:.291;this.prior=t.view
  }
  const age=t.elapsed,f=smooth(0,.081,t.progress)*(1-smooth(.902,1,t.progress))
  let u=this.turn
  const mode=t.view
  this.restore=Math.max(0,this.restore-dt)
  this.visor=mode===1&&t.seated
  if(!t.seated){
   const p=t.platform,a=p.yaw,along=dir*4.477,side=dir*1.483
   c.position.set(p.x+cos(a)*side+sin(a)*along,
    p.y+1.915,p.z+sin(a)*side-cos(a)*along)
   c.lookAt(p.x-cos(a)*3.856*dir,p.y+1.351,p.z-sin(a)*3.856*dir)
   c.fov=58+23*clamp((1.061-c.aspect)*1.67)
  }else if(this.visor){
   this.seat.set(-.073,1.657,.701)
   this.seat.applyQuaternion(this.root.quaternion).add(this.root.position)
   c.position.copy(this.seat)
   const az=b.yaw+u+(dir<0?pi:0),tilt=this.inclination
   c.rotation.set(-tilt,-az,b.roll*.65,'YXZ')
   c.fov=76
  }else{
   const wide=mode===2,view=this.restore>0
   if(!view){
    u=wide?-1.399+.403*sin(age*.177):-.748+.314*sin(age*.218)
    this.turn=u
    this.inclination=wide?.4+.233*sin(age*.244):.168+.12*sin(age*.33)
   }
   const portrait=clamp((1.061-c.aspect)*1.667)
   const reach=(wide?26.78:9.859)*(1+.206*portrait),dist=lerp(5.46,reach,f)
   const orbit=-sin(u)*dist*cos(this.inclination)
   const ahead=-(cos(u)*cos(this.inclination)*dist)
   const side=dir*lerp(3.47,view?orbit:Math.max(4.167,orbit),f)
   const along=dir*lerp(-3.397,ahead,f)
   const az=b.yaw
   const target=f*(wide?3.072:1.649)*dir*(1-.894*portrait)
   c.position.set(b.x+cos(az)*side+sin(az)*along,
    b.y+1.391+lerp(.898,dist*sin(this.inclination),f),b.z+sin(az)*side-cos(az)*along)
   c.lookAt(b.x+sin(az)*target,b.y+1.341,b.z-cos(az)*target)
   c.fov=(wide?43:56)+6*portrait
  }
  c.updateProjectionMatrix()
 }
 draw(dt:number){
  const {s,trip:t,root}=this,b=t.car
  const focus=t.seated?b:t.platform
  s.reflow();s.focus.set(focus.x,focus.y,focus.z)
  const dir=t.sign
  root.rotation.set(b.swing*dir,-b.yaw+(dir<0?pi:0),b.roll*dir,'YXZ')
  this.seat.set(0,-pendant,0).applyQuaternion(root.quaternion)
  root.position.set(b.x,b.y+pendant,b.z).add(this.seat)
  for(const [j,d] of this.sliding.entries())d.rotation.y=(j?-1:1)*b.open*.437
  this.camera(b,dir,dt)
  s.moving={yaw:b.yaw+(dir<0?pi:0),mirror:-1.37}
  s.draw(dt,actor=>{
   if(this.visor)return
   const body=actor.group
   body.visible=true
   const seated=t.seated
   if(seated){
    this.seat.set(-.067,.673-.346*actor.scale,.817)
    body.position.copy(this.seat.applyQuaternion(root.quaternion).add(root.position))
    body.quaternion.copy(root.quaternion)
   }else{
    const p=t.platform,a=p.yaw,step=dir*1.357*smooth(t.wait-.58,t.wait,t.elapsed)
    body.position.set(p.x-cos(a)*step,p.y+.149,p.z-sin(a)*step)
    body.rotation.set(0,-a+dir*pi*.5,0)
   }
   actor.pose({clock:t.clock,phase:agePhase(t),speed:0,seated:+seated,rest:+seated,look:.417*sin(t.elapsed*.643)})
  })
 }
}
const agePhase=(a:LineRide)=>a.elapsed*.86
