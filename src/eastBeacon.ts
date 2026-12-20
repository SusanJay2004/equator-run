import * as T from 'three'
import {Batch,S,V} from './geometry'
import {DETAIL,FINE,FX,SMALL} from './render'
import {at,cos,sin,smooth,TAU} from './math'
import type {Scenery} from './roads'
import {lantern} from './terraces'
import {wordmarkUV} from './wayfinding'
import {pennant} from './shorefront'

const ivory=0xfdf2db,brick=0xd13829,steel=0x203b41,marigold=0xffaf28,brass=0xb8803c,ink=0x1c2426,warm=0xffe3a4
const pi=Math.PI
function house(sc:Scenery){
 const {x,z,y}=lantern
 const b=new Batch(),m=new Batch(),d=new Batch()
 b.place(x,0,z,0,()=>m.place(x,0,z,0,()=>d.place(x,0,z,0,()=>{
  b.cyl(0,1.169,0,7.412,2.316,0x686965,S.granite,36,6.861)
  b.cyl(0,3.561,0,6.939,2.726,ivory,S.wall,36,6.498)
  b.cyl(0,4.947,0,6.671,.476,brick,S.enamel,36,6.599)
  for(let i=0;i<7;i++){
   const r=6.47-.319*i,h=5.146+4.807*i
   b.cyl(0,h+2.411,0,r,4.827,i%2?brick:ivory,S.wall,44,r-.321,false)
   m.cyl(0,h+.017,0,r+.042,.082,i%2?0xac2c21:0xf9e6c9,S.matte,44,r+.042,false)
   for(let j=0;j<5;j++){
    const a=TAU*j/5+i*.334
    m.place(0,h,0,a,()=>{
     m.box(0,2.56,-r+.176,.929,1.924,.292,0xe7c7a6)
     m.box(0,2.574,-r+.031,.717,1.656,.104,steel)
     m.panel(0,2.593,-r-.026,.588,1.437,0,(i+j)%3?0x304653:0xffc876,(i+j)%3?S.window:S.strip)
     m.box(0,1.62,-r+.11,1.081,.149,.562,ivory)
     m.box(0,3.453,-r+.212,1.083,.176,.614,i%2?ivory:brick)
     m.box(0,2.487,-r-.036,.053,1.683,.046,steel)
     m.box(0,2.632,-r-.052,.729,.061,.087,steel)
    })
   }
  }
  b.cyl(0,39.826,0,4.239,2.013,brick,S.enamel,40,5.62)
  b.cyl(0,40.993,0,4.615,1.294,steel,S.flute,40,9.2)
  b.cyl(0,41.644,0,9.551,.531,ivory,S.wall,48,9.83)
  b.cyl(0,41.946,0,9.856,.337,brick,S.enamel,48)
  b.cyl(0,y-.058,0,9.775,.143,0xd2b494,S.teak,48)
  b.ring([0,41.622,0],9.826,.117,marigold,S.strip,48)
  for(const h of [.371,.717,1.133])m.ring([0,y+h,0],9.604,h===1.133?.083:.043,h===1.133?brass:steel,S.enamel,64)
  for(let j=0;j<32;j++){
   const a=TAU*j/32
   const p=9.604*cos(a),q=9.604*sin(a)
   m.cyl(p,y+.554,q,.049,1.193,steel,S.railSteel,7)
   if(j%4===2)m.oval(p,y+1.213,q,.102,.141,.102,warm,S.strip,7,5)
   if(!(j%2))m.beam([4.612*cos(a),38.521,4.612*sin(a)],[p*.976,41.579,q*.976],.291,steel)
  }
  b.cyl(0,y+2.039,0,4.014,4.079,ivory,S.wall,40,3.996)
  b.cyl(0,y+.657,0,4.056,1.273,brick,S.brick,40)
  b.cyl(0,y+3.797,0,4.276,.664,steel,S.enamel,36)
  b.cyl(0,y+4.279,0,4.493,.388,ivory,S.enamel,36,4.318)
  for(let j=0;j<12;j++){
   const a=TAU*j/12
   b.place(0,y,0,a,()=>{
    b.box(0,6.631,-3.441,.188,4.491,.181,steel)
    b.box(0,4.547,-3.42,.345,.394,.337,brass)
   })
   if(j!==9&&!(j%2))m.place(0,y,0,a,()=>{
    m.box(0,2.211,-4,.986,1.601,.106,ink)
    m.box(0,2.211,-4.064,.829,1.437,.046,0x376269,S.glass)
    m.box(0,1.413,-4.106,1.161,.187,.342,ivory)
   })
  }
  for(const k of [4.833,6.871,8.51])m.ring([0,k+y,0],3.433,.138,steel,S.railSteel,24)
  b.cyl(0,y+8.869,0,4.611,.441,steel,S.enamel,32)
  b.cyl(0,y+9.162,0,4.655,.231,ivory,S.strip,32)
  b.cyl(0,y+10.338,0,4.534,2.159,brick,S.enamel,32,1.777)
  b.cyl(0,y+11.842,0,1.766,1.031,brick,S.enamel,28,.362)
  b.cyl(0,y+12.809,0,.164,1.461,brass,S.gilt,9)
  b.oval(0,y+13.641,0,.261,.312,.261,0xff5544,S.neon,9,6)
  for(const k of [0,y]){
   const h=k===0?6.747:4.013
   m.place(0,k,0,-pi*.5,()=>{
    m.box(0,1.824,-h,3.635,3.62,.787,steel,S.flute)
    m.box(0,1.474,-h-.417,2.359,2.897,.123,ink)
    for(const s of [-1,1]){
     m.box(.552*s,1.508,-h-.514,1.067,2.838,.066,0xb89d70,S.railSteel)
     d.box(.973*s,1.421,-h-.564,.112,.428,.069,brass,S.gilt)
    }
    m.panel(0,3.297,-h-.438,3.276,.694,0,0xffffff,S.lit,wordmarkUV(115))
    m.box(0,3.694,-h-.432,3.838,.145,1.322,brick)
    m.box(0,3.577,-h-.94,2.863,.083,.115,warm,S.lamp)
    d.box(1.453,1.447,-h-.49,.147,.443,.054,marigold,S.strip)
   })
  }
  d.cyl(5.932,y+1.812,-5.644,.065,3.713,steel,S.enamel,8)
  d.place(5.932,y+3.218,-5.644,.188,()=>pennant(d,2.116,1.161,brick,ivory))
 })))
 sc.shade(lantern,27,27,.766)
 sc.glow(at(x-7,z),17,warm,.754)
 sc.attach(b,0,2291,x,z)
 sc.attach(m,SMALL,912,x,z)
 sc.attach(d,DETAIL,424,x,z)
}
function beaconRotor(){
 const b=new Batch()
 b.cyl(0,-1.479,0,.804,1.377,brass,S.gilt,14)
 b.cyl(0,1.387,0,.276,1.812,ink,S.railSteel,12)
 for(let i=0;i<13;i++){
  const t=(i-6)/6
  b.cyl(0,t*1.19,0,1.081-.521*t*t,.173,warm,S.lamp,24,1.153-.515*t*t)
 }
 for(const s of [-1,1]){
  b.tube([0,0,0],[2.707*s,0,0],.817,brass,S.enamel,26,1.371)
  b.oval(2.78*s,0,0,.371,1.249,1.25,warm,S.lamp,24,14)
  for(let i=0;i<7;i++){
   const n=(i+.5)/7
   b.tube([(3.187-.281*n*n)*s,0,0],[(3.222-.282*n*n)*s,0,0],1.213*n,0xffeeda,S.strip,24,1.232*n,false)
  }
 }
 return b
}
function lampCones(){
 const geometry=new T.CylinderGeometry(36,.921,612,47,1,true)
 geometry.translate(0,307.73,0)
 geometry.rotateZ(-pi*.5)
 const material=new T.ShaderMaterial({
  uniforms:{gain:{value:0}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.BackSide,
  vertexShader:`
  varying float u;
  varying float shade;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   u=max(.0,position.x-1.73)/612.;
   vec3 ray=normalize(cameraPosition-p.xyz);
   shade=pow(abs(dot(ray,mat3(modelMatrix)*normal)),.53);
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,
  fragmentShader:`
  varying float u;
  varying float shade;
  uniform float gain;
  void main(){
   float intensity=(1.-smoothstep(0.,1.,u))*1.19/(1.+u*7.1);
   gl_FragColor=vec4(1.,.845,.552,gain*shade*intensity);
  }`
 })
 const m=new T.Mesh(geometry,material);m.layers.set(FX)
 m.rotation.z=-.069
 const n=m.clone();n.rotation.y=pi;n.rotation.z=.069
 return {m,n,material}
}
export class EastBeacon{
 private source=new T.Group()
 private cones=lampCones()
 constructor(sc:Scenery){
  house(sc)
  const lamp=new T.Mesh(beaconRotor().geometry(true),sc.display.mat)
  this.source.add(lamp,this.cones.m,this.cones.n)
  this.source.position.set(lantern.x,lantern.y+6.621,lantern.z)
  sc.display.scene.add(this.source)
 }
 draw(t:number,hour:number,rain:number){
  this.source.rotation.y=t*.539
  const gain=.512*(1-smooth(5.679,7.362,hour)+smooth(17.971,19.443,hour))+.141*rain
  this.cones.m.visible=this.cones.n.visible=gain>.025
  this.cones.material.uniforms.gain.value=gain
 }
}
