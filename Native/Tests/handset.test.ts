import {test} from 'node:test'
import assert from 'node:assert/strict'
import {outfit} from '../Forge/outfit'
import {phoneMesh} from '../../src/sg/resident'
import {readFileSync} from 'node:fs'
import {Quaternion,Vector3} from 'three'
import {alignMobile} from '../Sim/handset'

test('wrist and forearm share one skinned surface through an articulated cuff',()=>{
 for(const who of [0,1,2,7,8,10,11,13,15]){
  const {parts,bones}=outfit(who,2)
  const {mesh,binding:b}=parts[0]
  for(const base of [14,19]){
   const wrist=bones[base].pos
   // A cylinder overlapping two disjoint surfaces can look connected
   // in a T-pose. Require a single triangle graph spanning the wrist.
   const parent=Int32Array.from({length:mesh.tags.length/4},(_,i)=>i)
   const find=(x:number):number=>parent[x]===x?x:(parent[x]=find(parent[x]))
   for(let k=0;k<mesh.indices.length;k+=3){
    const p=mesh.indices[k],q=mesh.indices[k+1],r=mesh.indices[k+2]
    if(mesh.tags[4*p+3]!==1)continue
    const root=find(p)
    parent[find(q)]=root;parent[find(r)]=root
   }
   const connected=new Set<number>(),above=new Set<number>()
   let blend=0
   const rings=new Set<number>()
   for(let j=0;j<mesh.coords.length/5;j++){
    const k=4*j,t=5*j
    if(mesh.tags[k+3]!==1||Math.abs(100*mesh.coords[t]-wrist[1])>5.2)continue
    const d=mesh.coords[t+1]*100-wrist[2]
    if(d< -6)connected.add(find(j))
    if(d>4.72)above.add(find(j))
    if(Math.abs(d)>3.9)continue
    if((b!.joints[k]===base||b!.joints[k+1]===base)&&b!.weights[k+1]>.016)blend++
    if(d>0)rings.add(Math.round(d*2))
   }
   assert.ok([...connected].some(k=>above.has(k)),'disconnected palm '+base)
   assert.ok(blend>36,who+' wrist ring '+blend)
   assert.ok(rings.size>=4)
  }
 }
})
test('phone has a rounded body, camera optics and a separate display',()=>{
 const g=phoneMesh(),a=g.getAttribute('position'),f=g.getAttribute('surface')
 assert.ok(a.count>720)
 let screen=0,lenses=0
 for(let j=0;j<a.count;j++){
  if(f.getX(j)===48)screen++
  if(f.getX(j)===49)lenses++
  assert.ok(Math.abs(a.getX(j))<.0387&&Math.abs(a.getY(j))<.0761)
  assert.ok(a.getZ(j)>-.011&&a.getZ(j)<.0058)
 }
 assert.ok(screen>=4&&lenses>45)
 g.dispose()
})
const header=readFileSync('Native/Equator/Source/Equator/PhoneGrip.h','utf8')
const values=(key:string)=>{
 const list=header.split(key+'[9]={')[1].split('}')[0].split(',').map(Number)
 assert.equal(list.length,9);assert.ok(list.every(Number.isFinite))
 return list
}
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)
const rot=(v:Vector3,q:number)=>new Quaternion().setFromAxisAngle(v,q)
test('both sizes of articulated hands clear the glass, camera and back during a thumb press',()=>{
 for(let who=0;who<2;who++){
  const {parts,bones}=outfit(who,2)
  const {mesh,binding:b}=parts[0]
  const a=new Float32Array(156)
  a[108]=a[113]=a[118]=a[144]=a[149]=a[154]=1
  a[115]=.232
  alignMobile(a,!!who)
  const mobile=new Vector3(-a[155],a[147],a[151]).multiplyScalar(100)
  const pos=(id:number)=>new Vector3().fromArray(bones[id].pos)
  const [yaw,pitch,twist,d1,d2,d3,mc,mp,mr]=values(who?'Small':'Large')
  for(const tap of [0,.5,1])for(const drag of [-1,1]){
   const q=[rot(Z,yaw).multiply(rot(Y,pitch)).multiply(rot(Z,twist)),
    rot(X,-d1),rot(X,-d2),rot(X,-d3),
    rot(Z,mc+drag*.036).multiply(rot(Y,mp+tap*(who?.14:.029))).multiply(rot(X,mr))]
   const warp=(p:Vector3,j:number):Vector3=>{
    if(j<19)return p
    const t=pos(j)
    return warp(p.sub(t).applyQuaternion(q[j-19]).add(t),bones[j].parent)
   }
   let minimum=9,n=0
   for(let j=0;j<mesh.coords.length/5;j++){
    const i=4*j,k=5*j
    const id=b!.joints[i],weight=b!.weights[i+1]
    if(id<19||mesh.tags[i+3]!==1)continue
    const rest=new Vector3(-mesh.coords[k+2],mesh.coords[k],mesh.coords[k+1]).multiplyScalar(100)
    const pt=warp(rest.clone(),id)
    if(weight>0)pt.lerp(warp(rest,b!.joints[i+1]),weight)
    const {x,y,z}=pt.sub(pos(19)).sub(mobile)
    const margin=Math.max(Math.abs(x+.05)-.5,Math.abs(y)-3.81,Math.abs(z)-7.51)
    minimum=Math.min(minimum,margin)
    if(margin<.251)n++
    if(y>-.3&&z>4.29)assert.ok(x<-.53||x>1.01||y>3.81)
   }
   assert.ok(minimum>=-.012,'clearance '+minimum)
   assert.ok(n>4,'holding device, not hovering')
  }
 }
})
