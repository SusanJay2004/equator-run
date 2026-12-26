import {walkAt} from './inbetween'
import * as T from 'three'
import {cuts} from '../wardrobe'
import {portraitLighting,lidMotion} from './skin'
import {streetFunctions} from './helios'
import {L,Optics,value} from './optics'
import {Parade,room,stride,Walker,wardrobe,jawHeight,jawForward} from './parade'
import {officerKit,phoneMesh,residentFace,parasol,streetDress} from './resident'
import type {GroundContacts} from './contacts'
import type {Faces} from './facialMesh'

const extra=`
varying vec3 origin;
varying vec4 details;
varying float curtain;
varying vec4 roots,identity,reaction;
`
const vertex=extra+lidMotion+`
attribute float joint,row,surface;
attribute vec3 tint;
uniform sampler2D rig;
uniform vec4 focusAt;
uniform float clockTime;
varying vec3 worldPoint,worldNormal,pigment;
varying vec2 coord;
varying float finishCode;
vec4 pose(int col){return texelFetch(rig,ivec2(col,int(row)),0);}
void main(){
 int j=int(joint),idx=j*3,k=int(surface+.5);
 vec4 x=pose(idx),y=pose(idx+1),z=pose(idx+2);
 vec4 motion=pose(49);
 vec4 shape=pose(50);
 vec3 p=position;
 vec4 source=pose(51);
 roots=vec4(pose(45).rgb,shape.y);
 identity=vec4(source.xy,tint.r,tint.b);
 reaction=pose(52);
 // Facial proportions are stable for the lifetime of this pedestrian,
 // including the switch to the subdivided mesh.
 if(j==1&&k>=200){
  float jaw=(1.-smoothstep(.039,.116,p.y))*(.31+.69*smoothstep(.0,.052,p.y));
  p.x*=1.+.114*(source.x-.5)+.236*(source.y-.5)*jaw;
  p.z+=.0081*(source.x-.5)*smoothstep(.082,.118,-p.z);
  if((k==203||k==200)&&p.z<-.028){
   float rise=exp(-pow(abs(p.y-.129)*117.,2.))*(1.-smoothstep(.043,.065,abs(p.x)));
   p.y+=.0039*rise*(reaction.z+reaction.y*(.34+.32*sign(p.x)));
  }
  if(k==200&&p.y<.061){
   // Round the back of the neck into the trapezius. Leave the mandible
   // and the cheek contour alone.
   float under=(1.-smoothstep(-.003,.056,p.y))*smoothstep(-.065,-.024,p.z);
   p.x*=1.+under*(.086*(shape.x-1.)-.018);
   p.z+=under*.0016;
  }
 }
 origin=position;
 curtain=1.;
 if(focusAt.w>0.){
  vec3 axis=focusAt.xyz-cameraPosition;
  vec3 center=vec3(pose(0).w,pose(1).w+.171,pose(2).w)-cameraPosition;
  float along=dot(center,axis)/max(.011,dot(axis,axis));
  if(along>-.161&&along<.96){
   vec3 side=center-along*axis;
   side.y*=.32;
   float gap=length(side);
   // Fade only the narrow strip actually obscuring the player's back.
   // A person a shoulder's width away should remain solid in close combat.
   float edge=.247+.011*clamp(along,0.,1.);
   curtain=smoothstep(edge,edge+.108,gap);
  }
 }
 if(j==1){
  if(k==200||k==201||k==202||k==206||k==208||k==5||k==13){
   vec2 center=vec2(abs(p.x)-.031,p.y-.113);
   float amount=(.069+.931*motion.z)*(1.-smoothstep(.0068,.0148,abs(center.y)))*(1.-smoothstep(.015,.020,abs(center.x)))*(1.-smoothstep(-.073,-.058,p.z));
   if(k==201||k==202||k==206||k==208)amount=.069+.931*motion.z;
   if(k==200&&p.z<-.041){
    float mouth=exp(-pow(abs(p.y-.046)/.011,2.))*smoothstep(.006,.021,abs(p.x))*(1.-smoothstep(.025,.037,abs(p.x)));
    float bow=exp(-pow(abs(abs(p.x)-.00671)*187.,2.))-.72*exp(-pow(abs(p.x)*201.,2.));
    p.y+=mouth*(.00041+.00241*source.x-.003*source.z+reaction.y*.00417);
    p.x+=sign(p.x)*reaction.y*.0016*mouth;
    p.y+=.000527*bow*exp(-pow(abs(p.y-.046)*131.,2.));
    p.y-=.00741*reaction.x*tint.g;
    p.z+=.00167*reaction.x*tint.g;
   }
   p.yz+=moveLid(position,uv,k,amount,abs(position.x)-mix(.03085,.03164,shape.w))-position.yz;
   if(k==201)origin.y=p.y;
  }else if(k==2){
   float tip=smoothstep(.105,.169,p.z)+.46*(1.-smoothstep(.012,.116,p.y));
   p.x+=tip*(.006+.009*motion.w)*sin(7.*clockTime+motion.y+13.*p.y);
   p.z+=.023*motion.w*tip;
  }
 }else if(j==0){
  if(p.y<.105&&k!=1&&k!=3&&source.w<.5){
   float hem=1.-smoothstep(-.052,.065,p.y);
   p.x*=1.+hem*.091;
   p.z*=1.+hem*(.129+.163*motion.w);
   if(p.z<0.)p.z-=hem*.021*motion.w;
  }
  float fill=source.w*(1.-smoothstep(-.012,.181,p.y));
  float girth=mix(shape.x,max(.974,shape.x),fill);
  p.x*=girth;
  p.z*=mix(1.,girth,.84);
  p.z*=1.+fill*.073;
 }else if(j==2||j==3||j==6||j==7)p.x*=mix(1.,shape.x,.49);
 vec4 q=vec4(p,1.);
 worldPoint=vec3(dot(x,q),dot(y,q),dot(z,q));
 worldNormal=vec3(dot(x.xyz,normal),dot(y.xyz,normal),dot(z.xyz,normal));
 // Both ends of a bent sleeve share a continuous rest pattern.
 // Blend in actor space so the material cannot separate at the elbow.
 if(source.w>.5){
  bool fore=j==4||j==8,leg=j==2||j==6;
  if(j==1&&k==200&&p.y<.076){
   // Keep the lower ring attached to the collar as the skull turns or
   // ducks. Blend up to the nape, never forward into the chin.
   float weight=(1.-smoothstep(-.022,.048,p.y))*smoothstep(-.069,-.03,p.z);
   float h=mix(${jawHeight(true)},${jawHeight(false)},shape.w);
   vec4 neck=vec4(p.x*(.74+.26*shape.x),h+p.y,${jawForward}+p.z,1.);
   vec4 x1=pose(0),y1=pose(1),z1=pose(2);
   worldPoint=mix(worldPoint,vec3(dot(x1,neck),dot(y1,neck),dot(z1,neck)),weight);
   worldNormal=mix(worldNormal,vec3(dot(x1.xyz,normal),dot(y1.xyz,normal),dot(z1.xyz,normal)),weight);
  }else if(leg&&p.y>-.223){
   float dir=j==2?-1.:1.;
   float weight=smoothstep(-.223,-.081,p.y);
   float fill=1.-smoothstep(-.012,.181,p.y);
   float girth=mix(shape.x,max(.974,shape.x),fill);
   float seam=smoothstep(-.201,-.081,p.y);
   vec2 hip=vec2((dir*.088+position.x)*girth,p.z*mix(1.,girth,.84)*(1.+fill*.073));
   vec4 pelvis=vec4(mix(dir*.088+p.x,hip.x,seam),p.y,mix(p.z,hip.y,seam),1.);
   vec4 x1=pose(0),y1=pose(1),z1=pose(2);
   worldPoint=mix(worldPoint,vec3(dot(x1,pelvis),dot(y1,pelvis),dot(z1,pelvis)),weight);
   worldNormal=mix(worldNormal,vec3(dot(x1.xyz,normal),dot(y1.xyz,normal),dot(z1.xyz,normal)),weight);
  }else if(j==0&&p.y<-.0811){
   // The lower hem follows the two thighs as it crosses the stride.
   vec4 l=q+vec4(.088,0.,0.,0.),r=q-vec4(.088,0.,0.,0.);
   vec3 left=vec3(dot(pose(6),l),dot(pose(7),l),dot(pose(8),l));
   vec3 right=vec3(dot(pose(18),r),dot(pose(19),r),dot(pose(20),r));
   worldPoint=mix(worldPoint,mix(left,right,smoothstep(-.068,.068,p.x)),.892*smoothstep(.044,.216,-p.y));
  }else if((fore||leg)&&p.y<(fore?-.189:-.318)){
   float size=fore?.268:.404;
   float weight=1.-smoothstep(-size-.074,-size+.077,p.y);
   vec4 next=q+vec4(0.,size,0.,0.);
   vec4 x1=pose(idx+3),y1=pose(idx+4),z1=pose(idx+5);
   worldPoint=mix(worldPoint,vec3(dot(x1,next),dot(y1,next),dot(z1,next)),weight);
   worldNormal=mix(worldNormal,vec3(dot(x1.xyz,normal),dot(y1.xyz,normal),dot(z1.xyz,normal)),weight);
  }else if(fore&&p.y>-.092){
   float dir=j==4?-1.:1.;
   float weight=smoothstep(-.082,.04,p.y)*(1.-smoothstep(-.043,.029,dir*p.x));
   float ax=mix(.18,.194,shape.w)*shape.x;
   vec4 chest=q+vec4(dir*ax,.416,0.,0.);
   vec4 x1=pose(0),y1=pose(1),z1=pose(2);
   worldPoint=mix(worldPoint,vec3(dot(x1,chest),dot(y1,chest),dot(z1,chest)),weight);
   worldNormal=mix(worldNormal,vec3(dot(x1.xyz,normal),dot(y1.xyz,normal),dot(z1.xyz,normal)),weight);
  }
  if((fore||j==0)&&k>=30&&k!=35&&k!=36&&k!=38){
   // Use a shared rest-space fabric projection along the raglan seam.
   // Blend only the stitch area, leaving folds and the sleeve free to turn.
   float width=mix(.18,.194,shape.w);
   vec3 rest=position;
   if(fore)rest+=vec3(j==4?-width:width,.416,0.);
   origin=rest;
   float off=abs(rest.x);
   if(off>.099&&rest.y>.353){
    float amount=smoothstep(.099,.141,off)*(1.-smoothstep(.184,.239,off))*smoothstep(.353,.436,rest.y);
    vec3 axis=normalize(vec3(sign(rest.x)*(.402+4.*(off-.143)),max(-.311,(rest.y-.365)*8.6),rest.z*11.3));
    vec3 smoothN=vec3(dot(pose(0).xyz,axis),dot(pose(1).xyz,axis),dot(pose(2).xyz,axis));
    worldNormal=mix(worldNormal,smoothN,.79*amount);
   }
  }
 }
 if(source.z>.999){
  // Compress soft items against the local sloping pavement. Preserve
  // the long edges of sleeves, hoods and brims above the last 18 mm.
  vec4 plane=pose(36);
  float surfaceY=motion.x+dot(plane.zw,worldPoint.xz-plane.xy);
  float clear=worldPoint.y-surfaceY;
  if(clear<.018){
   float flatten=.016/(.034-clear);
   worldPoint.y=surfaceY+.002+.016*flatten;
   worldNormal.y*=2.-flatten;
  }
 }
 pigment=tint;
 if(tint.r==0.&&abs(tint.g-.003921569)<.0001&&tint.b<.038)pigment=pose(39+int(tint.b*255.+.5)).rgb;
 if(k==200||k==208)pigment=pose(46).rgb;
 if(k==203)pigment=mix(tint,roots.rgb,.45);
 if(k==201){
  float hazel=smoothstep(.715,.939,source.y);
  vec3 iris=mix(vec3(.232,.146,.094),vec3(.411,.254,.133),source.x);
  pigment=mix(iris,tint,hazel*.722);
 }
 finishCode=surface;
 coord=uv;
 details=vec4(worldPoint.y-motion.x,motion.z,shape.z,shape.w);
 gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(worldPoint-cameraPosition),1.);
}`
const fragment=extra+streetFunctions+portraitLighting+`
void main(){
 clipMirror();
 if(curtain<1.&&curtain<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
 vec3 p=worldPoint,v=cameraPosition-p;
 float h=max(.0001,length(v));v/=h;
 vec3 n=normalize(worldNormal);
 vec3 c=linearInk(pigment),glow=vec3(.0);
 float nv=sat(dot(n,v));
 float rough=.63,s=.018,ao=.604+.396*smoothstep(.015,.353,details.x);
 int k=int(finishCode+.5);
 float trans=0.;
 if(k>=200){
  float look=reaction.w;
  vec4 profile=vec4(mix(30.85,31.64,details.w),details.w,details.z,roots.w);
  vec4 expression=vec4(details.y,look,.18*sin(clockTime*1.517+identity.y*11.),reaction.x);
  vec4 mood=vec4(.18*identity.x+reaction.y,.091*identity.y+reaction.z,0.,0.);
  vec3 lit=renderPortrait(origin*1000.,vec3(identity.z,0.,identity.w),linearInk(roots.rgb),profile,expression,mood,smoothstep(.66,1.,identity.y));
  gl_FragColor=vec4(lit,1.);
  return;
 }
 if(k==1||k==10){
  rough=.539;s=.014;trans=1.;
  c*=mix(.717,1.,1.-day);
  glow+=c*vec3(.075,.041,.036);
 }else if(k==2||k==11||k==12){
  float tips=sin(3.141593*clamp(coord.y,0.,1.));
  float fibers=fb(vec2(coord.x*31.3+coord.y*2.7,coord.y*4.1));
  c*=.632+.733*fibers;
  rough=.428;s=.02;
  if(k==2){
   float along=length(fwidth(coord));
   float fine=1.-smoothstep(.013,.12,along);
   float grain=fb(vec2(coord.x*58.4+cos(coord.y*5.61)*.38,coord.y*2.77));
   float comb=.19+.87*grain+.212*fibers;
   c*=.681+.252*tips+fine*.461*(grain-.5);
   // Reconstruct the along-strand tangent in the fragment. Instanced
   // hairstyles need no extra vertex stream, even for the side lighting.
   vec3 across=dFdx(p)*dFdy(coord.x)-dFdy(p)*dFdx(coord.x);
   vec3 strand=across*inversesqrt(max(1e-16,dot(across,across)));
   float m=dot(strand,normalize(v+vec3(-.36,.494,.286)));
   float sheen=exp(-m*m*14.)*(.526+.473*day);
   float specular=dot(strand,normalize(v+keyDir));
   float reflection=exp(-specular*specular*49.);
   rough=.581-.069*fibers;
   s=.006+.012*tips*fibers;
   glow+=c*vec3(.273,.245,.225)*(1.-nv);
   glow+=(vec3(.029,.032,.047)*sheen+sunlight*.029*reflection)*comb*(.32+.68*tips)*smoothstep(-.66,.52,n.y);
   glow+=c*sheen*.162;
  }
  if(k==12)c*=1.29;
  glow+=vec3(.017,.025,.032)*smoothstep(.5,.97,n.y);
 }else if(k==4||k==9){
  rough=.243;s=.135;
  glow+=skyApprox(reflect(-v,n))*(.057+.632*power5(1.-nv));
 }else if(k==6)glow+=c*(1.172+1.04*(1.-day));
 else if(k==7)ao*=.36;
 else if(k>=30&&k<=42){
  vec2 uv=origin.xy+origin.z*vec2(.611,.377);
  float weave=1.-smoothstep(.0017,.0097,length(fwidth(origin)));
  float tex=fb(uv*74.1)-.467;
  float thread=cos(uv.y*2131.+sin(uv.x*907.));
  c*=.924+tex*.18+weave*(.026*thread+.081*(fb(uv*272.)-.47));
  s=.014;rough=.657;
  if(k==31||k==40||k==42){
   c*=.85+.041*weave*(cos(uv.x*988.)+cos(uv.y*988.));
   s=.026;rough=.414;
  }else if(k==32){
   c*=.92+.099*weave*cos(dot(uv,vec2(922.,1541.)));
   c+=vec3(.007,.008,.011)*sat(n.y+.35)*weave;
  }else if(k==33){
   // Counter-rotated silk rosettes on the open shirts.
   vec2 q=uv*vec2(14.,15.);
   q.x+=.5*mod(floor(q.y),2.);
   vec2 p=fract(q)-.5;
   float a=atan(p.y,p.x)+6.28*hash21(floor(q));
   float r=length(p);
   float petals=.134+.133*abs(cos(2.5*a));
   float leaf=(1.-smoothstep(.093,.126,abs(p.y+.48*p.x)))*smoothstep(.193,.241,r)*(1.-smoothstep(.27,.424,r));
   c=mix(c,vec3(.055,.191,.183),leaf*.66);
   c=mix(c,mix(vec3(.62,.281,.161),vec3(.883,.743,.531),smoothstep(.055,.257,r)),.722*(1.-smoothstep(petals-.05,petals,r)));
   s=.028;rough=.45;
  }else if(k==34)c*=.94+.156*weave*cos(uv.x*841.);
  else if(k==35){rough=.319;s=.038;}
  else if(k==37){rough=.811;c*=.806;}
  else if(k==39){
   vec2 tartan=abs(fract(uv*19.)-.5);
   float stripes=min(tartan.x,tartan.y);
   c=mix(c,c*.316,1.-smoothstep(.05,.117,stripes));
   c=mix(c,vec3(.861,.755,.451),.52*(1.-smoothstep(.011,.034,stripes)));
  }else if(k==41){
   s=.027;rough=.456;
   c*=.957+.064*weave*cos(uv.x*981.);
  }
  float hem=1.-smoothstep(.0,.31,details.x);
  ao*=.91+.09*nv-.231*hem;
  glow+=vec3(.028,.033,.039)*pow(1.-nv,2.74)*(.256+.781*day);
 }
 else if(k==0){
  float t=1.-smoothstep(.0028,.0091,length(fwidth(origin)));
  c*=1.+.041*t*sin((origin.y+.63*origin.x)*1101.);
  rough=.62-wet*.129;
 }
 float shade=shadeAt(p,n);
 vec3 soft=mix(sunDiffuse(n,shade),sunlight*shade*sat((dot(n,keyDir)+.47)*.681),trans*.49);
 vec3 lit=c*(hemi(n)+soft+headlights(p,n)+lamp(p,n,v,rough,1.));
 lit+=sunlight*shade*spec(n,v,rough,vec3(s));
 lit=lit*ao+glow+vec3(.024,.034,.051)*pow(1.-nv,3.);
 gl_FragColor=vec4(fog(lit,-v,h,p.y),1.);
}`

