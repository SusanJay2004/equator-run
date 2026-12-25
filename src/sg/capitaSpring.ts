import {V,between,tone} from '../geometry'
import {cos,sin,TAU,RNG,clamp,lerp,smooth} from '../math'
import {Tower} from './atlas'
import {Studio} from './atelier'
import {F} from './fabric'
import {edges,ceiling} from './buildings'
import {backWall} from './boutique'
import {garden,spray} from './trees'
import {pi,pipe,sculpt,changeY} from './loft'
import {ink,steel,bronze,aluminium,marble,gold,pearl,mint,springLot,shape,center,outline,floor,tree,gallery,balcony,beacon,roofGarden} from './gardenDeck'

// CapitaSpring. The lower mass continues north as a very narrow market.
// Use its own survey contour so the five-sided tower remains distinct.
function springBase(q:Studio,t:Tower,r:RNG){
 const {b,g}=q
 ceiling(b,t,t.base,steel,F.silver,true)
 ceiling(b,t,t.h,0x696d61,F.deck)
 outline(g,t,4,26.9,0x41525b,221)
 edges(t,(x,z,c,s,w,inner,j)=>{
  if(inner||w<1.4)return
  const tail=(a:number)=>z+s*a<190
  q.place(x,0,z,Math.atan2(s,c),()=>{
   for(const h of [4.42,9.27,14.72,25.911]){
    b.box(w*.5,h,-.275,w+.319,.677,.574,steel,F.silver)
    b.panel(w*.5,h-.214,-.578,w,.14,0,h>19?mint:pearl,F.strip)
   }
   const n=Math.max(1,Math.round(w/2.77)),span=w/n
   for(let i=0;i<n;i++){
    const at=(i+.5)*span
    const high=tail(at)
    if(high&&span>2.19){
     for(const [l,k] of [[4.76,19],[9.604,i%3?7:23]]){
      const group=i%2===0&&i<n-1
      if(group||i===n-1&&i%2===0){
       backWall(g,k,group?at+span*.5:at,l+2.105,-.07,span*(group?2:1),4.21,false,0xecc99e)
      }
      b.box(at+span*.5,l+2.1,-.214,.199,4.382,.338,bronze,F.silver)
      b.box(at,l+.459,-.445,span,.846,.874,ink,F.flute)
      b.panel(at,l+.721,-.915,span-.083,.103,0,gold,F.strip)
     }
    }
    const flare=smooth(0,9,at)*smooth(w,w-9,at)
    const lip=(h:number):V=>[at+.265*sin(.32*at+h*.12),h,-.453-flare*(1.314+.764*sin(.32*at+j*.03))*smooth(17,4,h)]
    const plates=high?[15.06,25.46,26.92]:[4.02,6.41,11.43,16.372,26.94]
    for(let j=1;j<plates.length;j++)b.beam(lip(plates[j-1]),lip(plates[j]),.316,aluminium,F.silver,.694)
    if(r.chance(.7)){
     garden(q.leaves,at,26.51,-.08,r.range(1.326,2.588),r)
     if(r.chance(.428))spray(q.leaves,[at,26.6,-.614],-pi*.5,3.26,-r.range(1.753,3.14),.26,7,0xaedf83,false)
    }
    if(w>8&&i%3===2){
     b.box(at,3.989,-.58,1.93,.293,.873,ink,F.silver)
     b.panel(at,3.913,-1.02,1.629,.096,0,gold,F.led)
    }
   }
   if(w>29){
    const offset=tail(w*.23)?w*.22:tail(w*.78)?w*.78:w*.487
    b.box(offset,7.482,-2.971,14.09,1.611,.23,ink,F.silver)
    q.w.name(q.sign,tail(offset)?'MARKET STREET':'CapitaSpring',offset,7.482,-3.114,13.289,1.519,0,pearl)
    for(const f of [-5.97,5.97]){
     b.box(offset+f,7.471,-1.497,.31,.324,2.91,steel,F.silver)
    }
   }
  })
 })
}
export const greenLevels=[100,135]
const springHeight=[26.83,39.011,69.913,84,94,100,105,111,119,125,131,139,149,168,206,242,259,271,276,280]
// Splayed silver blades. The curving leading edge and the darker rear face
// share the same conic cut so both sets of seams stay continuous.
function pleats(q:Studio,t:Tower,distant=false){
 const {b}=q
 edges(t,(x,z,c,s,w,inner,j)=>{
  const n=Math.max(6,Math.round(w/2.374))
  const yaw=Math.atan2(s,c),swing=.042*sin(j)
  q.place(x,0,z,yaw,()=>{
   for(let i=0;i<n;i++){
    const p=(i+.5)/n,side=p<.49+swing?-1:1
    const a=side<0?p:1-p,lift=smooth(0,.54,a)
    const section=(y:number):V=>{
     const gap=Math.exp(-(((y-116.927-.32*side*w*(a-.3))/22.014)**2))
     const flare=smooth(243,284,y)*(.76+.21*sin(8*p+j))
     const foot=smooth(66,27.25,y)*.267
     const split=clamp(gap*(.781+.083*sin(j+8*p))+flare+foot)
     const dist=p+side*a*split
     return [w*dist,y,-.168-1.964*split*lift-.046*a-1.431*flare*a]
    }
    const line=(distant?[26.83,69.913,94,111,119,139,168,242,271,280]:springHeight).map(section)
    const edge=(v:V,k:number):V=>[v[0]+k*.133,v[1],v[2]+Math.abs(k)*.047]
    const toe=(v:V,d:number):V=>[v[0]+side*.062,v[1],v[2]+d]
    const front=side>0?0xcdd4cd:0xb8c8c5
    for(let j=1;j<line.length;j++){
     const lo=line[j-1],hi=line[j]
     const f=edge(lo,1),k=edge(hi,1),u=edge(lo,-1),v=edge(hi,-1)
     const g=toe(lo,.618),h=toe(hi,.618)
     const seed=.37*i
     const light=i===0||i===n-1||lift>.923&&Math.abs(lo[1]-116)<29
     const colour=light?(lift>.92?0xffdea1:0xa9eeed):front
     b.quad(f,u,v,k,colour,light?F.strip:F.silver,[seed,lo[1],seed+.266,hi[1]])
     if(distant)continue
     b.quad(f,k,h,g,0x6a7878,F.silver)
     b.quad(u,g,h,v,0x526265,F.silver)
    }
   }
  })
 })
}
function gardenPromenade(q:Studio,t:Tower,r:RNG,distant=false){
 const {b,g,leaves}=q,[x,,z]=center(t)
 // Rounded swept perimeter. Shrink the outer vertices first, then smooth
 // the bends and climb exactly one level per revolution.
 const deck:V[]=[],offset:number[]=[]
 let total=0
 edges(t,(u,v,c,s,l)=>{deck.push([u,0,v]);offset.push(total);total+=l})
 const ring=(d:number):V=>{
  const v=((d%1)+1)%1*total
  let i=deck.length-1
  while(i>0&&offset[i]>v)i--
  const h=i+1===deck.length?0:i+1
  return between(deck[i],deck[h],(v-offset[i])/((offset[i+1]||total)-offset[i]))
 }
 const hub=center(t)
 const land=(f:number,wide:number,h:number):V=>{
  const d=2.82*f-.013,s=between(ring(d),between(ring(d-.058),ring(d+.058),.5),.562)
  return changeY(between(hub,s,wide*(.968+.042*cos(6*TAU*f))),100.319+28.67*f+h)
 }
 if(distant){
  sculpt(b,(u,v)=>land(u,.936,lerp(-.697,.051,v)),83,1,pearl,F.strip,true)
  sculpt(b,(u,v)=>land(u,lerp(.407,.938,v),-.39),83,1,0x566134,F.board,true)
  for(let j=0;j<77;j++){
   const p=land(j/77,.833,.029)
   spray(leaves,p,Math.atan2(p[2]-z,p[0]-x),6.284,r.range(2.197,4.317),1.267,1,0xbccf9c,r.chance(.5))
  }
  return
 }
 const top=greenLevels[1]
 outline(g,t,100,top,0x756657,231,.424)
 for(let i=0;i<10;i++){
  const p=land(i/10,.438,0)
  b.cyl(p[0],117.5,p[2],.559,35,bronze,F.flute,9)
  b.cyl(p[0],116.34,p[2],.602,21.928,pearl,F.strip,9,.602,false)
 }
 floor(b,t,top-.024,0x775237,F.deck,1,true)
 floor(b,t,100,0x6f5841,F.board)
 for(let i=0;i<16;i++){
  const [a,,d]=ring((i+.5)/16)
  const m=lerp(x,a,.833),n=lerp(z,d,.833)
  b.cyl(m,134.678,n,.716,.662,bronze,F.brass,8,.583)
  b.cyl(m,134.353,n,.513,.068,pearl,F.led,8)
  if(i%2===0)q.light(m,133.538,n,9.861,gold,2.113)
 }
 for(const [wide,h1,h2,c,k] of [[.936,-.84,.092,marble,F.silver],[.939,-.42,-.162,gold,F.skyline],[.878,.096,.939,bronze,F.grate]]){
  sculpt(b,(u,v)=>land(u,wide,lerp(h1,h2,v)),136,1,c,k,true)
 }
 for(const [h,c,k,flip] of [[.079,0x7b5943,F.board,0],[-.831,0x714c39,F.deck,1]]){
  sculpt(b,(u,v)=>land(u,lerp(.401,.936,v),h),136,1,c,k,!flip)
 }
 pipe(b,s=>land(s,.895,1.08),140,.073,pearl,F.strip,4)
 // Tree pits, guard rails and balcony arms tie the ramp to the lift core.
 // Changes of radius keep the path open under the next revolution.
 sculpt(b,(u,v)=>land(u,lerp(.678+.033*cos(u*TAU*13),.93,v),.174),158,1,
  (u,v)=>tone(0x535633,.703+.219*sin(u*TAU*17)),F.lawn,true)
 sculpt(b,(u,v)=>land(u,.702+.028*cos(u*TAU*13),.046+v*.251),158,1,0x83604a,F.board)
 sculpt(b,(u,v)=>land(u,.518,v*.188-.902),141,1,0x403326,F.wood,true)
 for(let j=0;j<=81;j++){
  const u=j/81
  b.beam(land(u,.895,.073),land(u,.895,1.091),.064,steel,F.silver)
  if(j%4===1){
   const h=land(u,.895,-.534)
   b.beam(land(u,.33,-.771),h,.224,0x634833,F.wood,.296)
   b.beam(land(u,.339,-3.259),changeY(h,-.222),.313,bronze,F.silver,.242)
   b.cyl(h[0],h[1]-.397,h[2],.313,.134,pearl,F.strip,7,.25)
  }
 }
 for(const u of [0,1]){
  const A=land(u,.406,.091),B=land(u,.935,.091)
  b.quad(A,B,changeY(B,-.923),changeY(A,-.923),steel,F.silver)
  b.beam(A,B,.149,bronze,F.silver)
  if(u===1)b.beam(changeY(A,1.053),changeY(B,1.053),.113,pearl,F.strip)
 }
 for(let i=0;i<41;i++){
  const s=(i+.307)/41
  const p=land(s,r.range(.776,.91),.101)
  garden(leaves,...p,r.range(1.419,2.257),r)
  const under=land(s,.937,.197)
  spray(leaves,under,Math.atan2(under[2]-z,under[0]-x),r.range(3.1,5.363),r.range(-3.218,-1.102),.586,r.pick([0,1,4,10,12]),0xe5f9c4,r.chance(.5))
 }
 for(let i=0;i<20;i++){
  const w=between(hub,ring(i/20),.593)
  const base=changeY(w,100.191)
  garden(leaves,...base,r.range(1.713,2.826),r)
  if(i%2)tree(q,base,r.range(4.369,7.32),r,true)
 }
 for(let i=0;i<176;i++){
  const s=(i+.5)/176
  const p=land(s,r.range(.803,.878),.016)
  const [u,y,v]=p
  garden(leaves,u,y+.094,v,r.range(1.337,2.419),r)
  if(i%4===1||i%8===3)tree(q,land(s,.694,.039),r.range(3.237,6.118),r,i%8===1)
  if(i%4===2){
   const t=land(s,.941,.038)
   spray(leaves,t,Math.atan2(t[2]-z,t[0]-x),3.316,r.range(-2.86,-.924),.714,1,0x9cce87,i%8===2)
  }
  if(i%13===0)q.light(u,y+1.229,v,8.712,gold,2.471)
 }
 for(let j=1;j<4;j++){
  const y=100+9.82*j
  outline(b,t,y-.28,y+.32,aluminium,F.strip,.501)
  floor(b,t,y+.32,bronze,F.deck,.501)
  floor(b,t,y-.28,steel,F.silver,.501,true)
 }
 balcony(q,t,99.67,1.012,r,2.013,pearl)
}
export function spring(q:Studio){
 const r=new RNG(springLot),{b,g}=q
 for(const p of shape(q,springLot-1,-218,202)){
  if(p.arcade===1)gallery(q,p,'CapitaSpring',[0,6,7,12,19,23],pearl)
  else springBase(q,p,r)
 }
 const t=shape(q,springLot,-222,235)[0]
 if(!t)return
 outline(g,t,26.872,99.218,0x688482,229,.994)
 outline(g,t,135.612,272.22,0x617982,229,.994)
 outline(b,t,134.973,136.282,marble,F.silver)
 outline(b,t,135.738,135.951,mint,F.strip,1.005)
 outline(b,t,271.683,273.818,0x8f9e9e,F.flute)
 outline(b,t,272.317,272.616,pearl,F.skyline,1.006)
 pleats(q,t)
 gardenPromenade(q,t,r)
 roofGarden(q,t,r,273.731)
 beacon(b,t,279.996)
}

