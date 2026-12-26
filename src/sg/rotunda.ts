import * as T from 'three'
import {clamp,cos,sin,lerp,smooth,decay,wrap} from '../math'
import {Optics,L,value} from './optics'
import {GroundContacts} from './contacts'
import {CityScene} from './cityScene'
import {Atmosphere} from './climate'
import {Performer} from './performer'
import {PilotRig} from './touring'
import {castStyles} from './costume'
import {vehicleRig} from './cast'
import {avatarPaint} from './island'
import {applyFrame} from './follow'

const vertex=`
varying vec3 pos;
void main(){
 pos=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
}
`
const header=`
varying vec3 pos;
uniform vec3 pigment;
uniform float radius,chronos;
float sat(float v){return clamp(v,0.,1.);}
float cut(float n,float size){
 float w=fwidth(n)*.58+.00001;
 return 1.-smoothstep(size-w,size+w,abs(n));
}
float period(float n,float interval){return (fract(n/interval+.5)-.5)*interval;}
float tile(float n,float a,float b){return cut(period(n,a),b);}
float hash(vec2 p){
 vec3 v=fract(p.xyx*vec3(.1031,.103,.093));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z);
}
`
const cyclorama=header+`
uniform sampler2D graphic;
void main(){
 vec3 p=pos/radius;
 float x=atan(p.x,p.z)*3.819719;
 float y=p.y;
 float bay=floor(x+.5);
 float odd=step(.5,fract(bay*.5));
 float u=period(x,1.);
 float height=sat(y*.33);
 float glow=exp(-abs(y)*1.17);
 float metal=.48+.52*smoothstep(-.47,.37,u);
 float film=pow(abs(sin(x*1.94+y*.6)),5.);
 vec3 cold=vec3(.174,.263,.382),chrome=vec3(.749,.893,1.);
 vec3 c=(cold*(metal*.41+.05+film*.146)+pigment*film*.081)*mix(1.39,.43,height);
 c+=cold*.527*glow;
 float seal=tile(x+.5,1.,.011);
 c*=1.-.94*seal;
 c+=chrome*.29*tile(x+.516,1.,.0018);
 float strip=tile(x+.5,3.,.026);
 float post=tile(x+.5,3.,.105);
 c*=1.-post*.89;
 float upright=cut(y-1.36,1.14);
 float keyLight=step(1.31,abs(x));
 c+=strip*upright*chrome*5.52*keyLight;
 c+=chrome*exp(-abs(period(x+.5,3.))*14.)*upright*keyLight*.816;
 for(int i=0;i<3;i++){
  float v=float(i)*.051+.122;
  float h=1.-step(.46,abs(u));
  c+=chrome*.45*h*cut(y-v,.0022);
 }
 if(y<.103)c*=.092;
 c+=pigment*3.671*cut(y-.071,.0052);
 c+=pigment*.294*exp(-abs(y-.071)*18.);
 c+=chrome*.475*cut(y-2.26,.032);
 c*=1.-.73*smoothstep(2.26,2.34,y);
 float val=step(.344,abs(period(x,6.)));
 c+=chrome*4.7*val*cut(y-2.65,.166);
 c+=chrome*.28*exp(-abs(y-2.65)*4.);
 c*=1.-.61*smoothstep(3.02,3.2,y);
 vec2 st=vec2(.5-(period(x,6.)-.153)/2.416,(y-.947)/1.522+.5);
 if(st.x>.0&&st.y>.0&&st.x<1.&&st.y<1.){
  vec3 stamp=texture2D(graphic,st).rgb;
  c+=stamp.r*chrome*.477+stamp.b*pigment*.9;
 }
 float grain=hash(gl_FragCoord.xy);
 gl_FragColor=vec4(c*(.991+.018*grain),1.);
}
`
const floor=header+`
uniform sampler2D streetMirror;
uniform mat4 mirrorClip;
uniform vec4 mirrorState;
void main(){
 vec2 p=pos.xz/radius;
 float r=length(p);
 float a=atan(p.y,p.x);
 float edge=smoothstep(.989,1.,r);
 float seg=max(tile(p.x,.33,.00099),tile(p.y,.33,.00099));
 float line=tile(r,.0061,.00053)*(1.-smoothstep(.001,.0026,fwidth(r)));
 float cloud=hash(floor(p*518.));
 float grain=hash(gl_FragCoord.xy);
 vec3 c=vec3(.115,.156,.205);
 c*=mix(1.-.139*line,.41*(1.-.736*seg),edge);
 c*=.9+.086*cloud+.046*grain;
 c*=1.-.825*cut(r-1.,.042);
 float engraved=tile(a,.02618,.004);
 c+=vec3(.37,.45,.52)*engraved*cut(r-.914,.012);
 c+=vec3(.51,.67,.87)*cut(r-.966,.0026);
 c+=pigment*.376*exp(-87.*abs(r-1.02));
 c+=pigment*(.59+1.86*sat(.55+.56*sin(a*3.+chronos*.455)))*cut(r-1.017,.006);
 c+=vec3(.18,.21,.24)*tile(a,1.570796,.004)*cut(r-.491,.326)*smoothstep(.34,.71,r);
 c+=vec3(.281,.491,.642)*pow(sat(cos(3.*a-1.)),14.)*.478*smoothstep(.918,1.77,r);
 vec3 v=normalize(cameraPosition-pos);
 if(mirrorState.x>.5){
  vec4 q=mirrorClip*vec4(pos,1.);
  vec2 st=q.xy/q.w*.5+.5;
  vec2 dx=vec2(cloud-.5,grain-.5)*.00135;
  vec3 mirror=textureLod(streetMirror,clamp(st+dx,vec2(.001),vec2(.999)),mix(1.,2.5,edge)).rgb;
  vec3 gloss=mirror/(1.+mirror*.377);
  c+=gloss*(.133+.435*pow(1.-sat(v.y),4.))*mix(1.,.33,edge);
 }
 c*=1.-.63*smoothstep(1.36,3.,r);
 gl_FragColor=vec4(c,1.);
}
`
function seal(){
 const pic=document.createElement('canvas')
 pic.width=2048;pic.height=1152
 const g=pic.getContext('2d')!
 g.fillStyle='#000';g.fillRect(0,0,2048,1152)
 g.translate(1024,545)
 g.transform(1,0,-.213,1,0,0)
 g.strokeStyle='#6d0000';g.lineWidth=5
 g.beginPath();g.arc(0,0,338,-Math.PI*.44,Math.PI*1.29);g.stroke()
 g.beginPath();g.arc(0,0,361,-1.22,2.31);g.stroke()
 g.scale(12,12)
 g.fillStyle='#0000e8'
 g.fill(new Path2D('M-17 -22H21L17 -14H-21ZM-19 -5H16L12 3H-23ZM-21 12H8L4 20H-25Z'))
 g.setTransform(1,0,0,1,0,0)
 g.fillStyle='#8b0000';g.textAlign='center';g.font='600 33px Arial'
 g.fillText('E   Q   U   A   T   O   R        /        S   I   N   G   A   P   O   R   E',1024,1032)
 for(const s of [-1,1]){
  for(let j=0;j<51;j++){
   const h=j%5===0?25:10
   g.fillRect(1023+s*(431+j*10),545-h,3,h*2)
  }
 }
 return new T.CanvasTexture(pic)
}
const centre={x:0,y:0,z:0,yaw:0}
const radial=(size:number)=>[new T.CylinderGeometry(4*size,4*size,5.18*size,180,1,true).translate(0,2.56*size,0),
 new T.PlaneGeometry(size*8,size*8).rotateX(-Math.PI*.5)]
