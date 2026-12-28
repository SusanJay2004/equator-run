import {BufferGeometry,Float32BufferAttribute,Vector3} from 'three'
import {bone,coat} from '../../src/animalRig'
import {RNG} from '../../src/math'

type V={p:Vector3,n:Vector3,u:number,v:number,c:Vector3,j:number,k:number,w:number,m:number}
const fine=(m:number)=>m===coat.fur||m===coat.tabby||m===coat.velvet
function mid(a:V,b:V):V{
 const p=a.p.clone().lerp(b.p,.5),n=a.n.clone().add(b.n).normalize()
 const d=b.p.clone().sub(a.p)
 // Evaluate a cubic edge from its two projected control handles. Endpoints
 // shared by different patches give exactly the same midpoint at UV seams.
 if(a.n.dot(b.n)>.08){
  p.addScaledVector(a.n,-.116*d.dot(a.n)).addScaledVector(b.n,.116*d.dot(b.n))
 }
 if(n.lengthSq()<.5)n.copy(a.n)
 return {...a,p,n,c:a.c.clone().lerp(b.c,.5),u:(a.u+b.u)*.5,v:(a.v+b.v)*.5,w:(a.w+b.w)*.5}
}
export function pile(g:BufferGeometry,cat:boolean){
 const rng=new RNG(cat?18723:61821),a=g.attributes,source:V[]=[],smooth=new Map<string,{ink:Vector3,count:number,list:V[]}>()
 const p:number[]=[],n:number[]=[],t:number[]=[],uv:number[]=[],boneIds:number[]=[],s:number[]=[],idx:number[]=[]
 for(let i=0;i<a.position.count;i++){
  const v:V={p:new Vector3().fromBufferAttribute(a.position,i),n:new Vector3().fromBufferAttribute(a.normal,i).normalize(),
   c:new Vector3().fromBufferAttribute(a.tint,i),u:a.uv.getX(i),v:a.uv.getY(i),j:a.jointPair.getX(i),k:a.jointPair.getY(i),
   w:a.jointPair.getZ(i),m:a.surface.getX(i)}
  if(v.n.lengthSq()<.5)v.n.set(0,1,0)
  source.push(v)
  if(fine(v.m)&&v.j<=bone.head){
   const key=v.j+'/'+[...v.p].map(x=>Math.round(x*1e5)).join(':')
   let d=smooth.get(key)
   if(!d){d={ink:new Vector3(),count:0,list:[]};smooth.set(key,d)}
   d.ink.add(v.c);d.list.push(v);d.count++
  }
 }
 for(const {ink,count,list} of smooth.values()){
  ink.multiplyScalar(1/count)
  for(const v of list)v.c.lerp(ink,cat?.53:.986)
 }
 const write=(a:V)=>{
  idx.push(s.length)
  p.push(...a.p);n.push(...a.n);t.push(...a.c);uv.push(a.u,a.v);boneIds.push(a.j,a.k,a.w);s.push(a.m)
 }
 const knots=new Map<V,number>()
 const shared=(a:V)=>{
  const i=knots.get(a)
  if(i===undefined){knots.set(a,s.length);write(a)}else idx.push(i)
 }
 // Scatter in surface area, independent of UV layout and triangle density.
 function patch(a:V,b:V,d:V){
  shared(a);shared(b);shared(d)
  if(!fine(a.m))return
  const edge=b.p.clone().sub(a.p),cross=edge.cross(d.p.clone().sub(a.p)),area=.5*cross.length()
  const count=Math.floor(area*(cat?71000:58400)+rng.next())
  for(let j=0;j<count;j++){
   const u=Math.sqrt(rng.next()),y=rng.next()*u,x=1-u,z=u-y
   const sample=(k:'p'|'n'|'c')=>a[k].clone().multiplyScalar(x).addScaledVector(b[k],y).addScaledVector(d[k],z)
   const root=sample('p'),normal=sample('n').normalize()
   if(normal.lengthSq()<.5)continue
   const head=a.j===bone.head||a.j===bone.jaw
   const flow=new Vector3(rng.range(-.266,.266),rng.range(-.31,.153),1)
   if(a.j>=bone.limb)flow.set(flow.x,-1,rng.range(-.23,.23))
   if(head)flow.x+=root.x*7
   flow.addScaledVector(normal,-flow.dot(normal)).normalize()
   const side=new Vector3().crossVectors(normal,flow).normalize()
   if(side.lengthSq()<.49)continue
   const len=(cat?.0109:.0073)*(head?.537:a.j>=bone.limb?.575:1)*rng.range(.71,1.36)
   const dark=rng.range(.712,1.14)
   const shaft:V={...a,n:normal.clone().addScaledVector(side,rng.range(-.12,.125)).normalize(),
    w:a.w*x+b.w*y+d.w*z,c:sample('c').multiplyScalar(dark).clampScalar(0,1)}
   side.multiplyScalar(rng.range(.000413,.000926))
   const base=root.clone().addScaledVector(normal,-.00054)
   shaft.p=base.clone().add(side);write(shaft)
   shaft.p=base.sub(side);write(shaft)
   shaft.p=root.addScaledVector(flow,len).addScaledVector(normal,len*rng.range(.325,.793))
   shaft.c.multiplyScalar(1.144).addScalar(.018).clampScalar(0,1);write(shaft)
  }
 }
 const ix=g.index!
 for(let j=0;j<ix.count;j+=3){
  const a=source[ix.getX(j)],b=source[ix.getX(j+1)],c=source[ix.getX(j+2)]
  if(!fine(a.m)){patch(a,b,c);continue}
  const ab=mid(a,b),bc=mid(b,c),ca=mid(c,a)
  patch(a,ab,ca);patch(ab,b,bc);patch(ca,bc,c);patch(ab,bc,ca)
 }
 const dst=new BufferGeometry()
 for(const [k,f,step] of [['position',p,3],['normal',n,3],['uv',uv,2],['tint',t,3],['surface',s,1],['jointPair',boneIds,3]] as const){
  dst.setAttribute(k,new Float32BufferAttribute(f,step))
 }
 dst.setIndex(idx)
 return dst
}
