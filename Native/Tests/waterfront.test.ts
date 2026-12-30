import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Studio,type Monuments} from '../../src/sg/atelier'
import * as quay from '../../src/sg/southern'
import {F} from '../../src/sg/fabric'
import {loadCity} from '../../tools/sg/read'
import {quaySites,quayLink,quayCurve} from '../../src/sg/southernPlan'

test('south quay footprints keep the roads, shoreline and neighbouring plots open',()=>{
 const a=loadCity(),issues:string[]=[]
 const hulls=quaySites.map(({x,z,w,d,yaw})=>{
  const c=Math.cos(yaw),s=Math.sin(yaw)
  return {x,z,u:{x:c,z:s,r:w/2},v:{x:-s,z:c,r:d/2}}
 })
 for(const [i,b] of hulls.entries()){
  const {x,z,u,v}=b,ground=a.height.y(x,z)
  for(const [j,n] of hulls.slice(0,i).entries()){
   if(![u,v,n.u,n.v].some(ax=>{
    const reach=(h:typeof b)=>Math.abs(ax.x*h.u.x+ax.z*h.u.z)*h.u.r+Math.abs(ax.x*h.v.x+ax.z*h.v.z)*h.v.r
    return Math.abs((n.x-x)*ax.x+(n.z-z)*ax.z)>reach(b)+reach(n)+1.5
   }))issues.push('neighbours '+i+' / '+j)
  }
  const nu=Math.ceil(u.r),nv=Math.ceil(v.r)
  outer:for(let l=-nu;l<=nu;l++)for(let k=-nv;k<=nv;k++){
   const px=x+l*u.r/nu*u.x+k*v.r/nv*v.x,pz=z+l*u.r/nu*u.z+k*v.r/nv*v.z
   const {road,d}=a.distanceToStreet(px,pz,25,()=>true)
   const h=a.height.y(px,pz)
   // Tree roots in a park follow each patch of ground. Built plots share a slab.
   const slope=['park','meadow','shore','verge'].includes(quaySites[i].use)
   const rise=slope?Math.hypot(a.height.y(px+1,pz)-h,a.height.y(px,pz+1)-h):h-ground
   const fail=a.water(px,pz)?'water':road&&d<road.width/2+3?'road':Math.abs(rise)>(slope?.134:.24)?'grade '+rise:''
   if(fail){issues.push([i,fail,px,pz].join(' '));break outer}
  }
 }
 assert.deepEqual(issues,[])
})

test('the old freight lines retain seaward access and the gardens stop short of tower footprints',()=>{
 const city=loadCity()
 let length=0
 for(const path of quaySites){
  const link=quayLink(path)
  if(!link)continue
  const c=Math.cos(path.yaw),s=Math.sin(path.yaw),n=Math.ceil(link.length/.488)
  for(let j=0;j<=n;j++)for(let side=-4;side<=4;side+=.5){
   const pos=quayCurve(link,j/n,side)
   const x=path.x+c*pos.x-s*pos.z,z=path.z+s*pos.x+c*pos.z
   const {road,d}=city.distanceToStreet(x,z,25,()=>true)
   const label=['join',path.index,side,x,z].join(' ')
   assert.ok(!city.water(x,z),'wet '+label)
   assert.ok(!road||d>road.width*.5+2.5,'road '+label)
   const y=city.height.y(x,z)
   assert.ok(Math.hypot(city.height.y(x+1,z)-y,city.height.y(x,z+1)-y)<.134,'rise '+label)
   for(const t of city.cell(x,z).towers){
    assert.ok(x<t.left-2||x>t.right+2||z<t.top-2||z>t.bottom+2,'tower '+t.id+' at '+label)
   }
  }
  length+=link.length
 }
 assert.ok(length>740)
 const beds=quaySites.filter(p=>p.use==='shore')
 assert.ok(beds.reduce((l,p)=>l+p.w,0)>5850,'missing promenade')
 const districts=new Set(beds.map(p=>p.stretch))
 assert.equal(districts.size,9)
 for(const b of beds){
  const c=Math.cos(b.yaw),s=Math.sin(b.yaw)
  for(let j=-b.w*.5;j<=b.w*.5;j+=2)for(let u=-b.d*.5;u<=b.d*.5;u+=2){
   const x=b.x+c*j-s*u,z=b.z+s*j+c*u
   for(const t of city.cell(x,z).towers){
    assert.ok(x<t.left-2||x>t.right+2||z<t.top-2||z>t.bottom+2,'tower '+t.id+' over garden '+b.index)
   }
  }
 }
})

test('shaded connections keep cross streets, shore paths and roof access clear',()=>{
 const atlas=loadCity()
 const beds=quaySites.filter(p=>p.use==='verge')
 assert.ok(beds.length>=55)
 let reach=0
 for(const p of beds){
  reach+=p.w
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  for(let i=-p.w/2;i<=p.w/2;i+=2)for(let j=-p.d/2;j<=p.d/2;j+=2){
   const x=p.x+c*i-s*j,z=p.z+c*j+s*i
   for(const t of atlas.cell(x,z).towers)
    assert.ok(x<t.left-3||x>t.right+3||z<t.top-3||z>t.bottom+3,'tower '+t.id+' at '+p.index)
  }
 }
 assert.ok(reach>=8000)
})

test('covered courts leave room to play, with a rim at 3.05 metres and a clear runoff',()=>{
 const yards=quaySites.filter(p=>p.use==='court')
 assert.equal(yards.length,4)
 const model={r:{a:loadCity()},l:{put(){}},w:{name(){}}} as unknown as Monuments
 for(const p of yards){
  const n=Math.floor(p.w/39)
  const q=new Studio(model,{} as Studio['chunk'])
  quay.courtYard(q,p,false)
  const mesh=q.b.geometry(),v=mesh.getAttribute('position'),m=mesh.getAttribute('surface')
  let solar=0
  for(let j=0;j<n;j++){
   const centre=(j-(n-1)*.5)*p.w/n
   const hoops=new Set<number>()
   let lines=0,abrasive=0
   const screens=new Set<number>()
   for(let k=0;k<v.count;k++){
    const x=v.getX(k)-centre,y=v.getY(k)-.102,z=v.getZ(k),ax=Math.abs(x),az=Math.abs(z)
    if(m.getX(k)===F.solar&&y>7)solar++
    if(ax>17.26&&ax<17.97&&az<9&&y>3.9&&m.getX(k)===F.steel)screens.add(Math.sign(x))
    if(ax>15.12||az>9.5)continue
    if(y>=-.001&&y<.025&&m.getX(k)===F.acrylic)abrasive++
    if(Math.abs(ax-12.425)<.25&&az<.25&&Math.abs(y-3.05)<.024)hoops.add(Math.sign(x))
    if(y>0&&y<.024&&m.getX(k)===F.paint)lines++
    if(y>.04&&y<2.4)assert.fail('obstruction at '+[p.index,j,x,y,z].join(','))
   }
   assert.equal(hoops.size,2)
   assert.ok(lines>175,'missing markings')
   assert.ok(abrasive>=8,'metal paint on court')
   assert.equal(screens.size,2,'missing ball stop')
  }
  assert.ok(solar>12,'no shade')
  mesh.dispose()
 }
})
