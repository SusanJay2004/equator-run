import * as T from 'three'
import {Batch} from '../geometry'
import {Shipyard} from '../shipyard'
import {plateVessel} from '../vessel'
import {reception} from '../reception'
import {dist2} from '../math'
import {Monuments,Studio} from './atelier'
import {coconut} from './trees'
import {L} from './optics'
import {cruiseAngle,landward,onShip,pier,toPier} from './port'
import type {Walker} from './parade'
import {detailTexture} from './media'
import sleeves from '../../assets/tideline.webp'


const vertex=`
 varying vec3 point,face;
 varying vec2 st;
 void main(){
  point=position;face=normal;st=uv;
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(position-cameraPosition),1.);
 }
`
function windows(q:Studio,y:Shipyard){
 const glass=new T.ShaderMaterial({
  uniforms:q.d.u,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,vertexShader:vertex,
  fragmentShader:`
   varying vec3 face,point;
   uniform vec3 keyDir,zenith,aerial,sunlight;
   void main(){
    vec3 v=normalize(cameraPosition-point),n=normalize(face);
    vec3 r=reflect(-v,n);
    float edge=pow(1.-abs(dot(n,v)),3.1);
    vec3 vault=mix(aerial,zenith,smoothstep(.0,.87,r.y))+.479*sunlight*pow(max(.0,dot(keyDir,r)),163.);
    vec3 env=mix(vec3(.008,.041,.055),vault,smoothstep(-.46,.04,r.y));
    env+=vec3(.149,.101,.049)*pow(.5+.5*cos(14.*r.y+5.3*r.x),16.);
    gl_FragColor=vec4(env,.148+.489*edge);
   }`
 })
 glass.userData.ship=true
 q.chunk.static(y.glass,glass,L.glass,4)
 q.chunk.cleanup(()=>glass.dispose())
 const frame=(b:Batch,t:T.Texture)=>{
  const label=new T.ShaderMaterial({
   uniforms:{...q.d.u,plate:{value:t}},side:T.DoubleSide,vertexShader:vertex,
   fragmentShader:`
    varying vec3 point;
    varying vec2 st;
    uniform vec4 weather;
    uniform vec3 aerial;
    uniform sampler2D plate;
    void main(){
     vec3 ink=texture2D(plate,st).rgb;
     float d=length(point-cameraPosition);
     vec3 rgb=pow(max(ink,vec3(.0)),vec3(2.14))*(.94+.377*(1.-weather.x));
     gl_FragColor=vec4(mix(aerial,rgb,exp(-.0013*max(.0,d-27.))),1.);
    }`
  })
  q.chunk.static(b,label,L.glass,3)
  q.chunk.cleanup(()=>{label.dispose();t.dispose()})
 }
 frame(y.type,detailTexture(y.sheet(),false))
 const records=new T.TextureLoader().load(sleeves)
 records.anisotropy=8
 frame(y.cover,records)
}
function build(q:Studio){
 const y=new Shipyard({
  glow(p,r,c,a){
   if(typeof c!=='number')return
   const {x,z}=toPier(p.x,p.z)
   q.light(x,7.731,z,r,c,a*.713)
  },shade(){}
 })
 const {x,z}=toPier(0,0)
 y.place(x,0,z,cruiseAngle,()=>plateVessel(y,(b,u,v,h,r,f=0)=>{
  coconut(q.leaves,q.b,b.pos([u,f,v]),h,r,true)
 }))
 const f=q.f.make(q.f.standard.fragmentShader,{TIDELINE:1})
 q.chunk.cleanup(()=>f.dispose())
 const add=(b:Batch,span:number)=>{
  const mesh=q.chunk.static(b,f)
  if(mesh)q.tick.push((_,eye)=>{mesh.visible=dist2(eye,pier)<=span*span})
 }
 add(y.keel,1960);add(y.trim,976);add(y.room,496);add(y.fine,286)
 windows(q,y)
 const guests:Walker[]=[]
 q.city.hosts.add(guests)
 q.chunk.cleanup(()=>q.city.hosts.delete(guests))
 q.tick.push((t,eye)=>{
  guests.length=0
  if(dist2(eye,pier)>303**2)return
  const action=q.city.gala
  reception(onShip(eye),t,p=>{
   const a=landward(p)
   guests.push({...a,seed:p.seed,look:0,phase:p.step,speed:p.speed,role:p.crew?'clerk':undefined,
    seat:p.sit,swim:p.swim,routine:p.dance,phone:p.activity==='text'||p.activity==='call'})
  },action?.reactive ? .72 : 0,action?.phase==='groove')
 })
}
export const vessel=(m:Monuments)=>m.site(pier.x,pier.z,1796,build)
