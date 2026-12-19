import {Batch,V,sub,cross,unit} from './geometry'
import {TAU,cos,sin} from './math'

// Values 0x000100 through 0x000109 are indices in a character's palette.
// Other RGB values are literal highlights, jewellery or stitching.
export const shell=0x100,lining=0x101,piping=0x102,belt=0x103,trouser=0x104,shoe=0x105,hair=0x106,skin=0x107,lip=0x108,print=0x109
export const pearl=0xffeed2,gold=0xffc87e,black=0x16151e,white=0xfff7e4
export const sides=[-1,1]
export const material={textile:0,face:1,hair:2,rubber:3,metal:4,eye:5,glow:6,shade:7,thread:8,glass:9,cheek:10,brow:11,welt:12,iris:13}
export type Row=[number,number,number,number?,number?,number?]
function profile(row:Row,a:number):V{
 const [y,x,z,f=0,s=0,p=1]=row,c=cos(a),t=sin(a)
 return [s+x*(p===1?t:Math.sign(t)*Math.pow(Math.abs(t),p)),y,f-z*(p===1?c:Math.sign(c)*Math.pow(Math.abs(c),p))]
}
// Shared ring tangents keep the silks and faces continuous at seams.
export function tailor(b:Batch,rows:Row[],ink:number,surf:number,n:number,cap=false){
 const pts=rows.map(r=>Array.from({length:n},(_,i)=>profile(r,TAU*(i/n-.5))))
 const normals=pts.map((ring,j)=>ring.map((v,i)=>{
  const left=ring[(i+n-1)%n],right=ring[(i+1)%n],up=pts[j+1]?.[i]||v,down=pts[j-1]?.[i]||v
  return unit(cross(sub(up,down),sub(right,left)))
 }))
 for(let j=1;j<pts.length;j++){
  const a=pts[j-1],q=pts[j],u=normals[j-1],v=normals[j]
  for(let i=0;i<n;i++){
   const k=(i+1)%n
   b.quad(a[i],q[i],q[k],a[k],ink,surf,[rows[j-1][0],i/n,rows[j][0],(i+1)/n],[u[i],v[i],v[k],u[k]])
   if(!cap||!i||k===0)continue
   if(j===1)b.tri(a[0],a[i],a[k],ink,surf,[0,-1,0])
   if(j===pts.length-1)b.tri(q[0],q[k],q[i],ink,surf,[0,1,0])
  }
 }
}
export type Variant={level:number;femme:boolean;top:number;style:number;player:boolean;fight:boolean;design:number}
export function rope(b:Batch,points:V[],w:number,c:number,s:number,n=6,tip=1){
 for(let j=1;j<points.length;j++)b.tube(points[j-1],points[j],w,c,s,n,j===points.length-1?w*tip:w,false)
}
export function petal(b:Batch,x:number,y:number,z:number,spread:number,a:number,ink:number){
 const dx=spread*cos(a),dy=spread*sin(a)
 b.quad([x,y,z],[x+dx*.38-dy*.25,y+dy*.38+dx*.25,z-.001],[x+dx,y+dy,z],[x+dx*.38+dy*.25,y+dy*.38-dx*.25,z-.001],ink,material.thread,undefined,[0,0,-1])
}
