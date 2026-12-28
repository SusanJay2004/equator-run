import test from 'node:test'
import assert from 'node:assert/strict'
import {Batch} from '../../src/geometry'
import type {Front,Unit} from '../../src/sg/shopPlan'
import {merchandise} from '../../src/sg/merchandise'
import {F} from '../../src/sg/fabric'
import {displayCell,merchants} from '../../src/sg/tenants'
function bay(title:string,depth:number,width:number,seed:number){
 const unit:Unit={x:0,width,seed,brand:merchants.indexOf(title),left:0,right:0,clearance:2.45,interior:1,title}
 const row:Front={x:0,y:0,z:0,span:width,height:3.82,soffit:5.182,depth,yaw:0,seed,overhang:1.08,clearance:unit.clearance,units:[unit]}
 assert.ok([2,3,5,6,10,13,14,15,18,22].includes(displayCell(unit.brand,title)))
 const b=new Batch()
 merchandise(b,new Batch(),row,unit)
 return b.pack()
}
test('boutique dummies wear tailored shoulders, visor, inset cuffs and shoes inside their shop windows',()=>{
 const lengths=new Set<number>()
 for(const title of ['VELUM','ARK 01','ULTRA']){
  for(let i=0;i<18;i++){
   const depth=i<9?.827:2.04,w=i%2?7.13:10.333
   const {coords:c,tags:t,dirs:n,indices}=bay(title,depth,w,i*2871+1)
   let high=0,visor=0,hem=0,boots=0,head=0,verge=0
   lengths.add(indices.length)
   for(let j=0;j<c.length/5;j++){
    const y=c[j*5+1],z=c[j*5+2],id=t[j*4+3]
    assert.ok(Math.abs(Math.hypot(n[3*j],n[3*j+1],n[3*j+2])-127)<1.37)
    if(z<0){assert.ok(z>=-.16);continue}
    assert.ok(z>=.01&&z<=depth-.001,'outside bay '+z+' at depth '+depth)
    if(id===F.strip&&y>1.97)visor++
    if(id===F.strip&&y>1.1&&y<1.93)hem++
    if(id===F.rubber&&y<.637)boots++
    if(id===F.porcelain&&y>2)head++
    if(y>.66&&y<1.89&&id===F.cloth)verge++
    if(id===F.porcelain)high=Math.max(high,y)
   }
   assert.ok(visor>10&&head>96,'seamless visor and porcelain shell')
   assert.ok(hem>18&&boots>12&&verge>520,'cuffs and footwear')
   assert.ok(high>2.16&&high<2.33)
   assert.ok(indices.length<14040,'static display triangle cost '+indices.length/3)
   assert.ok(c.every(Number.isFinite))
  }
 }
 assert.ok(lengths.size>=3)
})
test('electronics screens and books each sample three distinct inset pictures, never crossing an atlas seam',()=>{
 for(const store of ['HELIOS','RELAY','远洋书局','照相馆']){
  const {coords:c,tags:t}=bay(store,1.36,8.76,8192)
  const cells=new Set<number>()
  for(let i=0;i<c.length/5;i++){
   if(t[4*i+3]!==204&&t[4*i+3]!==205)continue
   const u=c[i*5+3]*4,v=c[i*5+4]*4
   assert.ok(u>0&&v>0&&u<4&&v<4)
   for(const a of [u,v])assert.ok(Math.abs(a-Math.round(a))>.004)
   cells.add(Math.floor(u)+4*Math.floor(v))
  }
  assert.equal(cells.size,3,store)
 }
})
test('cups, spouts, camera lenses and flacons stay on the shop side of the glass',()=>{
 for(const store of ['RELAY','照相馆','KOPI LAB','SOLSTICE','SURI','远洋书局'])for(const width of [5.1,11,13.21]){
  const d=.827
  const {coords:c,indices}=bay(store,d,width,317)
  for(let i=0;i<c.length/5;i++){
   const z=c[i*5+2],x=c[i*5]
   assert.ok(z>-.159&&z<d&&Math.abs(x)<width/2,'outside shop '+store+' '+z+' '+x)
   if(c[i*5+1]<1.22)assert.ok(z>0)
  }
  assert.ok(indices.length<8100)
 }
})
test('shop displays are stable across cell reloads and vary by address',()=>{
 const a=bay('ULTRA',1.24,9.74,11921),b=bay('ULTRA',1.24,9.74,11921)
 assert.deepEqual(a,b)
 assert.notDeepEqual(a.coords,bay('ULTRA',1.24,9.74,11922).coords)
})
