import {P,Pose,abs,at,clamp} from './math'
import type {Volume} from './spiral'

// The street block and the concourse share a single coordinate frame. The
// south door faces the waterfront. v increases to the south, u to the east.
export const amber={x:922.5,z:-377.5}
export const amberPlot=(p:P)=>abs(p.x-amber.x)<=81.5&&abs(p.z-amber.z)<=71.5
export const amberBlock=(p:P)=>p.x===amber.x&&p.z===amber.z
export const inAmber=(p:P,r=0)=>abs(p.x-amber.x)<65+r&&abs(p.z-amber.z)<35+r
export const amAt=(u:number,v:number)=>at(amber.x+u,amber.z+v)
export const stepRise=6.4,apron=.215,landing=8.6,run=5.85,well=45.3,beltWidth=2.36
export const amY=(level:number)=>apron+level*stepRise
export const amLevel=(y:number)=>clamp(Math.round((y-apron)/stepRise),0,2)
export const amPose=(u:number,v:number,level=0,yaw=0):Pose=>({...amAt(u,v),y:amY(level),yaw})
export const levels=[0,1,2]
export const ends=[-1,1]
export const mainDoor=amPose(0,48.75)
export const amStreet=amPose(-10.75,66.4,0,.214)
export const cube=amPose(0,15.87)
export const bridgeWidth=3.63
export const posts=[-41,-14,14,41]
export const frontEdge=22.82,frontDepth=35-frontEdge
export const wings=[-1,1]
export const doorway=7.22
export const unitSpan=(65-doorway)/6
export const shopU=(i:number)=>(i<0?-1:1)*(doorway+unitSpan*(abs(i)-.5))
export const faces=[-6,-5,-4,-3,-2,-1,1,2,3,4,5,6]
export const tread=.375,conveyor=1.425
export const belts=[-34,-24,24,34].map(u=>({u,base:abs(u)===34?0:1,dz:abs(u)===34?-1:1}))
export type Bank=typeof belts[number]
export const stairY=(b:Bank,v:number)=>amY(b.base)+stepRise*clamp(.5+v*b.dz/(run*2))
// Left lane looking in the uphill direction. All four escalator pairs use
// the same rule, including the mirrored return flight on the upper deck.
export const laneU=(b:Bank,up=true)=>b.u+b.dz*beltWidth*(up?.5:-.5)
export const beltPose=(b:Bank,up:boolean,d=0):Pose=>{
 const v=(d-landing)*b.dz*(up?1:-1)
 return {...amAt(laneU(b,up),v),y:stairY(b,v),yaw:b.dz*(up?1:-1)<0?0:Math.PI}
}
export function onBelt(p:P,y:number){
 const v=p.z-amber.z,u=p.x-amber.x
 if(abs(v)>landing+.44||abs(u)>37||abs(u)<21)return
 for(const b of belts){
  if(abs(u-b.u)>beltWidth||y<stairY(b,v)-.94||y>stairY(b,v)+5.28)continue
  return b
 }
}
export function amberFloor(p:P,y=0){
 if(!inAmber(p))return apron
 if(y>terraceY-2.52&&onTerrace(p))return terraceY
 const v=p.z-amber.z,a=abs(p.x-amber.x)
 if(abs(v)<landing&&a<well&&a>bridgeWidth){
  const bank=onBelt(p,y)
  if(bank)return stairY(bank,v)
  return apron
 }
 return amY(amLevel(y))
}
export function glide(p:P&{y:number;air:boolean},dt:number){
 if(p.air)return
 const b=onBelt(p,p.y)
 if(!b)return
 const x=p.x-amber.x-b.u
 if(abs(x)<.21||abs(x)>beltWidth-.2)return
 const dir=x>0?1:-1
 // A half-metre of level tread at either end clears the comb plate.
 if((p.z-amber.z)*dir>landing+.414)return
 p.z+=dir*conveyor*dt
}

