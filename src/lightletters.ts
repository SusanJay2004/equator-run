import * as T from 'three'
import {abs,clamp,cos,dist2,lerp,max,min,mod,offset,sin,smooth,TAU} from './math'
import {FX,REFLECT} from './layers'
type Display={height:number;quality:number;camera:T.PerspectiveCamera;scene:T.Object3D}
import {anchor,sightline} from './quay'
import {BayShow,defaultText} from './bay'
import {illuminate,launches} from './pyro'
import {fleetSize,LED,lettering,orchid,rays,skyline,together} from './constellations'
import {school} from './sg/skyFish'
import {Waltz} from './waltz'

const vertex=`
attribute vec4 glow;
attribute float size;
varying vec3 tone;
uniform float scale;
void main(){
 vec4 p=modelViewMatrix*vec4(position,1.);
 gl_Position=projectionMatrix*p;
 float screen=size*scale/max(.01,-p.z);
 gl_PointSize=clamp(screen,2.,96.);
 tone=glow.xyz*glow.w*min(1.,screen*.39);
}`
const fragment=`
varying vec3 tone;
void main(){
 vec2 q=(gl_PointCoord-.5)*2.;
 float r=dot(q,q);
 if(r>1.)discard;
 float strength=exp(-r*43.)+exp(-r*7.5)*.138+(.032-.032*r);
 gl_FragColor=vec4(tone*strength,1.);
}`
export class Sparks{
 private array=new Float32Array(8*32000)
 private attr=new T.InterleavedBuffer(this.array,8).setUsage(T.DynamicDrawUsage)
 private geo=new T.BufferGeometry()
 private index=0
 private scale={value:1000}
 constructor(parent:T.Group){
  const b=this.geo
  b.setAttribute('position',new T.InterleavedBufferAttribute(this.attr,3,0))
  b.setAttribute('glow',new T.InterleavedBufferAttribute(this.attr,4,3))
  b.setAttribute('size',new T.InterleavedBufferAttribute(this.attr,1,7))
  const o=new T.Points(b,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,
   transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{scale:this.scale}}))
  o.frustumCulled=false;o.layers.set(FX);o.layers.enable(REFLECT);o.renderOrder=56;parent.add(o)
 }
 emit=(x:number,y:number,z:number,c:number,power:number,size:number)=>{
  const b=this.array,j=this.index
  if(j>=b.length)return
  b[j]=x;b[j+1]=y;b[j+2]=z
  b[j+3]=((c>>16)/255)**2;b[j+4]=((c>>8&255)/255)**2;b[j+5]=((c&255)/255)**2
  b[j+6]=power;b[j+7]=size
  this.index+=8
 }
 commit(scale:number){
  this.scale.value=scale
  this.geo.setDrawRange(0,this.index/8)
  this.attr.clearUpdateRanges()
  this.attr.addUpdateRange(0,this.index);this.attr.needsUpdate=true
  this.index=0
 }
}
export function flight(t:number,n:number,i:number,a:LED[],out:LED,ambient:boolean){
 if(ambient&&n===3){school(t,i,out);return}
 const q=a[i]
 if(!q){
  // The idle drones bank in unison in a horizontal ribbon.
  const f=TAU*(i/Math.max(1,fleetSize-a.length))+t*.21
  out[0]=67*cos(f);out[1]=-31+4.6*sin(3*f+t*.312);out[2]=sin(f)*23
  out[3]=0x5eceff;out[4]=.185;return
 }
 let [x,y,z,c,brightness]=q
 if(n===0){
  const f=1-.58*(1-smooth(1.3,4,t)),turn=.257*sin(.37*t)
  x*=f;y*=f
  const dx=x*cos(turn)+y*sin(turn)
  y=y*cos(turn)-x*sin(turn);x=dx
  z+=.153*x*sin(.67*t)+2.15*cos(.411*t)
 }else if(n===1){
  const fin=abs(x)/56
  if(i<1016||i>=1094&&i<2110){
   const rhythm=sin(1.366*t-fin*1.76)
   y+=14*fin*fin*rhythm+4*sin(1.366*t+1.36)
   x*=1-.103*abs(rhythm)*fin;z+=fin*12*cos(1.366*t)
  }else if(i>=2188)x+=9.5*sin(1.363*t+y*.118)
  else{x+=3.67*sin(1.265*t+y);y+=2.38*sin(1.083*t)}
  x+=6.6*cos(t*.758)
 }else if(n===2){
  if(y< -19)y+=1.41*sin(x*.117-t*2.494)
  if(y> -19&&c===0x478cff)brightness*=.62+.38*sin(t*3.14+x)
  z+=.111*x*cos(t*.46)
 }else if(n===3){
  const wave=.5+.5*sin(t*1.571-x*.055)
  brightness*=.866+.38*wave
 }else{
  const f=1+.093*Math.pow(max(0,sin(t*TAU)),5)+.057*Math.pow(max(0,sin(t*TAU+1.6)),4)
  x*=f;y*=f;z+=sin(t*1.66+x*.037)*4.7
 }
 out[0]=x;out[1]=y;out[2]=z;out[3]=c;out[4]=brightness
}
export class LightLetters{
 group=new T.Group()
 private formations=[orchid(),rays(),skyline(),lettering(defaultText),together()]
 private note=defaultText
 private glow=new Sparks(this.group)
 private jets=new Waltz(this.group)
 private a:LED=[0,0,0,0,0];private b:LED=[0,0,0,0,0]
 constructor(private d:Display,private stage={...anchor,yaw:sightline,span:1,y:0}){
  this.group.position.set(stage.x,stage.y,stage.z)
  this.group.scale.setScalar(stage.span)
  this.group.rotation.y=-stage.yaw;d.scene.add(this.group)
 }
 private spray=1
 private intensity=1
 private fountain=1
 basin(width:number,height:number,gain:number){
  const jets=this.jets
  this.spray=Math.sqrt(width*height)
  this.fountain=jets.gain.value=gain
  jets.drops.scale.set(width,height,width)
  jets.drops.position.set(0,-1.327*(1-height),-7)
 }
 dispose(){
  this.group.removeFromParent()
  this.group.traverse(o=>{
   if(o instanceof T.Points){
    o.geometry.dispose();o.material.dispose()
   }
  })
 }
 private float(t:number,scene:number,ambient:boolean){
  const u=t-scene*16,w=this.intensity*(1-smooth(77.5,80,t))
  const from=max(0,scene-1),a=this.a,b=this.b
  const wide=ambient?.704:1,high=ambient?54.714:71
  const outline=ambient?lerp(+(from===2),+(scene===2),smooth(.06,2.81,u)):0
  const gain=ambient?.566-.156*outline:1
  const point=ambient?1.286-.258*outline:scene===3?1.711:2.18
  for(let i=0;i<fleetSize;i++){
   flight(t,scene,i,this.formations[scene],b,ambient)
   let x=b[0],y=b[1],z=b[2],color=b[3],value=b[4]
   if(u<3.2){
    const delay=(.5+.5*cos(51.737*i+t*.09))*.82
    const f=smooth(delay,delay+2.21,u),bow=4*f*(1-f)
    if(scene){
     flight(t,from,i,this.formations[from],a,ambient)
     x=lerp(a[0],x,f);y=lerp(a[1],y,f);z=lerp(a[2],z,f)
     value=lerp(a[4],value,f)
     if(f<.5)color=a[3]
    }else{
     x=lerp(cos(i*.4761)*48,x,f);y=lerp(-70,y,f);z=lerp(32*sin(i*.57),z,f)
     value*=smooth(0,.21,f)
    }
    z+=bow*14*sin(i*1.293);y+=bow*8*cos(i*6.368);value*=1-.64*bow
   }
   const wave=.96+.122*sin(t*4+i*.213)
   this.glow.emit(x*wide+4,high+y*wide,z*wide-62,color,value*wave*(scene===3?2.65:2.95)*w*gain,point)
  }
 }
 chooseCamera(t:number,view:number){
  const cam=this.d.camera,u=t*.134
  let x=-8+8*cos(u),z=82.34+1.731*sin(u),y=4.77+1.92*sin(.812*u),fov=51.22-1.44*cos(u),focus=43.6
  if(view===1){
   x=47*sin(u*.765);z=105+11*cos(u);y=47+18*sin(u*.853);fov=47;focus=46
  }else if(view===2){
   x=23*cos(.58*u);y=1.33+.43*sin(t*1.24);z=60+6*sin(u*.81);focus=49;fov=54
  }
  const target=offset(anchor,sightline,52,3.5)
  const q=offset(anchor,sightline,-z,x)
  cam.position.set(q.x,y,q.z);cam.lookAt(target.x,focus,target.z)
  cam.fov=2*Math.atan(Math.tan(fov*TAU/720)*max(1,1.286/cam.aspect))*360/TAU
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 private distant=(x:number,y:number,z:number,c:number,power:number,size:number)=>{
  this.glow.emit(x*.762,y*.801,(z+62)*.828-62,c,power*.628*this.intensity,size*.852)
 }
 draw(t:number,show?:BayShow,ambient=false,intensity=1){
  this.intensity=intensity
  this.jets.gain.value=this.fountain*intensity*(ambient?.769:1)
  const d=this.d,cam=d.camera,scene=clamp(Math.floor(t/16),0,4)
  const note=show?.message||defaultText
  if(note!==this.note){
   this.formations[3]=lettering(note);this.note=note
  }
  this.group.visible=true
  this.float(t,scene,ambient)
  illuminate(t,launches(show),ambient?this.distant:this.glow.emit,d.quality>0)
  const scale=d.height*.5*this.stage.span/Math.tan(cam.fov*TAU/720)
  this.glow.commit(scale);this.jets.time.value=t;this.jets.density.value=scale*this.spray
 }
}
export function bayClock(p:{x:number,z:number},hour:number,t:number){
 if(hour>5&&hour<19.84||dist2(p,anchor)>684**2)return -1
 const phase=mod(t+21,214)
 return phase<80?phase:-1
}
