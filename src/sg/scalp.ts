import {type V,cross,scale,sub,add} from '../geometry'
import {dot} from './loft'

const pivot:V=[0,116,6]
export type Scalp=(direction:V,offset?:number)=>V

// Precompute the inverse matrix of the three vectors from the skull
// centre to a triangle. A guide ray d meets that triangle when the
// coefficients inv(A)*d are non-negative. The reciprocal of their sum
// is the distance in mm. Use the outer surface through folded ear rims.
export function scalp(points:V[],faces:number[][]):Scalp{
 const p=points.map(v=>sub(scale(v,1000),pivot))
 const cuts=Array.from({length:8},():number[]=>[])
 function record(a:V,b:V,c:V){
  if(Math.max(a[1],b[1],c[1])< -76)return
  const u=cross(b,c),v=cross(c,a),w=cross(a,b)
  const det=dot(a,u)
  if(Math.abs(det)<1e-7)return
  // Partition the cones by octant. Include shared edges on both sides.
  const lo=(Math.min(a[0],b[0],c[0])>0?1:0)|(Math.min(a[1],b[1],c[1])>0?2:0)|(Math.min(a[2],b[2],c[2])>0?4:0)
  const hi=(Math.max(a[0],b[0],c[0])<0?1:0)|(Math.max(a[1],b[1],c[1])<0?2:0)|(Math.max(a[2],b[2],c[2])<0?4:0)
  for(let i=0;i<8;i++)if((i&lo)===lo&&!(i&hi)){
   const cut=cuts[i]
   for(const q of [u,v,w])cut.push(q[0]/det,q[1]/det,q[2]/det)
  }
 }
 for(const [a,b,c,d] of faces){
  record(p[a],p[b],p[c])
  record(p[a],p[c],p[d])
 }
 const octants=cuts.map(c=>new Float64Array(c))
 return (dir,offset=0)=>{
  const [x,y,z]=dir
  const t=octants[(x>=0?1:0)|(y>=0?2:0)|(z>=0?4:0)]
  let far=0
  for(let i=0;i<t.length;i+=9){
   const u=t[i]*x+t[i+1]*y+t[i+2]*z
   if(u< -1e-8)continue
   const v=t[i+3]*x+t[i+4]*y+t[i+5]*z
   if(v< -1e-8)continue
   const w=t[i+6]*x+t[i+7]*y+t[i+8]*z
   if(w< -1e-8)continue
   far=Math.max(far,1/(u+v+w))
  }
  return add(pivot,scale(dir,far+offset))
 }
}
