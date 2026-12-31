import * as T from 'three'
import {cos,sin,TAU,hypot,lerp,abs} from './math'

export type V=[number,number,number]
export type SurfacePoint={p:V,n:V,c:V,u:number,v:number}
export type UV=[number,number,number,number]
export type Ink=number|string
export const S={
 matte:0,office:1,condo:2,glass:3,hdb:4,
 road:5,sea:6,concrete:7,grass:8,paint:9,chrome:10,window:11,rubber:12,
 neon:13,lamp:14,rear:15,front:16,blue:17,red:18,
 poster:19,sign:20,screen:21,mark:22,foliage:23,wall:24,
 signalA:25,signalB:26,brake:27,guide:28,shade:29,plate:30,
 skin:31,cloth:32,strip:33,eye:34,tram:35,chevron:36,led:37,grate:38,frond:39,
 shop:40,canopy:41,tiles:42,shutter:43,brick:44,tileRoof:45,mural:46,food:47,cargo:48,print:49,
 curb:50,utility:51,sandstone:52,screenWrap:53,signLight:54,tactile:55,way:56,lit:57,busGlass:58,
 pool:59,teak:60,vine:61,crown:62,festival:63,silk:64,porcelain:65,
 quay:66,celadon:67,ivory:68,terrazzo:69,enamel:70,railSteel:71,
 tread:72,machined:73,workfloor:74,service:75,walk:76,casement:77,
 dome:78,batik:79,souk:80,fresco:81,streetSign:82,cobbles:83,pierced:84,
 marine:85,porthole:86,onyx:87,floorLight:88,gilt:89,flute:90,granite:91,
 mosaic:92,sand:93,beach:94,shallows:95,forest:96,flag:97,buoy:98,swell:99,
 majolica:100,parlour:101,blinds:102,grille:103,fanlight:104,stucco:105,ricepaper:106,theatre:107,membrane:108,prism:109,
 sleeve:110,musicWall:111,danceFloor:112,volt:113,arcadeTile:114,bronze:115,pebble:116,soffit:117
} as const
export const add=(a:V,b:V):V=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a:V,b:V):V=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const scale=(a:V,t:number):V=>[a[0]*t,a[1]*t,a[2]*t]
export const between=(a:V,b:V,t:number):V=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]
export const cross=(a:V,b:V):V=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=(a:V):V=>scale(a,1/(hypot(a[0],a[1],a[2])||1))
export function color(n:Ink):V{
 const v=typeof n==='string'?parseInt(n.replace('#',''),16):n
 return [(v>>16&255)/255,(v>>8&255)/255,(v&255)/255]
}
export function tone(n:Ink,t:number):number{
 const [r,g,b]=color(n)
 return (Math.min(255,r*255*t)<<16)+(Math.min(255,g*255*t)<<8)+Math.min(255,b*255*t)|0
}
const up:V=[0,1,0],identity:V=[0,0,0]
const uv0:UV=[0,0,1,1]
const white=0xffffff

