import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {Performer} from '../src/sg/performer'
import {C} from '../src/sg/cut'
import {unpackFaces} from '../src/sg/facialMesh'
import {grip,placeHands,ribcage} from '../src/sg/grip'
import type {Fabric} from '../src/sg/fabric'
import type {Lettering} from '../src/sg/wordmarks'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
const words={map:new Map()} as unknown as Lettering
const cloth={standard:new T.MeshBasicMaterial(),d:{u:{}}} as unknown as Fabric

test('Both gloves wrap the grip at the finger pads while the thumb opposes them',()=>{
 for(let id=0;id<4;id++){
  const m=new Performer(id,cloth,words,data,false)
  const g=m.body.geometry,p=g.getAttribute('position'),kind=g.getAttribute('surface')
  const point=new T.Vector3(),spin=new T.Quaternion()
  for(const side of [-1,1]){
   const pivot=new T.Vector3(.219*side,1.273,-.287)
   spin.setFromEuler(new T.Euler(1.43,.12,.148*side))
   const inv=spin.clone().invert()
   m.pose({clock:.144,phase:.22,speed:0})
   ribcage(m)
   placeHands(m,side<0?0:1,pivot,spin)
   m.group.updateMatrixWorld(true);m.skeleton.update()
   let tips=0,radius=0,tail=0,thumb=0,opposition=0
   for(let j=0;j<p.count;j++){
    if(kind.getX(j)!==C.glove||p.getX(j)*side<0)continue
    const h=.90-p.getY(j),z=p.getZ(j)
    const tip=h>(id%2?.169:.153),pad=h>.075&&z<(id%2?-.06:-.048)
    if(!tip&&!pad)continue
    point.fromBufferAttribute(p,j)
    m.body.applyBoneTransform(j,point).sub(pivot).applyQuaternion(inv)
    const r=Math.hypot(point.x,point.y)
    if(tip){tips++;radius+=r;tail=Math.max(r,tail)}
    if(pad){thumb++;opposition+=point.z}
   }
   const label=JSON.stringify({id,side,thumb,tips,r:radius/tips,max:tail,z:opposition/thumb})
   assert.ok(tips>5&&thumb>5,label)
   assert.ok(radius/tips>.014&&radius/tips<.042&&tail<.055,label)
   assert.ok(opposition/thumb>-.055&&opposition/thumb<-.008,label)
  }
  m.dispose()
 }
})

test('Skinning keeps the finger pads outside the core of each swept rubber grip',()=>{
 const bar=new T.Object3D()
 bar.position.set(0,1.295,-.354)
 bar.rotation.y=.11
 for(let id=0;id<4;id++){
  const m=new Performer(id,cloth,words,data,false)
  const g=m.body.geometry,p=g.getAttribute('position'),kind=g.getAttribute('surface')
  m.pose({clock:.311,phase:0,speed:0})
  grip(m,bar,.313,0,1.272,9)
  m.group.updateMatrixWorld(true);m.skeleton.update()
  const point=new T.Vector3()
  for(const side of [-1,1]){
   const axis=new T.Vector3(1,-side*.12,side*.333).normalize().applyQuaternion(bar.quaternion)
   const centre=new T.Vector3(side*.313,0,0).applyQuaternion(bar.quaternion).add(bar.position)
   const radius:number[]=[]
   for(let j=0;j<p.count;j++){
    if(kind.getX(j)!==C.glove||p.getX(j)*side<0)continue
    point.fromBufferAttribute(p,j)
    m.body.applyBoneTransform(j,point).applyMatrix4(m.body.matrixWorld).sub(centre)
    radius.push(point.addScaledVector(axis,-point.dot(axis)).length())
   }
   radius.sort((a,b)=>a-b)
   const quantile=(f:number)=>radius[Math.floor(radius.length*f)]
   const label=JSON.stringify({id,side,vertices:radius.length,min:radius[0],p05:quantile(.05),p15:quantile(.15)})
   assert.ok(radius.length>1200&&radius[0]>.011&&quantile(.05)>.016,label)
   assert.ok(quantile(.15)<.0235,label)
  }
  m.dispose()
 }
})


// Look up the open end of the sleeves, in the wrist's bind coordinates.
// Gloves are a separate mesh, hidden during a fist, so it must be the
// lining itself that closes the annulus. Test both hands of every cut.
test('Each cuff turns back onto the wrist without a clear ray through the garment',()=>{
 const target=new T.Vector3(),ray=new T.Ray()
 const probes=Array.from({length:24},(_,j)=>(j+.371)*Math.PI/12)
 for(let id=0;id<4;id++){
  const m=new Performer(id,cloth,words,data,true)
  const g=m.body.geometry,p=g.getAttribute('position'),material=g.getAttribute('surface')
  const index=g.getIndex()!.array
  for(const side of [-1,1]){
   const center=m.cut.ax*side
   const fabric:T.Triangle[]=[]
   for(let i=0;i<index.length;i+=3){
    const n=index[i],h=p.getY(n),k=material.getX(n)
    if(h<.852||h>.94||k===C.palm||k===C.glove||Math.abs(p.getX(n)-center)>.066)continue
    const pt=(j:number)=>new T.Vector3().fromBufferAttribute(p,index[i+j])
    fabric.push(new T.Triangle(pt(0),pt(1),pt(2)))
   }
   let missed=0
   ray.direction.set(0,1,0)
   for(const r of [.012,.021,.027])for(const a of probes){
    ray.origin.set(center+r*Math.cos(a),.847,r*Math.sin(a))
    if(!fabric.some(t=>ray.intersectTriangle(t.a,t.b,t.c,true,target)&&target.y<.925))missed++
   }
   assert.equal(missed,0,'cuff opening '+id+' side '+side)
  }
  m.dispose()
 }
})
