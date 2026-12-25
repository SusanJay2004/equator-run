import {inRing,type Tower,type Atlas} from './atlas'
import {shell} from './sight'

function inside(segment:Float32Array,p:Float32Array){
 // An endpoint alone is insufficient on the inside of an L or U block.
 // Require a starting point in the interior and no segment lying on or
 // crossing the boundary of either closed footprint.
 if(!inRing(segment[0],segment[1],p))return false
 for(let i=0,j=segment.length-2;i<segment.length;j=i,i+=2){
  const a=segment[j],b=segment[j+1],c=segment[i],d=segment[i+1]
  const l=Math.min(a,c),r=Math.max(a,c),f=Math.min(b,d),h=Math.max(b,d)
  for(let u=0,v=p.length-2;u<p.length;v=u,u+=2){
   const x=p[v],z=p[v+1],y=p[u],w=p[u+1]
   if(l>Math.max(x,y)||r<Math.min(x,y)||f>Math.max(z,w)||h<Math.min(z,w))continue
   const side1=(c-a)*(z-b)-(d-b)*(x-a),side2=(c-a)*(w-b)-(d-b)*(y-a)
   if(side1*side2>1e-7)continue
   const side3=(y-x)*(b-z)-(w-z)*(a-x),side4=(y-x)*(d-z)-(w-z)*(c-x)
   if(side3*side4<=1e-7)return false
  }
 }
 return true
}
export function arcadeCore(a:Atlas,t:Tower,bottom:number,y:number){
 if(t.arcade!==1||t.holes?.length||t.points.length>112||t.points.length<6)return
 // Separate polygons may share an OSM id, particularly in a multipolygon.
 // The passage table has an exact index into the original vector stream.
 if(t.ceilingIndex===undefined)return
 const above=a.towers[t.ceilingIndex]
 if(!above||above.id!==t.id||above.arcade!==2||above.base!==t.h||above.holes?.length)return
 if(above.h<9.4||above.points.length>112)return
 // A covered walkway might be open on three sides. Only submit a narrow
 // curtain that is *strictly* inside both the ground floor and the
 // overlapping upper floor. Preserve the upper and lower datum exactly.
 const p=t.points,n=p.length
 let x=0,z=0
 for(let i=0;i<n;i+=2){x+=p[i];z+=p[i+1]}
 x*=2/n;z*=2/n
 const inner=new Float32Array(n)
 for(const k of [.024,.11,.319,.53]){
  for(let i=0;i<n;i+=2){
   inner[i]=p[i]+(x-p[i])*k;inner[i+1]=p[i+1]+(z-p[i+1])*k
  }
  if(inside(inner,p)&&inside(inner,above.points))return {...shell(inner,bottom+.263,y+above.h-.236),arcade:true}
 }
 // Service courts may cut all the way to the centroid. Try a short
 // rectangle just inside the longest straight wall in those cases.
 let area=0,best=0,i0=0,i1=0
 for(let i=0,j=n-2;i<n;j=i,i+=2){
  area+=p[j]*p[i+1]-p[j+1]*p[i]
  const len=(p[i]-p[j])**2+(p[i+1]-p[j+1])**2
  if(len>best){best=len;i0=j;i1=i}
 }
 if(best<9.7**2)return
 const len=Math.sqrt(best)
 const x0=p[i0],z0=p[i0+1]
 const u=(p[i1]-x0)/len,v=(p[i1+1]-z0)/len
 const s=area<0?-1:1
 const box=new Float32Array(8)
 const put=(i:number,x:number,z:number)=>{
  box[i]=x0+x*u-z*v*s;box[i+1]=z0+x*v+z*u*s
 }
 for(const trim of [.091,.211,.326]){
  const low=len*trim,high=len-low
  put(0,low,.523);put(2,high,.523);put(4,high,1.827);put(6,low,1.827)
  if(inside(box,p)&&inside(box,above.points))return {...shell(box,bottom+.263,y+above.h-.236),arcade:true}
 }
}