// Workers transfer these binary buffers directly. There is no JSON encoding or
// second vertex copy, and the same layout feeds local and worker-built streets.
export type BatchData={
 coords:Float32Array;dirs:Int8Array;tags:Uint8Array
 indices:Uint16Array|Uint32Array
 bounds?:[V,V,number]
 seats?:Uint8Array
}
// Three's static bounds use the midpoint of the box, then the greatest
// vertex distance from that point. Compute in the worker on the exact same
// 32-bit values that will reach the GPU.
export function sectorBounds(a:Float32Array):[V,V,number]{
 let l=Infinity,b=l,f=l,r=-l,t=r,k=r
 for(let i=0;i<a.length;i+=5){
  const x=a[i],y=a[i+1],z=a[i+2]
  if(x<l)l=x;if(x>r)r=x
  if(y<b)b=y;if(y>t)t=y
  if(z<f)f=z;if(z>k)k=z
 }
 const cx=(l+r)*.5,cy=(b+t)*.5,cz=(f+k)*.5
 let d=0
 for(let i=0;i<a.length;i+=5){
  const x=a[i]-cx,y=a[i+1]-cy,z=a[i+2]-cz
  d=Math.max(d,x*x+y*y+z*z)
 }
 return [[l,b,f],[r,t,k],Math.sqrt(d)]
}
export function unpack({coords,dirs,tags,indices,bounds}:BatchData){
 const g=new T.BufferGeometry()
 const data=new T.InterleavedBuffer(coords,5),palette=new T.InterleavedBuffer(tags,4)
 g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 g.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
 g.setAttribute('tint',new T.InterleavedBufferAttribute(palette,3,0,true))
 g.setAttribute('surface',new T.InterleavedBufferAttribute(palette,1,3))
 g.setAttribute('normal',new T.BufferAttribute(dirs,3,true))
 g.setIndex(new T.BufferAttribute(indices,1))
 if(bounds){
  const [lo,hi,r]=bounds
  g.boundingBox=new T.Box3(new T.Vector3(...lo),new T.Vector3(...hi))
  g.boundingSphere=new T.Sphere(g.boundingBox.getCenter(new T.Vector3()),r)
 }else g.computeBoundingSphere()
 return g
}

// Recycle only temporary construction buffers. Pack() copies the occupied
// range to independent transferable arrays, so an earlier mesh stays intact.
// Keep at most one pair at each size up to 32k vertices per JS context.
const emptyPositions=new Float32Array(0),emptyFaces=new Uint32Array(0)
const slabs=new Map<number,{positions:Float32Array,faces:Uint32Array}>()
function recycle(positions:Float32Array,faces:Uint32Array){
 const n=positions.length
 if(n&&n<=12*32768&&!slabs.has(n))slabs.set(n,{positions,faces})
}

