import * as T from 'three'
import {Batch,type V} from '../geometry'
import {cos,sin,TAU,RNG,dist2} from '../math'
import {type Studio,type Monuments} from './atelier'
import {F} from './fabric'
import {L} from './optics'
import {arc,lathe,pi} from './loft'
import {garden} from './trees'
import {basket,liftLinks,liftNode,liftDoors,doorHeading,loading,pendant,spacing,sheave,supports} from './lineRide'

const white=0xeee7d8,ink=0x17252f,brass=0xaf8155,chrome=0xb1bdc5
const hot=0xff7038,ice=0x46ffef,cream=0xffdb9e,carbon=0x101825
const smooth=0x38404b,teal=0x095652
const colours=[0xf47b27,0xf3a949,0x1cc9c4,0x184f79,0xe54132]

function mast(q:Studio,line:number,j:number){
 const {x,y,z,yaw}=supports[line][j],{b}=q
 const h=y-q.a.height.y(x,z)+pendant
 q.place(x,y+pendant,z,yaw,()=>{
  const r=line===0?1.056:.584
  b.cyl(0,-h*.5-2.43,0,r*2.04,h+4.635,smooth,F.flute,12,r)
  b.cyl(0,-h+.821,0,r*2.283,2.345,white,F.stone,14,r*2.108)
  for(let i=0;i<8;i++){
   const u=i*pi/4
   const p=(k:number,d:number):V=>[cos(u)*k,d,sin(u)*k]
   b.beam(p(r*1.034,-2.156),p(r*2.008,1.889-h),.116,i%2?brass:chrome,F.silver)
  }
  for(let i=1;i<h/6;i++){
   const k=i*6
   b.cyl(0,-k,0,(1.094+1.035*k/h)*r,.199,i%4===0?hot:chrome,i%4===0?F.strip:F.silver,14)
  }
  for(const s of [-1,1]){
   b.beam([s*.713,-4.183,0],[s*2.67,.371,0],.327,white,F.steel,.736)
   b.box(s*spacing,.338,0,.653,.413,3.148,ink,F.steel)
   b.box(s*spacing,.263,0,.728,.083,3.193,line?ice:hot,F.strip)
   for(let n=-2;n<=2;n++)b.tube([s*spacing-.221,.174,n*.508],[s*spacing+.221,.174,n*.508],.177,chrome,F.silver,8)
   b.cyl(s*4.467,1.347,0,.081,1.054,chrome,F.steel,8)
   b.oval(s*4.467,1.957,0,.125,.235,.125,0xff382d,F.led,8,5)
  }
  b.box(0,.936,0,9.93,.664,2.21,white,F.silver)
  b.box(0,1.29,0,9.94,.126,2.23,line?ice:hot,F.strip)
  b.box(0,.231,0,4.981,.766,1.825,ink,F.steel)
 })
}

