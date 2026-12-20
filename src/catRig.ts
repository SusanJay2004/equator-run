import * as T from 'three'
import {Batch,V} from './geometry'
import {A} from './homeMaterial'
import {Kitten} from './kitten'
import {sides,half,ink,gold,red,ivory,cream,teal} from './homePieces'
import {sin,cos,TAU,clamp,smooth,decay} from './math'

const ginger=0xf89d41,chest=0xffefd4,tip=0xe36b2b,bar=0x9d4321,pad=0xf7856d,whisker=0xfff8de
function head(b:Batch){
 b.oval(0,.019,-.031,.176,.153,.156,ginger,A.fur,18,12)
 b.oval(0,-.066,-.106,.127,.081,.087,chest,A.fur,14,9)
 for(const s of sides){
  const a:V=[s*.068,.126,-.107],c:V=[s*.178,.073,-.066],d:V=[s*.151,.254,-.049],e:V=[s*.112,.097,.046]
  b.tri(a,c,d,ginger,A.fur);b.tri(a,e,d,tip,A.fur);b.tri(c,d,e,tip,A.fur)
  b.tri([s*.087,.126,-.11],[s*.165,.102,-.076],[s*.148,.219,-.069],pad,A.base)
  for(let i=0;i<2;i++){
   b.tube([.153*s,.038-i*.028,-.088],[.123*s,.01-i*.022,-.147],.009,bar,A.fur,6,.003)
  }
  b.oval(.052*s,-.049,-.164,.073,.049,.051,chest,A.fur,12,7)
  for(let i=0;i<3;i++){
   const x=.091*s,y=-.05+i*.014
   const to:V=[s*(.263-.008*i),y+(i-1)*.031,-.239+.035*i]
   b.tube([x,y,-.205],to,.0021,whisker,A.base,4,.0008)
  }
  b.beam([0,-.076,-.202],[s*.027,-.088,-.198],.005,bar)
  b.beam([s*.027,-.088,-.198],[s*.037,-.079,-.202],.005,bar)
 }
 for(let i=-1;i<=1;i++){
  const x=i*.045
  b.tube([x,.166,-.071],[x*.621,.075+Math.abs(i)*.021,-.176],.013,bar,A.fur,8,.003)
 }
 b.oval(0,-.041,-.218,.024,.015,.013,0x6b302a,A.base,9,5)
 b.oval(0,-.038,-.23,.014,.009,.004,pad,A.base,8,4)
}
function eyes(b:Batch){
 for(const s of sides){
  const x=.067*s
  b.oval(x,.0,0,.039,.047,.022,0x402c22,A.base,13,9)
  b.oval(x,-.003,-.011,.035,.041,.017,0x9db549,A.shine,12,7)
  b.oval(x,-.002,-.02,.021,.039,.013,0x222018,A.base,12,8)
  b.oval(x-.008,.015,-.032,.01,.012,.006,ivory,A.light,8,5)
  b.oval(x+.006,-.008,-.032,.004,.005,.004,ivory,A.shine,6,4)
 }
}
function back(b:Batch){
 b.oval(0,.02,.071,.166,.173,.276,ginger,A.fur,16,9)
 b.oval(0,.053,-.138,.145,.165,.176,ginger,A.fur,14,9)
 b.oval(0,.018,-.208,.117,.149,.132,chest,A.fur,14,8)
 for(let i=0;i<4;i++){
  const z=-.116+.097*i
  for(const s of sides){
   const y=.196-(i-1.5)**2*.013
   b.tube([0,y,z],[.107*s,y-.037,z-.009],.018,tip,A.fur,7,.02)
   b.tube([.107*s,y-.037,z-.009],[.152*s,y-.119,z-.026],.019,bar,A.fur,7,.005)
  }
 }
 b.oval(0,.156,-.197,.155,.052,.139,teal,A.cloth,16,8)
 b.oval(0,.118,-.336,.036,.036,.03,gold,A.metal,10,6)
}
export class Ginger{
 root=new T.Group()
 back:T.Mesh
 face:T.Mesh
 eyes:T.Mesh
 feet:T.Group[]=[]
 toes:T.Mesh[]=[]
 tail:T.Mesh[]=[]
 private stretch=0
 constructor(mat:T.Material){
  const mesh=(parent:T.Object3D,build:(b:Batch)=>void)=>{
   const b=new Batch();build(b)
   const m=b.mesh(mat,true);parent.add(m);return m
  }
  this.back=mesh(this.root,back)
  this.face=mesh(this.back,head)
  this.eyes=mesh(this.face,eyes)
  this.eyes.position.set(0,.026,-.173)
  for(const z of [-.179,.183])for(const x of [-.083,.083]){
   const leg=new T.Group();this.root.add(leg)
   leg.position.set(x,.263,z)
   this.feet.push(leg)
   mesh(leg,b=>{
    b.oval(0,-.053,.012,z>0?.084:.061,.112,z>0?.097:.058,ginger,A.fur)
    b.cyl(0,-.113,0,.046,.137,ginger,A.fur,9,.051)
    b.cyl(0,-.117,0,.049,.022,bar,A.fur,9)
   })
   this.toes.push(mesh(leg,b=>{
    b.cyl(0,-.019,0,.042,.096,chest,A.fur,9,.039)
    b.oval(0,-.071,-.022,.057,.043,.083,cream,A.fur,11,7)
    for(const i of [-1,1])b.oval(.024*i,-.077,-.087,.018,.019,.023,chest,A.fur,6,5)
   }))
   this.toes.at(-1)!.position.set(0,-.142,.002)
  }
  for(let i=0;i<8;i++)this.tail.push(mesh(i?this.tail[i-1]:this.back,b=>{
   const c=i===7?ivory:i%2?tip:ginger
   b.cyl(0,.038,0,.042,.081,c,A.fur,8,.043)
   b.oval(0,.079,0,.043,.043,.043,c,A.fur,8,4)
  }))
  for(const [i,p]of this.tail.entries())p.position.set(0,i?.075:.073,i?0:.282)
 }

