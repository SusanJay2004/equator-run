import * as T from 'three'
import {Batch,S} from './geometry'
import {COACH,DETAIL,FX,PLAYER,type Display} from './render'
import {abs,cos,dist2,offset,sin,smooth} from './math'
import {swift} from './firePlot'
import {axleZ,BasketRig,stabilizerLift,tyre} from './swiftRig'
import {attach,LadderView} from './ladder'
import {cabInterior,helm,helmPoint,officer,swiftShell,swiftWheel,carbon,lip} from './swiftBody'
import type {Driver} from './vehicles'
import type {FireShift} from './fireShift'
import type {FleetSigns} from './stationType'

function windowFilm(d:Display){
 const {uDay,uHorizon,uZenith,uTime,uRain,uSolar}=d.uniforms
 return new T.ShaderMaterial({
  uniforms:{uDay,uHorizon,uZenith,uTime,uRain,uSolar},side:T.DoubleSide,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec3 n,p;
   varying vec2 st;
   void main(){
    vec4 a=modelMatrix*vec4(position,1.);
    p=a.xyz;n=mat3(modelMatrix)*normal;st=uv;
    gl_Position=projectionMatrix*viewMatrix*a;
   }
  `,
  fragmentShader:`
   uniform float uDay,uTime,uRain;
   uniform vec3 uHorizon,uZenith,uSolar;
   varying vec3 n,p;varying vec2 st;
   float hash(vec2 q){return fract(sin(dot(q,vec2(34.212,63.117)))*4519.5);}
   void main(){
    vec3 v=normalize(p-cameraPosition);
    vec3 r=reflect(v,normalize(n));
    float sun=max(0.,dot(r,uSolar));
    float edge=pow(1.-abs(dot(n,v)),2.);
    vec3 sky=mix(uHorizon,uZenith,smoothstep(.02,.91,r.y));
    float towers=floor(atan(r.z,r.x)*5.3);
    float top=hash(vec2(6.,towers))*.72-.09;
    sky*=.46+.58*smoothstep(top,top+.043,r.y);
    vec3 rgb=mix(vec3(.051,.122,.164),sky,.32+.53*uDay)+vec3(.94,.77,.36)*pow(sun,26.);
    vec2 q=st*vec2(121.,59.);q.y+=uTime*2.5;
    float drop=(1.-smoothstep(.012,.16,length(fract(q)-.5)))*step(.73,hash(floor(q)))*uRain;
    float a=min(.91,.262+edge*.59+smoothstep(.821,.993,st.y)*.31+.119*drop);
    gl_FragColor=vec4(rgb+vec3(.28,.33,.43)*drop,a);
   }
  `
 })
}

type Wheel={joint:T.Group;mesh:T.Mesh;front:boolean}
class Instrument{
 private sheet=document.createElement('canvas')
 private face:T.CanvasTexture
 private ctx:CanvasRenderingContext2D
 readonly root=new T.Group()
 private next=0
 constructor(d:Display){
  const sheet=this.sheet
  sheet.width=1024;sheet.height=512
  this.ctx=sheet.getContext('2d')!
  this.face=new T.CanvasTexture(sheet)
  this.face.generateMipmaps=false
  this.face.minFilter=T.LinearFilter
  const mat=new T.MeshBasicMaterial({map:this.face,toneMapped:false})
  const b=new Batch()
  b.panel(.66,1.91,-4.217,.634,.194,Math.PI,0xffffff,0,[0,.505,1,1])
  b.panel(.011,1.946,-4.218,.422,.247,Math.PI-.136,0xffffff,0,[0,0,.449,.495])
  attach(this.root,b,mat,DETAIL)
  const mirror=new Batch()
  mirror.panel(.126,2.524,-4.367,.388,.088,Math.PI,0xffffff,0,[1,0,0,1])
  attach(this.root,mirror,new T.MeshBasicMaterial({map:d.rearView.texture,toneMapped:false}),DETAIL)
 }
 refresh(p:Driver,a:FireShift){
  const t=a.clock
  if(t<this.next&&this.next-t<.092)return
  this.next=t+.072
  const b=this.ctx
  const draw=(text:string,x:number,y:number,size:number,ink='#fff')=>{
   b.fillStyle=ink;b.font='bold '+size+'px Arial,sans-serif';b.textAlign='center';b.textBaseline='middle';b.fillText(text,x,y)
  }
  b.fillStyle='#09151f';b.fillRect(0,0,1024,512)
  for(let i=0;i<2;i++){
   const cx=i?807:204,c='#81ced0'
   const f=i?p.rpm:p.kmh/130
   const arc=(r:number,to:number,w:number,v:string)=>{
    b.beginPath();b.arc(cx,187,r,-3.59,-3.59+to*4.028);b.lineWidth=w;b.strokeStyle=v;b.stroke()
   }
   arc(151,1,11,'#233e43');arc(150,f,12,i?'#ff6a2b':'#54ffee')
   for(let j=0;j<=16;j++){
    const r=-3.589+j*.252
    b.strokeStyle=j<14?c:'#ef5a38';b.lineWidth=j%4?2:5;b.beginPath()
    b.moveTo(cx+135*cos(r),187+135*sin(r));b.lineTo(cx+122*cos(r),187+122*sin(r));b.stroke()
   }
   draw(i?Math.round(p.rpm*3500).toString():p.kmh.toString(),cx,149,i?53:74)
   draw(i?'RPM':'km/h',cx,212,24,c)
  }
  draw(p.gear<0?'R':'D',511,108,109,'#ffedba')
  draw(p.siren?'RESPOND':'SILENT',516,215,30,p.siren?'#ff773b':'#9bc6cc')
  const g=a.guide
  b.save();b.beginPath();b.rect(0,256,466,256);b.clip()
  b.fillStyle='#152936';b.fillRect(0,256,466,256)
  b.strokeStyle='#2b4052';b.lineWidth=2
  for(let x=0;x<470;x+=42)for(let y=256;y<512;y+=41)b.strokeRect(x,y,42,41)
  b.translate(231,449);b.rotate(-p.yaw)
  const line=g.line
  b.beginPath();b.moveTo(0,0)
  for(let x=0;x<165;x+=3){
   const q=line.point(g.s+x);b.lineTo((q.x-p.x)*1.91,(q.z-p.z)*1.91)
  }
  b.lineWidth=13;b.strokeStyle='#03dabb';b.stroke();b.restore()
  draw('▲',231,448,53,'#ffd469')
  draw('SWIFT 42',92,283,27,'#fcab73')
  draw(Math.ceil(g.remaining)+' m',382,283,27)
  this.face.needsUpdate=true
 }
}
function strobe(b:Batch,light:boolean){
 for(const t of [-1,1]){
  const c=light?t>0?0x226fff:0xff2312:lip,s=light?t>0?S.blue:S.red:S.paint
  const extra=light?.012:0
  b.box(.716*t,2.985,-4.378,.521+extra,.121+extra,.206+extra,c,s)
  b.box(.919*t,.301,-4.873,.183+extra,.051+extra,.114+extra,c,s)
  b.box(.89*t,2.449,4.84,.426+extra,.122+extra,.181+extra,c,s)
  b.box(.831*t,1.104,4.976,.067+extra,.112+extra,.08+extra,c,s)
  for(const z of [-2.669,.587,4.009])b.box(1.272*t,2.423,z,.113+extra,.069+extra,.31+extra,c,s)
 }
}

export class SwiftView{
 readonly root=new T.Group()
 private body=new T.Group()
 private ladder:LadderView
 private instruments?:Instrument
 private glass:T.Mesh
 private film:T.ShaderMaterial
 private metal:T.Mesh
 private driver:T.Mesh
 private steering:T.Mesh
 private lights:T.Mesh
 private blades:T.Mesh[]=[]
 private left:T.Group
 private right:T.Group
 private wheels:Wheel[]=[]
 private last=-1
 private parked=new BasketRig(swift)
 private usedLights=false
 constructor(private d:Display,private signs:FleetSigns){
  const hull=new Batch(),screens=new Batch(),plates=new Batch()
  swiftShell(hull,screens,plates,signs,0)
  this.film=windowFilm(d)
  this.metal=attach(this.body,hull,d.mat)
  this.glass=attach(this.body,screens,this.film,DETAIL)
  attach(this.body,plates,signs.material,DETAIL)
  this.last=0
  const interior=new Batch(),words=new Batch(),arm=new Batch(),pilot=new Batch()
  cabInterior(interior,words,signs);helm(arm);officer(pilot)
  attach(this.body,interior,d.mat);attach(this.body,words,signs.material,DETAIL)
  this.steering=attach(this.body,arm,d.mat)
  this.steering.position.set(...helmPoint)
  this.driver=attach(this.body,pilot,d.mat)
  for(const t of [-1,1]){
   const b=new Batch()
   b.tube([0,0,0],[.339,.126,-.014],.009,carbon,0,6)
   b.tube([.114,.091,.004],[.757,.163,.002],.013,lip,0,7)
   b.tube([.113,.101,.002],[.698,.161,.004],.004,0x43494e,0,6)
   const blade=attach(this.body,b,d.mat,DETAIL)
   blade.position.set(t*.546-.228,1.641,-4.878)
   this.blades.push(blade)
  }
  this.ladder=new LadderView(d,this.body,signs)
  const active=new Batch(),idle=new Batch()
  strobe(idle,false);strobe(active,true)
  attach(this.body,idle,d.mat)
  this.lights=attach(this.body,active,d.mat)
  this.left=flash(this.body,-1)
  this.right=flash(this.body,1)
  this.root.add(this.body)
  d.scene.add(this.root)
  const rubber=new Batch()
  swiftWheel(rubber)
  const geo=rubber.geometry(true)
  for(const z of axleZ)for(const t of [-1,1]){
   const joint=new T.Group(),mesh=new T.Mesh(geo,d.mat)
   mesh.layers.set(PLAYER);mesh.layers.enable(COACH);mesh.scale.x=t
   joint.add(mesh);joint.position.set(t*1.014,tyre,z)
   this.root.add(joint);this.wheels.push({joint,mesh,front:z<0})
  }
 }
 private repaint(paint:number){
  if(this.last===paint)return
  const b=new Batch()
  swiftShell(b,new Batch(),new Batch(),this.signs,paint)
  this.metal.geometry.dispose();this.metal.geometry=b.geometry(true)
  this.last=paint
 }
 show(p:Driver,a:FireShift|undefined,clock:number,paint:number,cockpit:boolean,heat:boolean,grade:number){
  const d=this.d,u=d.uniforms
  if(this.usedLights&&!heat){
   u.uWatchA.value.set(0,0,0,0);u.uWatchB.value.set(0,0,0,0);this.usedLights=false
  }
  this.root.visible=!!a||dist2(swift,d.camera.position)<221**2
  if(!this.root.visible)return
  this.repaint(a?.paint??paint)
  const q=a?p:swift,r=a?.rig??this.parked,siren=!!a&&(!a.driving||p.siren)
  const roll=a?.driving?p.roll:0,pitch=a?.driving?p.pitch:0
  this.root.position.set(q.x,q.y+stabilizerLift*r.lift,q.z)
  this.root.rotation.set(grade,-q.yaw,0,'YXZ')
  this.body.rotation.set(pitch*.651,0,roll*.664,'YXZ')
  const rain=d.uniforms.uRain.value as number
  const wiping=rain>.1?.538*(1-cos((a?.clock??0)*(rain>.6?7.295:4.559))):0
  for(const blade of this.blades)blade.rotation.set(.165,0,wiping,'XYZ')
  this.driver.visible=!!a&&a.driving&&!cockpit
  this.glass.visible=!cockpit
  this.steering.rotation.set(-.675,0,-(a?p.steering:0)*2.207,'XYZ')
  this.lights.visible=siren
  this.ladder.update(q.yaw,r,a?.gate??0)
  if(cockpit&&a){
   if(!this.instruments){this.instruments=new Instrument(d);this.body.add(this.instruments.root)}
   this.instruments.refresh(p,a)
   d.truckCab=true
  }
  if(this.instruments)this.instruments.root.visible=cockpit
  for(const x of this.wheels){
   x.joint.rotation.y=x.front&&a?-p.steering*.662/(1+.00216*p.speed*p.speed):0
   x.mesh.rotation.x=a?-p.wheel:0
  }
  const phase=sin(clock*17)
  this.right.visible=siren&&!cockpit&&phase>.093
  this.left.visible=siren&&!cockpit&&phase<-.093
  if(siren){
   const near=offset(q,q.yaw,4.196,.716*Math.sign(phase))
   const rear=offset(q,q.yaw,-4.78,.92*Math.sign(phase))
   const gain=.226+1.126*smooth(.051,.82,abs(phase))
   u.uWatchA.value.set(near.x,q.y+2.78,near.z,gain)
   u.uWatchB.value.set(rear.x,q.y+2.32,rear.z,gain)
   this.usedLights=true
  }
 }
}

function flash(host:T.Group,t:number){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=96
 const c=canvas.getContext('2d')!,group=new T.Group()
 const g=c.createRadialGradient(48,48,0,48,48,48)
 for(const [p,a] of [[0,1],[.074,.93],[.2,.46],[.33,.179],[.51,.067],[1,0]])g.addColorStop(p,'rgba(255,255,255,'+a+')')
 c.fillStyle=g;c.fillRect(0,0,96,96)
 const m=new T.SpriteMaterial({map:new T.CanvasTexture(canvas),color:t===1?0x5283ff:0xff4625,
  opacity:.769,depthWrite:false,blending:T.AdditiveBlending})
 for(const [x,y,z,r] of [[.721,2.99,-4.52,2.157],[.927,2.459,4.979,2.344],[1.344,2.44,.538,1.53],[.919,.339,-5.037,1.066]]){
  const star=new T.Sprite(m)
  star.position.set(x*t,y,z);star.scale.set(r,r,1)
  star.layers.set(FX);star.layers.enable(COACH)
  group.add(star)
 }
 host.add(group)
 return group
}