// A batch is uploaded once per city sector. The material code and atlas UVs travel with the vertices.
export class Batch {
 // Towers use material IDs 1..4 for their facades and 24 for flat caps.
 // A fleet mesh has its own material table, including 24 for rolling rubber.
 constructor(private readonly wallCaps=true){}
 private a:Float32Array=emptyPositions
 private size=0
 private idx:Uint32Array=emptyFaces
 private used=0
 private grow(){
  const length=this.a.length*2||12*32
  const slab=slabs.get(length)
  if(slab)slabs.delete(length)
  const positions=slab?.positions||new Float32Array(length)
  const faces=slab?.faces||new Uint32Array(length/8)
  positions.set(this.a);faces.set(this.idx)
  recycle(this.a,this.idx)
  this.a=positions;this.idx=faces
 }
 private base:V=identity
 private ca=1;private sa=0;private angle=0
 // A longitudinal strip of a curved tube. Vertices coincide at U=0 and
 // U=1 but the two ends must retain different UVs for the tangent frame.
 strandRing(row:V[],normals:V[],v:number,ink:Ink,surface:number,previous?:number){
  const n=row.length,base=this.vertices
  if(n!==normals.length||n<3||previous!==undefined&&previous+n+1!==base)throw Error('Invalid strand')
  const col=color(ink)
  while(this.size+12*(n+1)>this.a.length||this.used+6*n>this.idx.length)this.grow()
  for(let i=0;i<=n;i++)this.vertex(row[i%n],normals[i%n],col,surface,i/n,v)
  if(previous!==undefined)for(let i=0;i<n;i++){
   const a=previous+i,c=base+i,f=this.idx,k=this.used
   f[k]=a;f[k+1]=a+1;f[k+2]=c+1
   f[k+3]=a;f[k+4]=c+1;f[k+5]=c
   this.used+=6
  }
  return base
 }
 private seating?:[number,number,number][]
 seat(index:number,draw:()=>void){
  const start=this.vertices
  draw()
  ;(this.seating??=[]).push([start,this.vertices,index+1])
 }
 get count(){return this.used/3}
 get vertices(){return this.size/12}
 place(x:number,y:number,z:number,yaw:number,draw:()=>void){
  const o=this.base,t=this.angle
  this.base=this.pos([x,y,z]);this.angle+=yaw;this.ca=cos(this.angle);this.sa=sin(this.angle)
  draw()
  this.angle=t;this.ca=cos(t);this.sa=sin(t);this.base=o
 }
 pos(p:V):V{
  const o=this.base,c=this.ca,s=this.sa
  return [o[0]+c*p[0]-s*p[2],o[1]+p[1],o[2]+s*p[0]+c*p[2]]
 }
 private vertex(p:V,n:V,c:V,surface:number,u:number,v:number){
  const a=this.ca,b=this.sa,o=this.base
  const i=this.size
  const out=this.a
  out[i]=o[0]+a*p[0]-b*p[2];out[i+1]=o[1]+p[1];out[i+2]=o[2]+b*p[0]+a*p[2]
  out[i+3]=a*n[0]-b*n[2];out[i+4]=n[1];out[i+5]=b*n[0]+a*n[2]
  out[i+6]=c[0];out[i+7]=c[1];out[i+8]=c[2];out[i+9]=surface
  out[i+10]=u;out[i+11]=v;this.size=i+12
 }
 quad(a:V,b:V,c:V,d:V,ink:Ink=white,s=0,uv:UV=uv0,normals?:V[]|V){
  const n=normals||unit(cross(sub(b,a),sub(d,a))),list=Array.isArray(n[0])?n as V[]:undefined
  if(this.size+48>this.a.length||this.used+6>this.idx.length)this.grow()
  const base=this.size/12,col=color(ink)
  this.vertex(a,list?list[0]:n as V,col,s,uv[0],uv[1]);this.vertex(b,list?list[1]:n as V,col,s,uv[2],uv[1])
  this.vertex(c,list?list[2]:n as V,col,s,uv[2],uv[3]);this.vertex(d,list?list[3]:n as V,col,s,uv[0],uv[3])
  const j=this.used,f=this.idx
  f[j]=base;f[j+1]=base+1;f[j+2]=base+2;f[j+3]=base;f[j+4]=base+2;f[j+5]=base+3;this.used=j+6
 }
 tri(a:V,b:V,c:V,ink:Ink,s=0,n=unit(cross(sub(b,a),sub(c,a)))){
  if(this.size+36>this.a.length||this.used+3>this.idx.length)this.grow()
  const k=this.size/12,col=color(ink)
  this.vertex(a,n,col,s,0,0);this.vertex(b,n,col,s,1,0);this.vertex(c,n,col,s,.5,1)
  const j=this.used;this.idx[j]=k;this.idx[j+1]=k+1;this.idx[j+2]=k+2;this.used=j+3
 }
 // A UV triangle rather than a rectangular atlas swatch. Keep both the
 // sculpted normals and the per-corner tint when merging a mesh into a batch.
 patch(a:SurfacePoint,b:SurfacePoint,c:SurfacePoint,s:number){
  if(this.size+36>this.a.length||this.used+3>this.idx.length)this.grow()
  const k=this.size/12
  this.vertex(a.p,a.n,a.c,s,a.u,a.v)
  this.vertex(b.p,b.n,b.c,s,b.u,b.v)
  this.vertex(c.p,c.n,c.c,s,c.u,c.v)
  const j=this.used;this.idx[j]=k;this.idx[j+1]=k+1;this.idx[j+2]=k+2;this.used=j+3
 }
 // The local -Z axis is forward. Positive yaw turns right.
 box(x:number,y:number,z:number,w:number,h:number,d:number,c:Ink,s=0,yaw=0,closed=true){
  if(yaw!==0){this.place(x,y,z,yaw,()=>this.box(0,0,0,w,h,d,c,s,0,closed));return}
  const l=x-w*.5,r=x+w*.5,a=y-h*.5,b=y+h*.5,f=z-d*.5,k=z+d*.5
  this.quad([l,a,k],[r,a,k],[r,b,k],[l,b,k],c,s,[0,0,w,h],[0,0,1])
  this.quad([r,a,f],[l,a,f],[l,b,f],[r,b,f],c,s,[0,0,w,h],[0,0,-1])
  this.quad([l,a,f],[l,a,k],[l,b,k],[l,b,f],c,s,[0,0,d,h],[-1,0,0])
  this.quad([r,a,k],[r,a,f],[r,b,f],[r,b,k],c,s,[0,0,d,h],[1,0,0])
  const surface=this.wallCaps&&s>=1&&s<=4?S.wall:s
  this.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f],c,surface,[0,0,w,d],up)
  if(closed)this.quad([l,a,f],[r,a,f],[r,a,k],[l,a,k],c,surface,[0,0,w,d],[0,-1,0])
 }
 tile(x:number,y:number,z:number,w:number,d:number,c:Ink,s=0,yaw=0,uv:UV=[0,0,w,d]){
  const a=cos(yaw)*w/2,b=sin(yaw)*w/2,f=sin(yaw)*d/2,g=-cos(yaw)*d/2
  this.quad([x-a-f,y,z-b-g],[x+a-f,y,z+b-g],[x+a+f,y,z+b+g],[x-a+f,y,z-b+g],c,s,uv,up)
 }
 panel(x:number,y:number,z:number,w:number,h:number,yaw:number,c:Ink,s:number,uv:UV=uv0){
  const a=cos(yaw)*w/2,b=sin(yaw)*w/2
  this.quad([x+a,y-h/2,z+b],[x-a,y-h/2,z-b],[x-a,y+h/2,z-b],[x+a,y+h/2,z+b],c,s,uv,[sin(yaw),0,-cos(yaw)])
 }
 poster(x:number,y:number,z:number,w:number,h:number,yaw:number,i:number){
  const u=i%3/3,v=1-Math.floor(i/3)*.5
  this.panel(x,y,z,w,h,yaw,white,S.poster,[u+.003,v-.497,u+1/3-.003,v-.003])
 }
 label(x:number,y:number,z:number,w:number,h:number,yaw:number,i:number,glowing=true){
  this.panel(x,y,z,w,h,yaw,white,glowing?S.sign:S.plate,signUV(i))
 }
 window(x:number,y:number,z:number,w:number,h:number,yaw:number,tile:number){
  this.panel(x,y,z,w,h,yaw,(tile%24)<<16,S.shop)
 }
 beam(a:V,b:V,w:number,c:Ink,s=0,h=w){
  const dir=unit(sub(b,a)),v=unit(cross(abs(dir[1])>.99?[0,0,1]:up,dir))
  const u=unit(cross(dir,v)),x=scale(v,w/2),y=scale(u,h/2)
  const f=[add(x,y),sub(y,x),scale(add(x,y),-1),sub(x,y)]
  const l=f.map(q=>add(q,a)),r=f.map(q=>add(q,b))
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(l[i],l[j],r[j],r[i],c,s)}
  this.quad(l[3],l[2],l[1],l[0],c,s);this.quad(r[0],r[1],r[2],r[3],c,s)
 }
 tube(a:V,b:V,r:number,c:Ink,s=0,n=8,r2=r,cap=true,smooth=true){
  const dir=unit(sub(b,a)),u=unit(cross(abs(dir[1])>.99?[0,0,1]:up,dir)),v=cross(dir,u)
  let na=u,p=add(a,scale(u,r)),q=add(b,scale(u,r2))
  for(let i=1;i<=n;i++){
   const t=TAU*i/n,nb=add(scale(u,cos(t)),scale(v,sin(t)))
   const k=add(a,scale(nb,r)),l=add(b,scale(nb,r2))
   this.quad(p,k,l,q,c,s,uv0,smooth?[na,nb,nb,na]:undefined)
   if(cap){this.tri(a,k,p,c,s,scale(dir,-1));this.tri(b,q,l,c,s,dir)}
   p=k;q=l;na=nb
  }
 }
 cyl(x:number,y:number,z:number,r:number,h:number,c:Ink,s=0,n=10,r2=r,cap=true){
  this.tube([x,y-h/2,z],[x,y+h/2,z],r,c,s,n,r2,cap)
 }
 oval(x:number,y:number,z:number,w:number,h:number,d:number,c:Ink,s=0,n=10,m=6,faceted=false){
  const point=(u:number,v:number):V=>[cos(u)*cos(v),sin(v),sin(u)*cos(v)]
  const pos=(p:V):V=>[x+w*p[0],y+h*p[1],z+d*p[2]]
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){
   const u=i*TAU/n,v=j*Math.PI/m-Math.PI/2,t=(i+1)*TAU/n,a=(j+1)*Math.PI/m-Math.PI/2
   const ns=[point(u,v),point(u,a),point(t,a),point(t,v)]
   this.quad(pos(ns[0]),pos(ns[1]),pos(ns[2]),pos(ns[3]),c,s,uv0,faceted?unit(add(ns[0],ns[2])):ns)
  }
 }
 ring(center:V,r:number,thick:number,c:Ink,s:number,n=48,vertical=false,start=0,end=TAU,ratio=1){
  const p=(a:number):V=>add(center,[r*cos(a),vertical?r*ratio*sin(a):0,vertical?0:r*ratio*sin(a)])
  for(let i=0;i<n;i++)this.beam(p(lerp(start,end,i/n)),p(lerp(start,end,(i+1)/n)),thick,c,s)
 }
 pack(staticBounds=false):BatchData{
   // Static surfaces use integral material IDs and 8-bit source colours.
   // Keep full precision positions and UVs for the long bridges and sign atlas.
   const a=this.a,count=this.size/12,coords=new Float32Array(count*5)
   const dirs=new Int8Array(count*3),tags=new Uint8Array(count*4)
   for(let i=0,j=0;i<count;i++,j+=12){
    coords[i*5]=a[j];coords[i*5+1]=a[j+1];coords[i*5+2]=a[j+2]
    coords[i*5+3]=a[j+10];coords[i*5+4]=a[j+11]
    for(let k=0;k<3;k++){
     dirs[i*3+k]=Math.round(127*a[j+3+k])
     tags[i*4+k]=Math.round(255*a[j+6+k])
    }
    tags[i*4+3]=a[j+9]
   }
   const indices=this.indices()
   const seats=this.seating?new Uint8Array(count):undefined
   if(this.seating)for(const [start,end,n] of this.seating)seats!.fill(n,start,end)
   this.clear()
   return {coords,dirs,tags,indices,seats,bounds:staticBounds&&count?sectorBounds(coords):undefined}
 }
 private indices(){
  return this.size>12*65535?this.idx.slice(0,this.used):new Uint16Array(this.idx.subarray(0,this.used))
 }
 private clear(){
  this.seating=undefined
  recycle(this.a,this.idx)
  this.a=emptyPositions;this.size=0;this.idx=emptyFaces;this.used=0
 }
 geometry(compact=false){
  if(compact)return unpack(this.pack(true))
  const g=new T.BufferGeometry()
  const data=new T.InterleavedBuffer(this.a.slice(0,this.size),12)
  for(const [name,size,offset] of [['position',3,0],['normal',3,3],['tint',3,6],['surface',1,9],['uv',2,10]] as const)
   g.setAttribute(name,new T.InterleavedBufferAttribute(data,size,offset))
  g.setIndex(new T.BufferAttribute(this.indices(),1));g.computeBoundingSphere()
  this.clear()
  return g
 }
 mesh(material:T.Material,compact=false){return new T.Mesh(this.geometry(compact),material)}
}
export const signUV=(i:number):UV=>[i%8/8+.0008,1-(Math.floor(i/8)+1)/36+.000428,(i%8+1)/8-.0008,1-Math.floor(i/8)/36-.000428]
