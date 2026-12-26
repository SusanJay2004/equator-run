import {Batch,V} from '../geometry'
import {smooth,lerp,cos,sin,TAU} from '../math'
import {M} from './costume'
import {refine,type Faces} from './facialMesh'

// Each lip has two opposed surfaces barely a millimetre apart. Weighting
// them by height alone glues the lips together in three of the four faces.
// Follow the quad loops across the visible red margin to the inner cheek,
// keeping both halves of the mouth attached at the corner.
const rimStarts=[
 [467,464,0],[509,508,.05],[468,465,.113],[474,473,.297],
 [520,521,.53],[537,538,.742],[554,555,1],[571,572,1],
 [588,589,1],[605,606,1],[622,623,1]
]
const loops=new WeakMap<Faces,number[][]>()
function aroundMouth(data:Faces){
 const prior=loops.get(data)
 if(prior)return prior
 const faces=data.heads.quads
 const adjacent=data.uv.map(()=>[] as number[][])
 for(const q of faces)for(const j of q)adjacent[j].push(q)
 const rings=rimStarts.map(([a,b])=>{
  const ring=[a]
  let prev=a,curr=b
  do{
   ring.push(curr)
   const near=adjacent[curr]
   const from=new Set(near.filter(q=>q.includes(prev)).flat())
   const next=near.map(q=>q[(q.indexOf(curr)+1)%4]).find(j=>!from.has(j))
   if(next===undefined||ring.length>38)throw RangeError('Lip contour')
   prev=curr;curr=next
  }while(curr!==a)
  if(ring.length!==38)throw RangeError('Lip vertex count')
  return ring
 })
 loops.set(data,rings)
 return rings
}
const shapes=new WeakMap<Faces,Map<number,V[]>>()
export function jawWeights(data:Faces,id:number,fine:boolean){
 let stored=shapes.get(data)
 if(!stored)shapes.set(data,stored=new Map())
 const key=id*2+Number(fine),cached=stored.get(key)
 if(cached)return cached
 const pts=data.heads.points[id],centre=pts[520][1]
 const weights:V[]=pts.map(([x,y,z])=>{
  const span=lerp(.011,.029,smooth(.016,.044,Math.abs(x)))
  const hinge=1-smooth(-.065,-.012,z)
  return [0,(1-smooth(centre-span,centre+span*.58,y))*(.364+.494*hinge),0]
 })
 const influence=[0,.012,.041,.093,.156,.241,.357,.489,.61,.723,.837,.948,1,.953,.851,.704,.441,.197,.083,0]
 for(const [ring,indices] of aroundMouth(data).entries()){
  for(let k=0;k<indices.length;k++){
   const i=indices[k],j=Math.min(k,38-k)
   const jaw=lerp(j>12?.938:-.118,.163,influence[j])
   const strength=ring<1?.781:ring<7?1:ring<9?.708:.314
   weights[i][1]=lerp(weights[i][1],jaw,strength)
   weights[i][2]=rimStarts[ring][2]
  }
 }
 const result=fine?refine(weights,data.heads.quads).points:weights
 stored.set(key,result)
 return result
}

// A shallow arc follows the upper dental ridge. Four incisors and two
// canines are visible on open vowels. Shade them inside the lip shadow.
export function incisors(batch:Batch,head:V[]){
 const y=head[520][1],z=head[554][2]+.0003
 const signPow=(q:number)=>Math.sign(q)*Math.pow(Math.abs(q),.574)
 for(const side of [-1,1])for(let i=0;i<3;i++){
  const x=[4.14,11.84,18.5][i]*side
  const w=[4.15,3.59,3.24][i]
  const base=[-2.44,-1.99,-1.88][i]
  const place=(u:number,v:number)=>{
   const a=TAU*u
   const r=1-.237*(1-smooth(0.,.17,v))-.079*smooth(.73,1.,v)
   const dx=signPow(cos(a))*r*w
   const xx=x+dx
   const arch=.0141*xx*xx,corner=i===2?.061*dx*dx:.018*dx*dx
   return [xx*.001,y+(base+9*v+corner)*.001,z+.001*(2.28+arch+2.28*signPow(sin(a))*r)] as V
  }
  const sections=[0,.041,.139,.646,1]
  for(let n=0;n<12;n++){
   const u=n/12,v=(n+1)/12
   for(let k=0;k<sections.length-1;k++){
    const a=sections[k],b=sections[k+1]
    const colour=[0xaea298,0xcdbfb3,0xb6a999][i]
    batch.quad(place(u,a),place(u,b),place(v,b),place(v,a),colour,M.enamel,[u,a,v,b])
   }
   batch.tri([x*.001,y+base*.001,z+.001*(2.28+.0141*x*x)],place(u,0),place(v,0),0xa09891,M.enamel)
  }
 }
}