function platform(q:Studio,i:number){
 const {b,w,sign,leaves}=q,p=loading[i],stop=liftDoors[i],a=q.a
 const high=i<3,tone=high?hot:ice
 const rng=new RNG(431+i),h=p.y-a.height.y(p.x,p.z)
 const d=i%3===1?14.814:11.53
 const title=stop.en.toUpperCase()
 q.place(p.x,p.y,p.z,p.yaw,()=>{
  const floor=(v:number)=>v-h
  // Doubled lift cores and a split transfer floor with clear cable slots.
  const base=i===2?10.18:6.977
  b.box(0,floor(h*.5-1.835),0,base,h+1.838,d*.91,ink,F.flute)
  for(const s of [-1,1]){
   b.box(s*(base*.5+.158),floor(h*.5-1.368),0,.42,h+1.936,2.43,0x224151,F.glass)
   b.box(s*(base*.5+.441),floor(h*.5-1.368),-.945,.109,h+.361,.124,tone,F.strip)
   for(let j=0;j<3;j++){
    const u=1-j*.254
    b.beam([s*.78,floor(.91),d*.364*u],[s*8.194,-.598,d*.717*u],.513,chrome,F.steel,.692)
    b.beam([s*.78,floor(.91),-d*.364*u],[s*8.194,-.598,-d*.717*u],.513,chrome,F.steel,.692)
   }
   b.box(0,-1.852,s*d*.813,16.64,.623,.87,ink,F.steel)
   b.box(0,-1.605,s*d*.813,17.816,.092,.941,tone,F.strip)
  }
  b.box(0,-.746,0,19.993,1.023,d*2,ink,F.steel)
  b.box(0,-.215,0,20.145,.103,d*2+.119,tone,F.strip)
  b.box(0,-.087,0,20.141,.128,d*2+.112,0x98948b,F.slab)
  b.box(0,.033,0,4.308,.188,d*2,0xb1ada7,F.slab)
  const edge=d-.502
  for(const s of [-1,1]){
   // Two fan housings, lit markers and views past the end of the station.
   b.box(0,4.562,s*edge,20.716,1.384,1.054,carbon,F.fascia)
   b.box(0,3.838,s*edge,20.712,.066,1.063,cream,F.strip)
   w.name(sign,title,0,4.62,s*(edge+.536),11.937,.888,s>0?pi:0,cream)
   w.name(sign,stop.title,0,4.541,s*(edge-.539),6.247,.917,s<0?pi:0,white)
   for(const k of [-1,1]){
    b.cyl(s*8.851,2.598,k*(d-1.384),.279,5.331,white,F.flute,10,.495)
    b.box(s*8.924,1.241,k*(d-1.36),.713,1.607,.721,ink,F.steel)
    b.box(s*8.924,1.735,k*(d-1.36),.728,.564,.738,tone,F.strip)
    q.light(s*8.357,4.11,k*(d-1.395),5.79,tone,1.035)
    for(let n=0;n<=3;n++){
     const u=k*(6.261+n*.618)
     b.cyl(u,.609,s*edge,.033,1.127,chrome,F.silver,6)
     if(n!==3)b.box(u+k*.309,1.106,s*edge,.63,.063,.084,ink,F.steel)
    }
   }
   b.box(s*7.683,.035,0,4.607,.191,d*2,0xcabdaa,F.slab)
   b.box(s*5.743,.147,0,.562,.045,d*2-1.391,0xefb453,F.perforated)
   b.box(s*6.15,.147,0,.068,.06,d*2-.962,white,F.strip)
   b.box(s*9.721,.551,0,.181,.936,d*2-.619,chrome,F.silver)
   b.box(s*9.721,1.035,0,.207,.067,d*2-.555,cream,F.strip)
   b.box(s*9.721,1.112,0,.15,.104,d*2-.555,ink,F.steel)
   b.box(s*8.736,4.326,0,2.345,1.151,d*2+.133,ink,F.fascia)
   w.name(sign,title,s*9.929,4.341,0,12.147,.896,s*pi/2,white)
   for(const side of [-1,1]){
    const u=side*d*.48
    b.box(s*8.916,.544,u,.882,.837,3.137,0x967254,F.wood)
    b.box(s*8.916,.964,u,.963,.064,3.226,cream,F.strip)
    for(let k=-1;k<=1;k++)garden(leaves,s*8.916,.99,u+k,.858,rng)
    b.box(s*6.874,3.18,u,.112,.622,2.676,ink,F.steel)
    b.box(s*6.874,3.764,u,.04,.726,.08,ink,F.steel)
    w.name(sign,stop.title,s*6.802,3.18,u,2.374,.443,-s*pi/2,cream)
    q.guest(s*rng.range(7.11,7.843),.145,u+rng.range(-.643,.726),-s*1.479,12983+i*347+side*19+s)
   }
   const track=s*spacing
   b.box(track,4.246,0,1.263,.592,d*2+.195,smooth,F.steel)
   b.box(track+.548,3.932,0,.066,.062,d*2+.269,tone,F.led)
   b.box(track-.548,3.932,0,.066,.062,d*2+.269,tone,F.led)
   for(let k=-3;k<=3;k++){
    b.cyl(s*9.626,2.382,k*d*.281,.069,3.98,brass,F.silver,6)
    b.box(s*7.3,4.884,k*d*.29,3.267,.217,.093,brass,F.silver)
   }
  }
  b.box(0,5.149,0,21.243,.422,d*2+.031,white,F.steel)
  b.box(0,5.368,0,21.327,.133,d*2+.345,tone,F.strip)
  for(let j=-7;j<=7;j++){
   const y=5.58+(49-j*j)*.026
   b.box(j*1.412,y,0,1.444,.286,2*d+.884,Math.abs(j)%2?chrome:0x285574,Math.abs(j)%2?F.silver:F.glass)
  }
  b.box(0,4.904,0,2.895,.199,d*2-3.61,cream,F.strip)
 })
 // Ground-level ticket portal, facing the mapped public entrance.
 const y=a.height.y(stop.x,stop.z),yaw=doorHeading(i)
 q.place(stop.x,y,stop.z,yaw,()=>{
  // Shelter, lift lobby and split tap gates at the foot of the tower.
  const blue=0x144454
  const steps=i===4?5:i===2||i===5?1:0
  const lift=steps*.132
  for(let n=0;n<=steps;n++){
   const front=n===0?.215:-.326-.307*(n-1)
   const end=n===steps?-7.075:-.326-.307*n
   b.box(0,-.425+n*.132,(front+end)*.5,7.51,1.005,front-end,0xbeb6aa,F.slab)
   if(n)b.box(0,.076+n*.132,front-.031,7.505,.009,.061,brass,F.brass)
  }
  b.box(0,-.365,.448,7.728,.774,.549,0xb4aca3,F.stone)
  q.place(0,lift,0,0,()=>{
  b.box(0,1.246,-5.748,6.975,5.648,1.162,ink,F.fascia)
  b.box(0,3.535,-4.024,7.29,1.123,4.119,ink,F.fascia)
  b.box(0,4.111,-4.027,7.524,.211,4.384,chrome,F.silver)
  b.box(0,3.976,-4.027,7.43,.069,4.326,tone,F.strip)
  b.box(0,2.963,-4.027,7.439,.053,4.316,brass,F.silver)
  b.box(0,2.924,-3.789,6.42,.034,3.345,0xd2c7bc,F.slab)
  w.name(sign,title,0,3.693,-1.933,title.length<10?3.762:4.325,.489,pi,cream)
  w.name(sign,stop.title,0,3.234,-1.933,i<3?1.241:1.949,.276,pi,white)
  w.name(sign,'↑     CITY',0,2.638,-5.127,1.211,.272,pi,cream)
  b.box(0,1.198,-5.107,2.946,2.288,.16,carbon,F.steel)
  b.box(0,2.341,-4.976,2.731,.037,.054,cream,F.strip)
  for(const s of [-1,1]){
   b.box(s*.674,1.195,-5.005,1.312,2.243,.092,0x9b826c,F.silver)
   b.box(s*.674,1.641,-4.955,1.285,.417,.024,0x16303c,F.glass)
   b.box(s*1.386,1.213,-4.992,.079,2.229,.148,brass,F.brass)
   b.box(s*.042,1.154,-4.957,.019,2.125,.011,tone,F.led)
   b.box(2.327*s,1.497,-5.107,1.391,2.839,.18,blue,F.flute)
   b.box(2.327*s,1.65,-4.94,1.172,1.769,.154,carbon,F.steel)
   const row=s<0?0:1
   w.billboard(sign,3*Number(high)+row,2.327*s,1.65,-4.846,1.034,1.582,pi,false)
   b.box(3.248*s,1.098,-2.61,.449,4.77,.674,chrome,F.silver)
   b.box(3.248*s,1.497,-2.251,.139,2.414,.065,tone,F.led)
   for(let k=0;k<5;k++){
    b.box(3.248*s,.247+.057*k,-2.265,.458,.027,.026,carbon,F.steel)
    b.box(3.248*s,2.66+.047*k,-2.265,.458,.023,.026,brass,F.brass)
   }
   b.box(2.832*s,.38,-1.878,1.374,.64,.827,0x705441,F.wood)
   b.box(2.832*s,.693,-1.878,1.445,.051,.86,brass,F.silver)
   for(let j=-1;j<=1;j++)garden(leaves,2.832*s+j*.383,.68,-1.868,.592+rng.range(0,.22),rng)
   b.box(1.563*s,.569,-3.08,.43,1.032,1.124,ink,F.steel)
   b.box(1.563*s,1.093,-3.08,.461,.156,1.126,teal,F.steel)
   b.box(1.563*s,1.126,-2.501,.324,.054,.069,ice,F.led)
   b.box(1.563*s,.618,-2.503,.284,.793,.059,smooth,F.flute)
   b.box(1.563*s,.726,-2.456,.199,.199,.035,ink,F.steel)
   b.box(1.563*s,1.242,-2.764,.304,.276,.249,ink,F.steel)
   b.box(1.563*s,1.255,-2.633,.25,.19,.021,blue,F.glass)
   for(const k of [-1,1]){
    b.beam([1.563*s,1.32,-2.612],[1.563*s+.064*k,1.248,-2.612],.017,ice,F.strip)
    b.box((1.563*s)+k*.372,.098,-3.649,.035,.027,3.178,tone,F.strip)
   }
   b.box(s*1.742,2.882,-3.72,.159,.046,3.083,cream,F.strip)
   if(!steps)b.box(s*2.387,.093,-.575,.078,.022,1.839,brass,F.brass)
   q.light(2*s,2.784,-2.349,4.34,cream,1.19)
  }
  })
 })
}
function ropeSystem(q:Studio,k:number){
 const l=liftLinks[k],{b}=q
 for(const s of [-1,1]){
  let prev:V|undefined
  const h=(d:number):V=>{
   const v=sheave(l,d,s*spacing)
   return [v.x,v.y+pendant,v.z]
  }
  const m=(p:V):V=>[p[0]+.17,p[1]+.274,p[2]]
  for(let j=1;j<l.chain.length;j++){
   const a=l.chain[j-1],d=l.chain[j]-a
   const n=Math.ceil(d/8.791)
   for(let i=0;i<=n;i++){
    const p=h(a+d*i/n)
    if(prev&&i){
     b.tube(prev,p,.079,ink,F.steel,6,.079,false)
     b.tube(m(prev),m(p),.032,smooth,F.steel,5,.032,false)
    }
    prev=p
   }
  }
 }
 const unit=new Batch()
 const col=colours[k%(colours.length-1)]
 lathe(unit,[0,0,0],[[0,.19],[.107,.879],[.391,1.269],[.51,1.312]],12,col,F.paint)
 lathe(unit,[0,0,0],[[.508,1.312],[1.327,1.541],[2.268,1.28],[2.39,1.17]],12,0x395163,F.glass)
 lathe(unit,[0,0,0],[[2.331,1.211],[2.691,.817],[2.812,.237]],12,col,F.paint)
 unit.cyl(0,.494,0,1.324,.082,cream,F.strip,12)
 unit.cyl(0,2.423,0,1.171,.074,k<2?hot:ice,F.strip,12)
 unit.cyl(0,3.347,0,.092,1.261,ink,F.steel,6)
 for(let j=0;j<6;j++){
  const a=j*TAU/6
  unit.beam(arc([0,.501,0],1.312,a),arc([0,1.321,0],1.568,a),.047,chrome,F.silver)
  unit.beam(arc([0,1.321,0],1.568,a),arc([0,2.368,0],1.212,a),.047,chrome,F.silver)
 }
 const fleet=new T.InstancedMesh(unit.geometry(true),q.f.standard,l.count)
 fleet.instanceMatrix.setUsage(T.DynamicDrawUsage)
 fleet.frustumCulled=false
 fleet.userData.route=['Cable',l.cycle,9,1540]
 q.chunk.add(fleet,L.solid,()=>{fleet.dispose();fleet.geometry.dispose()})
 const mover=new T.Object3D()
 q.tick.push((time,eye)=>{
  const trip=q.city.lift
  let n=0
  for(let j=0;j<l.count;j++){
   if(trip?.link===l&&trip.pod===j)continue
   const p=basket(l,j,trip?.clock??time)
   if(dist2(p,eye)>2218**2)continue
   mover.position.set(p.x,p.y,p.z)
   mover.rotation.set(p.swing,-p.yaw,p.roll,'YXZ')
   mover.updateMatrix()
   fleet.setMatrixAt(n++,mover.matrix)
  }
  fleet.count=n
  fleet.instanceMatrix.needsUpdate=true
 })
}

export function aerial(m:Monuments){
 for(const [line,posts] of supports.entries())for(const [j,pole] of posts.entries()){
  if(liftNode.slice(line*3,line*3+3).includes(j))continue
  m.site(pole.x,pole.z,1936,q=>mast(q,line,j))
 }
 for(const [j,v] of loading.entries())m.site(v.x,v.z,1884,q=>platform(q,j))
 for(const [j,l] of liftLinks.entries()){
  const ctr=sheave(l,l.length*.5)
  m.site(ctr.x,ctr.z,2249+l.length*.5,q=>ropeSystem(q,j))
 }
}
