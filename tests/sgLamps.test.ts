import {test} from 'node:test'
import assert from 'node:assert/strict'
import {composite,dimensions,G} from '../src/sg/bodies'
import type {Lettering} from '../src/sg/wordmarks'
import type {BatchData} from '../src/geometry'

const models=[1,2,4,5,6,7,14,15,16,17]
const words={map:{get:()=>[.1,.2,.6,.9]}} as unknown as Lettering

function box(mesh:BatchData,tag:number,sign:number){
 const {coords,tags}=mesh
 let l=Infinity,h=-Infinity,r=0
 for(let j=0;j<tags.length/4;j++){
  if(tags[j*4+3]!==tag||coords[j*5+2]*sign<1.52)continue
  l=Math.min(l,coords[j*5+1]);h=Math.max(h,coords[j*5+1]);r=Math.max(r,Math.abs(coords[j*5]))
 }
 return [l,h,r]
}

test('headlights, stop lights and turn repeaters survive changes of detail',()=>{
 for(const id of models){
  const d=dimensions(id)
  const levels=[0,1,2].map(lod=>composite(d,words,lod,true).pack())
  for(const [tag,sign] of [[G.head,-1],[G.tail,1],[G.brake,1],[G.turn,1],[G.turn,-1]]){
   const high=box(levels[0],tag,sign)
   assert.ok(high[2]>.4,'inboard lights '+[id,tag,sign])
   for(const [j,m] of levels.entries()){
    const at=box(m,tag,sign)
    assert.ok(at[0]>d.sill&&at[1]<d.height)
    for(let k=0;k<3;k++)assert.ok(Math.abs(high[k]-at[k])<.052,'discontinuous signal '+[id,tag,sign,j,...high,...at])
   }
  }
 }
})
test('patrol front, rear and rooftop lights are visible without a high-detail rig',()=>{
 const requests:string[]=[]
 const signs={map:{get:(s:string)=>{requests.push(s);return [.1,.2,.6,.9]}}} as unknown as Lettering
 for(const lod of [0,1,2]){
  const car=composite(dimensions(6),signs,lod).pack()
  for(const tag of [G.red,G.blue]){
   for(const dir of [-1,1])assert.ok(box(car,tag,dir)[2]>.231,'emergency lamp '+dir+' level '+lod)
   assert.ok(car.tags.some((v,i)=>i%4===3&&v===tag&&car.coords[(i-3)/4*5+1]>1.425))
  }
 }

 assert.ok(requests.filter(n=>n==='POLICE').length>=4)
})

test('front grilles and rear diffusers never cover the registration text',()=>{
 for(const id of models){
  const d=dimensions(id),{coords,tags,indices}=composite(d,words,0,true).pack()
  for(const side of [-1,1]){
   const pos=(j:number)=>coords[j*5+2]*side
   const tag=side<0?249:250
   const digits=[] as number[]
   for(let j=0;j<tags.length/4;j++)if(tags[j*4+3]===tag&&pos(j)>d.half)digits.push(j)
   assert.ok(digits.length>=4)
   const z=pos(digits[0]),cy=digits.reduce((sum,i)=>sum+coords[i*5+1],0)/digits.length
   for(let i=0;i<indices.length;i+=3){
    const a=indices[i],b=indices[i+1],c=indices[i+2]
    if(Math.max(pos(a),pos(b),pos(c))<=z+.0001||tags[a*4+3]===tag)continue
    const x=coords[5*a],y=coords[5*a+1],u=coords[5*b]-x,v=coords[5*b+1]-y,f=coords[5*c]-x,g=coords[5*c+1]-y
    const det=u*g-v*f
    if(Math.abs(det)<1e-10)continue
    for(let h=cy-.044;h<cy+.05;h+=.022)for(let t=-.184;t<.191;t+=.023){
     const p=((t-x)*g-(h-y)*f)/det,q=((h-y)*u-v*(t-x))/det
     if(p<0||q<0||p+q>1)continue
     const reach=pos(a)+(pos(b)-pos(a))*p+(pos(c)-pos(a))*q
     assert.ok(reach<=z,'plate covered '+[id,side,reach-z])
    }
   }
  }
 }
})
