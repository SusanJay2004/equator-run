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
test('running cadence builds through a jog, even for a short resident chasing the player',()=>{
 for(let style=0;style<16;style++){
  let prior=0
  for(let v=1.6;v<7.51;v+=.05){
   const p=body(style,v),rate=v*gait(p,1)*60/Math.PI
   assert.ok(rate>=prior-.3,'cadence reverses '+[style,v,prior,rate])
   assert.ok(rate<266,'too many steps per minute '+[style,v,rate])
   if(v>5.5)assert.ok(rate>163,'lost cadence '+[style,v,rate])
   prior=rate
  }
 }
})
test('residents lengthen the back stride and fold the heel before moving the knee through',()=>{
 for(let style=0;style<16;style++)for(const v of [4.92,6.4,7.5]){
  const p=body(style,v),cycle=TAU/gait(p,1)
  let rear=0,high=0,heelAt=0,knee=0,kneeAt=0,arm=0,peak=0
  let last:number[]|undefined
  for(let j=0;j<=180;j++){
   p.phase=TAU*j/180
   rig.pose(p,0,style,2,j*cycle/(180*v),contact,0)
   const hip=delta(0),foot=delta(11),leg=delta(7)
   if(last)peak=Math.max(peak,length(last,foot)*180*v/cycle)
   last=foot
   rear=Math.max(rear,foot[2])
   if(foot[1]>high){high=foot[1];heelAt=j}
   if(leg[1]>knee){knee=leg[1];kneeAt=j}
   const hand=delta(9)[1]-.294*rig.data[9*12+5]
   arm=Math.max(arm,hand-hip[1])
  }
  assert.ok(rear>.494&&high>.412&&kneeAt>heelAt+11&&peak<18,'heel '+[style,v,rear,high,heelAt,kneeAt,peak])
  assert.ok(arm>.237,'hand below ribs '+[style,v,arm])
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

import {reception} from '../src/reception'
import {skyPool} from '../src/liner'
import {wrap} from '../src/math'
test('every swimmer completes a lap with a continuous turn and the shoulder line across the lane',()=>{
 const prior=new Map<number,{x:number,z:number,yaw:number}>()
 let count=0
 for(let f=0;f<740;f++){
  reception(skyPool,f/24,v=>{
   if(!v.swim)return
   const p={...body(v.seed%16,v.speed),x:v.x,y:v.y,z:v.z,yaw:v.yaw,phase:v.step,swim:1}
   const last=prior.get(v.seed)
   if(last){
    const speed=Math.hypot(last.x-p.x,last.z-p.z)*24
    assert.ok(Math.abs(speed-p.speed)<.036,'track matches stroke '+speed)
    assert.ok(Math.abs(wrap(last.yaw-p.yaw))<.14,'turn')
   }
   prior.set(v.seed,{x:p.x,z:p.z,yaw:p.yaw})
   rig.pose(p,0,p.style!,1,f/24,contact,0)
   const [x,y,z]=delta(0),[nx,ny,nz]=delta(1)
   const forward=(nx-x)*Math.sin(p.yaw)-(nz-z)*Math.cos(p.yaw)
   const across=(nx-x)*Math.cos(p.yaw)+(nz-z)*Math.sin(p.yaw)
   assert.ok(forward>.378&&Math.abs(across)<.057,'stay aligned with the lane')
   assert.ok(y>p.y-.23&&y<p.y-.043&&ny>p.y-.042,'waterline')
   count++
  })
 }
 assert.equal(count,740*4)
})

test('seated passengers support their palms on the thighs across body sizes',()=>{
 let low=1,high=0
 for(let style=0;style<16;style++)for(let phase=0;phase<9;phase++){
  const p=body(style,0)
  p.seat=[.405,.45,.49][phase%3];p.yaw=phase*.821
  rig.pose(p,0,style,2,phase*.477,contact,0)
  for(let side=0;side<2;side++){
   const j=2+4*side
   const a=delta(j),b=delta(j+1),w=delta(j+3)
   const scale=length(a,b)/.404
   const palm=w.map((v,i)=>v-.303*rig.data[(j+3)*12+4*i+1])
   const u=b.map((v,i)=>v-a[i])
   const t=u.reduce((r,v,i)=>r+v*(palm[i]-a[i]),0)/(.404*scale)**2
   const gap=length(palm,u.map((v,i)=>a[i]+v*t))/scale
   low=Math.min(low,gap);high=Math.max(high,gap)
   assert.ok(t>.387&&t<.783,'palm away from thigh '+t)
  }
 }
 assert.ok(low>.082&&high<.111,'palm height '+low+'–'+high)
})

// Transform the metacarpal and elbow back to the moving rib cage.
function localWrist(j:number,d=.303){
 const a=rig.data,scale=Math.hypot(a[0],a[4],a[8])
 const v=[0,4,8].map(u=>a[j*12+u+3]-d*a[j*12+u+1]-a[u+3])
 return [0,1,2].map(k=>(a[k]*v[0]+a[k+4]*v[1]+a[k+8]*v[2])/(scale*scale))
}
test('waiting pedestrians vary their base of support and keep a free hand close to a real strap',()=>{
 const widths=new Set<number>(),staggers=new Set<number>()
 let atStrap=0,scanned=0
 for(let model=0;model<16;model++){
  const p=body(model,0)
  for(let j=0;j<100;j++){
   rig.pose(p,0,model,2,j*.197,contact,0)
   const f=delta(11),g=delta(10),scale=Math.hypot(rig.data[0],rig.data[4],rig.data[8])
   widths.add(Math.round((f[0]-g[0])/scale*1000))
   staggers.add(Math.round((f[2]-g[2])/scale*1000))
   if(![0,2,13].includes(model))continue
   const side=model===13?-1:1,arm=side<0?5:9
   const [x,y,z]=localWrist(arm),elbow=localWrist(arm,0)
   if(y>.209){
    assert.ok(side*x>-.037&&side*x<.183)
    assert.ok(z<-.127&&z>-.269,'hand cuts shirt '+[model,x,y,z])
    assert.ok(side*elbow[0]>.17,'elbow through torso')
    atStrap++
   }
   scanned++
  }
 }
 assert.ok(atStrap>scanned*.115&&atStrap<scanned*.858,'hold and release '+atStrap)
 assert.ok(widths.size>=8&&staggers.size>=8,'foot stances '+[widths.size,staggers.size])
})

test('hands at rest leave the elbows below the shoulders even while reaching for the strap',()=>{
 let high=0,span=0,count=0
 for(const [style,seed,uniform=0] of [[8,3406],[8,3406,1],[13,5410],[2,1001],[0,197],[15,6219],[6,2614],[7,3016],[3,1412],[4,1809]]){
  const p={...body(style,0),seed,officer:!!uniform}
  for(let frame=0;frame<840;frame++){
   rig.pose(p,0,style,2,frame/60,contact,0)
   for(const arm of [5,9]){
    const a=localWrist(arm-1,0),b=localWrist(arm,0),w=localWrist(arm)
    span=Math.max(span,Math.abs(b[0])-Math.abs(a[0]))
    assert.ok(Math.abs(b[0])>.161,'elbow into ribs '+[style,arm,frame,...b])
    assert.ok(Math.abs(length(a,b)-.268)<.0001,'upper arm length')
    if(w[1]>.06){
     count++
     high=Math.max(high,b[1])
    }
   }
  }
 }
 assert.ok(count>1640)
 assert.ok(span<.131&&high<.239,'elbow points outward '+[span,high])
})

test('running arms drive past the waist, without a horizontal rear upper arm or a trailing wrist',()=>{
 for(const style of [0,2,3,5,8,9,11,12,13,15])for(const speed of [3.88,5.44,7.41]){
  const w=body(style,speed)
  let forward=0,back=0,lowest=1,maxHand=0
  for(let n=0;n<144;n++){
   w.phase=TAU*n/144
   rig.pose(w,0,style,2,n/264,contact,0)
   for(const arm of [5,9]){
    const a=delta(arm-1),e=delta(arm)
    const wrist=delta(arm).map((v,i)=>v-.303*rig.data[arm*12+i*4+1])
    const margin=[style,n,arm,speed,wrist[2]-e[2],a[1]-e[1]].join('/')
    assert.ok(a[1]-e[1]>.078,'rear elbow raised '+margin)
    assert.ok(wrist[2]<e[2]+.014,'wrist trails behind elbow '+margin)
    lowest=Math.min(lowest,wrist[1]-delta(0)[1])
    maxHand=Math.max(maxHand,wrist[1]-delta(0)[1])
    back=Math.max(back,e[2]-a[2])
    forward=Math.max(forward,a[2]-wrist[2])
   }
  }
  const label=[style,speed,lowest,maxHand,forward,back].join('/')
  assert.ok(forward>.314&&back>.16,label)
  assert.ok(lowest>-.083&&maxHand>.295&&maxHand<.557,label)
 }
})
