import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Parade,gait,type Walker} from '../src/sg/parade'
import type {GroundContacts} from '../src/sg/contacts'
import {TAU} from '../src/math'

const rig=new Parade(),contact={put(){}} as unknown as GroundContacts
const body=(style:number,speed:number):Walker=>({x:0,y:0,z:0,yaw:0,seed:7177+311*style,speed,phase:0,look:0,style})
const delta=(joint:number)=>Array.from({length:3},(_,i)=>rig.data[12*joint+4*i+3])
const length=(a:number[],b:number[])=>Math.hypot(...a.map((v,i)=>v-b[i]))
function pitchPoint(j:number,z:number){
 const a=rig.data
 return Array.from({length:3},(_,i)=>{
  const n=j*12+4*i
  return a[n+3]+z*a[n+2]-.117*a[n+1]
 })
}
function knees(k:number){
 const h=delta(2+k*4),q=delta(3+k*4),f=delta(10+k)
 const a=length(q,h),b=length(q,f),c=length(h,f)
 return 180/Math.PI*Math.acos(Math.min(1,(c*c-a*a-b*b)/(2*a*b)))
}

test('residents stand naturally and keep both boots still as weight shifts',()=>{
 for(let i=0;i<16;i++){
  const p=body(i,0)
  let start:number[][]=[]
  for(let tick=0;tick<83;tick++){
   rig.pose(p,0,i,2,tick/9,contact,0)
   if(!tick)start=[delta(10),delta(11)]
   for(let k=0;k<2;k++){
    const angle=knees(k)
    assert.ok(angle>1&&angle<17,'stationary knee '+angle)
    assert.ok(length(delta(10+k),start[k])<.001)
   }
  }
 }
})

test('a planted shoe holds its place through walking, jogging and running on every body scale',()=>{
 for(const speed of [1.08,1.47,1.61,2.817,3.93,5.08])for(let i=0;i<16;i++){
  const p=body(i,speed),cycle=TAU/gait(p,1)
  let slip=0,low=1,locked=0,high=0,knee=0
  const mid:number[][]=[]
  for(let j=0;j<=240;j++){
   const t=j/240
   p.z=-cycle*t;p.phase=t*TAU
   rig.pose(p,0,i,2,-p.z/speed,contact,0)
   for(let k=0;k<2;k++){
    const foot=10+k
    const heel=pitchPoint(foot,.073),toe=pitchPoint(foot,-.185)
    const clear=Math.min(heel[1],toe[1])
    low=Math.min(low,clear);high=Math.max(high,clear);knee=Math.max(knee,knees(k))
    const stance=Math.abs(t-(k?.25:.75))
    if(stance<=(speed>2.1?.092:.162)){
     const x=delta(foot)
     if(!mid[k])mid[k]=x
     slip=Math.max(slip,length(x,mid[k]))
     assert.ok(clear<.007,'support shoe off ground '+[i,speed,j,k,clear])
     locked++
    }
   }
  }
  const log=JSON.stringify({i,speed,cycle,slip,low,locked,high,knee})
  assert.ok(slip<.006&&low>-.004&&high>(speed>=3.9?.17:.051)&&locked>80,log)
  assert.ok(knee<(speed>=2.8?149:98),log)
 }
})
test('a pedestrian turning on the spot has one support shoe and alternates the other foot',()=>{
 const p=body(7,0)
 for(const hz of [30,60,120]){
  let last:number[][]=[],anchored=0,left=0,right=0,clearance=1
  for(let i=0;i<4*hz;i++){
   const t=i/hz
   p.yaw=Math.atan2(Math.sin(1.53*t),Math.cos(1.53*t))
   rig.pose(p,i%3===2?1:0,p.style!,2,t,contact,0)
   if(i%3===2)rig.data.copyWithin(0,53*4,106*4)
   const soles=[pitchPoint(10,-.027),pitchPoint(11,-.027)]
   const [a,b]=soles
   clearance=Math.min(clearance,length(a,b))
   if(a[1]>.033)left++
   if(b[1]>.033)right++
   if(last.length&&soles.some((s,k)=>s[1]<.007&&length(s,last[k])<.001))anchored++
   last=soles
  }
  const values=JSON.stringify({hz,anchored,left,right,clearance})
  assert.ok(anchored>3.46*hz&&left>.39*hz&&right>.39*hz&&clearance>.18,values)
 }
})
