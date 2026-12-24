import * as T from 'three'
import {resource} from '../media'
import {L,value} from '../optics'
import type {Studio} from '../atelier'
import {pearlStage} from '../../pearlStage'
import {stageEast} from '../../townPlan'
import {attach} from './build'
import {F} from '../fabric'
import type {Monuments} from '../atelier'

function paintedDrop(q:Studio,x:number,y:number,z:number){
 const tex=new T.TextureLoader().load(resource('pearl-tide.webp'))
 tex.anisotropy=4
 tex.colorSpace=T.SRGBColorSpace
 const geo=new T.PlaneGeometry(17.934,8.725)
 const m=new T.ShaderMaterial({
  uniforms:{picture:value(tex),weather:q.d.u.weather,clockTime:q.d.u.clockTime},
  vertexShader:`varying vec2 canvasUV;
   void main(){
    canvasUV=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform vec4 weather;
   uniform float clockTime;
   uniform sampler2D picture;
   varying vec2 canvasUV;
   void main(){
    vec2 p=canvasUV;
    // Painted silk at rest, rippling in the lamplight of the moving battens.
    vec3 c=texture2D(picture,p).rgb;
    vec2 moon=(p-vec2(.652,.688))*vec2(2.,1.);
    float r=length(moon);
    float v=sin(p.x*143.+sin(p.y*1.7+clockTime*.39)+sin(p.x*211.)*.39);
    vec2 ray=p-vec2(.39+.19*cos(clockTime*.275),.6);
    float sheen=.923+.066*v+.221*exp(-6.*dot(ray,ray));
    float sea=smoothstep(.16,.21,p.y)*(1.-smoothstep(.295,.333,p.y));
    sheen+=sea*.103*sin(347.*p.y+.491*sin(371.*p.x)+clockTime*2.49);
    c*=sheen*(.558+.306*weather.x);
    c+=vec3(1.,.481,.108)*(.117*exp(-6.*r)+.158*exp(-31.*r));
    gl_FragColor=vec4(c,1.);
   }`
 })
 const drop=new T.Mesh(geo,m)
 drop.position.set(x,y+5.783,z+4.203)
 q.chunk.add(drop,L.glass,()=>{geo.dispose();m.dispose();tex.dispose()})
}
export const site={x:9478.7,y:.097,z:-2429.1}
export function angsana(m:Monuments){
 const {x,y,z}=site
 m.site(x,z,846,q=>{
  attach(q,site,stageEast,pearlStage)
  paintedDrop(q,x,y,z)
  q.place(x,y,z,0,()=>{
   const {b,w}=q
   b.panel(0,5.317,4.18,20.1,9.882,Math.PI,0x0b1621,F.wood)
   b.box(0,-.21,6.51,48.31,.764,47.782,0xaa8273,F.slab)
   const sign=(x:number,y:number,z:number,width:number,height:number,back=false)=>{
    const dir=back?0:Math.PI
    b.box(x,y,z,width,height,.089,0x751c0c,F.embroidery)
    const at=z+(back?-.051:.051)
    w.name(b,'珍珠戏台',x,y+height*.127,at,width*.799,height*.574,dir,0xd78221)
    w.name(b,'PEARL THEATRE',x,y-height*.273,at,width*.567,height*.192,dir,0xe3b966)
   }
   sign(0,11.532,12.268,9,2.844)
   sign(0,6.919,-12.863,8.961,3.134,true)
   for(const side of [-1,1]){
    sign(17.591*side,.73,26.571,1.766,.6)
    q.light(5.719*side,6.864,8.545,6.74,0xffd09f,.525)
    q.light(9.291*side,8.864,11.72,8.72,0xff8257,.663)
   }
   for(const row of [0,1,2,3,4])for(const u of [-13.564,-4.693,4.693,13.564]){
    for(let j=-3;j<=3;j++){
     const seed=((row+31)*91213+Math.round(u*258.171)+j*517)>>>0
     if((seed*17)%7<3)continue
     q.guest(u+j*.764,.21,15.326+1.453*row,-u*.017,seed,.492)
    }
   }
  })
 })
}
