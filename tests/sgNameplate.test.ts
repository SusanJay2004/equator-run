import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {C} from '../src/sg/cut'
import {castStyles} from '../src/sg/costume'
import {Performer} from '../src/sg/performer'
import {unpackFaces} from '../src/sg/facialMesh'
import type {Fabric} from '../src/sg/fabric'
import type {Lettering} from '../src/sg/wordmarks'

const faces=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const fabric={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric
const words={map:new Map(castStyles.map(q=>[q.tag,[0,0,1,1]]))} as unknown as Lettering

// A nameplate on the outside of the jacket must survive the same
// skeleton transforms and sleeve poses as in the street portraits.
function visibility(m:Performer,portrait:number){
 m.pose({clock:1.786,speed:0,phase:0,portrait,street:true})
 m.group.updateMatrixWorld(true);m.skeleton.update()
 const g=m.body.geometry,pos=g.getAttribute('position'),mat=g.getAttribute('surface')
 const ix=g.getIndex()!.array,points:T.Vector3[]=[],tags:T.Vector3[]=[]
 for(let j=0;j<pos.count;j++){
  if(pos.getY(j)<.647)continue
  const v=new T.Vector3().fromBufferAttribute(pos,j)
  const plate=mat.getX(j)===C.print&&Math.abs(v.x)<.173&&v.y>1.31&&v.y<1.456&&v.z<-.068
  m.body.applyBoneTransform(j,v)
  points[j]=v
  if(plate)tags.push(v)
 }
 const hits=new Set<string>(),hit=new T.Vector3(),ray=new T.Ray()
 const bounds=new T.Box3().setFromPoints(tags).expandByVector(new T.Vector3(.102,.03,.6))
 assert.ok(tags.length>35,castStyles[m.id].tag+' chest sample '+tags.length)
 const rays=[-.173,0,.173].map(x=>new T.Vector3(x,.024,-1).normalize())
 for(let j=0;j<ix.length;j+=3){
  const i=ix[j],a=points[i],b=points[ix[j+1]],c=points[ix[j+2]]
  if(!a||!b||!c||mat.getX(i)===C.print)continue
  if(!bounds.containsPoint(a)&&!bounds.containsPoint(b)&&!bounds.containsPoint(c))continue
  for(const [k,p] of tags.entries()){
   if(Math.min(a.y,b.y,c.y)>p.y+.012||Math.max(a.y,b.y,c.y)<p.y-.002)continue
   for(const [s,d] of rays.entries()){
    ray.set(p,d)
    if(ray.intersectTriangle(a,b,c,false,hit)&&hit.distanceToSquared(p)>1e-9)
     hits.add(k+'-'+s)
   }
  }
 }
 return {actor:castStyles[m.id].tag,portrait,pixels:tags.length*rays.length,occluded:hits.size}
}

test('Front jacket lettering remains above piping, shoulder and glove at three viewing angles',()=>{
 const rows=[]
 for(let id=0;id<4;id++){
  const m=new Performer(id,fabric,words,faces,true)
  for(const u of [0,.617,1])rows.push(visibility(m,u))
  m.dispose()
 }
 assert.deepEqual(rows.filter(r=>r.occluded),[])
})

// Start each ray on a coloured applique and look away from the limb.
// A hit on the underlying fabric in the first 8 mm is a visible break
// in the printed band. Restrict candidates to the same garment region.
function layer(m:Performer,phase:number){
 m.pose({clock:.317,speed:phase?9.41:0,phase,street:true,axisF:1,axisX:0})
 m.group.updateMatrixWorld(true);m.skeleton.update()
 const g=m.body.geometry,v=g.getAttribute('position'),mat=g.getAttribute('surface')
 const ix=g.index!.array,skin=g.getAttribute('skinIndex'),uv=g.getAttribute('uv')
 const waist=m.id===2?1.16:1.038
 const points:T.Vector3[]=[]
 const at=(i:number)=>points[i]??(points[i]=m.body.applyBoneTransform(i,new T.Vector3().fromBufferAttribute(v,i)))
 const area=(i:number)=>{
  const y=v.getY(i),x=Math.abs(v.getX(i)),j=skin.getX(i)
  if(j>=5&&j<=12&&y>=1.111&&y<1.338&&x>m.cut.ax+.016)return v.getX(i)>0?1:2
  if(j<=1&&m.id>=2&&Math.abs(y-waist)<.037&&v.getZ(i)>.035)return 3
  return 0
 }
 type Face=[T.Vector3,T.Vector3,T.Vector3]
 const parts=[0,1,2,3].map(()=>({samples:[] as Face[],under:[] as Face[]}))
 for(let k=0;k<ix.length;k+=3){
  const i=ix[k],group=area(i)
  if(!group)continue
  const code=mat.getX(i),hem=group===3,y=v.getY(i)
  // A plate maps V to height in metres. The piping beside it has a
  // separate cylindrical UV and its inward half is intentionally buried.
  const cover=hem?code===C.crest&&Math.abs(uv.getY(i)-y)<.00005&&Math.abs(y-waist)<.0081:
   code===C.leather&&y>1.169&&y<1.311
  const inner=code===C.nylon||code===C.knit||hem&&code===C.leather
  if(!cover&&!inner)continue
  const part=cover?parts[group].samples:parts[group].under
  part.push([at(i),at(ix[k+1]),at(ix[k+2])])
 }
 const hit=new T.Vector3(),ray=new T.Ray(),temp=new T.Vector3()
 return parts.map(({samples,under},part)=>{
  let hidden=0
  for(const [a,b,c] of samples){
   // garment.piece uses sculpt(..., rev=true) for its outward normal.
   ray.direction.subVectors(c,a).cross(temp.subVectors(b,a)).normalize()
   ray.origin.copy(a).add(b).add(c).multiplyScalar(1/3)
   for(const [l,u,v] of under){
    if(l.distanceToSquared(ray.origin)>.005)continue
    if(ray.intersectTriangle(l,u,v,false,hit)&&hit.distanceToSquared(ray.origin)<.008**2){hidden++;break}
   }
  }
  return {part,n:samples.length,hidden}
 })
}

test('Elbow patches and rear hem stay clear of the undersuit at rest and mid-stride',()=>{
 const blocked=[]
 for(const id of [0,2,3])for(const fine of [false,true]){
  const actor=new Performer(id,fabric,words,faces,fine)
  try{
   for(const phase of [0,.61,2.4]){
    const checks=layer(actor,phase)
    assert.ok(checks[1].n>100&&checks[2].n>100&&(!id||checks[3].n>8))
    for(const {part,n,hidden} of checks)if(hidden)blocked.push([id,fine,phase,part,n,hidden].join('/'))
   }
  }finally{actor.dispose()}
 }
 assert.deepEqual(blocked,[])
})