export class Rotunda{
 readonly scene=new T.Scene()
 readonly sun=new Atmosphere()
 private tex=seal()
 private pigment=new T.Vector3()
 private graphics:T.ShaderMaterial[]=[]
 private models:T.Mesh[]=[]
 private actor?:Performer
 private car?:PilotRig
 private vehicle=true
 private index=-1
 private stamp=0
 private yaw=0
 private tilt=0
 private mag=1
 private wait=0
 private radius=1
 private carPaint=-1
 private carFinish=-1
 private time=value(0)
 private dim=value(1)
 constructor(private v:CityScene,private d:Optics){
  this.sun.weather='after';this.sun.setTime('hold',10.45)
  this.sun.step(centre,0,Date.now(),true)
  this.sun.sun={...this.sun.sun,x:.532,y:.675,z:-.51,alt:42}
  const uniforms={...d.u,graphic:value(this.tex),radius:this.dim,chronos:this.time,pigment:value(this.pigment)}
  const geometry=radial(1)
  for(let n=0;n<2;n++){
   const mat=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:n?floor:cyclorama,uniforms,side:T.DoubleSide})
   const obj=new T.Mesh(geometry[n],mat)
   obj.layers.set(n?L.ground:L.sky)
   this.scene.add(obj);this.graphics.push(mat);this.models.push(obj)
  }
 }
 open(vehicle:boolean){
  this.vehicle=vehicle
  this.wait=1.3
  this.stamp=0
  this.reset()
  this.d.invalidate()
 }
 reset(){
  this.yaw=this.vehicle?.765:-.417
  this.tilt=this.vehicle?.175:.013
  this.mag=1
  this.wait=2.37
  this.d.invalidate()
 }
 private paint(size:number,colour:number){
  this.radius=this.dim.value=size
  const c=new T.Color(colour)
  this.pigment.set(c.r+.051,c.g+.062,c.b+.081)
  for(const m of this.models)m.scale.setScalar(size)
 }
 hero(id:number,kit=0){
  const a=this.actor,style=castStyles[id]
  if(this.car)this.car.group.visible=false
  if(!a||a.id!==id){
   if(a){a.group.removeFromParent();a.dispose()}
   this.actor=new Performer(id,this.v.f,this.v.words,this.v.cast.data)
   this.scene.add(this.actor.group)
  }
  this.actor!.wear(kit,this.v.words,this.v.cast.data)
  this.actor!.group.visible=true;this.index=id
  this.paint(1.52,kit?this.actor!.cut.cfg.lit:style.lit)
  this.d.invalidate()
 }
 model(id:number,color:number,finish:number){
  if(this.actor)this.actor.group.visible=false
  if(!this.car||this.car.id!==id){
   this.car?.group.removeFromParent();this.car?.dispose()
   this.car=vehicleRig(this.d,this.v.words,id,avatarPaint(color),finish,this.v.cast.data)
   this.scene.add(this.car.group)
   this.carPaint=color;this.carFinish=finish
   this.d.invalidate()
  }
  if(this.carPaint!==color||this.carFinish!==finish){
   this.car.paint(avatarPaint(color),finish)
   this.carPaint=color;this.carFinish=finish;this.d.invalidate()
  }
  const size=id===9||id===11?1.88:id===10?2.28:id===8||id===13?8.3:id===7?3.787:3.48
  this.paint(size,0x59cbe9);this.index=id
  this.car.group.visible=true
  this.car.pose({speed:0,wheel:0,steering:-.37,lights:.962,brake:.122})
 }
 spin(x:number,y:number){
  this.yaw=wrap(this.yaw+x*.007)
  this.tilt=clamp(this.tilt+y*.004,this.vehicle?-.051:-.175,this.vehicle?1.157:.366)
  this.wait=8
 }
 zoom(delta:number){
  this.mag=clamp(this.mag*Math.exp(-delta*.001),.81,this.vehicle?1.9:3.95)
  this.wait=11
 }
 focus(on:boolean){
  this.mag=on?(this.vehicle?1.56:3.33):1
  this.tilt=on?(this.vehicle?.071:-.017):this.vehicle?.137:.01
  if(!this.vehicle)this.yaw=on?-.231:-.38
  this.wait=4.5
 }
 render(dt:number,reduced:boolean,left:number,bottom:number){
  const {d,scene,v,vehicle}=this,spots=v.spots
  this.stamp+=dt
  this.time.value=this.stamp
  this.wait-=dt
  if(this.wait<0&&vehicle&&!reduced)this.yaw+=dt*.075
  const yaw=this.yaw+(!vehicle&&!reduced&&this.wait<0?sin(this.stamp*.382)*.089:0)
  const rate=vehicle?0:castStyles[this.index].height
  const bike=this.index===9||this.index===11
  const portal=d.camera.aspect
  const ratio=clamp(1-left,.34,1)
  const avail=clamp(1-bottom,.32,1)
  const narrow=Math.min(1,portal*ratio/avail)
  const fov=vehicle?36:29
  const k=this.mag
  const scale=1/(Math.tan(Math.PI/360*fov)*avail)
  const factor=vehicle?Math.max(bike?.85:this.radius*.529,this.radius*.924*avail/(portal*ratio)):1.137*rate/Math.max(.76,narrow)
  const length=factor*scale/k
  const target=vehicle?bike?.598:this.radius*(this.index===1||this.index===7?.294:.206):
   rate*lerp(.936,1.577,smooth(1,2.62,k))
  const pitch=this.tilt,span=length*cos(pitch)
  const pos={x:span*sin(yaw),z:-span*cos(yaw),y:Math.max(.136,target+length*sin(pitch))}
  const cam=d.camera
  applyFrame(cam,{...pos,yaw:Math.PI+yaw,pitch:Math.atan2(target-pos.y,span),roll:0,fov})
  const w=d.stats.width,h=d.stats.height
  const extra=!vehicle&&bottom===0?1-smooth(1.1,1.86,k):0
  cam.setViewOffset(w,h,-w*left*.5,h*(bottom*.5+.052*extra),w,h)
  const root=d.scene,mirror=d.rearView,wet=d.glassWet,clock=d.time
  const prevLight=d.u.lightOrigin.value.clone(),T0=d.u.focusAt.value.clone()
  d.u.lightOrigin.value.set(9999,9999)
  d.u.focusAt.value.set(0,0,0,0)
  d.time=this.stamp;d.glassWet=0;d.rearView=undefined
  d.scene=scene;scene.add(spots.mesh)
  try{
   spots.reset()
   if(vehicle)this.car?.floor(spots)
   else if(this.actor){
    const active=this.actor
    active.pose({clock:this.stamp,phase:0,speed:0,portrait:.87,look:clamp(yaw+.395,-.82,.82)*(1-smooth(1.47,2.63,Math.abs(wrap(yaw)))),pitch:-pitch*.54})
    active.contact(spots,0,1,0,0)
   }
   spots.finish()
   d.render(centre,this.sun,.004)
  }finally{
   d.u.lightOrigin.value.copy(prevLight);d.u.focusAt.value.copy(T0)
   cam.clearViewOffset();cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
   d.scene=root;d.scene.add(spots.mesh)
   d.rearView=mirror;d.glassWet=wet;d.time=clock
  }
 }
 dispose(){
  this.actor?.dispose();this.car?.dispose()
  for(const a of this.graphics)a.dispose()
  for(const m of this.models)m.geometry.dispose()
  this.tex.dispose();this.scene.clear()
 }
}
