import * as T from 'three'
import {Batch,S,unit,V} from './geometry'
import type {Display} from './render'
import {FINE,SMALL} from './render'
import type {ChaseCam} from './actors'
import {stationX} from './star'
import {CableRide,cabinCount,gondola,hanger} from './cable'
import {abs,clamp,cos,dist2,lerp,max,sin,smooth,TAU} from './math'

const bone=0xfee9c3,pine=0x0f3735,black=0x182433,chrome=0xa9bbc0,gold=0xf4bd54
const paint=[0xff5424,0xf9b117,0x00a6a5,0xa04336,0xff6a1a]
const sign=(v:number)=>Math.sign(v)*Math.pow(abs(v),.743)
const xn=(a:number)=>sign(cos(a))*1.414,zn=(a:number)=>sign(sin(a))*1.168

// The shell, floor, window mullions and fittings use one set of lofted
// sections. Doors slide parallel to the glass instead of shrinking.
export function shell(c:number){
 const form=new Batch(),glass=new Batch(),far=new Batch(),inside=new Batch()
 function band(b:Batch,n:number,y1:number,k1:number,y2:number,k2:number,col:number,s:number,door=false){
  for(let j=0;j<n;j++){
   const a=TAU*j/n,z=a+TAU/n
   if(door&&abs(sin((a+z)*.5))<.27)continue
   const point=(q:number,y:number,r:number):V=>[xn(q)*r,y,zn(q)*r]
   const normal=(q:number):V=>unit([cos(q),(k1-k2)/(y2-y1),sin(q)*1.161])
   const u=normal(a),v=normal(z)
   b.quad(point(a,y1,k1),point(a,y2,k2),point(z,y2,k2),point(z,y1,k1),col,s,[0,0,1,1],[u,u,v,v])
  }
 }
 band(form,40,.036,.793,.183,.919,c,S.paint)
 band(form,40,.183,.919,.372,.992,c,S.paint,true)
 band(form,40,.372,.992,.683,1.032,c,S.paint,true)
 band(form,40,.683,1.032,.741,1.035,bone,S.chrome,true)
 band(form,40,.741,1.035,.803,1.036,pine,S.matte,true)
 band(glass,40,.792,1.031,1.51,1.027,0x174c57,S.window,true)
 band(glass,40,1.51,1.027,1.941,.967,0x174c57,S.window,true)
 band(form,40,1.937,.969,2.027,.965,black,S.matte,true)
 band(form,40,2.025,.969,2.085,.958,bone,S.chrome)
 band(form,40,2.084,.958,2.278,.833,c,S.paint)
 band(form,40,2.278,.833,2.403,.63,c,S.paint)
 band(form,40,2.403,.63,2.424,0,c,S.paint)
 band(form,32,.001,0,.037,.801,black,S.rubber)
 for(const a of [Math.PI,0]){
  for(const q of [-1,1])for(const corner of [Math.PI*.1,Math.PI*.283]){
   const u=a+q*corner
   const bar=(m:number,y:number):V=>[xn(u)*m,y,zn(u)*m]
   form.beam(bar(1.033,.742),bar(1.03,1.51),.078,black,S.rubber)
   form.beam(bar(1.03,1.51),bar(.969,2.041),.076,black,S.rubber)
  }
 }
 form.box(0,2.408,0,.71,.19,.73,black,S.matte)
 form.beam([0,2.434,0],[.127,hanger-.283,0],.181,chrome,S.chrome)
 form.beam([.127,hanger-.28,0],[0,hanger-.141,0],.192,black,S.matte)
 form.box(0,hanger-.104,0,.23,.146,.852,black,S.matte)
 for(const q of [-1,1]){
  form.tube([-.101,hanger,.243*q],[.102,hanger,.243*q],.119,chrome,S.chrome,9)
  form.box(0,.407,1.162*q,1.054,.208,.035,bone,S.enamel)
  form.box(0,.418,1.183*q,.97,.145,.036,pine)
  for(const k of [-1,1])form.box(.428*k,.42,1.202*q,.075,.106,.029,gold,S.lamp)
  // Two facing banquettes leave the lower part of the glazing open.
  inside.box(0,.433,q*.736,1.992,.472,.487,pine,S.rubber)
  inside.box(0,.649,q*.719,2.025,.108,.552,0x2f6860,S.cloth)
  inside.box(0,.918,q*.962,1.989,.466,.111,pine,S.cloth)
  inside.box(0,1.171,q*.958,1.99,.062,.088,gold,S.enamel)
  inside.tube([-.974,1.927,q*.736],[.974,1.927,q*.736],.036,chrome,S.chrome,8)
  inside.box(0,2.041,q*.416,1.52,.046,.073,bone,S.lamp)
  for(const s of [-1,1])inside.box(s*1.13,1.07,q*.432,.033,1.832,.037,chrome,S.chrome)
 }
 inside.box(0,.153,0,2.351,.103,1.72,0x503e33,S.teak)
 inside.box(0,2.116,0,2.111,.084,1.676,bone)
 for(let j=-6;j<=6;j++)inside.tile(j*.164,.214,0,.148,1.945,0xb57549,S.teak)
 // Low-resolution silhouette for the opposing line and the skyline.
 band(far,10,0,.67,.717,1.045,c,S.paint)
 band(far,10,.717,1.045,1.982,.97,pine,S.window)
 band(far,10,1.982,.97,2.39,.627,c,S.paint)
 band(far,10,2.39,.627,2.425,0,c,S.paint)
 band(far,10,0,.018,.031,.69,black,S.rubber)
 far.box(0,2.796,0,.166,1.14,.193,black,S.matte)
 return {form,glass,inside,far}
}
function doors(c:number){
 const p=new Batch()
 for(const k of [-1,1]){
  p.box(1.407*k,.466,0,.092,.564,.513,c,S.paint)
  p.box(1.398*k,.234,0,.17,.134,.503,pine,S.rubber)
  p.box(1.461*k,.737,0,.065,.062,.51,bone,S.chrome)
  p.box(1.424*k,1.343,0,.068,1.216,.516,0x174854,S.window)
  for(const z of [-.237,.237])p.box(1.453*k,1.115,z,.046,1.821,.042,black,S.rubber)
  p.box(1.461*k,1.04,0,.061,.072,.483,gold,S.enamel)
  p.box(1.438*k,1.962,0,.092,.14,.523,black)
  p.box(1.476*k,1.961,0,.055,.085,.316,0x4dffd9,S.lamp)
 }
 return p
}
function panes(d:Display){
 const u=d.uniforms
 return new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,
  uniforms:{uSun:u.uSun,uHorizon:u.uHorizon,uDay:u.uDay,uDusk:u.uDusk},
  vertexShader:`varying vec3 w,n;
   void main(){w=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:`varying vec3 w,n;uniform vec3 uSun,uHorizon;uniform float uDay,uDusk;
   void main(){
    vec3 v=normalize(cameraPosition-w);vec3 m=normalize(n);float a=dot(v,m);
    vec3 r=reflect(-v,m);float fr=pow(1.-abs(a),3.2);
    float sky=smoothstep(-.02,.32,r.y);
    vec3 light=mix(vec3(.023,.156,.164),uHorizon,sky*.47+.27*fr);
    light+=vec3(.884,.664,.358)*pow(max(.0,dot(r,uSun)),76.)*(uDay+uDusk*.43);
    light+=vec3(.242,.493,.483)*(1.-smoothstep(.003,.051,abs(r.y-.08)));
    float alpha=a>0.?.342+.256*sky+.37*fr:.029+.073*fr;
    gl_FragColor=vec4(light,min(.91,alpha));
   }`
 })
}
function prototype(d:Display,c:number,material:T.ShaderMaterial){
 const b=shell(c),root=b.form.mesh(d.mat,true),door=doors(c).geometry(true)
 const panels=[new T.Mesh(door,d.mat),new T.Mesh(door,d.mat)]
 const wind=b.glass.mesh(material,true)
 wind.layers.set(FINE)
 const room=b.inside.mesh(d.mat,true)
 root.add(wind,room,...panels)
 const far=b.far.mesh(d.mat,true)
 far.layers.set(SMALL)
 return {root,far}
}
export class Skyline {
 private fleet:{root:T.Mesh;far:T.Mesh}[]
 private current?:CableRide
 private view=-1
 private bearing=0
 private pitch=.157
 constructor(public d:Display){
  const glass=panes(d),stock=paint.map(value=>prototype(d,value,glass))
  this.fleet=Array.from({length:cabinCount*2},(_,i)=>{
   const q=stock[(i+(i>=cabinCount?2:0))%5]
   const root=q.root.clone(),far=q.far.clone()
   d.scene.add(root,far)
   return {root,far}
  })
 }
 camera(a:CableRide,dt:number,cam:ChaseCam){
  const d=this.d.camera,q=a.car,dir=a.sign,base=dir>0?Math.PI:0
  if(this.current!==a){
   this.current=a;this.bearing=base;this.pitch=.157;this.view=-1
  }
  if(a.view!==this.view){
   this.view=a.view;this.bearing=base;this.pitch=.139
   cam.pitch=this.pitch;cam.yaw=base;cam.lookTime=0
  }
  const t=a.elapsed,fade=smooth(.01,.135,a.progress)*smooth(1,.859,a.progress)
  if(!a.seated){
   const px=stationX-dir*6.65
   const lobby=a.here
   d.position.set(px-dir*4.731,lobby.y+2.133,lobby.z-dir*5.62)
   d.lookAt(stationX-dir*4.6,lobby.y+1.25,lobby.z+(a.from===1?dir*6.86:0))
   d.fov=55
  }else if(a.view===1){
   if(cam.lookTime>0){
    this.bearing=cam.yaw;this.pitch=cam.pitch
   }
   const x=q.x-.13*dir+sin(q.roll)*1.92,z=q.z-.06*dir
   const y=q.y+1.653+.12*q.roll
   const az=this.bearing+(cam.reverse?Math.PI:0)
   const v=clamp(this.pitch,-.87,.84)
   d.position.set(x,y,z)
   d.lookAt(x+sin(az),y-Math.tan(v),z-cos(az))
   d.fov=76
  }else{
   const cinema=a.view===2
   let yaw=base+.84+sin(t*.237)*.44,pitch=.289+.072*sin(t*.327)
   if(cam.lookTime>.01){yaw=cam.yaw;pitch=clamp(cam.pitch,-.55,1.12)}
   else if(cinema){yaw=base-1.227+.554*sin(t*.334);pitch=.494+.185*sin(t*.393)}
   this.bearing=yaw;this.pitch=pitch
   // Move outside the ropeway instead of crossing its towers on approach.
   const reach=cinema?lerp(9,26.53,fade):lerp(5.27,9.28,fade)
   const offset=sin(yaw)*reach*cos(pitch)
   const dx=dir*max(3.734,offset*dir)
   const dz=cos(yaw)*reach*cos(pitch)
   const h=max(1.502+sin(pitch)*reach,1.332-5.51*fade)
   const px=q.x-dx,pz=q.z+dz
   const out=d.position
   out.set(px,q.y+h,pz)
   if(fade<.96){
    const y=a.progress>.56?a.target.y:a.here.y,z=a.progress>.56?a.target.z:a.here.z
    const side=a.progress>.56?-1:1,station=side<0?a.to:a.from
    const t=smooth(.16,.95,fade)
    out.set(lerp(stationX-dir*8.362,px,t),lerp(y+2.046,out.y,t),lerp(z+dir*side*(station===1?13.3:5.68),out.z,t))
   }
   d.lookAt(q.x,q.y+1.19,q.z+dir*fade*(cinema?3.215:1.391))
   d.fov=cinema?44:57
  }
  d.updateProjectionMatrix();d.updateMatrixWorld()
 }
 draw(clock:number,a?:CableRide){
  const view=this.d.camera.position
  this.fleet.forEach(({root,far},i)=>{
   const line=i>=cabinCount?1:0,id=i%cabinCount,q=gondola(line,id,clock)
   const range=dist2(q,view)+(view.y-q.y)**2
   const mine=a&&a.line===line&&a.id===id
   root.visible=!!mine||range<148**2
   far.visible=!root.visible&&range<1180**2
   if(!root.visible&&!far.visible)return
   const current=root.visible?root:far
   current.position.set(q.x+sin(q.roll)*hanger,q.y+(1-cos(q.roll))*hanger,q.z)
   current.rotation.z=q.roll
   if(!root.visible)return
   const [ ,room,l,r]=root.children
   l.position.z=-.258-.519*q.door
   r.position.z=.258+.519*q.door
   room.visible=range<53**2
  })
  if(!a)this.current=undefined
 }
}
