import * as T from 'three'
import {Batch,S,tone,V} from './geometry'
import {abs,clamp,cos,lerp,sin,smooth} from './math'
import {PLAYER} from './layers'
import {Waterbike} from './waterbike'

export const kitColors=[
 [0x0086ef,0xff481b,0x45ffef,7],
 [0xfd291b,0x101938,0xffdd23,23],
 [0x00dda6,0x271470,0xf7ff52,64],
 [0xffb907,0x5e2090,0xff3c52,92]
]
const ink=0x0a1321,carbon=0x182536,frost=0xc9d9db,snow=0xfff6eb,silver=0x99b9c6
type Chord=[z:number,beam:number,chine:number,deck:number,keel:number]
const skin:Chord[]=[
 [-1.774,.017,.347,.397,.224],[-1.612,.278,.293,.474,.057],
 [-1.376,.461,.238,.532,-.119],[-1.068,.565,.192,.571,-.247],
 [-.644,.623,.153,.481,-.36],[-.299,.637,.14,.306,-.396],
 [.123,.626,.126,.236,-.4],[.71,.601,.106,.24,-.386],
 [1.153,.542,.101,.239,-.334],[1.489,.488,.102,.185,-.278],
 [1.562,.373,.1,.157,-.242]
]
// Width, sheer, crowned deck and keel are lofted independently. The
// constant-radius rub rail runs around the hull and across the transom.
const halfShape=(c:Chord,s:number)=>{
 const [z,r,h,u,k]=c
 const f=(x:number,y:number):V=>[x*r*s,y,z]
 return [f(0,k),f(.37,k+.052),f(.79,lerp(k,h,.47)),f(.94,h-.079),f(1,h-.048),
  f(1,h),f(.94,h+.034),f(.86,lerp(h,u,.672)),f(.52,u-.027),f(.41,u),f(.268,u+.018),f(0,u+.031)]
}
export const bars=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg']
function number(b:Batch,id:number,x:number,y:number,z:number,scale:number,paint:number){
 for(let i=0;i<2;i++){
  const digit=i===0?Math.floor(id/10):id%10
  const left=x+(-.411+i*.822)*scale
  const edge=bars[digit]
  for(const key of edge){
   const index='abcdefg'.indexOf(key)
   const ox=[0,.279,.279,0,-.279,-.279,0][index],oy=[.49,.25,-.25,-.49,-.25,.25,0][index]
   const w=ox?.137:.61,h=ox?.496:.134
   b.box(left+(ox+oy*.157)*scale,y+oy*scale,z,w*scale,h*scale,.004,paint,S.cloth)
  }
 }
}
export function racerHull(id:number){
 const [base,band,accent,no]=kitColors[id],b=new Batch()
 for(const s of [-1,1]){
  const palette=[ink,carbon,tone(base,.53),ink,carbon,frost,base,base,band,snow,base]
  const tags=[0,0,9,12,12,9,9,9,9,9,9]
  const line=skin.map(q=>halfShape(q,s))
  for(let j=1;j<skin.length;j++){
   const a=line[j-1],c=line[j]
   for(let i=0;i<a.length-1;i++){
    let color=palette[i],mat=tags[i]
    if(j>5&&i>=7){color=carbon;mat=S.rubber}
    if(j===2&&i>=7)color=band
    b.quad(a[i],c[i],c[i+1],a[i+1],color,mat)
   }
   if(j===line.length-1||j===1){
    const end=j===1?a:c,m=yMid(end)
    for(let i=0;i<end.length-1;i++)b.tri([0,m,end[0][2]],end[i],end[i+1],ink)
   }
  }
  const x=(a:number)=>s*a
  // Footwells, kick-up stop, textured mat and reboarding grip.
  b.box(x(.406),.233,.412,.338,.041,1.178,ink,S.rubber)
  for(let k=0;k<12;k++)b.box(x(.416),.261,-.092+k*.09,.224,.013,.021,carbon,S.rubber,.21*s)
  b.beam([x(.536),.17,1.128],[x(.577),.329,.904],.135,band,S.paint,.127)
  b.beam([x(.598),.179,.947],[x(.639),.215,-.516],.03,accent,S.strip)
  b.beam([x(.471),.273,1.136],[x(.323),.238,1.428],.084,base,S.paint)
  b.beam([x(.3),.261,1.32],[x(.169),.314,1.462],.042,silver,S.chrome)
  b.beam([x(.565),.293,-1.073],[x(.432),.471,-.724],.063,band,S.paint)
  // Slashes flank the nose vent.
  for(let j=0;j<3;j++)b.beam([x(.419),.477-j*.012,-.98+.073*j],[x(.283),.575-j*.014,-.969+.074*j],.022,ink)
  b.beam([x(.455),.273,-1.348],[x(.159),.344,-1.673],.033,snow,S.front)
  b.beam([x(.562),.164,-.734],[x(.277),.711,-.625],.135,base,S.paint,.192)
  b.beam([x(.44),.241,-.291],[x(.29),.568,-.614],.089,band,S.paint)
  b.tube([x(.375),.148,1.221],[x(.319),.125,1.47],.056,band,S.paint)
  b.box(x(.249),.214,1.409,.156,.04,.091,0xff3b12,S.brake)
  b.tube([x(.211),.276,1.12],[x(.271),.559,1.03],.032,ink)
  b.tube([x(.271),.559,1.03],[x(.193),.559,.74],.031,band,S.paint)
 }
 b.tube([-.277,.56,1.03],[.277,.56,1.03],.033,band,S.paint)
 b.box(0,.249,1.241,.491,.083,.428,carbon,S.rubber)
 b.box(0,.296,1.228,.375,.018,.212,ink)
 for(let j=-2;j<=2;j++)b.box(j*.069,.307,1.228,.012,.01,.173,silver,S.chrome)
 b.box(0,.298,1.479,.291,.068,.035,0xff330e,S.rear)
 b.tube([0,.036,1.391],[0,-.074,1.62],.171,carbon,S.rubber,16,.134)
 b.tube([0,-.061,1.606],[0,-.079,1.646],.121,silver,S.chrome,16)
 b.tube([0,-.076,1.644],[0,-.084,1.651],.102,ink,0,16)
 b.oval(0,.371,.363,.324,.277,.846,base,S.paint,22,11)
 b.oval(0,.578,.386,.263,.189,.69,band,S.paint,21,11)
 b.oval(0,.648,.341,.23,.171,.638,carbon,S.rubber,21,11)
 b.oval(0,.701,.715,.244,.122,.319,ink,S.rubber,19,8)
 b.oval(0,.654,-.182,.174,.206,.266,ink,S.rubber,16,8)
 b.oval(0,.512,-.797,.376,.316,.547,base,S.paint,20,10)
 b.oval(0,.654,-.742,.314,.196,.382,ink,S.window,21,9)
 b.beam([0,.724,-.661],[0,.952,-.493],.201,carbon,S.paint,.138)
 b.beam([0,.712,-.557],[0,.816,-.427],.314,ink,S.rubber,.059)
 b.beam([0,.723,-.54],[0,.818,-.407],.263,0x085574,S.led,.047)
 for(let i=-5;i<=5;i++){
  b.box(i*.0215,.79,-.441,.011,.017,.014,i>3?band:accent,S.neon)
 }
 number(b,no,0,.147,1.562,.087,snow)
 return b
}
function yMid(v:V[]){return (v[0][1]+v[v.length-1][1])*.5}
export function handle(id:number){
 const b=new Batch(),[base,band]=kitColors[id]
 b.tube([-.168,0,0],[.168,0,0],.029,silver,S.chrome)
 b.box(0,.007,0,.191,.107,.104,ink,S.rubber)
 b.box(0,.019,.051,.157,.047,.021,base,S.paint)
 for(const s of [-1,1]){
  b.tube([s*.147,0,0],[s*.273,.042,.087],.026,silver,S.chrome)
  b.tube([s*.249,.042,.084],[s*.411,.041,.129],.029,carbon,S.rubber)
  b.tube([s*.395,.041,.124],[s*.421,.041,.132],.032,band,S.paint)
  b.tube([s*.249,.038,.054],[s*.391,-.025,.073],.012,silver,S.chrome)
  b.box(s*.214,.039,.065,.039,.07,.066,0xff5a19,S.led)
 }
 return b
}
function jacket(id:number){
 const b=new Batch(),[base,band,accent,no]=kitColors[id]
 b.oval(0,.07,.013,.188,.156,.126,ink,S.cloth,14,8)
 b.oval(0,.296,-.007,.226,.295,.151,base,S.cloth,16,10)
 b.oval(0,.5,-.014,.242,.132,.134,band,S.cloth,14,8)
 b.cyl(0,.582,-.011,.081,.18,ink,S.cloth,10,.074)
 b.oval(0,.292,.078,.207,.25,.105,ink,S.cloth,12,9)
 for(let j=0;j<3;j++)b.box(0,.173+.081*j,.151,.317,.063,.052,carbon,S.cloth)
 for(const s of [-1,1]){
  b.beam([s*.141,.15,.148],[s*.118,.514,.146],.049,band,S.cloth,.063)
  b.beam([s*.124,.507,.136],[s*.123,.555,-.111],.063,ink,S.cloth,.063)
  b.beam([s*.119,.436,.18],[s*.118,.491,.178],.04,accent,S.led,.008)
  b.beam([s*.085,.272,-.151],[s*.154,.504,-.128],.063,ink,S.cloth,.043)
  b.box(s*.133,.348,-.16,.054,.121,.024,band,S.cloth)
 }
 b.box(0,.381,.173,.218,.192,.041,base,S.cloth)
 number(b,no,0,.382,.196,.119,snow)
 b.box(0,.173,.181,.266,.046,.026,ink,S.rubber)
 b.box(0,.173,.197,.059,.04,.024,frost,S.chrome)
 b.box(0,.173,.21,.045,.021,.013,ink)
 return b
}
function helmet(id:number){
 const b=new Batch(),[base,band,accent]=kitColors[id]
 b.oval(0,.022,0,.146,.161,.181,base,S.paint,21,13)
 b.oval(0,-.002,-.044,.147,.111,.153,carbon,S.rubber,18,11)
 b.oval(0,.012,-.084,.153,.075,.129,ink,S.window,23,10)
 b.oval(0,-.086,-.043,.143,.057,.163,band,S.paint,16,8)
 b.oval(0,.092,-.128,.167,.026,.145,snow,S.paint,13,7)
 b.oval(0,.074,-.153,.154,.014,.124,ink,S.rubber,12,5)
 b.oval(0,.154,.005,.061,.032,.112,snow,S.paint,14,7)
 b.oval(0,.014,.157,.074,.035,.03,band,S.paint,10,5)
 b.box(0,.017,.185,.071,.011,.009,accent,S.led)
 for(const s of [-1,1]){
  b.beam([s*.125,-.089,-.067],[s*.087,-.105,-.203],.041,snow,S.paint)
  b.tube([s*.127,.007,-.01],[s*.147,.007,-.01],.039,band,S.paint)
  b.tube([s*.144,.007,-.01],[s*.156,.008,-.01],.016,ink)
  b.beam([s*.099,.129,-.069],[s*.098,.049,.134],.021,accent,S.paint)
  b.beam([s*.131,-.057,-.115],[s*.082,-.051,-.193],.013,accent,S.led)
 }
 for(let i=-1;i<=1;i++)b.box(i*.024,-.097,-.204,.012,.033,.013,ink)
 return b
}
function tail(id:number){
 const b=new Batch(),ink=id===0?0x241525:0x49231d
 b.oval(0,0,.024,.036,.034,.054,ink,S.cloth,10,6)
 b.tube([0,0,.029],[0,0,.069],.035,kitColors[id][1],S.paint,11,.029)
 for(let i=-3;i<4;i++){
  let a:V=[i*.005,0,.058]
  const len=.352+sin(11*i+2)*.036
  for(let j=1;j<=6;j++){
   const f=j/6,r=.018+.005*sin(i+f)
   const p:V=[i*.014*f+.009*sin(j+i),-.059*f*f+.018*f*cos(3*i+j*.53),.058+len*f]
   b.tube(a,p,r*(1-(j-1)/7),i===1?tone(ink,1.735):ink,S.cloth,6,r*(1-j/7))
   a=p
  }
 }
 return b
}
function segment(id:number,n:number){
 const leg=n<2,top=n===0||n===2,r=leg?top?.093:.074:top?.071:.062
 const [base,band,accent]=kitColors[id],b=new Batch()
 b.tube([0,0,0],[0,1,0],r,top&&!leg?base:ink,S.cloth,10,r*.839)
 b.oval(0,0,0,r,r*2,r,top?leg?ink:band:carbon,S.cloth,10,7)
 b.tube([0,.421,0],[0,.562,0],r*.97,leg?base:top?band:base,S.cloth,10,r*.967)
 b.tube([0,.583,0],[0,.623,0],r*.956,accent,S.paint,10,r*.939)
 if(!top)b.tube([0,.831,0],[0,.967,0],r*.91,band,S.cloth,10,r*.891)
 return b
}
function shoe(id:number,leg:boolean){
 const b=new Batch(),[base,band]=kitColors[id]
 if(leg){
  b.oval(0,0,-.046,.071,.078,.139,ink,S.rubber,11,6)
  b.box(0,-.056,-.045,.129,.026,.237,base,S.cloth)
  for(let j=0;j<4;j++)b.box(0,-.072,-.131+.052*j,.12,.02,.032,ink)
  b.box(0,.016,.083,.056,.041,.024,band,S.cloth)
 }else{
  b.oval(0,0,0,.079,.059,.064,carbon,S.cloth,10,6)
  b.oval(0,.038,-.004,.059,.026,.048,band,S.cloth,8,4)
  for(let i=-1;i<=1;i++)b.oval(i*.034,-.014,-.046,.019,.039,.031,ink,S.rubber,8,5)
 }
 return b
}
const vertical=new T.Vector3(0,1,0),delta=new T.Vector3()
function link(m:T.Mesh,start:T.Vector3,end:T.Vector3){
 delta.subVectors(end,start)
 m.position.copy(start);m.scale.y=delta.length()
 m.quaternion.setFromUnitVectors(vertical,delta.normalize())
}
const item=(b:Batch,mat:T.Material,parent:T.Object3D)=>{
 const mesh=b.mesh(mat,true)
 mesh.layers.set(PLAYER);parent.add(mesh)
 return mesh
}
class Side {
 leg:T.Mesh[];arm:T.Mesh[]
 hip=new T.Vector3();knee=new T.Vector3();foot=new T.Vector3()
 shoulder=new T.Vector3();elbow=new T.Vector3();wrist=new T.Vector3()
 constructor(mat:T.Material,group:T.Group,id:number,public sign:number){
  const part=(b:Batch)=>item(b,mat,group)
  this.leg=[part(segment(id,0)),part(segment(id,1)),part(shoe(id,true))]
  this.arm=[part(segment(id,2)),part(segment(id,3)),part(shoe(id,false))]
 }
 pose(b:Waterbike,jacket:T.Mesh,bars:T.Mesh){
  const s=this.sign,e=b.extension
  const weight=b.nozzle*.047,kick=smooth(.12,.6,b.air)*.079
  this.hip.set(.109*s,.032,.004).applyMatrix4(jacket.matrix)
  this.knee.set(.274*s+weight,lerp(.621+kick,1.4,e),lerp(-.162,1.081,e))
  this.foot.set(.388*s+weight*.151,lerp(.349,1.656,e),lerp(.261+.087*s,1.492,e))
  this.shoulder.set(.207*s,.483,0).applyMatrix4(jacket.matrix)
  this.wrist.set(.337*s,.044,.111).applyMatrix4(bars.matrix)
  this.elbow.lerpVectors(this.shoulder,this.wrist,.472)
  const stretch=this.shoulder.distanceTo(this.wrist)
  const reach=Math.sqrt(Math.max(.002,.341**2-(stretch*.488)**2))
  this.elbow.x+=reach*s*.596
  this.elbow.y-=reach*.639
  this.elbow.z+=reach*.484
  link(this.leg[0],this.hip,this.knee);link(this.leg[1],this.knee,this.foot)
  link(this.arm[0],this.shoulder,this.elbow);link(this.arm[1],this.elbow,this.wrist)
  this.leg[2].position.copy(this.foot);this.leg[2].rotation.x=-.442*e
  this.arm[2].position.copy(this.wrist);this.arm[2].rotation.y=bars.rotation.y
 }
}
export class RacerView{
 root=new T.Group();body=new T.Group();person=new T.Group()
 jacket:T.Mesh;helmet:T.Mesh;bars:T.Mesh;sides:Side[];pony?:T.Mesh
 constructor(material:T.Material,id:number){
  this.root.add(this.body);this.body.add(this.person)
  item(racerHull(id),material,this.body)
  this.bars=item(handle(id),material,this.body)
  this.jacket=item(jacket(id),material,this.person)
  this.helmet=item(helmet(id),material,this.person)
  if(id===0||id===2){
   this.pony=item(tail(id),material,this.helmet)
   this.pony.position.set(0,-.084,.128)
  }
  this.sides=[-1,1].map(s=>new Side(material,this.person,id,s))
 }
 draw(b:Waterbike,t:number,first=false){
  this.root.position.set(b.x,b.y+.537,b.z)
  this.root.rotation.set(b.pitch+(first?0:b.trickPitch),-b.yaw,b.roll+(first?0:b.trickRoll),'YXZ')
  this.body.position.y=-.537
  this.helmet.visible=this.jacket.visible=!first
  const e=b.extension,lean=b.nozzle*clamp(abs(b.speed)/26),rise=b.airborne?.057:0
  const sink=b.landing*.055+.006*sin(t*2.94+1.71*b.rider)
  this.bars.position.set(0,.941,-.479)
  this.bars.rotation.y=-.366*b.nozzle
  this.bars.updateMatrix()
  this.jacket.position.set(lean*.096,.856+rise-sink+e*.494,.167+.455*e+b.carve*.056)
  this.jacket.rotation.set(lerp(-.443-.135*clamp(b.power)-.154*b.landing,-1.459,e),-.135*lean,-lean*.296,'ZXY')
  this.jacket.updateMatrix()
  this.helmet.position.set(0,.731,-.027).applyMatrix4(this.jacket.matrix)
  this.helmet.rotation.set(-.16-.562*e-.19*sink,-.41*b.nozzle,-lean*.11,'YXZ')
  if(this.pony){
   const v=clamp(abs(b.speed)/26)
   this.pony.rotation.set(.849-.737*v+v*.094*sin(23*t)+.245*b.landing,-lean*.462+sin(14*t)*v*.157,.072*sin(t*9))
  }
  for(const side of this.sides){
   side.arm[0].visible=!first
   side.pose(b,this.jacket,this.bars)
  }
 }
}
