import * as T from 'three'
import {V,between} from '../geometry'
import {RNG,TAU,sin,cos} from '../math'
import {L,type Optics} from './optics'
import {timeUniforms} from './helios'
import type {Studio} from './atelier'
import {F} from './fabric'
import {arc,changeY,pipe,sculpt} from './loft'

// Independent, silent kinetic fountain for 2070. An emitted droplet keeps
// its initial velocity as the pressure and direction at the nozzle change.
const launch=timeUniforms+`
attribute vec4 spray;
attribute vec3 programme;
uniform float pixelRatio;
varying vec3 beam;
varying float alpha;
void main(){
 float phase=programme.x;
 float sweep=programme.y;
 float family=programme.z;
 float duration=mix(4.63,2.83,family);
 float age=fract(clockTime/duration+spray.x)*duration;
 float birth=clockTime-age;
 float night=1.-smoothstep(-.16,.07,solarHorizon.y);
 float loop=birth*.954;
 float high=.5+.5*sin(loop*.548+phase*1.666+sin(loop*.38));
 float slow=.5+.5*sin(phase*1.947-loop*1.24);
 float pressure=sat(.087+.738*slow*slow+.556*high);
 float speed=(4.81+pressure*14.26)*(1.-.452*family);
 speed*=.526+.474*night;
 float angle=sin(phase+loop*.337)*(.135+.233*family);
 vec2 lateral=vec2(cos(sweep+angle),sin(sweep+angle));
 vec3 w=position;
 float gust=.436*spray.z;
 float loft=speed*(.93+.102*spray.y);
 vec2 velocity=lateral*(.132+.124*family)*loft+spray.yz*.494;
 w.xz+=age*velocity+vec2(.234,-.116)*age*age;
 w.y+=age*(loft+gust)-4.905*age*age;
 vec3 dir=w-cameraPosition;
 float d=length(dir);
 float end=loft*.203874;
 float k=age/max(.001,end);
 vec3 tint=.56+.44*cos(vec3(.471,2.524,5.124)+phase*.652+clockTime*.497+3.122*family);
 tint=mix(tint,vec3(.627,.831,1.),.132+.241*k);
 beam=mix(vec3(.762,.95,1.13),tint*tint*2.38+vec3(.039,.062,.115),night);
 alpha=(.271+.488*spray.w)*(.477+.523*night);
 alpha*=smoothstep(-.54,.17,w.y)*(1.-smoothstep(.528,1.119,k));
 float width=.102+spray.w*.117+.254*smoothstep(.21,.57,k);
 alpha*=1.-.197*planar;
 gl_PointSize=clamp(pixelRatio*width*(1.-.406*planar)*461.*projectionMatrix[1][1]/max(1.,d),.92,48.);
 gl_Position=w.y>-.633?projectionMatrix*vec4(mat3(viewMatrix)*dir,1.):vec4(0.,0.,2.,1.);
}`
const wetMist=`
varying vec3 beam;
varying float alpha;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=dot(p,p);
 gl_FragColor=vec4(beam,alpha*(1.-smoothstep(.0,1.,r)));
}`
const jets=new WeakMap<Optics,T.ShaderMaterial>()
export function sprayPaint(d:Optics){
 let ink=jets.get(d)
 if(!ink){
  ink=new T.ShaderMaterial({uniforms:d.u,vertexShader:launch,fragmentShader:wetMist,transparent:true,depthWrite:false})
  jets.set(d,ink)
 }
 return ink
}
export function prism(q:Studio){
 const {b}=q
 // Faceted 12 m steel-and-glass prism with an internal rotating array.
 q.place(663.94,.098,177.308,.558,()=>{
  b.cyl(0,.304,0,1.703,.624,0x283540,F.steel,18,1.467)
  b.cyl(0,.626,0,1.438,.149,0x7efeff,F.illumine,24,1.442)
  for(let i=0;i<3;i++){
   const a=i*TAU/3
   const base=arc([0,.713,0],1.618,a)
   const top=arc([0,11.981,0],1.518,a+.041)
   const other=arc([0,.713,0],1.618,a+TAU/3)
   const tip=arc([0,11.981,0],1.518,a+.041+TAU/3)
   const panel=(u:number,v:number)=>between(between(base,other,u),between(top,tip,u),v)
   for(let j=0;j<4;j++){
    sculpt(b,(u,v)=>panel(j*.25+.234*u,v),1,5,0x468992,F.darkGlass)
    pipe(b,v=>panel(j*.25,v),7,.035,0xe4edee,F.silver)
   }
   b.tube(base,top,.117,0x9aafbf,F.silver,11)
   b.tube(top,tip,.08,0xd3d7d8,F.steel,8)
   b.tube(arc([0,.684,0],1.733,a),arc([0,11.924,0],1.672,a+.041),.053,0x97feff,F.illumine,7)
   for(let j=1;j<=46;j++){
    const h=j/47
    b.beam(panel(.032,h),panel(.948,h),.026,j%4?0x718b9c:0x5aeeff,j%4?F.silver:F.illumine)
   }
  }
  b.cyl(0,12.031,0,.142,.059,0xff522e,F.bulb)
  q.light(0,.96,0,7.82,0x14bcef,1.6)
 })
 const pos:number[]=[],spray:number[]=[],programme:number[]=[]
 const r=new RNG(51951)
 const line=(a:V,d:V,n:number,sweep:number,family:number,phase:number)=>{
  for(let i=0;i<n;i++){
   const t=i/(n-1),p=between(a,d,t),ring=family?.322:.537
   b.cyl(...p,ring,.332,0x15232c,F.steel,9,ring*.78)
   b.cyl(...changeY(p,.186),ring*.48,.146,0x5ccaff,F.illumine,8,ring*.246)
   if(!(i%6))q.light(...changeY(p,.423),5.253,i%12?0xb622fc:0x0ae9fa,.731)
   const count=family===0?694:326
   for(let k=0;k<count;k++){
    pos.push(p[0]+r.range(-.045,.045),p[1]+.218,p[2]+r.range(-.045,.045))
    spray.push((k+r.next())/count,r.range(-1,1),r.range(-1,1),r.next())
    programme.push(phase+t*TAU,sweep,family)
   }
  }
 }
 line([626,.209,137.3],[650.8,.209,248.73],34,2.886,0,0)
 line([606.3,.208,169.332],[715.32,.208,130.351],38,1.228,1,.234)
 for(let i=0;i<2;i++){
  const x=607.835,z=146.826
  line([x-3.8+6.713*i,.206,z-3.42],[x-2.03+6.713*i,.206,z+4.35],6,1.143+i*2.691,0,1.572)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geometry.setAttribute('spray',new T.Float32BufferAttribute(spray,4))
 geometry.setAttribute('programme',new T.Float32BufferAttribute(programme,3))
 geometry.computeBoundingSphere();geometry.boundingSphere!.radius+=38
 const mat=sprayPaint(q.d)
 const sprayField=q.chunk.add(new T.Points(geometry,mat),L.glass,()=>geometry.dispose())
 sprayField.renderOrder=46
}
