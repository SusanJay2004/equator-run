import test from 'node:test'
import assert from 'node:assert/strict'
import {quaySites,quayLink,quayCurve,pierWalks,pierLights} from '../src/sg/southernPlan'

test('pier lights reach both edges of the walk without a lamp standard in the shelter',()=>{
 let distance=0
 for(const {points,half} of pierWalks)for(let j=1;j<points.length;j++){
  const len=Math.hypot(points[j][0]-points[j-1][0],points[j][1]-points[j-1][1])
  const n=Math.round(len/94),span=len/n
  const lamps=pierLights(len,half)
  assert.equal(lamps.filter(l=>l.shelter).length,n)
  for(const l of lamps){
   const dx=Math.abs(l.x%span-span/2)
   if(l.shelter)assert.ok(dx<.001)
   else{
    assert.ok(dx>6.01)
    assert.ok(Math.abs(l.z)>.88 && Math.abs(l.z)<half-.15)
   }
  }
  for(let x=0;x<len;x+=.25)for(const z of [0,half-.24,.24-half]){
   assert.ok(lamps.some(l=>Math.hypot(x-l.x,z-l.z,l.y)<.799*l.radius),'dark interval '+[j,x,z])
  }
  distance+=len
 }
 assert.ok(distance>1800)
})

test('cycle track, footway and kerbs meet the next bay on both lips of every quay bend',()=>{
 let length=0,count=0
 for(const plot of quaySites){
  const link=quayLink(plot)
  if(!link)continue
  const b=link.next,ca=Math.cos(plot.yaw),sa=Math.sin(plot.yaw)
  const end=(p:typeof plot,s:number,lane:number)=>({
   x:p.x+Math.cos(p.yaw)*s*(p.w*.5-.31)-Math.sin(p.yaw)*lane,
   z:p.z+Math.sin(p.yaw)*s*(p.w*.5-.31)+Math.cos(p.yaw)*lane
  })
  for(const side of [-2.923,-1.774,.52,1.65,2.923]){
   for(const t of [0,1]){
    const v=quayCurve(link,t,side),w=t?end(b,-1,side):end(plot,1,side)
    assert.ok(Math.hypot(plot.x+ca*v.x-sa*v.z-w.x,plot.z+sa*v.x+ca*v.z-w.z)<1e-5,plot.index+' mismatched lips')
   }
   let prev=quayCurve(link,0,side)
   for(let i=1;i<=200;i++){
    const q=quayCurve(link,i/200,side),r=quayCurve(link,i/200,side+.1)
    const dx=q.x-prev.x,dz=q.z-prev.z,len=Math.hypot(dx,dz)
    assert.ok((dx*(r.z-q.z)-dz*(r.x-q.x))>len*.081,'fold in link '+plot.index+' at '+i)
    if(side===1.65)length+=len
    prev=q
   }
  }
  count++
 }
 assert.equal(count,36)
 assert.ok(length>730&&length<905)
})
