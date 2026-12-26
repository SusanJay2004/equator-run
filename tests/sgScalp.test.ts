import {test} from 'node:test'
import {headForm} from '../src/sg/portrait'
import {M} from '../src/sg/costume'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {refine,unpackFaces} from '../src/sg/facialMesh'
import {scalp} from '../src/sg/scalp'
import {Batch,type V,sub,unit,scale} from '../src/geometry'
import {Salon} from '../src/sg/groom'

const data=unpackFaces(readFileSync('assets/sg/portraits.mesh'))
test('The scalp sampler follows each profile at the forehead, temple, crown and nape',()=>{
 for(let i=0;i<4;i++){
  const {points,faces}=refine(data.heads.points[i],data.heads.quads)
  const surface=scalp(points,faces)
  let samples=0,worst=0
  for(let j=0;j<points.length;j+=5){
   const p=scale(points[j],1000)
   if(p[1]<135||p[1]<162&&p[2]<-40)continue
   const d=unit(sub(p,[0,116,6]))
   const q=surface(d)
   worst=Math.max(worst,Math.hypot(...sub(q,p)))
   const tip=surface(d,3)
   assert.ok(Math.abs(Math.hypot(...sub(tip,q))-3)<.0001)
   samples++
  }
  assert.ok(samples>20&&worst<.031,'hairline '+i+' / '+samples+' / '+worst+' mm')
  for(const axis of [[1,.39,.1],[-1,.42,-.09],[0,1,0],[0,-.31,1]] as V[]){
   const d=Math.hypot(...sub(surface(unit(axis)),[0,116,6]))
   assert.ok(d>64&&d<126,'extent '+i+' / '+axis+' / '+d)
  }
 }
})

test('the ponytail has continuous hair under the flyaways even in the simplified portrait',()=>{
 for(const fine of [false,true]){
  const parts=headForm(2,data,fine)
  try{
   const g=parts[1],v=g.getAttribute('position'),k=g.getAttribute('surface'),index=g.index!
   for(const angle of [0,.4,.94,1.43]){
    const c=Math.cos(angle),s=Math.sin(angle)
    const row=new Uint8Array(161)
    const x=(i:number)=>v.getX(i)*c+v.getZ(i)*s
    const y=.236
    for(let i=0;i<index.count;i+=3){
     const a=index.getX(i),b=index.getX(i+1),d=index.getX(i+2)
     if(k.getX(a)!==M.hair||Math.max(v.getY(a),v.getY(b),v.getY(d))<y)continue
     let lo=Infinity,hi=-Infinity
     for(const [u,t] of [[a,b],[b,d],[d,a]]){
      const h=v.getY(u),r=v.getY(t)
      if((h<y)===(r<y))continue
      const at=x(u)+(x(t)-x(u))*(y-h)/(r-h)
      lo=Math.min(lo,at);hi=Math.max(hi,at)
     }
     if(lo<hi)for(let j=Math.max(0,Math.ceil(lo*2000+80));j<=Math.min(160,hi*2000+80);j++)row[j]=1
    }
    assert.ok(row.every(Boolean),'opening in the upper hair silhouette '+[angle,fine,row.filter(p=>!p).length])
   }
  }finally{parts.forEach(g=>g.dispose())}
 }
})

test('Fine ribbons sit above the outer half of a lock on the brow, crown and temples',()=>{
 // Each stroke is tangent to a different side of the head. Ignore the
 // buried roots and loose tips when measuring the outward-facing fan.
 for(const [axis,sign] of [[2,-1],[1,1],[0,-1],[0,1]]){
  const b=new Batch(),s=new Salon(0,b,true)
  for(let i=0;i<12;i++){
   const path=[-48,-24,-4,23,45].map(a=>{
    const p:V=[0,123,14]
    p[axis]+=sign*102
    p[(axis+1)%3]+=a
    return p
   })
   if(i%2)path.reverse()
   s.lock(path,8,4,0x37282c,.16,17)
  }
  const geo=b.geometry()
  const p=geo.getAttribute('position'),uv=geo.getAttribute('uv'),kind=geo.getAttribute('surface')
  let samples=0,outer=0
  for(let i=0;i<p.count;i++){
   if(kind.getX(i)!==M.braid||uv.getY(i)<.2||uv.getY(i)>.83)continue
   const v=[p.getX(i),p.getY(i),p.getZ(i)]
   samples++
   if((v[axis]-[0,.123,.014][axis])*sign>.102)outer++
  }
  geo.dispose()
  assert.ok(samples>500)
  assert.ok(outer/samples>.862,'ribbon exposure '+[axis,sign,outer,samples])
 }
})
