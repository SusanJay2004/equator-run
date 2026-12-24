import * as T from 'three'
import {plates} from '../cards'
import {photo,printTile} from '../prints'
import {collection,walkY} from '../lotusPlan'
import type {Studio} from '../atelier'
import {L} from '../optics'

// One atlas and one draw. Only the wall opens the user's photographs,
// and only for the lifetime of this streamed section.
export function hang(q:Studio){
 const page=document.createElement('canvas')
 page.width=2048;page.height=1536
 const c=page.getContext('2d')!
 const paper=new T.CanvasTexture(page)
 paper.anisotropy=8
 const ink=new T.ShaderMaterial({
  uniforms:{paper:{value:paper}},
  vertexShader:`varying vec2 card;
   void main(){
    card=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`uniform sampler2D paper;
   varying vec2 card;
   void main(){
    vec3 c=texture2D(paper,card).rgb;
    gl_FragColor=vec4(.008+1.216*c*c,1.);
   }`
 })
 const vertices:number[]=[],uv:number[]=[],idx:number[]=[]
 for(const [i,p] of collection.entries()){
  const c=Math.cos(p.angle),s=Math.sin(p.angle)
  const u=(i%4)*.25,v=1-Math.floor(i/4)*.25
  for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
   vertices.push(p.x+s*a*2.06+c*.203,walkY+2.187+b*1.545,p.z-c*a*2.06+s*.203)
   uv.push(u+.125+.124343*a,v-.125+.12426*b)
  }
  const o=4*i
  idx.push(o,o+1,o+3,o+3,o+1,o+2)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 const mesh=new T.Mesh(geo,ink)
 mesh.renderOrder=4
 let disposed=false
 q.chunk.add(mesh,L.glass,()=>{disposed=true;ink.dispose();paper.dispose();geo.dispose()})
 const seen:string[]=[]
 const apply=async(j:number,src:string,old:boolean)=>{
  seen[j]=src
  const image=src?await photo(src):null
  if(disposed||seen[j]!==src)return
  c.save()
  c.translate((j%4)*512,Math.floor(j/4)*384)
  printTile(c,plates[j],image,old)
  c.restore()
  paper.needsUpdate=true
  q.d.invalidate()
 }
 let last=-Infinity
 q.tick.push(t=>{
  if(t>=last&&t<last+.33)return
  last=t
  const p=q.city.prints?.()
  for(let i=0;i<16;i++){
   const src=p?.photos[i]??''
   if(seen[i]!==src)void apply(i,src,!!((p?.archive??0)&1<<i))
  }
 })
}
