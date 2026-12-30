import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Batch} from '../../src/geometry'
import {aftLounge} from '../../src/sg/mako'

test('the launch has broad upholstered panels with supported edges, free of the motors and side walkways',()=>{
 const b=new Batch()
 aftLounge(b)
 const {coords,indices}=b.pack()
 assert.ok(b.count<24000)
 for(let k=0;k<coords.length;k+=5){
  const x=coords[k],y=coords[k+1],z=coords[k+2]
  assert.ok(Number.isFinite(x+y+z)&&z>=1.54&&z<4.692&&Math.abs(x)<1.382)
 }
 // Cast a ribbon of vertical rays over the backrest and the two sun pads.
 // A continuous cushion holds its shape away from the actual panel joins.
 const heights=(z:number,limit:number)=>{
  const h=Array<number>(401).fill(-1)
  for(let i=0;i<indices.length;i+=3){
   const v=[0,1,2].map(j=>indices[i+j]*5)
   const left=Math.min(...v.map(k=>coords[k])),right=Math.max(...v.map(k=>coords[k]))
   const [l,m,n]=v
   const f=coords[m]-coords[l],d=coords[m+2]-coords[l+2]
   const g=coords[n]-coords[l],e=coords[n+2]-coords[l+2],det=f*e-g*d
   if(Math.abs(det)<1.e-9)continue
   for(let j=0;j<h.length;j++){
    const x=(j-200)*limit/200
    if(x<left||x>right)continue
    const u=((x-coords[l])*e-(z-coords[l+2])*g)/det
    const w=((z-coords[l+2])*f-(x-coords[l])*d)/det
    if(u>=-1.e-6&&w>=-1.e-6&&u+w<=1.000001)
     h[j]=Math.max(h[j],(1-u-w)*coords[l+1]+u*coords[m+1]+w*coords[n+1])
   }
  }
  return h
 }
 for(const [z,limit,min] of [[2.422,1.,1.717],[1.981,.98,1.215],[3.142,1.184,1.294],[4.23,1.184,1.294]]){
  const row=heights(z,limit)
  const crown=Math.max(...row)
  assert.ok(crown>min&&crown<(z===2.422?1.887:1.382),'profile '+z+' '+crown)
  const top=row.map(y=>y>crown-.019)
  const edges=top.filter((t,i)=>t&&!top[i-1]).length
  assert.ok(edges<=4&&top.filter(Boolean).length>=333,'unexpected ridges on '+z+' / '+edges)
 }
})
