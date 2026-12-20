import {Anatomy,bone as k,coat as c,wink,type AnimalRig} from './animalRig'
import {loft,catchFish,quill} from './animalMesh'
import {Batch,type V,tone} from './geometry'
import {abs,cos,lerp,max,sin,TAU} from './math'
import type {Species} from './habitats'

const blue=0x11718e,king=0x12a8ce,mahogany=0x71311d,robin=0xde3222,coral=0xb42519
const soot=0x191824,ebony=0x171c26,night=0x161e2f,sapphire=0x153c46,white=0xf9efd7,ivory=0xffdd76
const sunflower=0xffb324,ochre=0x995527

function casque(b:Batch){
 loft(b,[[-.347,-.048,.001,.002],[-.328,-.027,.009,.015],[-.302,-.007,.017,.019],[-.268,.012,.024,.028],
  [-.217,.023,.034,.034],[-.16,.025,.042,.044],[-.117,.017,.052,.055],[-.078,.009,.061,.067],[-.041,.005,.027,.035]],
  (_x,y,z)=>z>-.123&&y<-.22?0x2a2422:y>.46?0xffedb3:ivory,c.horn,17)
 // The casque has a chocolate saddle with an ivory crown.
 loft(b,[[-.267,.04,.003,.003],[-.229,.063,.025,.022],[-.194,.076,.038,.034],[-.167,.083,.042,.038],
  [-.133,.089,.039,.037],[-.081,.091,.037,.033],[-.042,.086,.032,.033],[.014,.076,.016,.016]],
  (_x,y,z)=>z<-.173&&y<.849?0x342725:y>.374?0xffefb1:0xeeba5b,c.horn,18)
 for(const s of [-1,1]){
  b.tube([s*.046,.021,-.119],[s*.029,.022,-.233],.0032,0xe09946,c.horn,6,.0013)
  b.oval(.043*s,.042,-.136,.003,.007,.015,0x4b3732,c.horn,9,5)
 }
}
function comb(b:Batch){
 for(let j=0;j<7;j++){
  const high=.044+.011*sin(j*.8)
  b.oval(0,.083,-.072+.026*j,.017,high,.028,robin,c.plume,10,6)
  b.tube([0,.091,-.068+.026*j],[0,.123+high,-.051+.027*j],.017,robin,c.horn,8,.002)
 }
 for(const s of [-1,1]){
  b.oval(s*.025,-.077,-.081,.014,.055,.031,coral,c.plume,12,7)
  b.oval(s*.064,-.017,-.028,.019,.031,.034,robin,c.plume,12,7)
  b.oval(s*.076,-.024,-.014,.013,.021,.014,white,c.plume,10,6)
 }
}
function birdFace(plan:Anatomy,species:Species){
 const bill=species==='hornbill',bluebird=species==='kingfisher',rooster=species==='rooster',baby=species==='chick',local=species==='myna'
 const plumage=bill?night:rooster?0xaf3d1c:bluebird?mahogany:baby?0xe8b048:ebony
 const beak=bluebird?0xe03619:bill?ivory:local?sunflower:baby?0xd88117:0xf5b359
 const length=bluebird?.355:bill?.342:local?.208:.165
 plan.node(k.head,k.body,0,rooster?.267:bill?.205:baby?.121:.155,bill?-.145:-.158)
 plan.paint(k.head,b=>{
  b.oval(0,.007,0,.1,.098,.119,plumage,c.plume,local?10:19,local?6:10)
  b.oval(0,-.035,-.014,.083,.068,.099,bluebird?white:plumage,c.plume,14,7)
  if(bill)casque(b)
  else{
   loft(b,[[-length,bluebird?-.029:-.042,.002,.002],[-length*.827,-.016,.016,.017],[-.122,-.009,.033,.029],
    [-.08,-.007,.046,.041],[-.042,-.01,.028,.019]],beak,c.horn,12)
   if(rooster)comb(b)
  }
  if(baby){
   b.oval(0,.09,.026,.034,.015,.066,0x975226,c.plume,11,7)
   for(const s of [-1,1])b.oval(s*.085,.001,.01,.015,.019,.052,0x95531f,c.plume,9,5)
  }
  if(bill)b.oval(0,-.041,-.262,.035,.036,.036,0xe33411,c.ruby,13,8)
  if(bluebird)catchFish(b,0,-.033,-.267,.149)
  const eyeColor=bill?0x9bd5c6:rooster?0xc83926:local?0xf5b532:plumage
  for(const s of [-1,1]){
   b.oval(s*.083,.012,-.046,.017,.032,.041,eyeColor,c.plume,local?8:15,7)
   if(bill){
    b.oval(s*.083,.034,-.045,.012,.015,.041,white,c.plume,12,6)
    b.oval(s*.067,-.044,-.052,.01,.021,.021,0x9ed3d6,c.plume,10,5)
   }
  }
 })
 plan.node(k.eyes,k.head,0,.017,-.05)
 plan.paint(k.eyes,b=>{
  for(const s of [-1,1]){
   b.oval(s*.093,0,0,.013,.018,.019,soot,c.eye,11,6)
   b.oval(s*.097,0,0,.013,.016,.016,rooster?sunflower:bill?0x883319:0x6f4630,c.iris,10,6)
   b.oval(s*.101,0,-.001,.011,.013,.013,0x090d15,c.eye,10,5)
   if(!local)b.oval(s*.112,.0039,-.004,.0031,.0042,.0041,0xffffee,c.shine,9,4)
  }
 })
 plan.node(k.jaw,k.head,0,bill?-.047:-.031,-.079)
 plan.paint(k.jaw,b=>{
  loft(b,[[-length+.095,.002,.002,.002],[-.059,-.004,.023,.013],[-.021,-.005,.037,.017],[.014,.001,.048,.029],[.054,.009,.023,.028]],
   (_x,y,z)=>bill&&z>-.014?soot:y>.15?tone(beak,.84):beak,c.horn,10)
 })
}
export function bird(kind:Species):AnimalRig{
 const plan=new Anatomy()
 const horn=kind==='hornbill',hen=kind==='rooster',baby=kind==='chick',bluebird=kind==='kingfisher',local=kind==='myna'
 const scale=horn?1:hen?1.168:baby?.352:bluebird?.613:.429
 const torso=horn?night:hen?0x682819:baby?0xebb04b:bluebird?king:0x3a3738
 const dark=horn?ebony:hen?sapphire:baby?ochre:bluebird?blue:0x242127
 const leg=horn?0x6c6559:hen?0xb5a388:bluebird?0xd83d28:0xeb941c
 const height=hen?.278:baby?.18:.216,R=local?10:18
 plan.node(k.body,-1,0,height*scale,0)
 plan.paint(k.body,b=>{
  loft(b,[[-.236,.049,.01,.026],[-.197,.066,.069,.108],[-.146,.048,.103,.141],[-.066,.016,.132,.144],
   [.032,0,.136,.134],[.128,-.006,.107,.094],[.207,-.004,.079,.066],[.283,.014,.023,.026]],
   (_x,y,z)=>bluebird&&z<.085&&y<-.236||horn&&z>.024&&y<-.189||baby&&y<-.34?white:torso,c.plume,R)
  const neck=hen?0xce601f:bluebird?mahogany:torso
  b.tube([0,.041,-.138],[0,hen?.254:horn?.185:.138,-.143],.122,neck,c.plume,R,.077)
  if(bluebird)b.oval(0,.059,-.187,.076,.109,.062,white,c.plume,16,9)
  if(hen)for(let j=0;j<28;j++){
   const t=j*TAU/28
   const p:V=[.071*cos(t),.244,-.159+.073*sin(t)]
   quill(b,p,[.151*cos(t),-.009+.046*sin(t*3),-.102+.166*sin(t)],[sin(t),0,-cos(t)],.022,j%3?0xd87822:0xf2a731,0x692013,c.plume,.008)
  }
  if(baby)b.oval(0,.108,.05,.036,.024,.118,ochre,c.plume,12,7)
 })
 birdFace(plan,kind)
 plan.node(k.tail,k.body,0,.019,.158)
 plan.paint(k.tail,b=>{
  const n=baby?3:local?5:11
  for(let j=0;j<n;j++){
   const q=2*j/(n-1)-1
   const span=horn?.46:hen?.406:baby?.123:bluebird?.192:.29
   const tailTone=hen?(j%2?0x103b38:0x164952):bluebird?king:dark
   quill(b,[q*.05,.015,0],[q*(hen?.168:.108),.026+.021*cos(q*TAU)+(hen?.183:0),span*(1-.164*abs(q))],[1,0,0],baby?.028:.039,tailTone,
    horn&&abs(q)>.12||local?white:tailTone,c.plume,hen?-.124:-.031)
   if(hen&&j%2===0){
    const x=q*.093
    quill(b,[x,.014,0],[x*2,.087,.467],[1,0,.3*q],.023,0x204041,0x114254,c.plume,-.291)
   }
  }
 })
 for(let j=0;j<2;j++){
  const s=j?1:-1,wing=k.wing+j
  plan.node(wing,k.body,s*.086,.057,-.095)
  const tones=horn?[0x111b28,0x293144,0x161925]:hen?[0x93311c,sapphire,0xc45013]:bluebird?[king,0x197fce,0x13438c]:baby?[0xecaa53,0xae6932,0xe8c464]:[0x2f3037,0x22222a,0x393946]
  plan.paint(wing,b=>{
   const n=local?5:10
   for(let i=0;i<n;i++){
    const u=i/n,hue=tones[i%3]
    const spread=baby?.18:.279
    quill(b,[s*.014,.004,.017],[s*(.061+u*spread),-.018,.253+.061*u],[1,0,0],.043,hue,horn?white:hue,c.plume,.021)
   }
   b.tube([0,0,0],[s*.242,.013,.031],.059,tones[0],c.plume,10,.026)
   b.oval(.159*s,.027,.117,.158,.034,.124,tones[1],c.plume,12,6)
  })
  plan.node(k.flight+j,wing,s*.237,.003,.016)
  plan.paint(k.flight+j,b=>{
   const span=horn?.376:hen?.317:baby?.133:.328
   const n=local?5:10
   for(let i=0;i<n;i++){
    const u=i/(n-1),hue=tones[(i+1)%3]
    quill(b,[0,0,.03*u],[s*span*(1-.82*u*u),.034-.06*u,.063+span*.751*u],[s*u,0,u-1],.046,hue,horn||local&&i<3?white:hue,c.plume,.026)
   }
  })
  const hip=k.limb+j,foot=k.paw+j
  plan.node(hip,k.body,s*.066,-.047,.024)
  plan.paint(hip,b=>{
   b.oval(0,-.012,0,.051,.079,.067,bluebird?white:torso,c.plume,11,6)
   b.tube([0,-.041,0],[0,-height*.521,.037],.0164,leg,c.horn,8,.012)
   b.tube([0,-height*.521,.037],[0,-height+.062,-.037],.012,leg,c.horn,7,.011)
  })
  plan.node(foot,hip,0,-height+.062,-.037)
  plan.paint(foot,b=>{
   for(let i=-1;i<=1;i++){
    const tip:V=[i*.037,0,i?-.061:-.079]
    b.tube([0,.002,0],tip,.01,leg,c.horn,6,.005)
    b.tube(tip,[i*.042,-.013,tip[2]-.009],.005,soot,c.claw,5,.001)
   }
   b.tube([0,.002,0],[0,-.01,.041],.007,leg,c.claw,6,.003)
  })
 }
 return {plan,animate:(r,q)=>{
  const t=q.clock,beat=q.flap,air=q.wings
  const body=r.joint(k.body),head=r.joint(k.head)
  body.scale.setScalar(scale)
  body.position.y+=scale*(.004*cos(t*5.28)+q.rear*.013)
  body.rotation.x+=.096*air+.079*q.rear-.12*q.walk
  body.rotation.z=.063*sin(q.step)*q.walk
  head.position.y+=.006*sin(t*5)+.027*q.rear
  head.rotation.set(q.tilt,-q.gaze-.081*sin(t*2.77),-.071*q.rear)
  r.joint(k.eyes).scale.y=wink(t)
  r.joint(k.tail).rotation.set(hen?-.339:bluebird?.121:.351-.369*air+.104*sin(t*4.48),q.tail,.061*sin(t*2.9))
  r.joint(k.jaw).rotation.x=-.263*q.bill-(q.fish?.138:0)
  for(let i=0;i<2;i++){
   const s=i?1:-1,wing=r.joint(k.wing+i),tip=r.joint(k.flight+i)
   const lift=air*(.118+beat*.871)
   wing.rotation.set(-1.11*(1-air),-s*1.457*(1-air),s*lift,'YZX')
   wing.position.y-=.122*(1-air)
   wing.position.x+=s*.019*(1-air)
   wing.scale.set(lerp(.598,1,air),lerp(.731,1,air),lerp(.66,1,air))
   tip.rotation.set(0,.108*s,s*air*.417*sin(t*12+.417))
   const leg=r.joint(k.limb+i),foot=r.joint(k.paw+i)
   const angle=lerp(.683*s*sin(q.step)*q.walk,-1.196,air)
   leg.rotation.x=angle
   leg.position.y+=max(0,.057*s*cos(q.step))*q.walk
   foot.rotation.x=-angle*(1-air)
  }
 }}
}
