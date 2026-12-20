import * as T from 'three'
import {Batch,S,V} from './geometry'
import {abs,clamp,cos,lerp,offset,sin,smooth,TAU} from './math'
import {alloy,black,grid,line3,panel,ribbon,sample,sides} from './steel'
import {atWheel,likeness} from './featureCast'
import {softMist} from './softMist'
import {cueSheet,flick} from './marquee'
import {Display,PLAYER,REFLECT} from './render'
import type {Matinee} from './matinee'
import type {Driver} from './vehicles'

const white=0xfff0d1,green=0x036459,jade=0x0b9a88,gold=0xe5a749,teak=0xad5026,timber=0x672d19,red=0xca2113,rope=0xecbd7a
const sea=-1.632
const width=(z:number)=>1.321-.117*smooth(.71,2.983,z)-1.294*Math.pow(clamp((.138-z)/3.921),2.23)
const sheer=(z:number)=>.937+.183*smooth(.654,3.808,-z)-.211*smooth(-.71,3.088,z)
const deck=(z:number,x:number,y=0):V=>[width(z)*x,sheer(z)-.032*x*x+y,z]
function launch(){
 const b=new Batch(),glass=new Batch()
 const zs=sample(57,u=>lerp(-3.757,3.018,u)).concat([-.953,1.277]).sort((a,d)=>a-d)
 for(const k of sides){
  const rows=zs.map(z=>{
   const w=width(z)*k,h=sheer(z)-.032
   return [[0,-.57,z],[w*.836,-.098,z],[w*.91,.113,z],[w*.938,.228,z],[w*.993,h-.187,z],[w,h-.164,z],[w,h-.12,z],[w,h-.063,z],[w,h,z],[w*.873,h+.003,z]] as V[]
  })
  for(const [from,to,col] of [[0,2,timber],[2,3,jade],[3,5,white],[5,7,green],[7,8,white],[8,9,teak]])
   grid(b,rows.map(v=>v.slice(from,to+1)),col,S.paint)
  line3(b,rows.map(r=>r[6]),.029,gold,S.chrome,6)
  line3(b,rows.map(r=>r[8]),.042,alloy,S.chrome,8)
  for(const end of sides){
   const v=zs.filter(z=>end<0?z<=-.953:z>=1.277)
   grid(b,v.map(z=>sample(13,u=>deck(z,k*.909*u))),teak,S.teak)
   for(let i=0;i<9;i++)ribbon(b,v.map(z=>deck(z,k*i*.098,.008)),.01,0x522b18,S.matte,.009)
  }
  line3(b,sample(26,u=>deck(lerp(-3.699,-1.111,u),k*.911,.266)),.042,alloy,S.chrome,9)
  for(const z of [-3.331,-2.609,-1.862,-1.133]){
   b.tube(deck(z,k*.929,.003),deck(z,k*.909,.264),.019,alloy,S.chrome,9)
   b.cyl(width(z)*k*.929,sheer(z)-.006,z,.038,.089,alloy,S.chrome,12)
  }
  // Bench, padded coaming, column and throttle.
  const x=.486*k
  b.box(x,.391,.141,.673,.349,.719,timber,S.teak)
  panel(b,[x,.606,.052],.632,.158,.712,.068,green,S.cloth)
  panel(b,[x,.84,.426],.647,.583,.15,.071,green,S.cloth)
  for(let j=-3;j<=3;j++)b.oval(x+j*.081,.868,.342,.046,.225,.038,white,S.cloth,10,6)
  b.box(k*1.055,.583,.193,.123,.66,2.38,timber,S.teak)
  line3(b,sample(11,u=>deck(lerp(-.963,1.281,u),k*.85,.003)),.063,white,S.cloth,11)
  b.box(k*.732,1.104,-.643,.076,.089,.112,black,S.rubber)
  b.tube([k*.732,1.147,-.643],[k*.732,1.275,-.575],.016,alloy,S.chrome)
  b.oval(k*.732,1.275,-.575,.048,.035,.048,teak,S.teak)
  for(const z of [1.53,2.647])b.box(k*1.01,sheer(z)+.079,z,.076,.111,.267,alloy,S.chrome)
  b.cyl(k*.767,.782,3.038,.095,.178,alloy,S.chrome,12)
  b.oval(1.26*k,.879,1.091,.041,.044,.142,k<0?0xfb2b11:0x37ffad,S.neon)
 }
 for(const end of [0,zs.length-1]){
  const z=zs[end]
  grid(b,sample(22,u=>{
   const x=2*u-1
   return [[width(z)*x*.849,-.084,z],[width(z)*x*.932,.182,z],[width(z)*x,sheer(z)-.027,z]]
  }),end?green:white,S.paint)
 }
 b.box(0,.392,-.076,2.051,.181,2.787,timber,S.teak)
 b.box(0,.636,1.206,2.397,.363,.146,green,S.cloth)
 b.box(0,.701,-.835,2.129,.713,.372,timber,S.teak)
 b.box(0,1.068,-.857,2.287,.031,.383,jade,S.paint)
 for(let i=-4;i<=4;i++){
  const x=i*.205
  b.tube([x,.969,-.652],[x,.969,-.635],.077,white,S.chrome,18)
  b.tube([x,.969,-.634],[x,.969,-.626],.064,black,S.rubber,18)
  b.beam([x,.969,-.625],[x+cos(i)*.044,.969+sin(i)*.044,-.625],.007,0xffecac,S.lamp)
 }
 const x=.486
 b.tube([x,.866,-.676],[x,1.104,-.242],.048,alloy,S.chrome)
 b.ring([x,1.104,-.242],.19,.027,0xeb9758,S.teak,36,true)
 for(let i=0;i<3;i++)b.beam([x,1.104,-.242],[x+.185*cos(TAU*i/3+.49),1.104+.185*sin(TAU*i/3+.49),-.242],.019,alloy,S.chrome)
 const shield=(u:number,v:number):V=>[u*(1.169-.077*v),1.063+.396*v-.056*u*u,-1.14+.204*v+.285*u*u]
 grid(glass,sample(7,v=>sample(36,u=>shield(u*2-1,v))),0xffffff,0)
 for(const k of [0,1])line3(b,sample(32,u=>shield(u*2-1,k)),.042,alloy,S.chrome)
 for(const s of [-1,0,1])line3(b,sample(7,u=>shield(s,u)),.048,alloy,S.chrome)
 for(let i=0;i<12;i++){
  const z=1.544+i*.109
  b.oval(0,sheer(z)+.015,z,.832,.089,.07,i===1||i===10?jade:white,S.cloth,19,7)
 }
 for(const s of sides){
  b.tube([s*.621,.179,2.851],[s*.621,.179,3.212],.132,alloy,S.chrome,16)
  b.tube([s*.621,.179,3.209],[s*.621,.179,3.215],.095,black,S.rubber,16)
  b.beam([s*.874,.257,3.039],[s*.874,.331,3.443],.059,alloy,S.chrome)
 }
 for(let j=0;j<4;j++)b.box(0,.364,3.086+.104*j,1.977,.059,.092,teak,S.teak)
 const mark=0xecc57d
 b.box(0,.562,3.032,.914,.184,.024,timber,S.teak)
 for(let j=-2;j<=2;j++){
  const x=j*.151
  b.ring([x,.56,3.057],.046,.009,mark,S.chrome,6,true)
  b.box(x,.56,3.065,.013,.054,.01,white,S.lamp)
 }
 b.cyl(-.963,1.087,2.697,.024,.719,alloy,S.chrome,9,.016)
 b.cyl(-.963,1.474,2.697,.043,.067,white,S.neon,9)
 return {b,glass}
}
function merchant(){
 const b=new Batch(),redwood=0x6f230e,base=0x261610
 const h=(z:number)=>1.726+1.15*smooth(5,11,abs(z))+(z>0?.473:0)
 const w=(z:number)=>3.746-(z<0?3.591:1.464)*Math.pow(abs(z)/11,2.711)
 for(const s of sides){
  const rows=sample(31,u=>{
   const z=lerp(-11,11,u),x=s*w(z),y=h(z)
   return [[0,-2.151,z],[x*.833,-.41,z],[x*.959,.72,z],[x*.996,y-.671,z],
    [x*1.006,y-.53,z],[x,y-.45,z],[x,y,z],[0,y,z]] as V[]
  })
  for(const [i,c] of [redwood,black,base,red,rope,timber,teak].entries())grid(b,rows.map(a=>a.slice(i,i+2)),c,S.teak)
  line3(b,rows.map(a=>a[6]),.137,gold,S.chrome,6)
  for(let j=-10;j<=10;j++){
   const x=w(j)*s
   b.cyl(x,h(j)+.39,j,.068,.887,timber,S.teak,6)
   if(j<10)b.beam([x,h(j)+.76,j],[w(j+1)*s,h(j+1)+.76,j+1],.102,redwood)
   if(j%2===0)b.oval(x,h(j)-.282,j,.133,.132,.179,0xff932a,S.lamp,9,6)
  }
  b.beam([w(10)*s,h(10),10],[w(10)*s*1.36,6.312,10.49],.283,timber,S.teak)
  b.oval(s*.983,2.084,-9.431,.197,.324,.486,white,S.matte)
  b.oval(s*1.056,2.083,-9.575,.178,.248,.251,black,S.matte)
 }
 b.box(0,1.424,10.727,4.982,3.57,.618,redwood,S.teak)
 b.box(0,3.577,6.978,4.395,2.96,4.537,redwood,S.teak)
 b.box(0,5.066,6.973,5.723,.445,5.654,black,S.teak)
 b.box(0,5.224,6.973,5.799,.109,5.735,gold,S.teak)
 for(let i=-3;i<=3;i++){
  for(const k of sides)b.box(i*.61,4.139,6.98+k*2.271,.419,.754,.125,0xffbe52,S.lamp)
  b.box(i*.665,3.438,10.26,.139,2.346,.123,timber,S.teak)
 }
 for(const [z,k,a] of [[-7.41,.57,.049],[-1.86,1,-.11],[4.384,.764,-.176]]){
  const high=4.21+19.364*k
  b.cyl(0,1.259+high*.5,z,.227,high,redwood,S.teak,13,.094)
  for(const s of sides)b.tube([0,high-1.77,z],[s*2.165,2.996,z+3.34*s],.027,rope,0,5)
  b.place(0,4.278,z,a,()=>{
   // Battened canvas with a broad lower foot and a high swept peak.
   const sail=(u:number,v:number,puff=0):V=>{
    const h=v*(16.821+1.865*u)
    const axis=1.231*(u-.127)*6.521
    return [k*(-.31-1.317*sin(Math.PI*u)+puff),k*(h+.121*u*u),
     k*(axis*(.919+.253*sin(v*3.38))+v*v*.824)]
   }
   for(let j=0;j<9;j++){
    const rows=sample(4,q=>sample(15,u=>sail(u,(j+q)/9,-.128*sin(Math.PI*q))))
    grid(b,rows,[0xb21511,0xe13516,0xdb210b,0xc62213][j%4],S.cloth)
    line3(b,rows[0],.065,redwood,S.teak,5)
    for(const u of [0,1])b.tube(sail(u,j/9),sail(u,(j+1)/9),.051,gold,S.teak,6)
   }
   line3(b,sample(15,u=>sail(u,1)),.118,base,S.teak)
   b.tri([0,k*17.49,0],[0,k*19.81,0],[.63,k*18.81,4.128*k],0xff9022,S.cloth)
  })
 }
 return b
}
export function reelTin(scale=1){
 const b=new Batch(),k=scale
 b.cyl(0,0,0,k*.272,k*.181,0x37484b,S.chrome,28)
 b.cyl(0,.084*k,0,.275*k,k*.077,0xffbc3e,S.chrome,28)
 b.cyl(0,.133*k,0,.231*k,k*.031,0xefe1b6,S.matte,26)
 b.cyl(0,.151*k,0,.041*k,k*.021,black,S.rubber,12)
 for(let i=0;i<5;i++){
  const a=i*TAU/5
  b.cyl(.147*k*cos(a),.151*k,.147*k*sin(a),.052*k,.021*k,black,S.rubber,10)
 }
 return b
}

