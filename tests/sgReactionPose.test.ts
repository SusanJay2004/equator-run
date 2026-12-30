import assert from 'node:assert/strict'
import {test} from 'node:test'
import {Parade,Walker} from '../src/sg/parade'
import {StreetEncounter} from '../src/sg/encounter'
import {cuts} from '../src/wardrobe'
import {GroundContacts} from '../src/sg/contacts'

const rig=new Parade(),contacts={put:()=>{}} as unknown as GroundContacts
const pos=(joint:number)=>Array.from({length:3},(_,index)=>rig.data[joint*12+index*4+3])
const gap=(a:number[],b:number[])=>Math.hypot(...a.map((x,j)=>x-b[j]))
const visitor=(seed:number):Walker=>({x:0,y:0,z:0,yaw:0,look:.03,speed:0,phase:0,seed})
test('a responder lowers the pelvis, turns onto the back, folds both knees, then stands',()=>{
 const street=new StreetEncounter({} as any)
 for(let j=0;j<16;j++){
  const w=visitor(j*112)
  const r=street.react(w,'fall',w,5)
  r.power=.67
  let min=Infinity,head=0,old:number[]|undefined
  for(let i=0;i<=150;i++){
   r.age=i/30
   rig.pose(w,0,j,2,i/30,contacts,j%4)
   const p=pos(0),q=pos(1),k=pos(3),l=pos(7)
   const ankle=pos(10)
   // The jaw is offset 25 mm towards the face. Include that offset in
   // the expected joint distance for each cut, including mid-fall.
   const neutral=Math.hypot(cuts[j][2]?.519:.515,.025)
   assert.ok(Math.abs(gap(q,p)-neutral*gap(k,ankle)/.364)<.00002)
   if(old)assert.ok(gap(q,old)<.233,'one frame head displacement '+gap(q,old))
   old=q
   assert.ok(Math.min(p[1],q[1],k[1],l[1],ankle[1])>.041)
   if(i===45){
    assert.ok(p[1]<.246&&q[1]<.282&&Math.abs(q[2]-p[2])>.43)
    assert.ok(Math.abs(k[1]-l[1])>.016)
   }
   min=Math.min(min,p[1])
   head=q[1]
  }
  assert.ok(min<.212&&head>1.22)
 }
})
test('a greeting lifts a palm and leaves both shoes supported',()=>{
 const street=new StreetEncounter({} as any)
 const w=visitor(1)
 const r=street.react(w,'hello',w,2.43)
 r.age=.844
 rig.pose(w,0,4,2,1,contacts,1)
 const k=9*12
 const palm=rig.data[k+7]-.24*rig.data[k+5]
 assert.ok(palm>pos(1)[1])
 assert.ok(pos(10)[1]<=.164&&pos(11)[1]<=.164)
})

test('At rest the back of the skull and both heels have weight on the pavement',()=>{
 const street=new StreetEncounter({} as any)
 const point=(joint:number,x:number,y:number,z:number)=>{
  const i=joint*12+4,t=rig.data
  return t[i]*x+t[i+1]*y+t[i+2]*z+t[i+3]
 }
 for(let j=0;j<16;j++)for(const power of [.12,.45,1])for(const turn of [-1,1]){
  const w=visitor(1238+j*311)
  const r=street.react(w,'fall',w,5)
  r.turn=turn;r.power=power;r.age=1.71
  const spots:number[][]=[]
  rig.pose(w,0,j,2,1.71,{put:(...position:number[])=>spots.push(position)} as unknown as GroundContacts,j%4)
  // Project an ellipsoid around the crown onto the ground normal.
  const t=rig.data
  const support=point(1,0,.131,.001)-Math.hypot(t[16]*.079,t[17]*.099,t[18]*.094)
  assert.ok(support>-.019&&support<.04,'head gap '+[j,power,turn,support])
  for(const i of [10,11]){
   const heel=point(i,0,-.117,.073)
   assert.ok(heel>-.005&&heel<.008,'heel gap '+[i,heel])
  }
  assert.ok(spots.length>=4)
 }
})
test('A gentle stumble keeps at least one foot near the ground until the pelvis comes down',()=>{
 const street=new StreetEncounter({} as any)
 for(let j=0;j<16;j++){
  const w=visitor(j*87)
  const r=street.react(w,'fall',w,5)
  r.power=.116
  for(let frame=0;frame<38;frame++){
   r.age=frame/60
   rig.pose(w,0,j,2,r.age,contacts,j%4)
   const t=rig.data
   const shift=(i:number)=>t[i+3]-.117*t[i+1]+.073*t[i+2]
   const gap=Math.min(shift(124),shift(136))
   assert.ok(gap>-.006&&gap<.012,'grounded heel '+[j,frame,gap])
  }
 }
})

test('Both heels touch the uphill and downhill sides of a sloped sidewalk',()=>{
 const street=new StreetEncounter({} as any)
 for(const yaw of [-3,-2.1,-.4,0,.62,1.24,2.38]){
  const w=visitor(10)
  w.yaw=yaw
  const r=street.react(w,'fall',w,5)
  r.turn=1;r.power=.75;r.age=1.71;r.slopeX=.097;r.slopeZ=-.084
  rig.pose(w,0,3,2,1.71,contacts,0)
  const t=rig.data
  const vertex=(n:number)=>t[n+3]-.117*t[n+1]+.073*t[n+2]
  for(const i of [120,132]){
   const gap=vertex(i+4)-vertex(i)*r.slopeX-vertex(i+8)*r.slopeZ
   assert.ok(gap>-.005&&gap<.008,'slope heel '+[i,gap])
  }
 }
})
test('The supporting hand stays close enough to push off the street before rising',()=>{
 const street=new StreetEncounter({} as any)
 for(let j=0;j<16;j++){
  const w=visitor(783+j*971)
  const r=street.react(w,'fall',w,5)
  r.turn=j%2===0?-1:1;r.power=.73
  for(const age of [1,3.71,3.83,3.98]){
   r.age=age
   rig.pose(w,0,j,2,age,contacts,j%4)
   const i=(r.turn>0?5:9)*12
   const palm=rig.data[i+7]-.318*rig.data[i+5]
   assert.ok(palm>-.005&&palm<.065,'palm '+[j,age,palm])
  }
 }
})

test('a foot patrol signals stop once in range and keeps the other forearm near the vest',()=>{
 const street=new StreetEncounter({} as any)
 for(const model of [8,15]){
  const officer=visitor(model*31)
  officer.officer=true
  // The native renderer evaluates relative to the walker for precision.
  const identity={...officer,x:2357.4,z:-641.6}
  const r=street.react(officer,'chase',{x:identity.x,z:identity.z-1.22},7.04)
  r.age=1.11
  rig.pose(officer,0,model,2,1.1,contacts,1,identity)
  const palm=(bone:number)=>pos(bone).map((x,row)=>x-.325*rig.data[bone*12+row*4+1])
  const hands=[palm(5),palm(9)].sort((a,b)=>a[2]-b[2])
  const head=pos(1)
  assert.ok(hands[0][2]<-.397&&hands[0][1]>head[1]-.171,'signal '+hands[0])
  assert.ok(hands[1][2]<-.151&&hands[1][2]>-.393&&hands[1][1]>head[1]-.51,'vest '+hands[1])
  r.age=6.96
  rig.pose(officer,0,model,2,6.96,contacts,1,identity)
  assert.ok(Math.max(palm(5)[1],palm(9)[1])<head[1]-.246)
 }
})
