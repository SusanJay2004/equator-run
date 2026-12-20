import {Anatomy,bone as k,coat as c,wink,type AnimalRig,type PosePalette} from './animalRig'
import {loft,catchFish} from './animalMesh'
import {type Batch,type V,tone} from './geometry'
import {abs,clamp,cos,lerp,max,sin,smooth} from './math'
import type {Beast} from './habitats'

const cocoa=0x613e32,back=0x4e342d,shade=0x312123,cream=0xe8cdb3,ink=0x191420,copper=0xd66f2c
const white=0xf8ead6
function whiskers(b:Batch,cat:boolean){
 const y=cat?-.021:-.019,z=cat?-.079:-.11
 for(const s of [-1,1]){
  for(let i=0;i<8;i++){
   const root:V=[s*(.036+.004*sin(i*3.4)),y+.006*(i%4),z+.011*cos(3*i)]
   const arc:V=[s*(.077+.007*sin(i*31.2)),y+.017+.01*(i-4),z-.014-.016*cos(2.993*i)]
   const tip:V=[s*(.113+.032*sin(2.216*i)),y-.003+.014*(i-4),z-.017-.042*cos(3.42*i)]
   b.tube(root,arc,.00121,0xecd4b9,c.pad,4,.00073,false)
   b.tube(arc,tip,.00073,white,c.pad,4,.00018,false)
   b.oval(...root,.0021,.0021,.0021,shade,c.pad,5,3)
  }
 }
}
function eyes(a:Anatomy,cat:boolean){
 a.node(k.eyes,k.head,0,.019,0)
 a.paint(k.eyes,b=>{
  const x=cat?.037:.053,z=cat?-.069:-.084
  const rr=cat?.0146:.0116
  for(const s of [-1,1]){
   b.oval(s*x,0,z,rr*1.18,rr*1.166,.0126,ink,c.eye,14,9)
   b.oval(s*(x+.0021),-.001,z-.003,rr*1.12,rr,.012,cat?0x93b64f:0x9a562e,c.iris,14,9)
   b.oval(s*(x+.0043),.001,z-.006,cat?.0076:.011,.0127,.011,0x0f1117,c.eye,14,8)
   b.oval(s*(x+.0043)-.003,.005,z-.016,.00356,.00373,.0029,0xfff7d7,c.shine,9,5)
   b.oval(s*(x+.0043)+.003,-.002,z-.017,.00171,.0017,.0013,0xb8daff,c.shine,7,4)
  }
 })
}
function otterFace(a:Anatomy){
 a.paint(k.head,b=>{
  loft(b,[
   [-.113,-.003,.022,.017],[-.095,.001,.058,.042],[-.064,.006,.086,.063],
   [-.019,.009,.098,.079],[.025,.006,.095,.082],[.068,0,.079,.065],[.108,-.021,.052,.04],[.135,-.031,.012,.012]],
   (_,y,z)=>y<-.47?cream:z>.06?back:y>.61?0x79513c:cocoa,c.fur,24)
  for(const s of [-1,1]){
   b.oval(.09*s,.022,.022,.024,.031,.016,cocoa,c.fur,13,7)
   b.oval(.096*s,.023,.013,.0165,.022,.012,0x352428,c.pad,12,7)
   b.oval(.056*s,-.017,-.061,.042,.027,.044,0xcda988,c.fur,15,9)
   b.oval(.026*s,-.012,-.099,.041,.032,.033,0xf2dac0,c.fur,15,8)
   b.oval(.049*s,.038,-.059,.031,.009,.018,0x9c6e53,c.fur,11,6)
   b.oval(.015*s,.008,-.135,.009,.005,.004,0x140f18,c.eye,8,5)
  }
  b.oval(0,.008,-.124,.034,.019,.014,0x241d23,c.horn,16,8)
  b.tube([0,.001,-.129],[0,-.035,-.12],.0024,shade,c.pad,6,.0015)
  b.oval(0,-.039,-.092,.041,.009,.023,0x2e121c,c.pad,13,5)
  whiskers(b,false)
 },(_x,_y,z)=>.57*smooth(.039,.129,z))
 a.paint(k.jaw,b=>{
  b.oval(0,0,0,.039,.013,.034,cream,c.fur,13,7)
  b.oval(0,.011,-.018,.016,.004,.013,0xbd6a6e,c.pad,11,5)
  b.place(0,.007,-.027,.63,()=>catchFish(b,0,0,0,.14))
 })
}
function catFace(a:Anatomy){
 a.paint(k.head,b=>{
  loft(b,[
   [-.079,-.005,.026,.026],[-.061,.011,.061,.05],[-.027,.007,.086,.076],
   [.018,.009,.087,.082],[.055,.01,.068,.063],[.085,0,.028,.027],[.1,0,.002,.002]],
   (x,y)=>y<-.131||abs(x)<.29?white:x<0?copper:0x332631,c.fur,22)
  for(const s of [-1,1]){
   const tip:V=[s*.074,.133,.019],inner:V=[s*.013,.069,-.029],outer:V=[s*.089,.031,-.013],rear:V=[s*.058,.033,.066]
   const col=s<0?copper:0x302029
   b.tri(inner,tip,outer,col,c.fur);b.tri(tip,rear,inner,col,c.fur);b.tri(tip,outer,rear,col,c.fur)
   b.tri([s*.037,.064,-.034],[s*.073,.116,.001],[s*.077,.049,-.023],0xe8937d,c.fur)
   b.oval(.028*s,-.012,-.06,.038,.027,.028,white,c.fur,14,8)
   b.oval(.015*s,-.013,-.081,.02,.017,.019,white,c.fur,11,8)
   b.tube([0,-.023,-.092],[.024*s,-.026,-.084],.0018,shade,c.pad,5)
  }
  b.oval(0,.001,-.091,.015,.008,.009,0xdf786e,c.pad,11,6)
  b.tube([0,0,-.096],[0,-.024,-.096],.0019,0x591e2a,c.pad,5)
  whiskers(b,true)
  b.oval(0,-.066,.021,.075,.026,.065,0x127b79,c.pad,22,8)
  b.oval(0,-.094,-.042,.016,.018,.014,0xffad25,c.horn,11,7)
 },(_x,_y,z)=>smooth(.041,.137,z))
 a.paint(k.jaw,b=>b.oval(0,0,0,.035,.009,.026,white,c.fur,9,6))
}
export function bendingTail(a:Anatomy,x:number,y:number,z:number,length:number,radius:number,end:number,pigment:(i:number)=>number,material:number){
 const segment=length/8,r=(i:number)=>end+(radius-end)*Math.pow(1-i/8,.783)
 for(let i=0;i<8;i++){
  const h=k.tail+i,col=pigment(i)
  a.node(h,i?h-1:k.body,i?0:x,i?0:y,i?segment:z)
  a.paint(h,b=>{
   loft(b,[[i?0:-.043,0,r(i),r(i)*.929],[segment*.5,0,r(i+.5),r(i+.5)*.929],[segment,0,r(i+1),r(i+1)*.929]],col,material,13)
   if(i===7)b.oval(0,0,segment,end,end,end,col,material,10,6)
  },(_x,_y,v)=>1-smooth(0,segment,v))
 }
}
export function mammal(cat:boolean):AnimalRig{
 const a=new Anatomy()
 const height=cat?.262:.221,fur=cat?c.tabby:c.fur
 a.node(k.body,-1,0,height,0)
 a.paint(k.body,b=>{
  if(cat){
   loft(b,[[-.245,.062,.012,.01],[-.207,.061,.057,.062],[-.171,.02,.09,.106],[-.109,0,.091,.119],
    [-.038,-.007,.083,.109],[.043,-.012,.083,.105],[.146,-.004,.094,.119],[.193,.007,.084,.099],[.242,.012,.051,.056],[.255,.014,.004,.006]],
    (_,y)=>y<-.49?0xf0e4ce:white,fur,18)
  }else{
   loft(b,[[-.315,.069,.02,.017],[-.269,.065,.066,.063],[-.215,.045,.089,.091],[-.163,.019,.102,.106],
    [-.103,.011,.106,.115],[0,0,.114,.12],[.104,-.01,.125,.126],[.157,-.015,.121,.111],[.228,-.02,.095,.087],
    [.269,-.023,.072,.061],[.321,-.031,.026,.042],[.343,-.036,.003,.004]],
    (_x,y,z)=>y<-.444&&z<-.14?0xd9b799:y<-.344?0x926b4f:y>.459?back:cocoa,fur,22)
  }
 })
 a.node(k.head,k.body,0,cat?.081:.09,cat?-.215:-.27)
 a.node(k.jaw,k.head,0,cat?-.037:-.046,cat?-.07:-.103)
 if(cat)catFace(a);else otterFace(a)
 eyes(a,cat)
 bendingTail(a,0,cat?.042:-.03,cat?.193:.228,cat?.373:.497,cat?.029:.081,cat?.014:.008,
  i=>cat?(i===7?white:i%2?0x493234:copper):tone(back,1.08-i*.039),c.fur)
 const femur=cat?.123:.107,shin=cat?.116:.093
 const jointY=cat?-.014:-.011
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,front=i<2,dx=s*(front?.069:.075),dz=(cat?.148:.165)*(front?-1:1)
  const hip=k.limb+i,leg=k.leg+i,paw=k.paw+i
  const foot=cat?white:0x402b2c
  a.node(hip,k.body,dx,jointY,dz)
  a.paint(hip,b=>{
   const r=front?.039:.059
   b.tube([0,0,0],[0,-femur,0],r,cat?white:cocoa,fur,13,.03)
   b.oval(0,-.006,0,r,r*1.13,r,cat?white:cocoa,fur,14,9)
  },(_x,y)=>.51*smooth(-.081,.031,y))
  a.node(leg,hip,0,-femur,0)
  a.paint(leg,b=>{
   b.oval(0,0,0,.031,.033,.032,cat?white:cocoa,fur,10,6)
   b.tube([0,0,0],[0,-shin,0],.029,foot,c.fur,11,.021)
  })
  a.node(paw,leg,0,-shin,0)
  a.paint(paw,b=>{
   b.oval(0,.002,-.019,.031,.021,.045,foot,c.fur,11,6)
   for(let j=-1;j<=1;j++){
    b.oval(j*.014,.001,-.047+.004*abs(j),.012,.013,.021,foot,c.fur,8,5)
    if(!cat)b.tube([j*.014,0,-.054],[j*.014,-.009,-.071],.004,0xbca890,c.claw,6,.001)
   }
  })
 }
 function animate(r:PosePalette,q:Beast){
  const a=q.rear,low=q.stretch,d=q.swim,breathe=.004*sin(5.27*q.clock),sit=q.rest
  const pitch=1.039*a-.458*low+.517*q.pounce-.097*d
  const body=r.joint(k.body),head=r.joint(k.head)
  body.rotation.x=pitch
  body.position.y+=breathe+.151*a-.067*low+.051*q.pounce-.073*sit
  head.rotation.set(-pitch*.936+q.tilt,-q.gaze,.077*sin(2.1*q.clock),'YXZ')
  head.position.y+=.036*d-.033*low
  r.joint(k.eyes).scale.y=wink(q.clock)
  r.joint(k.jaw).rotation.x=-.157-.114*sin(7.3*q.clock)-(q.fish?.473:0)
  for(let i=0;i<8;i++){
   const v=r.joint(k.tail+i)
   v.rotation.y=.097*sin(q.clock*3.82-i*.44)+q.tail*.234
   v.rotation.x=i?cat?-.11+.056*sin(3.7*q.clock+i*.43):.047*sin(i*.357+q.clock*3.32):
    cat?-1.35-pitch*.839:-pitch*.881+.334*(1-d)
   if(!cat&&i===3)v.rotation.x-=.235*(1-d)
   if(cat&&i>4)v.rotation.x=.38+.127*cos(q.clock*3.1)
  }
  for(let i=0;i<4;i++){
   const fore=i<2,s=i%2?1:-1,l=r.joint(k.limb+i),shinBone=r.joint(k.leg+i)
   const stride=q.step+(fore===!!(i%2)?0:Math.PI)
   const h=body.position.y+jointY*cos(pitch)-l.position.z*sin(pitch)
   const drop=max(.019,h-.022-.041*q.walk*max(0,sin(stride)))
   const ahead=q.walk*.094*cos(stride)+(fore?.141*low:-.035*low)
   const curl=Math.acos(clamp((drop*drop+ahead*ahead-femur*femur-shin*shin)/(2*femur*shin),-.999,.999))
   const bend=fore?curl:-curl
   let shoulder=Math.atan2(ahead,drop)-Math.atan2(shin*sin(bend),femur+shin*cos(bend))
   let elbow=bend
   if(fore){
    shoulder=lerp(shoulder,.164,a);elbow=lerp(elbow,1.161,a)
    shoulder=lerp(shoulder,1.632+s*.123,q.pounce);elbow=lerp(elbow,.677,q.pounce)
   }
   shoulder=lerp(shoulder,-1.184+.373*sin(stride),d)
   l.rotation.set(shoulder-pitch,0,s*(.033+.374*d+.18*q.pounce))
   shinBone.rotation.x=lerp(elbow,.292,d)
   r.joint(k.paw+i).rotation.x=-(shoulder+elbow)*(1-d)*(fore?1-.63*a-.96*q.pounce:1)
  }
 }
 return {plan:a,animate}
}
