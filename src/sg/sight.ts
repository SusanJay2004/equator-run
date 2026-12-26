import * as T from 'three'

// A horizontal skyline buffer. One turn has four equal sectors. Mapping
// directions to the perimeter of a diamond gives monotonic angles without
// trigonometry. Only *fully covered* bins ever acquire an occluder.
const quarter=256,turn=quarter*4,mask=turn-1
function direction(x:number,z:number){
 const r=Math.abs(x)/(Math.abs(x)+Math.abs(z)||1)
 return (x<0?z<0?2+r:4-r:z<0?2-r:r)*quarter
}
function around(x:number,z:number,start:number){
 const t=direction(x,z)-start
 return t<-turn*.5?t+turn:t>turn*.5?t-turn:t
}
export interface Shell{
 ring:Float32Array
 arcade?:boolean
 left:number;front:number;right:number;back:number;bottom:number;top:number
}
export function shell(ring:Float32Array,bottom:number,top:number):Shell{
 let left=Infinity,front=Infinity,right=-Infinity,back=-Infinity
 for(let i=0;i<ring.length;i+=2){
  const x=ring[i],z=ring[i+1]
  left=Math.min(left,x);right=Math.max(right,x);front=Math.min(front,z);back=Math.max(back,z)
 }
 return {ring,left,front,right,back,bottom,top}
}
const sq=(x:number)=>x*x
/** Each opaque facade ring is continuous in azimuth outside its bounding
 * rectangle. Bound its distance from above by the farthest vertex, so the
 * implied vertical coverage is always smaller than the wall on screen.
 * An undercroft, an open venue and a custom skyline never act as blockers. */
export class Horizon{
 // A low podium must not displace a tall office wall already covering
 // the same bearing. Give shared arcade cores their own vertical interval.
 private depth=new Float32Array(turn*2)
 private up=new Float32Array(turn*2)
 private down=new Float32Array(turn*2)
 districts=new Set<readonly Shell[]>()
 private x=0
 private z=0
 private y=0
 private mirrored=false
 private active=false
 private tick=-1
 private mirror=-Infinity
 build(eye:T.Vector3,tick:number,plane=-Infinity){
  const x=eye.x,z=eye.z,mirror=plane!==-Infinity,y=mirror?plane:eye.y
  if(tick===this.tick&&this.x===x&&this.z===z&&this.y===y&&plane===this.mirror)return
  this.tick=tick;this.mirror=plane
  this.x=x;this.y=y;this.z=z;this.mirrored=mirror
  this.active=false
  if(y>275||!this.districts.size)return
  const ceiling=mirror?2*plane-eye.y:y
  const depth=this.depth,up=this.up,down=this.down
  depth.fill(Infinity)
  for(const district of this.districts){
   for(let i=0;i<district.length;i++){
    const w=district[i]
    if(w.bottom>y-.09||w.top<ceiling+.21)continue
    const left=w.left-x,right=w.right-x,front=w.front-z,back=w.back-z
    if(left>524||right< -524||front>524||back< -524)continue
    if(left<.79&&right>-.79&&front<.79&&back>-.79)continue
    const first=direction(left+right,front+back),p=w.ring
    let lo=Infinity,hi=-Infinity,d2=0
    for(let j=0;j<p.length;j+=2){
     const dx=p[j]-x,dz=p[j+1]-z,dir=around(dx,dz,first)
     lo=Math.min(lo,dir);hi=Math.max(hi,dir)
     d2=Math.max(d2,dx*dx+dz*dz)
    }
    const a=Math.ceil(first+lo+.018),b=Math.floor(first+hi-.018)
    if(a>=b)continue
    const d=Math.sqrt(d2)+.32,top=(w.top-y-.1)/d,bottom=(w.bottom-y+.06)/d
    this.active=true
    const offset=w.arcade?turn:0
    for(let j=a;j<b;j++){
     const k=(j&mask)+offset
     if(depth[k]<=d)continue
     depth[k]=d;up[k]=top;down[k]=bottom
    }
   }
  }
 }
 hidden(left:number,bottom:number,front:number,right:number,top:number,back:number){
  if(!this.active)return false
  left-=this.x;right-=this.x;front-=this.z;back-=this.z
  const near=sq(Math.max(0,left,-right))+sq(Math.max(0,front,-back))
  if(near<16**2)return false
  const d=Math.sqrt(near)-.28,base=(bottom-this.y-.1)/d,roof=(top-this.y+.14)/d
  const origin=direction(left+right,front+back)
  const a=around(left,front,origin),b=around(left,back,origin),c=around(right,front,origin),e=around(right,back,origin)
  const lo=Math.floor(origin+Math.min(a,b,c,e)-.01),hi=Math.floor(origin+Math.max(a,b,c,e)+.01)
  // A reflected ray follows a V across the mirror plane. The roof, eye
  // and plane bound the whole path at every intervening facade.
  for(let j=lo;j<=hi;j++){
   const i=j&mask
   if(this.depth[i]<d&&this.up[i]>roof&&(this.mirrored||this.down[i]<base))continue
   const k=i+turn
   if(this.depth[k]>=d||this.up[k]<=roof||!this.mirrored&&this.down[k]>=base)return false
  }
  return true
 }
}

