import {ShapeUtils,Vector2} from 'three'
import type {Tower} from '../../src/sg/atlas'
import type {TilePacket} from '../../src/sg/tilePackets'
import {edges} from '../../src/sg/perimeter'
import {FieldMask,planeSize} from './districtPlan'

// Visual-only, with indexed vertices across roofs, canopies and survey
// grids. No proxies are ever passed to the traffic or floor queries.
export class TownMesh{
 private xyz:number[]=[]
 private dirs:number[]=[]
 private tags:number[]=[]
 private index:number[]=[]
 get triangles(){return this.index.length/3}
 point(x:number,y:number,z:number,c:number,k:number,u=0,v=0,nx=0,ny=1,nz=0){
  const i=this.xyz.length/5
  this.xyz.push(x,y,z,u,v)
  this.dirs.push(Math.round(nx*127),Math.round(ny*127),Math.round(nz*127))
  this.tags.push(c>>16&255,c>>8&255,c&255,k)
  return i
 }
 tri(a:number,b:number,c:number){this.index.push(a,b,c)}
 packet(key:string):TilePacket{
  const batch={coords:Float32Array.from(this.xyz),dirs:Int8Array.from(this.dirs),
   tags:Uint8Array.from(this.tags),indices:Uint32Array.from(this.index)}
  return {key,walls:[],bulbs:[],surfaces:[{batch,material:64+18,order:0,range:0,layer:0,custom:false}]}
 }
}

type Relief=(x:number,z:number)=>number
const stone=[0xbeb8a7,0xbeb9ad,0xb2b3ab,0xbfb5aa,0xa7b1b0,0xb3b3a8]
const panel=[0x768b93,0x57727e,0x6a808d,0x889a9e,0x92a1a0,0x7c9098]
const ceramic=[0xb06349,0xa75f48,0x9b5947,0xb87561,0x915549,0xa86d55]
const asphalt=[0x989584,0xaaa69d,0x8a9189,0x939a99,0x9c9b8c,0xa6a695]

// Remove short, collinear drafting subdivisions from street outlines.
// The deletion threshold grows only for large industrial footprints.
function contour(t:Tower,a:Float32Array,scale:number,tolerance:number){
 const arr:number[]=[]
 for(let i=0;i<a.length;i+=2){
  arr.push(t.x+(a[i]-t.x)*scale,t.z+(a[i+1]-t.z)*scale)
 }
 if(!t.holes&&a.length>10){
  for(let j=arr.length-2;j>=0&&arr.length>=10;j-=2){
   const n=arr.length,u=(j+n-2)%n,v=(j+2)%n
   const dx=arr[v]-arr[u],dz=arr[v+1]-arr[u+1]
   const x=arr[j]-arr[u],z=arr[j+1]-arr[u+1]
   const l=dx*dx+dz*dz,p=x*dx+z*dz
   if(l>.001&&p>=0&&p<=l&&(dz*x-dx*z)**2<l*tolerance*tolerance)arr.splice(j,2)
  }
 }
 return Float32Array.from(arr)
}

export function airBlock(m:TownMesh,t:Tower,elevation:Relief){
 const {x,z,seed,form,h,base}=t
 const world=elevation(x,z)
 const band=h<24?1:h<79?2:3
 const span=Math.max(t.right-t.left,t.bottom-t.top)
 const scale=1-Math.min(.033,.93/(span||1))
 const precision=span>40?.89:.46
 const block={...t,points:contour(t,t.points,scale,precision),
  holes:t.holes?.map(r=>contour(t,r,scale,0))??null}
 const salt=Math.abs(seed)
 const glass=band===3&&form!==2
 const cladding=(glass?panel:stone)[salt%6]
 const roof=(form===1?ceramic:asphalt)[(salt>>>4)%6]
 const top=world+h-Math.min(.92,.058*(h-base)),bottom=base?world+base:world-3.9
 if(top<=bottom)return
 edges(block,(a,b,dx,dz,len,inner,offset)=>{
  const u=offset%64,x1=a+dx*len,z1=b+dz*len
  const i=m.point(a,bottom,b,cladding,band,u,bottom-world,dz,0,-dx)
  m.point(x1,bottom,z1,cladding,band,u+len,bottom-world,dz,0,-dx)
  m.point(x1,top,z1,cladding,band,u+len,top-world,dz,0,-dx)
  m.point(a,top,b,cladding,band,u,top-world,dz,0,-dx)
  m.tri(i,i+1,i+2);m.tri(i,i+2,i+3)
 })
 const loop=(a:Float32Array)=>{
  const ring:Vector2[]=[]
  for(let j=0;j<a.length;j+=2)ring.push(new Vector2(a[j],a[j+1]))
  return ring
 }
 const shell=loop(block.points),courts=block.holes?.map(loop)||[]
 const shape=ShapeUtils.triangulateShape(shell,courts)
 const terrace=shell.concat(...courts).map(p=>m.point(p.x,top,p.y,roof,band+3,p.x-x,p.y-z))
 for(const [a,b,c] of shape)m.tri(terrace[a],terrace[b],terrace[c])
}