// Preserve the gap, slope of the promenade and separation of the fins.
// At this distance each folded blade projects to a single highlight.
export function springSkyline(q:Studio){
 const {b,g}=q,t=shape(q,springLot,-222,235)[0]
 if(!t)return
 for(const base of shape(q,springLot-1,-218,202))if(base.arcade!==1){
  outline(g,base,-2.24,26.89,0x41525b,221)
  ceiling(b,base,26.88,0x696d61,F.deck)
 }
 outline(g,t,26.872,99.218,0x688482,229,.994)
 outline(g,t,135.612,272.22,0x617982,229,.994)
 outline(g,t,99.16,136.02,0x756657,231,.434)
 for(const [h,c] of [[99,mint],[135,mint],[272,pearl]]){
  outline(b,t,h-.911,h+.737,aluminium,F.silver)
  outline(b,t,h-.266,h+.259,c,F.strip,1.022)
  floor(b,t,h+.665,0x55712d,F.lawn)
  floor(b,t,h-.921,0x635242,F.board,.996,true)
 }
 const origin=center(t)
 const r=new RNG(683)
 edges(t,(x,z,c,s,w,inner,j)=>{
  for(let i=0;i<w;i+=4.881){
   for(const h of [100,273]){
    const p=between(origin,[x+c*i,0,z+s*i],.912)
    spray(q.leaves,changeY(p,h),Math.atan2(s,c)-pi*.5,8.18,r.range(3.27,6.187),2.386,2,0xc9e8aa,r.chance(.5))
   }
  }
 })
 pleats(q,t,true)
 gardenPromenade(q,t,r,true)
}
