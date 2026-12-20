import {Anatomy,bone as k,coat as c,type AnimalRig,wink} from './animalRig'
import {loft} from './animalMesh'
import {bendingTail} from './mammals'
import {cos,sin,smooth} from './math'
import type {V} from './geometry'

const umber=0x342c25,slate=0x252429,sand=0xdaae67,clay=0x564a35
const black=0x141520,belly=0xb59b70

function face(a:Anatomy){
 a.node(k.head,k.body,0,.078,-.311)
 a.paint(k.head,b=>{
  loft(b,[[-.261,-.018,.006,.009],[-.247,-.014,.031,.019],[-.188,-.004,.047,.032],
   [-.125,.009,.052,.044],[-.089,.014,.063,.057],[-.051,.01,.068,.061],[.012,-.009,.072,.076],
   [.068,-.016,.071,.077],[.143,-.061,.084,.086]],(_x,y,z)=>y<-.4?belly:z<-.129?clay:umber,c.scales,19)
  // Gular folds, postocular stripe, tympanum and the nostrils on top of the snout.
  for(const s of [-1,1]){
   b.oval(.058*s,.034,-.092,.016,.016,.043,clay,c.speck,11,6)
   b.oval(.035*s,.009,-.198,.007,.006,.013,black,c.plain,9,5)
   b.oval(.071*s,-.001,.013,.004,.014,.013,sand,c.scales,11,6)
   b.oval(.074*s,-.002,.011,.004,.012,.009,black,c.pad,10,6)
   b.tube([s*.061,-.008,-.093],[s*.074,-.029,.036],.007,0xe6c281,c.scales,7,.009)
   for(let i=0;i<7;i++){
    const z=-.036+.02*i
    b.tube([s*.071,-.049-i*.004,z],[s*.027,-.088-i*.006,z+.009],.004,belly,c.scales,7,.008)
   }
  }
 },(_x,_y,z)=>smooth(.019,.144,z))
 a.node(k.jaw,k.head,0,-.039,-.043)
 a.paint(k.jaw,b=>{
  loft(b,[[-.212,.008,.004,.002],[-.193,.005,.028,.012],[-.103,.002,.047,.022],[-.024,-.003,.062,.029],[.056,0,.044,.018]],
   (_x,y)=>y>0?0x4d3930:0xc49d6b,c.scales,13)
  b.oval(0,.017,-.118,.039,.009,.085,0x883c3a,c.pad,12,5)
 })
 a.node(k.eyes,k.head,0,.014,-.095)
 a.paint(k.eyes,b=>{
  for(const s of [-1,1]){
   b.oval(s*.064,0,0,.009,.014,.018,0xe6c378,c.horn,14,6)
   b.oval(s*.067,0,0,.0079,.011,.013,0xb77621,c.iris,12,6)
   b.oval(s*.07,0,0,.006,.009,.008,black,c.eye,11,6)
   b.oval(s*.076,.004,-.003,.002,.003,.003,0xfff3b1,c.shine,7,4)
  }
 })
 a.node(k.wing,k.head,0,-.037,-.232)
 a.paint(k.wing,b=>{
  const violet=0x273059
  b.tube([0,0,0],[0,-.019,-.098],.009,0x363a62,c.pad,9,.005)
  for(const s of [-1,1]){
   b.tube([0,-.019,-.096],[s*.018,-.024,-.146],.0055,violet,c.pad,7,.0033)
   b.tube([s*.018,-.024,-.146],[s*.029,-.018,-.181],.0033,0x444578,c.pad,7,.0009)
  }
 })
}

