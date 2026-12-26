import * as T from 'three'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {unpackFaces,refine,conform} from '../src/sg/facialMesh'
import {Portrait} from '../src/sg/portrait'
import {M} from '../src/sg/costume'
import {B,C,Cut} from '../src/sg/cut'
import {shareSeams} from '../src/sg/shareSeams'
import {jacket} from '../src/sg/jacket'
import type {Lettering} from '../src/sg/wordmarks'
import type {Fabric} from '../src/sg/fabric'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const {heads}=data
const fabric={standard:new T.MeshBasicMaterial(),d:{u:{},maps:{complexions:new T.Texture()}}} as unknown as Fabric

test('costume / share identical vertices without crossing UV, bone or hair tangent seams',()=>{
 const g=new T.BufferGeometry()
 const values=new Float32Array(7*12).fill(.5)
 values[2*12+10]=.72
 const floats=new T.InterleavedBuffer(values,12)
 for(const [k,n,o] of [['position',3,0],['normal',3,3],['tint',3,6],['surface',1,9],['uv',2,10]] as const){
  g.setAttribute(k,new T.InterleavedBufferAttribute(floats,n,o))
 }
 const flow=new Float32Array(7*3)
 flow[10]=-.44
 const skins=new Uint8Array(7*4)
 skins[16]=9
 skins[20]=9
 const weights=new Float32Array(7*4).fill(.5)
 weights[21]=.29
 g.setAttribute('flow',new T.BufferAttribute(flow,3))
 g.setAttribute('skinIndex',new T.BufferAttribute(skins,4))
 g.setAttribute('skinWeight',new T.BufferAttribute(weights,4))
 g.setIndex([0,2,3,1,3,4,6,4,5])
 const copy=g.clone(),inside=(m:T.BufferGeometry,k:string,i:number)=>{
  const a=m.getAttribute(k)
  const index=m.index!.getX(i)
  return Array.from({length:a.itemSize},(_,j)=>a.getComponent(index,j))
 }
 shareSeams(g)
 assert.equal(g.getAttribute('position').count,5)
 for(const k of Object.keys(g.attributes))for(let j=0;j<g.index!.count;j++)assert.deepEqual(inside(g,k,j),inside(copy,k,j))
 assert.ok(g.index!.array instanceof Uint16Array)
 g.dispose();copy.dispose()
})
test('face / anatomical texture landmarks survive both levels of subdivision',()=>{
 for(const fine of [false,true]){
  const p=new Portrait(0,fabric,data,fine)
  try{
   const g=p.meshes[0].geometry, a=g.getAttribute('position'),uv=g.getAttribute('uv')
   assert.equal(a.count,uv.count)
   const pairs=new Set<string>()
   for(let i=0;i<a.count;i++){
    const u=uv.getX(i),v=uv.getY(i)
    assert.ok(u>0&&u<1&&v>0&&v<1,'texture coordinates need a gutter')
    if(a.getZ(i)<-.093)pairs.add([u.toFixed(4),v.toFixed(4)].join('/'))
   }
   assert.ok(pairs.size>250,'each facial feature has its own UVs, including the nose and lips')
   const mid=heads.rims[0][5],opposite=heads.rims[0][heads.rims[0].length/2+5]
   assert.ok(Math.abs(uv.getY(mid)-uv.getY(opposite))>.073,'eye positions map to separate regions')
   assert.equal(p.skin.material.uniforms.complexions.value,fabric.d.maps.complexions)
  } finally {p.dispose()}
 }
})
test('face / distinct baked self-shadowing on the four face profiles',()=>{
 const byId=new Set<number>()
 for(let id=0;id<4;id++){
  const p=new Portrait(id,fabric,data)
  try{
   const g=p.meshes[0].geometry,a=g.getAttribute('position'),ao=g.getAttribute('flow')
   assert.equal(a.count,ao.count)
   let nose=0,forehead=0,sum=0
   for(let i=0;i<ao.count;i++){
    const s=ao.getX(i),x=Math.abs(a.getX(i)),y=a.getY(i),z=a.getZ(i)
    assert.ok(Number.isFinite(s)&&s>=0&&s<=1)
    if(x<.02&&y>.057&&y<.084&&z<-.087)nose=Math.max(s,nose)
    if(x<.02&&y>.148&&y<.165&&z<-.064)forehead=Math.max(s,forehead)
    sum+=s
   }
   assert.ok(nose>forehead+.19,'nose should cast into the alar crease')
   byId.add(Math.floor(sum*100))
  }finally{p.dispose()}
 }
 assert.equal(byId.size,4)
})
test('face / relaxed upper lids cover the iris and the two sides match',()=>{
 for(const id of [0,1,2,3]){
  for(const pts of [heads.points[id],refine(heads.points[id],heads.quads).points]){
   const [top,low]=heads.rims
   const at=(ix:number[],i:number)=>pts[ix[i]]
   const open=(at(top,5)[1]-at(low,7)[1])*1000
   const w=Math.abs(at(top,12)[0]-at(top,0)[0])*1000
   assert.ok(w>25&&w<33&&open>7.2&&open<10.3,'eye fissure in mm '+[id,w,open])
   for(const rim of heads.rims){
    for(let j=0;j<rim.length/2;j++){
     const [x,y,z]=at(rim,j),a=at(rim,j+rim.length/2)
     assert.ok(Math.hypot(x+a[0],y-a[1],z-a[2])<.0004,'symmetrical lids')
    }
   }
  }
 }
})
test('face / a smile leaves enough of the iris visible through both lid meshes',()=>{
 for(let id=0;id<4;id++){
  const male=id%2
  const [top,bottom]=heads.rims
  for(const p of [heads.points[id],refine(heads.points[id],heads.quads).points]){
   const radius=6.191-.171*male
   const height=(p[top[5]][1]-p[bottom[7]][1])*1000
   // The cheek and eyeliner also hide a portion of the cornea. Allow
   // the bright ring and pupil to remain visible even in the full pose.
   const iris=(height*(1-.026-.051)-(male?.418:.837))/(2*radius)
   assert.ok(iris>.64&&iris<.77,'visible iris fraction '+[id,iris])
   const upperRise=(p[top[5]][1]-p[top[1]][1])*1000
   assert.ok(upperRise>3.9&&upperRise<5.4,'arched upper lid '+[id,upperRise])
  }
 }
})