// Order complete quads together. This is done once, before registering
// collision faces. Draw ranges below only affect the GPU. They never change
// the positions, surface ids, full index buffer or physics queries.
let scratch=new Uint32Array(0),bins=new Uint8Array(0)
// Thresholds are squared metres. A long sliver (e.g. a lit rail)
// remains visible much farther away than a bolt of the same area.
const levels=[.000784,.0049,.015625,.056,.211,.815,3.219]
const binsFor=(s:number)=>s<levels[3]?
 (s<levels[1]?s<levels[0]?7:6:s<levels[2]?5:4):
 (s<levels[5]?s<levels[4]?3:2:s<levels[6]?1:0)
// Readability matters even below a nominal pixel. Preserve light clusters,
// directional signs and posters to their original cutoff.
function keepDetail(k:number){
 return k===13||k===14||k===19||k===20||k===21||k===25||k===26||k===30||
  k>=130&&k<=131||k>=138&&k<=149||k===151||k===165||k===172||k===176||k===182
}
export function orderSurfaces(g:T.BufferGeometry){
 const p=(g.attributes.position as T.InterleavedBufferAttribute).data.array
 const ix=g.index!.array,n=ix.length,offsets=new Int32Array(levels.length+1)
 const code=g.getAttribute('surface')
 if(n>scratch.length){scratch=new Uint32Array(Math.ceil(n*1.25));bins=new Uint8Array(Math.ceil(n*.42))}
 let j=0
 for(let i=0;i<n;){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  const face=i+5<n&&ix[i+3]===a&&ix[i+4]===c?6:3
  const x=a*5,y=b*5,z=c*5
  const u=p[y]-p[x],v=p[y+1]-p[x+1],w=p[y+2]-p[x+2]
  const h=p[z]-p[x],k=p[z+1]-p[x+1],l=p[z+2]-p[x+2]
  const area2=sq(v*l-w*k)+sq(w*h-u*l)+sq(u*k-v*h)
  // Retain fine, long features such as illuminated rooflines and rails.
  const span=Math.max(u*u+v*v+w*w,h*h+k*k+l*l)*.024
  const score=Math.max(area2,span*span)
  let tier=binsFor(Math.sqrt(score))
  if(tier>4&&keepDetail(code.getX(a)))tier=4
  bins[j++]=tier;offsets[tier]+=face;i+=face
 }
 const start=new Int32Array(offsets.length)
 for(let i=1;i<offsets.length;i++){
  start[i]=offsets[i-1]
  offsets[i]+=offsets[i-1]
 }
 j=0
 for(let i=0;i<n;){
  const tier=bins[j++],a=ix[i],c=ix[i+2]
  const len=i+5<n&&ix[i+3]===a&&ix[i+4]===c?6:3
  let s=start[tier]
  for(let k=0;k<len;k++)scratch[s++]=ix[i++]
  start[tier]=s
 }
 ix.set(scratch.subarray(0,n))
 return offsets
}
export function surfaceCount(offsets:Int32Array,metresPerPixel:number){
 const s=metresPerPixel*metresPerPixel
 return offsets[binsFor(s)]
}
type Piece={mesh:T.Mesh;box:T.Box3;counts?:Int32Array;range:number}
const identity=new T.Matrix4()
const clip=new T.Matrix4(),frustum=new T.Frustum()
export class Visibility{
 readonly horizon=new Horizon()
 readonly collectors=new Set<(mask:number,view:T.Frustum,horizon?:Horizon)=>void>()
 private pieces=new Set<Piece>()
 private culled:T.Mesh[]=[]
 private short:T.BufferGeometry[]=[]
 private frame=0
 private plane=-Infinity
 private mirror?:T.Camera
 private primary?:T.Camera
 private detail=1
 private moving=new T.Frustum()
 private projection=new T.Matrix4()
 private bubble=new T.Sphere()
 private movingPlane=-Infinity
 private active=false
 private reflected=new Horizon()
 private probe=new Horizon()
 constructor(scene:T.Scene){
  this.probe.districts=this.reflected.districts=this.horizon.districts
  scene.onBeforeRender=(r,_scene,cam)=>this.before(cam,r.getRenderTarget())
  scene.onAfterRender=()=>this.after()
 }
 register(mesh:T.Mesh,reduce:boolean,range=Infinity,ordered?:Int32Array){
  const g=mesh.geometry
  const item={mesh,box:g.boundingBox!,range,
   counts:ordered??(reduce&&g.index!.count>=2400?orderSurfaces(g):undefined)}
  this.pieces.add(item)
  return ()=>{this.pieces.delete(item)}
 }
 begin(cam:T.PerspectiveCamera,mirror:T.Camera,plane:number,quality:number){
  this.frame++;this.primary=cam;this.mirror=mirror;this.plane=plane
  this.detail=[1.48,1.26,1.04,.883][quality]
 }
 prepare(camera:T.PerspectiveCamera,water=-Infinity){
  this.active=true
  this.movingPlane=water
  camera.updateMatrixWorld()
  this.projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  this.moving.setFromProjectionMatrix(this.projection)
  this.horizon.build(camera.position,this.frame+1)
 }
 // Traffic outside every colour pass can still cast a long shadow.
 // Callers choose an inexpensive silhouette there, keeping physics intact.
 seen(x:number,y:number,z:number,r:number,reflect=true){
  if(!this.active)return true
  const s=this.bubble
  s.center.set(x,y,z);s.radius=r
  if(this.moving.intersectsSphere(s)&&!this.horizon.hidden(x-r,y-r,z-r,x+r,y+r,z+r))return true
  if(!reflect||this.movingPlane===-Infinity)return false
  s.center.y=2*this.movingPlane-y
  return this.moving.intersectsSphere(s)
 }
 corridor=(x:number,z:number,radius:number)=>{
  // Project the entire plausible altitude interval. Even on a high viaduct
  // or an aircraft shot no vehicle may pop in at an ordinary tile boundary.
  const planes=this.moving.planes
  for(let i=0;i<6;i++){
   const p=planes[i],n=p.normal
   if(n.x*x+n.z*z+n.y*(n.y<0?-36:208)+p.constant < -radius)return false
  }
  return !this.horizon.hidden(x-radius,-36,z-radius,x+radius,208,z+radius)
 }
 private before(camera:T.Camera,target:T.WebGLRenderTarget|null){
  if(!this.primary)return
  const cam=camera as T.PerspectiveCamera
  const shadow=!cam.isPerspectiveCamera,mirror=camera===this.mirror,main=camera===this.primary
  const mask=camera.layers.mask
  const cube=cam.userData.surroundCapture===true
  const test=(main||mirror||cube)&&cam.near<=.72
  const skyline=mirror?this.reflected:cube?this.probe:this.horizon
  if(test)skyline.build(cam.position,this.frame,mirror?this.plane:-Infinity)
  frustum.setFromProjectionMatrix(clip.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  for(const collect of this.collectors)collect(mask,frustum,test?skyline:undefined)
  const h=target?.height||720
  const pixel=2/(Math.abs(cam.projectionMatrix.elements[5])*h)
  const k=shadow?1.25:main?1.15*this.detail:mirror?1.38:1.87
  const position=shadow?this.primary.position:cam.position
  const x=position.x,y=position.y,z=position.z
  for(const it of this.pieces){
   const m=it.mesh
   if(!(mask&m.layers.mask)||!m.visible||m.matrixAutoUpdate||!m.matrixWorld.equals(identity))continue
   const box=it.box,a=box.min,b=box.max
   if(!frustum.intersectsBox(box)||mirror&&b.y<this.plane-.18||
     test&&skyline.hidden(a.x,a.y,a.z,b.x,b.y,b.z)){
    this.hide(m);continue
   }
   if(!it.counts&&it.range===Infinity)continue
   const d2=sq(Math.max(0,a.x-x,x-b.x))+sq(Math.max(0,a.y-y,y-b.y))+sq(Math.max(0,a.z-z,z-b.z))
   if(d2>it.range*it.range){this.hide(m);continue}
   if(!it.counts)continue
   const count=surfaceCount(it.counts,k*pixel*(shadow?1:Math.sqrt(d2)))
   if(!count){this.hide(m);continue}
   if(count!==it.counts[it.counts.length-1]){
    m.geometry.drawRange.count=count
    this.short.push(m.geometry)
   }
  }
 }
 private hide(m:T.Mesh){m.visible=false;this.culled.push(m)}
 private after(){
  for(const m of this.culled)m.visible=true
  for(const g of this.short)g.drawRange.count=Infinity
  this.culled.length=0;this.short.length=0
 }
}