export function monitor():AnimalRig{
 const a=new Anatomy()
 a.node(k.body,-1,0,.138,0)
 a.paint(k.body,b=>{
  loft(b,[[-.364,.067,.032,.047],[-.314,.054,.069,.074],[-.221,.032,.084,.085],[-.164,.021,.096,.093],
   [-.092,.006,.113,.106],[-.012,.003,.119,.114],[.068,.002,.118,.108],[.147,.004,.104,.096],
   [.228,.004,.094,.092],[.302,-.009,.078,.072],[.364,-.011,.063,.058],[.399,-.013,.031,.039]],
   (_x,y,z)=>y<-.53?belly:y>.46&&z<.167?slate:umber,c.speck,24)
  for(let j=0;j<25;j++){
   const z=-.136+j*.018,y=.118-.13*Math.max(0,z-.029)
   b.oval(0,y,z,.004,.008,.012,0x413924,c.scales,7,4)
  }
 })
 face(a)
 bendingTail(a,0,-.016,.294,.974,.077,.003,i=>i%2?0x837049:slate,c.speck)
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,front=i<2,d=front?1:-1
  const hip=k.limb+i,shin=k.leg+i,paw=k.paw+i
  a.node(hip,k.body,s*.078,-.011,front?-.176:.179)
  a.paint(hip,b=>{
   b.tube([0,0,0],[s*.131,-.029,.071*d],front?.035:.049,umber,c.speck,11,.027)
   b.oval(.046*s,-.008,.019*d,.082,front?.037:.053,front?.041:.057,umber,c.speck,11,7)
  })
  a.node(shin,hip,s*.131,-.029,.071*d)
  a.paint(shin,b=>{
   b.oval(0,0,0,.031,.031,.029,umber,c.speck,10,6)
   b.tube([0,0,0],[s*.01,-.084,-.108*d],.03,clay,c.speck,11,.018)
  })
  a.node(paw,shin,s*.01,-.084,-.108*d)
  a.paint(paw,b=>{
   b.oval(0,-.002,-.018,.029,.014,.043,clay,c.scales,11,6)
   for(let j=-2;j<=2;j++){
    const scale=1-.308*Math.abs(j-.5)/2
    const v:V=[j*.027,.001,-.125*scale]
    b.tube([j*.011,0,-.024],v,.0076,clay,c.scales,7,.0036)
    b.tube(v,[j*.031,-.012,v[2]-.015],.004,black,c.claw,6,.0007)
   }
  })
 }
 return {plan:a,animate:(r,q)=>{
  const t=q.clock,h=q.rear,w=q.walk,u=q.step
  const body=r.joint(k.body),head=r.joint(k.head)
  const bob=.006*cos(4.298*t)
  body.position.y+=h*.019+bob
  body.rotation.set(.11*h,.171*w*sin(u),.05*w*sin(u))
  head.rotation.set(q.tilt+.057*sin(3.731*t),-.316*sin(1.81*t)-q.gaze,.097*sin(t*3.79))
  head.position.y+=.054*h
  r.joint(k.eyes).scale.y=wink(t)
  r.joint(k.jaw).rotation.x=-q.bill*.138
  const tongue=r.joint(k.wing)
  tongue.scale.setScalar(Math.max(.0001,q.bill))
  tongue.position.z+=.066*(1-q.bill)
  tongue.rotation.set(.149*cos(t*14.23),.213*sin(t*8.34),0)
  for(let i=0;i<8;i++){
   const joint=r.joint(k.tail+i)
   joint.rotation.y=q.tail*(i<4?.31:-.235)+.126*sin(3.46*t-i*.831)
   joint.rotation.x=i===0?.204+.368*h:i===2?-.138-.016*h:i===4?-.109-.497*h:.019*sin(t*3.4-i*.51)
  }
  for(let i=0;i<4;i++){
   const front=i<2,s=i%2?1:-1,phase=u+(front===(s===1)?Math.PI:0)
   const hip=r.joint(k.limb+i),leg=r.joint(k.leg+i),foot=r.joint(k.paw+i)
   hip.rotation.y=.594*w*sin(phase)*s
   hip.position.y-=bob+(front?.041:-.003)*h
   leg.position.y+=Math.max(0,.047*w*cos(phase))
   foot.rotation.y=-.527*s-.18*w*sin(phase)
  }
 }}
}