test('face / eyes hold still between saccades and stay within the eyelid opening',()=>{
 const p=new Portrait(3,fabric,data,false)
 try{
  let x=0,y=0,dwell=0,jump=0,peak=0
  const frames=720
  for(let i=0;i<frames;i++){
   p.glance(i/60)
   const {y:u,z:v}=p.skin.expression
   assert.ok(Math.abs(u)<1.98&&Math.abs(v)<.91)
   const velocity=Math.hypot(x-u,y-v)
   if(i>0){
    if(velocity<.004)dwell++
    if(velocity>.14)jump++
    peak=Math.max(peak,velocity)
   }
   x=u
   y=v
  }
  assert.ok(dwell>frames*.63,'eye fixation: '+dwell+' of '+frames)
  assert.ok(jump>6&&jump<84&&peak<.91,'eye travel: '+jump+', peak '+peak)
 }finally{p.dispose()}
})

test('face / the jaw separates the two lip rims without pulling the corners apart',()=>{
 for(let id=0;id<4;id++)for(const fine of [false,true]){
  const actor=new Portrait(id,fabric,data,fine)
  try{
   const f=actor.meshes[0].geometry.getAttribute('flow')
   for(const [upper,lower] of [[520,523],[537,540],[474,493],[468,494],[521,517]]){
    assert.ok(f.getY(lower)-f.getY(upper)>.78,'mouth opening '+[id,fine,upper,lower])
    assert.ok(f.getY(upper)<.06,'upper lip should stay with the nose')
    assert.ok(f.getY(lower)>.71,'lower lip should follow the mandible')
   }
   assert.ok(Math.abs(f.getY(435)-f.getY(1368))<.07,'corners stay joined')
   assert.ok(f.getZ(554)>.86&&f.getZ(557)>.86,'inner lining')
   assert.ok(f.getY(1756)===0,'nose stays still')
   const g=actor.meshes[1].geometry,mat=g.getAttribute('surface'),a=g.getAttribute('position')
   let n=0,bottom=Infinity
   const line=heads.points[id][520]
   for(let j=0;j<mat.count;j++)if(mat.getX(j)===M.enamel){
    bottom=Math.min(bottom,a.getY(j))
    n++
    assert.ok(a.getZ(j)>line[2]+.001,'teeth sit behind the lips')
   }
   assert.ok(n>=420&&line[1]-bottom>.001&&line[1]-bottom<.0038,'upper teeth meet a relaxed, open mouth')
  }finally{actor.dispose()}
 }
})

