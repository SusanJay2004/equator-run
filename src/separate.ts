import * as T from 'three'
import {unpack} from './geometry'
import {lerp,round} from './math'

// Clip each panel in body space. Preserve the original atlas UVs, smooth normals
// and material numbers so the moving slice keeps the paint and window reflections.
const saloon=[
 (x:number,y:number,z:number)=>-.676-x,
 (x:number,y:number,z:number)=>y-.294,
 (x:number,y:number,z:number)=>1.395-y,
 (x:number,y:number,z:number)=>z+.847,
 (x:number,y:number,z:number)=>.091-z,
 (x:number,y:number,z:number)=>z+.944-(y-1.01)*1.12-(x+.894)*.886
]
// Disjoint pieces built as units (glass, mirror, posts) must not be
// sliced by a bodywork cutting plane. Ranges refer to original vertices.
export type Mount=[from:number,end:number,moves:boolean]
export function separate(src:T.BufferGeometry,cuts=saloon,mounts:readonly Mount[]=[]){
 const {position:p,uv,normal,tint,surface}=src.attributes
 const indices=src.index!.array
 const mask=new Uint8Array(p.count)
 const shell:number[]=[],door:number[]=[]
 const attrs:number[]=[],norm:number[]=[],tags:number[]=[]
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  for(let n=0;n<cuts.length;n++)if(cuts[n](x,y,z)<0)mask[i]|=1<<n
  attrs.push(x,y,z,uv.getX(i),uv.getY(i))
  norm.push(normal.getX(i)*127,normal.getY(i)*127,normal.getZ(i)*127)
  tags.push(tint.getX(i)*255,tint.getY(i)*255,tint.getZ(i)*255,surface.getX(i))
 }
 for(const [from,end,moves] of mounts)mask.fill(moves?0:255,from,end)
 function split(i:number,j:number,t:number){
  const k=attrs.length/5
  for(let a=0;a<5;a++)attrs.push(lerp(attrs[5*i+a],attrs[5*j+a],t))
  for(let a=0;a<3;a++)norm.push(lerp(norm[3*i+a],norm[3*j+a],t))
  for(let a=0;a<4;a++)tags.push(lerp(tags[4*i+a],tags[4*j+a],t))
  return k
 }
 const fan=(poly:number[],out:number[])=>{
  for(let i=1;i<poly.length-1;i++)out.push(poly[0],poly[i],poly[i+1])
 }
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2]
  if(mask[a]&mask[b]&mask[c]){shell.push(a,b,c);continue}
  if(!(mask[a]|mask[b]|mask[c])){door.push(a,b,c);continue}
  let poly=[a,b,c]
  for(const cut of cuts){
   if(poly.length<3)break
   const kept:number[]=[],off:number[]=[]
   const side=(i:number)=>cut(attrs[5*i],attrs[5*i+1],attrs[5*i+2])
   let left=poly.at(-1)!,x=side(left)
   for(const right of poly){
    const y=side(right)
    if((x<0)!==(y<0)){
     const k=split(left,right,x/(x-y))
     kept.push(k);off.push(k)
    }
    ;(y<0?off:kept).push(right);left=right;x=y
   }
   fan(off,shell);poly=kept
  }
  fan(poly,door)
 }
 const fixed=unpack({coords:new Float32Array(attrs),dirs:new Int8Array(norm.map(round)),
  tags:new Uint8Array(tags.map(round)),indices:attrs.length/5>=65535?new Uint32Array(shell):new Uint16Array(shell)})
 const moving=new T.BufferGeometry()
 for(const [k,attr] of Object.entries(fixed.attributes))moving.setAttribute(k,attr)
 moving.setIndex(door)
 return {fixed,moving}
}
