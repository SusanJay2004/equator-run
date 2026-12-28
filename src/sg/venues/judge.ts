import * as T from 'three'
import {canvas} from '../mapInk'
import {L,value} from '../optics'
import type {Studio} from '../atelier'
import {F} from '../fabric'
import type {courts} from './grounds'

export interface Score{
 id:string
 game:{score:number[];velocity:number;replay:boolean;server:number}
}
export function judge(q:Studio,site:typeof courts[number]){
 const pen=canvas(768,256),tex=new T.CanvasTexture(pen.canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.anisotropy=4
 const face=new T.PlaneGeometry(2.46,.82)
 const slab=new T.ShaderMaterial({
  uniforms:{plate:value(tex),weather:q.d.u.weather},
  vertexShader:`varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`varying vec2 st;
   uniform vec4 weather;
   uniform sampler2D plate;
   void main(){
    vec3 c=texture2D(plate,st).rgb;
    float edge=1.-smoothstep(.004,.099,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
    c+=vec3(.012,.098,.134)*edge;
    float glow=.58+.292*weather.x;
    gl_FragColor=vec4(c*glow,1.);
   }`
 })
 slab.userData.court=site.id
 for(const side of [-1,1]){
  // Holographic score repeater on either side of the court. A four-
  // sided arrangement keeps one face visible on reverse and low shots.
  const x=4.606*side
  const {b}=q
  const black=0x202532
  b.box(x,.334,0,.727,.279,2.232,black,F.paint)
  b.box(x,.557,0,.446,.135,1.78,0x3d5762,F.steel)
  b.box(x,.731,0,.538,.04,1.868,0x83cfff,F.strip)
  b.box(x,1.249,0,.106,.915,2.551,black,F.paint)
  for(const h of [.786,1.696])b.box(x,h,0,.132,.037,2.61,0x35f8eb,F.strip)
  for(const z of [-1.289,1.289])b.box(x,1.251,z,.098,.954,.051,0xf3bd79,F.silver)
  for(const a of [-1,1])for(const pos of [0,1]){
   const board=new T.Mesh(face,slab)
   const size=pos?.621:1
   board.position.set(...b.pos([x+(pos?0:a*.057),pos?1.123:1.249,pos?a*1.328:0]))
   board.rotation.y=(pos?a===1?0:Math.PI:a*Math.PI*.5)-site.angle
   board.scale.setScalar(size)
   q.chunk.add(board,L.glass)
   if(pos)b.box(x,1.123,a*1.283,1.608,.578,.081,black,F.paint)
  }
 }
 let last=''
 const render=()=>{
  const s=q.city.badminton,v=s?.id===site.id?s.game:undefined
  const update=v?[...v.score,v.velocity,v.replay,v.server].join(':'):'lobby'
  if(last===update)return
  last=update
  const indigo='#0b1423',ivory='#edf4e1',yellow='#ff9239',cyan='#49ffe6'
  pen.fillStyle=indigo;pen.fillRect(0,0,768,256)
  const type=(s:string,x:number,y:number,size:number,c=ivory)=>{
   pen.fillStyle=c;pen.textAlign='center';pen.textBaseline='middle'
   pen.font='900 '+size+'px Arial, sans-serif'
   pen.fillText(s,x,y)
  }
  if(v){
   for(const j of [0,1]){
    const far=j===1,k=far?yellow:cyan,cx=far?629:139
    type((v.server===j?'• ':'')+(far?'AWAY':'HOME'),cx,49,34,k)
    type(String(v.score[j]),cx,157,163,k)
   }
   type(v.replay?'REPLAY':site.mark,384,50,38)
   type(v.velocity?String(v.velocity):'–',384,137,103)
   type('KM / H',384,207,26,cyan)
  }else{
   type('S G    /    B A D M I N T O N',384,48,31,cyan)
   type(site.name,384,134,74)
   type(site.mark+'    •    2070',384,212,30,yellow)
  }
  tex.needsUpdate=true
 }
 render();q.tick.push(render)
 q.chunk.cleanup(()=>{slab.dispose();face.dispose();tex.dispose()})
}