type Group={mesh:T.Mesh<T.InstancedBufferGeometry>,row:T.InstancedBufferAttribute}
type Model={dist:number,p:Walker,person:Walker}
export class Crowd{
 private groups=new Map<number,Group>()
 private animation=new Parade()
 private texture:T.DataTexture
 private ink:T.ShaderMaterial
 private direction=new T.Vector3()
 private buffer:Model[]=[]
 private sorted:Model[]=[]
 count=0
 constructor(private d:Optics,private faces:Faces){
  const atlas=this.texture=new T.DataTexture(this.animation.data,stride,room,T.RGBAFormat,T.FloatType)
  atlas.needsUpdate=true
  const uniforms={...d.u,complexions:value(d.maps?.complexions),rig:value(atlas)}
  this.ink=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide})
  d.crowdDepth=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:'void main(){gl_FragColor=vec4(1.);}',colorWrite:false,side:T.DoubleSide})
 }
 private load(key:number){
  const g=key===58?officerKit():key===52?parasol():key===53?phoneMesh():key>=54?residentFace(key-54,this.faces,true):key>=48?residentFace(key-48,this.faces):streetDress(key%16,Math.floor(key/16),this.faces)
  g.instanceCount=0
  const row=new T.InstancedBufferAttribute(new Float32Array(room),1).setUsage(T.DynamicDrawUsage)
  g.setAttribute('row',row)
  const mesh=new T.Mesh(g,this.ink)
  mesh.frustumCulled=false;mesh.layers.set(L.crowd);mesh.visible=false
  this.d.scene.add(mesh)
  const group={mesh,row}
  this.groups.set(key,group)
  return group
 }
 async prime(){
  // Prepare the near outfits while the driver shaders link. Changing
  // detail at a crossing should only move an index to a different row.
  const light=(navigator as Navigator&{deviceMemory?:number}).deviceMemory
  const max=(light||8)<=4?54:58
  for(let k=0;k<max;k++){
   if(this.groups.has(k))continue
   this.load(k)
   await new Promise<void>(resolve=>setTimeout(resolve,0))
  }
 }
 private mark(key:number,i:number){
  const {mesh,row}=this.groups.get(key)??this.load(key)
  row.setX(mesh.geometry.instanceCount++,i)
 }
 // Each person contributes one row of transforms. Body, face, carried
 // object, reflection and shadow sample exactly the same pose.
 show(list:readonly Walker[],spots:GroundContacts,t:number,stamp?:number){
  const camera=this.d.camera,pos=camera.position,q=this.d.quality
  const eye=camera.getWorldDirection(this.direction)
  const sorted=this.sorted
  sorted.length=0
  const reach=[67,98,145,190][q]
  for(const person of list){
   const p=walkAt(person,stamp)
   const x=p.x-pos.x,z=p.z-pos.z,y=p.y+.94-pos.y
   const dist=Math.sqrt(x*x+y*y+z*z)
   if(dist>reach||dist>27&&x*eye.x+y*eye.y+z*eye.z<-.028*dist)continue
   if(dist>18&&!this.d.rearView&&!this.d.visibility.seen(p.x,p.y+1,p.z,1.97))continue
   let m=this.buffer[sorted.length]
   if(!m)this.buffer.push(m={p,dist,person})
   m.p=p;m.dist=dist;m.person=person
   sorted.push(m)
  }
  sorted.sort((a,b)=>a.dist-b.dist)
  for(const {mesh} of this.groups.values())mesh.geometry.instanceCount=0
  const count=this.count=Math.min(sorted.length,[43,81,167,room][q])
  const sharp=[3.8,7.2,14.7,19.81][q],medium=[16,26,42,58][q]
  for(let i=0;i<count;i++){
   const {dist,p}=sorted[i],model=wardrobe(p)
   const face=(cuts[model][2]?0:1)+(p.seed%5>=3?2:0)
   const lod=dist<sharp&&i<[2,5,14,26][q]?2:dist<medium&&i<[7,18,45,72][q]?1:0
   this.animation.pose(p,i,model,lod,t,spots,face,sorted[i].person)
   this.mark(lod*16+model,i)
   if(lod===2)this.mark((q>0&&dist<4.91&&i<4?54:48)+face,i)
   if(p.officer&&lod>0)this.mark(58,i)
   if(p.umbrella)this.mark(52,i)
   else if(p.phone&&lod!==0)this.mark(53,i)
  }
  for(const {mesh,row} of this.groups.values()){
   mesh.visible=mesh.geometry.instanceCount>0
   if(mesh.visible)row.needsUpdate=true
  }
  if(count>0)this.texture.needsUpdate=true
 }
 dispose(){
  for(const {mesh} of this.groups.values()){
   mesh.removeFromParent();mesh.geometry.dispose()
  }
  this.groups.clear()
  this.texture.dispose();this.ink.dispose();this.d.crowdDepth?.dispose()
  this.d.crowdDepth=undefined
 }
}
