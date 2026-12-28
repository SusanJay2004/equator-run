import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {ShapeGeometry,ShapePath,ShapeUtils} from 'three'
import type {Batch,V} from '../../src/geometry'

type Pen=[string,...number[]]
type TypeData=[number,Pen[]]
const native:Record<string,TypeData>=JSON.parse(readFileSync(join(process.env.EQUATOR_WORK!,'Glyphs.json'),'utf8'))
const cache=new Map<string,{advance:number,triangles:[number,number][]}>()
function letters(c:string){
 const last=cache.get(c)
 if(last)return last
 const data=native[c]
 if(!data)throw Error('Missing letter '+c)
 const [advance,edges]=data
 const path=new ShapePath()
 for(const [op,x,y,a,b,u,v] of edges){
  if(op==='M')path.moveTo(x,y)
  if(op==='L')path.lineTo(x,y)
  if(op==='Q')path.quadraticCurveTo(x,y,a,b)
  if(op==='C')path.bezierCurveTo(x,y,a,b,u,v)
  if(op==='Z')path.currentPath?.closePath()
 }
 const triangles:[number,number][]=[]
 if(path.subPaths.length){
  const outline=path.subPaths.map(p=>ShapeUtils.area(p.getPoints())).sort((a,b)=>Math.abs(b)-Math.abs(a))[0]
  const geometry=new ShapeGeometry(path.toShapes(outline>0),5)
  const g=geometry.attributes.position
  for(const index of geometry.index!.array)triangles.push([g.getX(index),g.getY(index)])
  geometry.dispose()
 }
 const result={advance,triangles}
 cache.set(c,result);return result
}
export function inlay(b:Batch,text:string,x:number,y:number,z:number,height:number,ink:number,k=0,vertical=false,tracking=74,stretch=1){
 const run=Array.from(text,letters)
 let cursor=-.5*(run.reduce((w,q)=>w+q.advance+tracking,0)-tracking)
 for(const {advance,triangles} of run){
  const point=(n:number):V=>{
   const [px,py]=triangles[n],u=(cursor+px)*.001*height*stretch,v=(py-373)*.001*height
   return vertical?[x-u,y+v,z]:[x+u,y,z-v]
  }
  for(let i=0;i<triangles.length;i+=3)b.tri(point(i),point(i+1),point(i+2),ink,k,vertical?[0,0,-1]:[0,1,0])
  cursor+=advance+tracking
 }
}
