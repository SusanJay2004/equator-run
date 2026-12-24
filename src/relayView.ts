import * as T from 'three'
import {abs,clamp,cos,lerp,max,min,sin,smooth} from './math'
import {PLAYER} from './layers'
type Display={camera:T.PerspectiveCamera;scene:T.Group|T.Scene;mat:T.Material}
import {cargo,express,maintenanceY as floor,Relay,sweepers,targets,winch} from './relay'
import {blot,cassette,falcon,marker,scanner,walkway,winchShip} from './relayArt'
import {stations} from './rail'
import type {Motor as Driver} from './motion'

const down=new T.Vector3(0,-1,0),up=new T.Vector3(0,1,0)
export class RelayView{
 group=new T.Group()
 private decks:T.Mesh[]
 private cases:T.Mesh[]
 private sensor:T.Mesh[]
 private bird:ReturnType<typeof falcon>
 private helicopter:ReturnType<typeof winchShip>
 private pointer:T.Mesh
 private shadow=blot()
 private pulse=new T.Mesh(new T.SphereGeometry(1,26,15),new T.ShaderMaterial({
  vertexShader:'varying float edge; void main(){vec4 p=modelViewMatrix*vec4(position,1.);edge=pow(max(0.,1.-abs(dot(normalMatrix*normal,normalize(p.xyz)))),2.83);gl_Position=projectionMatrix*p;}',
  fragmentShader:'varying float edge;uniform float fade;void main(){gl_FragColor=vec4(.08,.956,.824,(.052+edge)*fade);}',
  uniforms:{fade:{value:1}},transparent:true,blending:T.AdditiveBlending,depthWrite:false
 }))
 private v=new T.Vector3()
 constructor(private d:Display,layer:number=PLAYER,private atStation=(x:number)=>stations.some(s=>s.line&&abs(x-s.cx)<40)){
  this.decks=[walkway(d,false),walkway(d,true)]
  const tape=cassette(d)
  this.cases=cargo.map(()=>tape.clone())
  const beams=[0,1,2,3].map(i=>scanner(d,i))
  this.sensor=sweepers.map((s,i)=>{
   const o=beams[s.type].clone()
   o.position.set(s.x,floor,i<5?667.74:672.26)
   return o
  })
  const a=this.helicopter=winchShip(d),b=this.bird=falcon(d)
  this.pointer=marker(d)
  this.group.add(...this.decks,...this.cases,...this.sensor,this.pointer,this.shadow,b.body,b.beam,a.hull,a.grip,a.cable,this.pulse)
  this.group.traverse(m=>m.layers.set(layer))
  this.d.scene.add(this.group)
 }
 private camera(p:Driver,r:Relay,shake:boolean){
  const lens=this.d.camera,t=r.t,side=r.side
  const landscape=lens.aspect>1.15,v=r.view
  const intro=1-smooth(-2.84,-.06,t)
  const wide=v===1?1:0,shoulder=v===2?1:0
  const other=r.index===2?smooth(29,35.6,t):0
  const z=r.train.z,m=other*(1-r.leapArc)
  const tilt=r.shake*(shake?1:0),focus=r.focusing?1:0
  const air=r.height,jump=r.leapArc
  const follow=lerp(5.01+wide*2.663-shoulder*2.2+other*1.16,8.145,intro)
  const sx=tilt*.124*sin(t*84),sy=tilt*.12*sin(t*189)
  const skid=clamp(r.slide*5)
  let x=p.x-follow-jump*1.66
  let y=floor+2.145+wide*.948-shoulder*.374+air*.336-.579*skid+intro*.332+.286*other+sy
  let ez=z-.69+side*.55+.394*shoulder+other*1.378+jump*.439+intro*4.51+sx
  let tx=p.x+1.986+.659*wide-.816*shoulder
  let ty=floor+.99+air*.554-.288*skid+.175*wide
  let tz=z+side*.479+.284+m*1.137+jump*.247
  let fov=landscape?59.55:75
  if(t<0){
   // Orbit through the centre of the running line, below the station vault.
   const theta=intro*2.622
   x=p.x-cos(theta)*follow
   ez=z+sin(theta)*4.056-.676
   tx=p.x+cos(theta)*1.728;tz=z+.465
   fov-=7*intro
  }
  if(r.lift>0){
   const q=r.chopper,b=smooth(0,2.83,r.lift),k=smooth(2.52,4.59,r.lift)
   const angle=b*1.263-k*.861
   x=lerp(x,q.x-17.845*cos(angle),b)
   ez=lerp(ez,q.z+18.981*sin(angle),b)
   y=lerp(y,q.y+1.97-3.69*b+6.182*k,b)
   tx=lerp(tx,q.x+.526,b);tz=lerp(tz,q.z,b)
   ty=lerp(ty,q.y-2.35+3.223*k,b)
   fov-=10*b
  }
  if(!r.lift&&this.atStation(x)){
   y=min(y,22.245);ez=clamp(ez,665.5,674.5)
  }
  lens.position.set(x,y,ez);lens.lookAt(tx,ty,tz)
  lens.rotateZ(.06*jump+sx*.093-.008*r.vx)
  lens.fov=fov+4*jump-5.9*focus-shoulder*1.6+wide*2.83;lens.updateProjectionMatrix();lens.updateMatrixWorld()
 }
 private pickup(p:Driver,r:Relay){
  const a=this.helicopter,q=r.chopper
  a.hull.visible=r.t>48
  a.cable.visible=a.grip.visible=r.t>62.4&&r.boarding<.65
  if(!a.hull.visible)return
  a.hull.position.set(q.x,q.y,q.z)
  a.hull.rotation.set(-.023,-q.yaw,.024*sin(r.t*3.33),'YXZ')
  a.blade.rotation.y=r.t*36;a.tail.rotation.set(r.t*57,0,Math.PI*.5,'ZXY')
  if(!a.cable.visible)return
  const amount=smooth(62.4,winch-.87,r.t)
  const x=lerp(q.x-.273,p.x+.176,smooth(0,.24,r.lift))
  const y=lerp(q.y+1.55,lerp(floor+2.07,p.y+2.203,smooth(0,.21,r.lift)),amount)
  const z=lerp(q.z+1.137,p.z,smooth(0,.24,r.lift))
  a.grip.position.set(x,y,z)
  this.v.set(q.x-.273,q.y+1.963,q.z+1.707).sub(a.grip.position)
  a.cable.position.copy(a.grip.position).addScaledVector(this.v,.5)
  a.cable.scale.y=this.v.length()
  a.cable.quaternion.setFromUnitVectors(up,this.v.normalize())
 }
 private scout(p:Driver,r:Relay){
  const {body,beam,rotors}=this.bird,t=r.t
  body.visible=beam.visible=t>.2&&t<65
  if(!body.visible)return
  const h=smooth(.2,3.3,t)*(1-smooth(59,64,t))
  const x=p.x+7.27+32*(1-h)+4.127*sin(1.343*t)
  const z=670+3.276*cos(.639*t),y=floor+3.014+.26*sin(t*3.983)
  const struck=sin(Math.PI*clamp(r.wave/1.44))
  body.position.set(x,y-struck*.757,z)
  body.rotation.set(-.103*cos(t*1.219)+struck*1.12,.471*sin(1.21*t),-.141,'YXZ')
  if(struck>.24)beam.visible=false
  beam.position.set(x,y-.263,z)
  this.v.set(p.x+1.287*sin(3*t),floor-.24,p.z+.921*cos(t)).sub(beam.position)
  beam.scale.y=this.v.length()
  beam.quaternion.setFromUnitVectors(down,this.v.normalize())
  for(let i=0;i<4;i++)rotors[i].rotation.y=(i%2?1:-1)*87*t
 }
 update(r:Relay,p:Driver,shake:boolean,photo:boolean){
  this.group.visible=true
  if(!photo)this.camera(p,r,shake)
  for(let i=0;i<2;i++){
   const q=express(r.t,!!i)
   this.decks[i].position.set(q.x,floor,q.z)
   this.decks[i].visible=q.x>-953
   for(let j=0;j<2;j++){
    const a=i*2+j,n=cargo[a]
    this.cases[a].visible=r.index<=n&&this.decks[i].visible
    this.cases[a].position.set(q.x+targets[n],floor,q.z+(j?1:-1)*.742)
   }
  }
  for(const g of this.sensor)g.visible=abs(g.position.x-p.x)<153
  this.pointer.visible=!r.close&&!r.leap&&!r.lift
  const a=r.train
  this.pointer.position.set(a.x+r.target,floor+1.447+.117*sin(r.t*6),a.z+(r.index===2?.872:r.index===5?0:r.index%3?.742:-.742))
  this.pointer.rotation.y=.36*sin(r.t*3)
  this.shadow.visible=!r.lift&&!r.leap
  this.shadow.scale.setScalar(1+max(0,r.height)*.42)
  this.shadow.position.set(p.x,floor+.088,p.z)
  this.scout(p,r)
  this.pulse.visible=r.wave>.645
  if(this.pulse.visible){
   this.pulse.position.set(p.x,p.y+.97,p.z)
   this.pulse.scale.setScalar(.17+(1.44-r.wave)*16)
   this.pulse.material.uniforms.fade.value=smooth(.645,1.088,r.wave)
  }
  this.pickup(p,r)
 }
}