export type TreeTop={x:number;z:number;y:number;h:number}
function mix(x:number){
 let h=Math.imul(x^(x>>>16),0x7feb352d)
 h=Math.imul(h^(h>>>15),0x846ca68b)
 return ((h^(h>>>16))>>>0)/4294967296
}
// Group the surveyed trees by their nearest jittered seed. A rotation
// keeps the partition independent of the parcel and street axes.
export function groveKey(x:number,z:number){
 const a=(.84784*x+.53024*z)/30.7,b=(.84784*z-.53024*x)/30.7
 let nearest=Infinity,key=0
 for(let v=Math.floor(b)-1;v<=Math.floor(b)+1;v++)for(let u=Math.floor(a)-1;u<=Math.floor(a)+1;u++){
  const id=u+v*4096,du=u+.052+.896*mix(id+39471)-a,dv=v+.052+.896*mix(id-71342)-b
  const distance=du*du+dv*dv
  if(distance<nearest){key=id;nearest=distance}
 }
 return key
}
// Fit an irregular outline along the principal axis of the actual trees.
// The tallest crown can sit away from the centre. One street tree never
// becomes a thicket when the detailed parcel streams out.
export function groupTrees(m:TownMesh,g:TreeTop[],partition=true){
 if(g.length<3)return
 let x=0,y=0,z=0,h=0,peak=0
 for(const s of g){x+=s.x;y+=s.y;z+=s.z;h+=s.h;peak=Math.max(s.y+s.h,peak)}
 const n=g.length
 x/=n;y/=n;z/=n;h/=n
 let xx=0,xz=0,zz=0
 for(const s of g){xx+=(s.x-x)**2;xz+=(s.x-x)*(s.z-z);zz+=(s.z-z)**2}
 const a=.5*Math.atan2(2*xz,xx-zz)
 const d=Math.hypot(xx-zz,2*xz)
 // A broad stand gets two lobes. Use its measured distribution, not
 // a regular grid of peaks. Partition once to bound both storage and draw.
 if(partition&&n>=9&&(xx+zz+d)*.5/n>26){
  const u=Math.cos(a),v=Math.sin(a)
  const ordered=g.slice().sort((r,t)=>(r.x-t.x)*u+(r.z-t.z)*v)
  const mid=n>>1
  groupTrees(m,ordered.slice(0,mid),false)
  groupTrees(m,ordered.slice(mid),false)
  return
 }
 const rx=Math.min(24,h*.503+1.33*Math.sqrt((xx+zz+d)*.5/n))
 const rz=Math.min(23,h*.503+1.33*Math.sqrt(Math.max(0,(xx+zz-d)*.5/n)))
 const seed=Math.imul(Math.floor(x*9.4),23)+Math.floor(z*11.6)*127
 const rng=(j:number)=>mix(seed+j*1771)
 const c=Math.cos(a),s=Math.sin(a)
 const tone=[0x3a562c,0x304734,0x485931,0x3e5a26,0x354d32,0x546337,0x455b2e,0x365031][Math.floor(rng(97)*8)]
 const high=g.reduce((a,b)=>a.y+a.h>b.y+b.h?a:b)
 const u0=rx*.47*(rng(23)-.5)
 const x0=x+.291*(high.x-x)+u0*c
 const z0=z+.291*(high.z-z)+u0*s
 const top=y+h*(.371+.243*rng(12))+(peak-y)*.426
 const i=m.point(x0,top,z0,tone,7,0,1)
 const sides=n<8?6:n<12?7:8
 const start=rng(116)*Math.PI*2
 for(let j=0;j<sides;j++){
  const r=(j+.383*(rng(j)-.5))*2*Math.PI/sides+start
  const u=Math.cos(r),v=Math.sin(r)
  const margin=.934+.279*rng(j+40)
  const dx=(u*c*rx-v*s*rz)*margin,dz=(u*s*rx+v*c*rz)*margin
  const crown=.187+.453*rng(73+j)
  m.point(x+dx,y+h*crown,z+dz,tone,7,crown,0,
    (u*c-v*s)*.538,.843,(u*s+v*c)*.538)
  m.tri(i,i+1+j,i+1+(j+1)%sides)
 }
}

// A coarse ground grid can cover a large distance independently of the
// buildings. Keep every square containing land, including small islands.
// The texture performs the final shoreline cutout per pixel in the shader.
export function addRelief(m:TownMesh,p:FieldMask,h:Relief,x:number,z:number,size=planeSize,step=48){
 const n=size/step,band=n+1
 const used=new Int32Array(band*band).fill(-1)
 function index(a:number,b:number){
  const at=a+b*band
  if(used[at]===-1){
   const dx=x+a*step,dz=z+b*step
   used[at]=m.point(dx,Math.max(-.74,h(dx,dz)-1.75),dz,0xffffff,0)
  }
  return used[at]
 }
 function exposed(u:number,v:number){
  const i=Math.floor((u-p.west)/p.metres),j=Math.floor((v-p.north)/p.metres)
  const w=p.width,a=Math.min(w,i+Math.ceil(step/p.metres)+1),b=Math.min(p.height,j+Math.ceil(step/p.metres)+1)
  for(let y=Math.max(0,j-1);y<b;y++){
   for(let k=Math.max(0,i-1);k<a;k++)if(p.data[(y*w+k)*4+3])return true
  }
  return false
 }
 for(let b=0;b<n;b++)for(let a=0;a<n;a++){
  if(!exposed(x+a*step,z+b*step))continue
  const l=index(a,b),r=index(a+1,b),s=index(a,b+1),t=index(a+1,b+1)
  m.tri(l,s,r);m.tri(r,s,t)
 }
}
