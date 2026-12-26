import * as T from 'three'
import {RigidHistory} from './rigidHistory'
import {fullVertex} from './film'

// Camera reprojection in clip space. Store the previous view-space depth in
// alpha so disoccluded surfaces never have to borrow a colour from the sky.
// Colour bounds are computed over the current neighbourhood in YCoCg.
// The sky, water and moving objects share the same history rejection pass.
const shader=`
uniform sampler2D sceneDepth,sceneColour,history,vehicleFrames;
uniform int vehicles;
uniform mat4 lastFromNow;
uniform vec2 pixel,nearFar;
uniform float memory;
varying vec2 vUv;
vec3 safe(vec3 c){return min(max(c,vec3(0.)),vec3(18.));}
vec3 lift(vec3 rgb){
 vec3 q=sqrt(safe(rgb));
 float v=.5*(q.r+q.b);
 return vec3(.5*(q.g+v),.5*(q.r-q.b),.5*(q.g-v));
}
vec3 drop(vec3 c){
 vec3 k=max(vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z),vec3(.0));
 return k*k;
}
void main(){
 float z=textureLod(sceneDepth,vUv,0.).x;
 float depth=1./mix(nearFar.x,nearFar.y,z);
 vec4 sampleNow=texelFetch(sceneColour,ivec2(gl_FragCoord.xy),0);
 vec3 raw=sampleNow.rgb;
 vec4 clip=vec4(vec3(vUv,z)*2.-1.,1.);
 // A window moves independently of the road or passenger behind it.
 // Mark its history in the sign of depth, including the first frame.
 bool pane=sampleNow.a<-.001;
 float storedDepth=pane?-depth:depth;
 bool car=sampleNow.a>1.001;
 vec4 prev;
 if(car){
  float tag=(sampleNow.a-2.03125)*8.;
  int row=int(floor(tag+.5));
  if(row<0||row>=vehicles||abs(float(row)-tag)>.045){
   gl_FragColor=vec4(safe(raw),storedDepth);
   return;
  }
  mat4 transform=mat4(texelFetch(vehicleFrames,ivec2(0,row),0),
    texelFetch(vehicleFrames,ivec2(1,row),0),texelFetch(vehicleFrames,ivec2(2,row),0),
    texelFetch(vehicleFrames,ivec2(3,row),0));
  prev=transform*clip;
 }else prev=lastFromNow*clip;
 vec2 old=prev.xy/prev.w*.5+.5;
 if(memory<=0.||prev.w<=0.||any(lessThan(old,pixel))||any(greaterThan(old,1.-pixel))){
  gl_FragColor=vec4(safe(raw),storedDepth);
  return;
 }
 vec4 h=textureLod(history,old,.0);
 if((h.a<.0)!=pane){
  gl_FragColor=vec4(safe(raw),storedDepth);
  return;
 }
 h.a=abs(h.a);
 // Compensate bilinear attenuation during subpixel pans.
 vec2 weightXY=fract(old/pixel-.5);
 vec2 db=weightXY*(1.-weightXY)*.33;
 vec2 dx=vec2(pixel.x,0.),dy=vec2(0.,pixel.y);
 vec3 y=2.*h.rgb;
 h.rgb+=db.x*(y-textureLod(history,old+dx,0.).rgb-textureLod(history,old-dx,0.).rgb)
       +db.y*(y-textureLod(history,old+dy,0.).rgb-textureLod(history,old-dy,0.).rgb);
 float velocity=length((old-vUv)/pixel);
 float dist=prev.w*depth;
 float reject=smoothstep(.009,.063,abs(h.w-dist)/max(1.,dist));
 if(z>.99996&&h.a>1750.)reject=0.;
 vec3 centre=lift(raw);
 vec3 m=vec3(.0),s=m,minV=vec3(100.),maxV=-minV;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec3 col=lift(textureLod(sceneColour,vUv+vec2(i,j)*pixel,.0).rgb);
  minV=min(col,minV);maxV=max(col,maxV);
  m+=col;s+=col*col;
 }
 m/=9.;
 vec3 dev=sqrt(max(vec3(.0),s/9.-m*m));
 float speed=smoothstep(.81,19.,velocity);
 vec3 pad=dev*mix(1.58,1.074,speed)+vec3(.006,.003,.003);
 vec3 hi=min(maxV,m+pad),lo=max(minV,m-pad);
 vec3 prior=lift(h.xyz);
 // Keep the history hue, shortening the line from neighbourhood centre.
 vec3 axis=prior-.5*(lo+hi);
 vec3 units=abs(axis)/(.5*(hi-lo)+.00001);
 float longest=max(max(units.x,units.y),units.z);
 vec3 resolved=.5*(lo+hi)+axis/max(1.,longest);
 float diff=abs(centre.x-prior.x);
 float moving=smoothstep(.03,.54,diff)*max(car?.652:.274,speed);
 float weight=memory*(1.-.489*speed)*(1.-reject*mix(.811,.983,speed))*(1.-.587*moving);
 if(car)weight*=1.-.61*smoothstep(.071,.41,diff);
 // Retain fine detail when parked, discard diverging reflections in motion.
 if(pane)weight*=1.-smoothstep(.024,.077,length(centre-prior));
 if(longest>13.)weight*=.43;
 gl_FragColor=vec4(drop(mix(centre,resolved,weight)),storedDepth);
}
`
const shift=[
 [.5,.33333],[.25,.66667],[.75,.11111],[.125,.44444],
 [.625,.77778],[.375,.22222],[.875,.55556],[.0625,.88889]
]
export class Temporal{
 readonly rigid=new RigidHistory()
 private inverse=new T.Matrix4()
 private a=new T.WebGLRenderTarget(2,2,{type:T.HalfFloatType,depthBuffer:false})
 private b=this.a.clone()
 private frame=0
 private previous=new T.Matrix4()
 private current=new T.Matrix4()
 private projection=new T.Matrix4()
 readonly material=new T.ShaderMaterial({
  fragmentShader:shader,vertexShader:fullVertex,depthTest:false,depthWrite:false,
  uniforms:{vehicleFrames:{value:this.rigid.table},vehicles:{value:0},history:{value:null},sceneDepth:{value:null},sceneColour:{value:null},
   lastFromNow:{value:new T.Matrix4()},nearFar:{value:new T.Vector2()},pixel:{value:new T.Vector2()},memory:{value:0}}
 })
 reset(){this.frame=0;this.rigid.reset()}
 begin(c:T.PerspectiveCamera,target:T.WebGLRenderTarget){
  const {width:w,height:h}=target
  if(this.a.width!==w||this.a.height!==h){
   this.a.setSize(w,h);this.b.setSize(w,h);this.frame=0
  }
  const [x,y]=shift[this.frame%shift.length]
  this.projection.copy(c.projectionMatrix)
  c.projectionMatrix.elements[8]+=(x-.4453125)*2/w
  c.projectionMatrix.elements[9]+=(y-.5)*2/h
  c.projectionMatrixInverse.copy(c.projectionMatrix).invert()
  // History is centred on the pixel, never the provisional sample.
  this.current.multiplyMatrices(this.projection,c.matrixWorldInverse)
 }
 resolve(r:T.WebGLRenderer,c:T.PerspectiveCamera,target:T.WebGLRenderTarget,screen:T.Mesh,orthographic:T.Camera){
  c.projectionMatrix.copy(this.projection)
  c.projectionMatrixInverse.copy(this.projection).invert()
  const m=this.material.uniforms
  this.inverse.copy(this.current).invert()
  m.vehicles.value=this.rigid.upload(this.previous,this.inverse)
  m.lastFromNow.value.multiplyMatrices(this.previous,this.inverse)
  this.previous.copy(this.current)
  m.nearFar.value.set(1/c.near,1/c.far)
  m.pixel.value.set(1/target.width,1/target.height)
  m.history.value=this.a.texture
  m.sceneDepth.value=target.depthTexture
  m.sceneColour.value=target.texture
  m.memory.value=Math.min(.886,this.frame/(this.frame+1))
  screen.material=this.material
  r.setRenderTarget(this.b)
  r.render(screen,orthographic)
  const swap=this.b;this.b=this.a;this.a=swap
  this.frame++
  return this.a
 }
 shrink(){
  if(this.a.width>2){this.a.setSize(2,2);this.b.setSize(2,2)}
  this.reset()
 }
 dispose(){this.rigid.dispose();this.a.dispose();this.b.dispose();this.material.dispose()}
}