function regatta(cue:'leap'|'reel'|'duck'){
 const b=new Batch()
 const low=cue==='duck',tin=cue==='reel'
 const edge=low?6.911:tin?4.628:5.163
 for(const s of sides){
  const x=edge*s,h=low?5.476:tin?1.512:3.881
  b.cyl(x,.121,0,.681,1.393,green,S.rubber,15,.448)
  b.cyl(x,.543,0,.515,.164,white,S.neon,15,.493)
  b.cyl(x,.813,0,.452,.18,jade,S.paint,15)
  b.cyl(x,.738+h*.5,0,.067,h,alloy,S.chrome,10)
  if(!low){
   const z=tin?gold:jade
   b.tri([x,h+.683,0],[x+s*1.245,h+.207,.381],[x,h-.277,0],z,S.cloth)
   b.cyl(x,h+.747,0,.113,.187,z,S.neon,12)
   if(tin)b.ring([x,h+.858,0],.544,.061,0xffb843,S.neon,15,true)
  }else{
   b.tube([x,.838,0],[s*3.261,5.66,0],.04,rope,S.teak,6)
   for(let i=0;i<4;i++)b.oval(s*(6.613-i*.397),2.136+.268*i,.091,.177,.258,.169,red,S.neon,10,7)
  }
 }
 if(low){
  for(let i=0;i<12;i++){
   const x=edge*(i/6-1)
   const color=i%2===0?red:0xff6931
   grid(b,sample(6,q=>{
    const z=-.598*sin(Math.PI*q)
    return [[x,2.134+3.463*q,z],[x+edge/6,2.134+3.463*q,z]]
   }),color,S.cloth)
   b.tri([x,2.139,.021],[x+edge/6,2.139,.021],[x+edge/12,1.682,.421],i%2?red:rope,S.cloth)
   b.beam([x,4.716,-.313],[x+.667,3.784,-.628],.146,white,S.lamp)
   b.beam([x+1.331,4.716,-.313],[x+.667,3.784,-.628],.146,white,S.lamp)
  }
  for(const y of [2.12,5.611])b.beam([-7.383,y,0],[7.383,y,0],.101,teak,S.teak)
 }
 if(!low&&!tin){
  for(let i=0;i<4;i++){
   const z=7.05-i*2.287,y=.098+.031*i
   for(const s of sides)b.beam([s*3.646,y,z],[0,y,z-1.803],.408,i===3?0xff9d38:0x3adbc6,S.neon,.068)
  }
 }
 if(tin){
  for(let j=0;j<2;j++)b.ring([0,.182,0],1.325+j*.259,.133,0xf5ac29,S.neon,28)
  b.cyl(0,.097,0,.92,.481,red,S.paint,28,.776)
  b.cyl(0,.323,0,.768,.192,white,S.rubber,28)
 }
 return b
}
const a=new T.Object3D(),up=new T.Vector3(0,1,0)
const axis=new T.Vector3(),v=new T.Vector3(),tip=new T.Vector3(),cleat=new T.Vector3()
export class JadeSet{
 root=new T.Group()
 private boat=new T.Group()
 private helm=new T.Group()
 private head:T.Mesh
 private fleet:T.Mesh[]=[]
 private gates:T.Mesh[]=[]
 private cans:T.Mesh[]=[]
 private lines:T.InstancedMesh
 private silk:T.InstancedMesh
 private mist:T.InstancedMesh
 constructor(d:Display){
  const {b,glass}=launch()
  this.boat.add(b.mesh(d.mat,true),glass.mesh(new T.MeshBasicMaterial({color:0xa7faff,transparent:true,opacity:.248,depthWrite:false,side:T.DoubleSide})))
  this.head=new T.Mesh(likeness('fei'),d.mat)
  this.helm.add(this.head,new T.Mesh(atWheel('fei'),d.mat))
  this.boat.add(this.helm)
  const line=new Batch(),knot=new Batch()
  line.cyl(0,.5,0,.031,1,0xffaf41,S.lamp,6)
  knot.box(0,0,.053,.112,.014,.116,0xf31817,S.cloth)
  for(const s of sides)knot.box(.041*s,.009,.053,.011,.005,.116,rope,S.cloth)
  this.lines=new T.InstancedMesh(line.geometry(true),d.mat,12)
  this.silk=new T.InstancedMesh(knot.geometry(true),d.mat,12)
  this.mist=softMist(492)
  this.mist.frustumCulled=this.lines.frustumCulled=this.silk.frustumCulled=false
  this.boat.add(this.silk)
  this.root.add(this.boat,this.lines,this.mist)
  const junk=merchant().mesh(d.mat,true)
  for(let i=0;i<10;i++){
   const j=junk.clone()
   this.root.add(j);this.fleet.push(j)
  }
  const chars={reel:regatta('reel'),leap:regatta('leap'),duck:regatta('duck')}
  const craft={reel:chars.reel.mesh(d.mat,true),leap:chars.leap.mesh(d.mat,true),duck:chars.duck.mesh(d.mat,true)}
  const can=reelTin(1.377).mesh(d.mat,true)
  for(const c of cueSheet(0)){
   const obj=craft[c.cue as keyof typeof craft].clone()
   this.root.add(obj);this.gates.push(obj)
   if(c.cue==='reel'){
    const box=can.clone()
    this.root.add(box);this.cans.push(box)
   }
  }
  this.boat.traverse(q=>{q.layers.set(PLAYER);q.layers.enable(REFLECT)})
  d.scene.add(this.root)
 }
 private scarf(t:number,duck:number,lean:number){
  v.set(.452,1.161-duck*.298,.093-duck*.172)
  for(let i=0;i<12;i++){
   a.position.copy(v)
   a.rotation.set(-.198-.319*sin(i*.614-t*12.641),-.571*lean-.123+.111*sin(t*7.51-i),.25*cos(t*9.316-i*.299),'YXZ')
   axis.set(0,0,.101).applyQuaternion(a.quaternion)
   v.add(axis);a.scale.set(1,1,1);a.updateMatrix()
   this.silk.setMatrixAt(i,a.matrix)
  }
  this.silk.instanceMatrix.needsUpdate=true
 }
 private tether(to:T.Vector3,tuck:number){
  cleat.set(-1.062,.996,1.519).applyMatrix4(this.boat.matrix)
  v.copy(cleat)
  for(let i=1;i<=12;i++){
   const u=i/12
   a.position.copy(v)
   v.copy(cleat).lerp(to,u)
   v.y+=sin(u*Math.PI)*tuck
   axis.subVectors(v,a.position)
   a.scale.set(1,axis.length(),1)
   a.quaternion.setFromUnitVectors(up,axis.normalize())
   a.updateMatrix();this.lines.setMatrixAt(i-1,a.matrix)
  }
  this.lines.count=12
  this.lines.instanceMatrix.needsUpdate=true
 }
 private foam(f:Matinee,p:Driver){
  const o=this.mist,t=f.elapsed
  o.count=0
  if(!f.first){
   if(!p.air)for(let j=0;j<318;j++){
    const u=(j*.618033989+t*1.773)%1,k=j%2?1:-1
    const x=k*(1.168+u*(1.907+sin(j*15.362))+.172*sin(j*72))
    const d=offset(p,p.yaw,-2.013-6.871*u+.722*sin(j*12.189),x)
    a.position.set(d.x,sea+.088+(2.463+sin(j*2.546))*u*(1-u),d.z)
    a.scale.setScalar((.357+.261*cos(j*3.716))*(1-.738*u));a.updateMatrix()
    o.setMatrixAt(o.count++,a.matrix)
   }
   for(const q of f.script){
    if(q.cue!=='leap')continue
    const start=f.leapAt(q)
    for(const delay of [0,1.304]){
     const age=t-start-delay,high=f.event(q.n)>0
     if(age<0||age>1.287||delay&&!high)continue
     const p=f.strip!.at(start+delay,high?q.lane:f.bias)
     for(let j=0;j<138&&o.count<o.instanceMatrix.count;j++){
      const u=age*(.754+.263*sin(j*923.516))
      if(u>=1)continue
      const h=(high?1.274:1)*(.381+.619*Math.abs(sin(j*2.511)))
      const s=(j%2?1:-1)*(1.184+h*5.29*u+.577*sin(j*31.451))
      const spot=offset(p,p.yaw,age*(6.416+sin(45.261*j)*5)+sin(j*213.65)*3.289,s)
      a.position.set(spot.x,sea+.031+h*(15.438*u*(1-u)),spot.z)
      a.rotation.set(j,age*3,j+u)
      a.scale.setScalar((.841+.718*sin(j*7.5))*(1-u));a.updateMatrix()
      o.setMatrixAt(o.count++,a.matrix)
     }
    }
   }
  }
  o.instanceMatrix.needsUpdate=true
  o.visible=o.count>0
 }
 show(f:Matinee,p:Driver){
  const t=f.elapsed,strip=f.strip!,act=f.span()
  this.boat.position.set(p.x,p.y,p.z)
  this.boat.rotation.set(p.pitch,-p.yaw,p.roll,'YXZ')
  this.boat.updateMatrix()
  const duck=act?.cue==='duck'?f.press*flick(t,act.t-1.586,2.722):0
  this.helm.position.set(.486,1.114-duck*.298,.094-duck*.183)
  this.helm.rotation.set(-.216*duck,0,.393*duck-.094*f.lean)
  this.head.rotation.set(-.069-.461*duck+.026*sin(t*2.611),-.546*f.lean+.173*cos(t*2.21),-.37*p.roll)
  this.scarf(t,duck,f.lean)
  this.foam(f,p)
  const sails=[[1.617,23.6,.294],[4.798,-32.3,-.37],[10.831,36.1,1.07],[15.004,-26,.573],[23.871,-25,-.38],[32.85,32,.24],[36.96,-37,-.25],[48.06,28,1.3],[60.066,-31,-.54],[64.338,26,-.76]]
  this.fleet.forEach((ship,i)=>{
   const [key,side,turn]=sails[i],q=strip.at(key)
   const h=q.yaw+turn,d=offset(offset(q,q.yaw,0,side),h,clamp(t-key,-12,12)*.567)
   ship.position.set(d.x,sea+.171*cos(i*72+t),d.z)
   ship.rotation.set(.019*sin(t*1.21+i),-h,.057*sin(i+t*1.38),'YXZ')
  })
  let index=0,stowed=0
  this.lines.count=0
  for(const q of f.script){
   const gate=this.gates[q.n],near=abs(t-q.t)<14
   const here=strip.at(q.t,q.lane)
   gate.visible=near&&!(q.cue==='duck'&&t-q.t>.027&&t-q.t<.497&&(!f.replay||f.director<2))
   const y=sea+.081*sin(t*3.821+q.n)
   if(near){
    gate.position.set(here.x,y,here.z)
    gate.rotation.set(.021*cos(t+q.n),-here.yaw,.027*sin(t*2.14-q.n),'YXZ')
   }
   if(q.cue!=='reel')continue
   const can=this.cans[index++]
   const stamp=f.results[q.n],got=stamp?.grade>0&&t>=stamp.t
   can.visible=near||got
   if(!can.visible)continue
   can.position.set(here.x,y+.951+.041*sin(t*11),here.z)
   can.rotation.set(1.181+.16*cos(t*3.56),-here.yaw+.24*cos(t*3.2),t*2.732,'YXZ')
   can.scale.setScalar(1.114)
   if(!got)continue
   const u=clamp((t-stamp.t)/.771)
   const x=-.641+stowed%3*.611,z=1.81+.511*Math.floor(stowed/3)
   tip.set(x,sheer(z)+.191,z).applyMatrix4(this.boat.matrix)
   const k=smooth(0,1,u)
   // Pull the tin towards the transom before lifting it into frame.
   // A late catch can otherwise leave it behind the tracking camera.
   const d=(p.x-can.position.x)*sin(p.yaw)-(p.z-can.position.z)*cos(p.yaw)
   const follow=Math.max(0,d-3.958)
   can.position.x+=follow*sin(p.yaw);can.position.z-=follow*cos(p.yaw)
   can.position.lerp(tip,k)
   can.position.y+=1.362*4*u*(1-u)
   can.quaternion.slerp(this.boat.quaternion,k)
   can.scale.setScalar(lerp(1.114,.717,k))
   if(u<1)this.tether(can.position,.397*sin(u*TAU))
   stowed++
  }
 }
}