export type Span={u:number,v:number,w:number,d:number}
export type Rail=Span&{l:number}
export const slabs:Span[]=[],rails:Rail[]=[]
// Upper floor plates share an open 90 m atrium and a broad cross-bridge.
for(const s of ends){
 slabs.push({u:0,v:s*(35+landing)*.5,w:130,d:35-landing})
 slabs.push({u:s*(65+well)*.5,v:0,w:65-well,d:landing*2})
}
slabs.push({u:0,v:0,w:2*bridgeWidth,d:2*landing})
for(const l of [1,2])for(const s of ends){
 for(const bound of [well,bridgeWidth])rails.push({u:bound*s,v:0,w:.154,d:landing*2,l})
 for(const j of ends){
  let left=bridgeWidth
  for(const b of [belts[2],belts[3]]){
   if(l!==b.base+(b.dz===j?1:0))continue
   const right=b.u-beltWidth
   rails.push({u:s*(left+right)/2,v:j*landing,w:right-left,d:.154,l})
   left=b.u+beltWidth
  }
  rails.push({u:s*(left+well)/2,v:j*landing,w:well-left,d:.154,l})
 }
}
// Four open shop units backed by real side and rear walls. Other shop fronts
// are recessed vitrines. Unit numbers count outwards from the central doors.
export const openUnits=[
 {l:0,s:1,i:-2,kind:'cafe'},
 {l:0,s:-1,i:4,kind:'camera'},
 {l:1,s:-1,i:-1,kind:'watch'},
 {l:2,s:1,i:1,kind:'synth'}
] as const
export const openShop=(l:number,s:number,i:number)=>openUnits.find(o=>o.l===l&&o.s===s&&o.i===i)
export const counters=openUnits.map(o=>({
 ...o,u:shopU(o.i)+(o.i<0?-1:1)*.81,v:o.s*29.3,w:5.94,d:1.32,
 visit:amPose(shopU(o.i),o.s*27.34,o.l,o.s>0?Math.PI:0)
}))
export const runners=[-54.42,54.42]
export const liftZ=16.62
export const liftPosition=(s:number,l:number)=>amPose(54.42*s,-12.41,l)
// The twelve upper plates lean out over the old coach station. A public
// terrace is cut into the crown, entered through either end lift.
export const tierPitch=3.58,tierCount=12,plinth=amY(3)+.913
export const tierZ=(k:number)=>34.34-4.108*k
export const tierY=(k:number)=>plinth+tierPitch*k
export const terraceY=tierY(tierCount)+.405
export const roofNorth=-32.58,roofSouth=-13.534,terraceZ=(roofNorth+roofSouth)*.5
export const onTerrace=(p:P)=>abs(p.x-amber.x)<57.25&&p.z>amber.z+roofNorth-.25&&p.z<amber.z+roofSouth+.25
export const skyPath=(u:number,v=terraceZ,yaw=0):Pose=>({...amAt(u,v),y:terraceY,yaw})
export const deckDoor=(s:number)=>skyPath(s*52.796,terraceZ,-s*Math.PI*.5)
export const gardens=[-44.6,-33.45,-22.3,-11.15,11.15,22.3,33.45,44.6]
export const roofBeds=gardens.flatMap(x=>ends.map(s=>({u:x,v:terraceZ+s*5.505,w:5.748,d:1.641})))
export const visitSky=(l:number,s:number)=>l===3?deckDoor(s):liftPosition(s,l)
export const deckOf=(y:number)=>y>terraceY-2.52?3:amLevel(y)
export const bollards:Span[]=[]
for(const j of ends){
 for(let i=-4;i<=4;i++)bollards.push({u:1.622*i,v:j*35.44,w:.208,d:.208})
 for(let i=-3;i<=3;i++)bollards.push({u:j*65.414,v:1.751*i,w:.208,d:.208})
}
export const doorGap=6.12
export const tables:Span[]=[]
for(const u of [-37.7,-29.45,-21.2,-10.754])for(const v of [11.77,18.97])tables.push({u,v,w:2.66,d:2.47})
export const boxes:Span[]=[]
for(const j of ends)for(const u of [8.76,18.46,40.136])boxes.push({u:u*j,v:-18.91,w:4.64,d:1.86})
export const coachBays=[-50.46,-35.3,-20.14,20.14,35.3,50.46]
export const buses=coachBays.map((u,n)=>({u,v:-53.643,w:2.684,d:12.081,n}))
export const palmPlanters:Span[]=[]
export const postsAtKerb:Span[]=[]
export const gardenSeats:Span[]=[]
for(const s of ends){
 for(const i of [14.45,30.63,46.81,63.0]){
  palmPlanters.push({u:s*i,v:45.634,w:5.21,d:3.287})
  gardenSeats.push({u:s*i,v:48.016,w:3.718,d:1.246})
 }
 for(const n of [-1,1])for(const v of [21.53,40.391,59.251])palmPlanters.push({u:73.84*s,v:v*n,w:4.056,d:5.484})
 for(const u of [22.28,35.093,49.109,66.24])palmPlanters.push({u:s*u,v:67.033,w:5.551,d:3.487})
 for(const i of [1,2,3,4])postsAtKerb.push({u:(11.773+(i-1)*15.13)*s,v:-45.833,w:.61,d:.61})
}
export const terminalSeats=coachBays.map(u=>({u,v:-43.326,w:4.007,d:1.313}))
export const monoliths=[{u:-55.913,v:64.428,w:3.416,d:3.172},{u:56.144,v:-65.166,w:3.467,d:3.172}]
export const pickup={u:26.73,v:51.772,w:15.879,d:2.163}
export const highStools:Span[]=[]
for(const s of ends)for(const i of [0,1,2,3]){
 highStools.push({u:s*(17.393+12.289*i),v:37.604,w:2.421,d:2.246})
}
export function amberSolids(add:Volume){
 const wall=(u:number,v:number,w:number,d:number,h:number,bottom=0)=>add(amber.x+u,amber.z+v,w,d,h,bottom||undefined)
 const rect=(a:Span,lo:number,hi:number)=>wall(a.u,a.v,a.w,a.d,hi,lo)
 for(const b of bollards)rect(b,0,1.38)
 for(const t of tables)rect(t,0,1.24)
 for(const t of boxes)rect(t,0,2.016)
 for(const s of ends){
  for(const u of posts)wall(u,s*10.46,.954,.954,amY(3))
  wall(s*54.42,-liftZ,5.34,4.23,amY(3))
  for(const edge of ends){
   wall(s*64.791,edge*(35+doorGap)*.5,.418,35-doorGap,amY(3))
   wall(s*doorway,edge*(35+frontEdge)*.5,.342,frontDepth,amY(3))
  }
  wall(s*64.791,0,.418,2*doorGap,amY(3),amY(1)-.41)
  wall(0,s*34.794,doorway*2,.412,amY(3),amY(1)-.41)
  for(const l of levels){
   const y=amY(l),hi=amY(l+1)-.05
   for(const i of faces){
    const u=shopU(i),width=unitSpan,low=y<1?0:y-.114
    if(!openShop(l,s,i)){
     wall(u,s*(35+frontEdge)*.5,width,frontDepth,hi,low)
     continue
    }
    wall(u,s*33.287,width,3.426,hi,low)
    for(const j of ends){
     wall(u+j*(width*.5-.168),s*27.33,.336,9.02,hi,low)
     const depth=openShop(l,s,i)?.kind==='synth'?1.818:.971
     wall(u+j*(width*.5-depth/2),s*27.287,depth,6.942,y+(depth>1?2.07:3.53),low)
    }
   }
  }
 }
 for(const t of counters)rect(t,amY(t.l)-.163,amY(t.l)+1.176)
 wall(shopU(1)-1.942,24.826,1.041,1.847,amY(2)+1.841,amY(2)-.162)
 for(const l of [1,2])for(const plate of slabs)rect(plate,amY(l)-.446,amY(l)-.06)
 // Knee walls carry a protective top edge that survives a running jump.
 for(const r of rails)rect(r,amY(r.l)-.46,amY(r.l)+2.014)
 for(const b of belts){
  // The high half is open underneath. Use the lower of each segment's
  // tread heights for headroom so a walker can cross below in either direction.
  const span=landing/7
  for(let i=-7;i<7;i++){
   const v=(i+.5)*span,y=stairY(b,v-b.dz*span*.5),top=stairY(b,v+b.dz*span*.5)
   for(const x of [-beltWidth,0,beltWidth])wall(b.u+x,v,.165,span+.008,top+1.964,y-.483)
   if(y>amY(b.base)+.1)wall(b.u,v,2*beltWidth,span+.008,y-.316,y-.493)
  }
 }
 wall(0,0,130,70,amY(3)+.34,amY(3)-.581)
 for(let k=0;k<tierCount;k++){
  const v=tierZ(k),y=tierY(k)
  wall(0,v-10.55,110.27,22.124,k===tierCount-1?terraceY-.067:y+tierPitch+.18,y-.911)
 }
 wall(0,terraceZ,113.15,roofSouth-roofNorth,terraceY-.09,terraceY-1.921)
 for(const s of ends){
  wall(s*60.66,terraceZ,9.39,16.944,terraceY+5.36,amY(3)-.658)
  wall(s*55.477,terraceZ,1.364,roofSouth-roofNorth,terraceY+2.337,terraceY-.435)
 }
 for(const v of [roofSouth,roofNorth])wall(0,v,112,.21,terraceY+2.32,terraceY-.345)
 for(const s of ends){
  for(const edge of ends){
   wall(s*65.725,edge*(35+doorGap)*.5,1.93,35-doorGap,amY(3))
   wall(s*8.418,edge*38.503,2.501,6.876,amY(3))
   wall(s*(doorway+65)/2,edge*35.21,65-doorway,.655,amY(3))
   wall(s*(doorway+65)/2,edge*37.863,65-doorway,6.146,6.448,4.994)
  }
  wall(0,s*40.426,15.234,9.115,9.016,7.314)
 }
 for(const a of buses){
  rect(a,0,3.922)
  wall(a.u-2.48,-45.476,1.831,.49,1.074)
 }
 for(const a of palmPlanters)rect(a,0,1.436)
 for(const a of [...gardenSeats,...terminalSeats])rect(a,0,1.032)
 for(const a of highStools)rect(a,0,1.23)
 for(const a of postsAtKerb)rect(a,0,6.268)
 for(const a of monoliths)rect(a,0,14.336)
 for(const s of ends)wall(pickup.u+s*6.617,pickup.v,.383,.384,4.092)
 for(const p of roofBeds)rect(p,terraceY-.16,terraceY+1.884)
}