 animate(q:Kitten,pet:boolean,dt:number){
  const t=q.time,z=q.step,fun=q.stretch,rest=q.nap,p=q.pounce,walk=clamp(q.speed/1.146),j=sin(t*2.713)
  const jump=p*(.403+q.speed*.028)
  this.stretch=decay(this.stretch,pet?1:0,9,dt)
  this.root.position.set(q.x,.024+jump,q.z)
  this.root.rotation.y=-q.yaw
  this.back.position.set(0,.279+walk*.024*sin(2*z)+.006*j-.114*rest+.022*fun+.034*p,-fun*.036)
  this.back.rotation.x=.073-.266*p-.087*rest+.054*j*walk-.062*fun
  this.back.scale.set(1+.046*j*(1-walk)+.064*rest,1+.021*j-.12*rest,1+.056*p)
  this.face.position.set(0,.205+.018*j+.034*fun-.149*rest,-.245-.051*rest)
  this.face.rotation.set(.089+.082*sin(3.39*t)-.261*rest+.087*walk+.294*fun+.215*q.meow,
    .164*(1-walk)*sin(.911*t)+.183*rest,.091*sin(.949*t)+this.stretch*.253*sin(6.271*t))
  const blink=1-smooth(.002,.099,Math.abs(t%3.366-2.023))
  this.eyes.scale.y=1-.925*Math.max(blink,this.stretch,rest)
  this.feet.forEach((leg,i)=>{
   const phase=sin(z+(i===0||i===3?0:Math.PI))
   leg.rotation.x=phase*.676*walk+(i<2?1:-1)*(.733*rest+1.19*p)
   leg.scale.y=1-Math.max(0,phase)*.133*walk-.238*rest
   leg.position.y=.269-.083*rest
   this.toes[i].rotation.x=-leg.rotation.x*.674
  })
  for(const [i,a]of this.tail.entries()){
   const swing=sin(t*3.281-i*.613)*.163
   a.rotation.set(i?.033-.13*q.tail+.072*sin(1.672*t-i*.136):1.213-.667*q.tail+.246*rest+.581*p,
    i?.11*swing:sin(t*.516)*.356,(i===0?.236:.023)+swing+.084*fun+.115*rest)
  }
 }
}