test('face / gestures change the mouth, brows and ponytail without unsticking the jaw',()=>{
 const p=new Portrait(2,fabric,data)
 try{
  const uniforms=p.skin.material.uniforms
  p.glance(1,0,0,0,0)
  const resting=uniforms.gesture.value.clone()
  p.glance(1,.51,1,.94,1.3)
  const {x,y,z,w}=uniforms.gesture.value
  assert.ok(x>resting.x+.35&&y>resting.y,'eyes and lips follow expression')
  assert.ok(z>.85&&Math.abs(w-1.3)<.001,'swing phase comes from gait')
  assert.ok(Math.abs(uniforms.expression.value.w-.51)<.01)
  p.glance(1,0,0,0,0)
  assert.ok(resting.equals(uniforms.gesture.value),'no unwanted motion between repeated frames')
 } finally {p.dispose()}
})
test('costume / shoulder slope clears the chin, neck stays inside the collar',()=>{
 for(const id of [0,1,2,3]){
  const cut=new Cut(id)
  jacket(cut,{map:new Map()} as unknown as Lettering,data)
  const g=cut.bind(),a=g.getAttribute('position'),kind=g.getAttribute('surface')
  let width=0,top=0,end=0
  for(let j=0;j<a.count;j++){
   const x=Math.abs(a.getX(j)),y=a.getY(j)
   if(y>1.39&&kind.getX(j)!==C.skin){
    width=Math.max(width,x)
    if(x>.157)end=Math.max(end,y)
    top=Math.max(top,y)
   }
  }
  assert.ok(width*2<(cut.male?.562:.479),'shoulder seam span '+id+' / '+width*2)
  assert.ok(end<1.516,'sloped armhole, not a raised shoulder cap')
  assert.ok(top<cut.rig[B.crown].point[1]+.012,'collar clears the jaw')
  const neck=data.heads.points[id].filter(p=>p[1]<-.009)
  assert.ok(neck.length>24)
  assert.ok(neck.every(([x,y,z])=>Math.hypot(x,z-.016)<.068),'no skin poking through the shoulders')
  g.dispose()
 }
})
test('face / front hair grows from the scalp in fine, irregular wisps',()=>{
 for(const id of [2,3]){
  const p=new Portrait(id,fabric,data,true)
  try{
   const {points,faces}=refine(heads.points[id],heads.quads),zAt=conform(points,faces)
   const m=p.meshes[1].geometry,v=m.getAttribute('position'),mat=m.getAttribute('surface')
   const edge=m.getAttribute('uv'),flow=m.getAttribute('flow')
   const sectors=new Map<number,Set<number>>()
   for(let j=0;j<v.count;j++){
    if(mat.getX(j)!==M.hair||edge.getY(j)>.227||flow.getY(j)<.45)continue
    const x=v.getX(j),y=v.getY(j),z=v.getZ(j)
    if(Math.abs(x)>.042||y<.147||y>.183||z>-.06)continue
    // Only count guides emerging from the skin, not layers passing in front.
    if(Math.abs(z-zAt(x,y))>.0014)continue
    const bin=Math.floor(1000*x/7)
    if(!sectors.has(bin))sectors.set(bin,new Set())
    sectors.get(bin)!.add(Math.floor(y*1000))
   }
   const ok=[...sectors.values()].filter(s=>s.size>=4).length
   assert.ok(ok>=10,'emerging roots across 12 forehead sections, id '+id+' covered '+ok)
  }finally{p.dispose()}
 }
})

test('face / clear sight line for all selectable characters at rest',()=>{
 for(let id=0;id<4;id++){
  const p=new Portrait(id,fabric,data)
  try{
   const m=p.meshes[1].geometry,a=m.getAttribute('surface')
   let iris=0,looseCap=0,brow=0,rim=0
   for(let j=0;j<a.count;j++){
    if(a.getX(j)===M.eye)iris++
    if(a.getX(j)===M.waterline)rim++
    if(a.getX(j)===M.brow)brow++
    if(a.getX(j)===M.roots)looseCap++
   }
   assert.equal(looseCap,0,'hairline is embedded into the actual scalp')
   assert.ok(brow>4300,'layered eyebrow fibres')
   assert.ok(iris>400)
   assert.ok(rim>200,'a separate lower tear line follows the eyelid')
   for(const m of p.meshes.slice(2)){
    const a=m.geometry.getAttribute('position')
    for(let j=0;j<a.count;j++){
     const x=Math.abs(a.getX(j)),y=a.getY(j)
     if(x<.044&&x>.018&&Math.abs(y-.113)<.006)assert.ok(a.getZ(j)>-.099,'opaque lens occludes the eye of '+id)
    }
   }
  }finally{p.dispose()}
 }
})
