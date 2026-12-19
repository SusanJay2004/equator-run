import * as T from 'three'
import {clamp,cos,dist2,offset,RNG,sin,TAU} from './math'
import {Display,FX,REFLECT} from './render'
import {nozzle,sentinel} from './quay'
import {Batch,S,V} from './geometry'

// The tube, aerated spray and the splash rings all sample the same trajectory.
const run=24.7,drop=nozzle.y+1.714,rise=4.82
export function jet(t:number):V{
 const a=offset(nozzle,sentinel.yaw,t*run)
 return [a.x,nozzle.y+t*(rise-(drop+rise)*t),a.z]
}
const apply=`vec3 jet(float f){
 return start+vec3(launch.x*f, f*(launch.y-launch.w*f), launch.z*f);
}`
const vs=`
uniform vec3 start;
uniform vec4 launch;
uniform float uTime;
attribute float part;
varying float alpha,k;
${apply}
void main(){
 float f=fract(position.x+uTime*(part<.5?.633:.829));
 float a=position.y*6.283185+sin(position.z*51.+uTime*4.)*.32;
 vec3 dir=vec3(cos(a),0.,sin(a));
 vec3 p;
 float r;
 if(part<.5){
  k=.21+f*.73;
  float j=position.z*position.z;
  r=(.051+.31*f)*(.67+.527*position.z);
  float width=.151+.229*f+f*f*j*.627;
  p=jet(f)+width*vec3(dir.x,cos(a+position.z)*.83,dir.z);
  p.y-=j*f*f*.39;
  alpha=(1.-j*.49)*(.799-.345*f);
 }else if(part<1.5){
  k=.58+position.z*.24;
  p=jet(1.)+dir*f*(1.646+position.z*3.443);
  p.y+=4.*f*(1.-f)*(.24+.654*position.z);
  r=.341+.413*f;
  alpha=(1.-f)*.782;
 }else{
  f=fract(position.x+uTime*.393);
  k=.511;
  p=jet(1.)+dir*(.3+f*10.+.087*position.z);
  p.y+=.208;
  alpha=.28*(1.-f);
  r=.171+.275*f;
 }
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp(r*949./max(.01,-mv.z),1.,112.);
}`
const fs=`
uniform float uDay;
varying float alpha,k;
void main(){
 vec2 q=gl_PointCoord-.5;
 float r=dot(q,q);
 if(r>.25)discard;
 float a=(1.-smoothstep(.002,.245,r))*alpha;
 vec3 c=mix(vec3(.242,.736,.882),vec3(.721,.872,.946),uDay)+.134*k;
 gl_FragColor=vec4(c,a);
}`
export class JetStream{
 private group=new T.Group()
 constructor(private d:Display){
  const b=new Batch(),r=new RNG(512033)
  for(let i=0;i<36;i++){
   const a=i/36,h=(i+1)/36
   b.tube(jet(a),jet(h),.167+.187*a*a,0x9bd5de,S.strip,11,.177+.187*h*h,false)
  }
  // Small jets arc back into the raised pool around the foot of the statue.
  for(let i=0;i<12;i++){
   const p=(f:number):V=>{
    const q=offset(sentinel,sentinel.yaw+TAU*i/12,5.668-2.162*f)
    return [q.x,.913+4*f*(1-f)*(1.166+.372*cos(4.36*i)),q.z]
   }
   for(let j=0;j<10;j++)b.tube(p(j/10),p((j+1)/10),.036,0x9ae7fc,S.strip,5,.046,false)
  }
  this.group.add(b.mesh(d.mat))
  const a:number[]=[],m:number[]=[]
  for(let i=0;i<2183;i++){
   a.push(r.next(),r.next(),r.next());m.push(i<1410?0:1)
  }
  for(let i=0;i<4;i++)for(let j=0;j<229;j++){
   a.push(.25*i,j/229,r.next());m.push(2)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(a,3))
  g.setAttribute('part',new T.Float32BufferAttribute(m,1))
  const mat=new T.ShaderMaterial({vertexShader:vs,fragmentShader:fs,transparent:true,depthWrite:false,
   uniforms:{uTime:d.uniforms.uTime,uDay:d.uniforms.uDay,start:{value:new T.Vector3(nozzle.x,nozzle.y,nozzle.z)},
    launch:{value:new T.Vector4(run*sin(sentinel.yaw),rise,-run*cos(sentinel.yaw),drop+rise)}}})
  const cloud=new T.Points(g,mat)
  cloud.frustumCulled=false;cloud.renderOrder=34
  this.group.add(cloud)
  this.group.traverse(o=>{o.layers.set(FX);o.layers.enable(REFLECT)})
  d.scene.add(this.group)
 }
 update(){
  this.group.visible=dist2(this.d.camera.position,sentinel)<(this.d.quality===0?284:524)**2
 }
}
