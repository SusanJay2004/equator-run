import {Batch,S,V,tone} from './geometry'
import {type Habitat} from './habitats'
import {cos,RNG,sin,TAU} from './math'
import {quill} from './animalMesh'

const rock=0x635e52,moss=0x708a45,bark=0x5b3828,wood=0x975b32
function boulder(b:Batch,r:RNG,x:number,h:number,z:number,w:number,d:number,thick:number,c:number){
 const rings:V[][]=[]
 const n=r.int(6)+9
 for(const [y,k] of [[-1,.836],[-.42,1],[-.097,.87],[0,.715]]){
  const rim:V[]=[]
  for(let i=0;i<n;i++){
   const u=(i+r.range(-.14,.14))*TAU/n,f=k*r.range(.923,1.078)
   rim.push([x+w*cos(u)*f,h+y*thick,z+d*sin(u)*f])
  }
  const prev=rings.at(-1)
  if(prev)for(let i=0;i<n;i++){
   const j=(i+1)%n,shade=y>-.05?1.03:y>-.3?.947:.683,col=tone(c,shade*r.range(.9,1.055))
   b.tri(prev[i],rim[i],rim[j],col,S.granite)
   b.tri(rim[j],prev[j],prev[i],col,S.granite)
  }
  rings.push(rim)
 }
 const last=rings.at(-1)!
 for(let i=0;i<n;i++)b.tri([x,h,z],last[(i+1)%n],last[i],c,S.granite)
}
function clump(b:Batch,r:RNG,x:number,y:number,z:number,size:number){
 for(let i=0;i<12;i++){
  const a=i*2.4,s=sin(a),c=cos(a)
  const ink=r.pick([0x44642b,0x73962d,0x9eb346,0xa4b963])
  const bend=r.range(.17,.84),h=size*r.range(.43,1.12)
  const point=(v:number,k:number):V=>[x+h*(s*v*v*bend+c*k),y+h*v*(1-v*v*bend*.68),z+h*(c*v*v*bend-s*k)]
  b.quad(point(0,-.018),point(.61,-.032),point(.61,.032),point(0,.018),ink)
  b.tri(point(.61,-.032),point(1,.01),point(.61,.032),tone(ink,1.13))
 }
}
function reef(b:Batch,r:RNG){
 boulder(b,r,0,0,0,1.383,.901,.742,0x7d756b)
 boulder(b,r,-1.131,0,-.291,.653,.642,.756,rock)
 for(let i=0;i<33;i++){
  const u=TAU*i/33,x=1.433*cos(u),z=.852*sin(u),q=r.range(.18,.39)
  boulder(b,r,x,r.range(-.273,-.067),z,q,q*r.range(.83,1.28),.534,r.pick([rock,0x524638,0x354039,0x6a5c4c,0x766d63]))
 }
 for(let i=0;i<118;i++){
  const u=TAU*i/118,x=1.16*cos(u),z=.72*sin(u),q=r.range(.025,.068)
  b.oval(x,-.057,z,q,q,q*.76,r.pick([rock,moss,0x38543c,0x464931,0x8d7769]),S.granite,6,3,true)
 }
 for(const s of [-1,1]){
  const x=1.04*s
  clump(b,r,x,-.076,-.555,.376)
  clump(b,r,x,-.083,-.589,.237)
 }
 // Bleached twigs mark the water line.
 for(let i=0;i<4;i++){
  const z=r.range(-.69,-.548)
  b.tube([.066,-.023,z],[.734,.013,z+.147],.024,0xb59769,S.teak,7,.012)
 }
}
function baskets(b:Batch,r:RNG){
 const orange=0xc24627,jade=0x007877
 function bin(x:number,y:number,z:number,color:number,spin:number,full=false){
  b.place(x,y,z,spin,()=>{
   b.box(0,.016,0,.631,.032,.436,color,S.paint)
   for(const sign of [-1,1]){
    for(let i=-6;i<=6;i++)b.box(i*.048,.181,sign*.211,.019,.334,.016,color,S.paint)
    for(let i=-4;i<=4;i++)b.box(sign*.303,.181,i*.048,.024,.334,.021,color,S.paint)
    for(let i=0;i<5;i++){
     b.box(0,.344-i*.066,sign*.212,.637,i?.022:.029,.026,color,S.paint)
     b.box(sign*.31,.344-i*.066,0,.026,i?.022:.029,.452,color,S.paint)
    }
    for(const s of [-1,1])b.box(sign*.301,.178,s*.203,.041,.354,.046,tone(color,.83),S.paint)
   }
   if(full)for(let i=0;i<6;i++)for(let j=0;j<4;j++)
    b.oval((i-2.5)*.097,r.range(.294,.335),(j-1.5)*.097,.051,.054,.051,r.pick([0xcf4b28,0xf4902a,0xffad2f,0xeb5025]),S.porcelain,10,6)
   else for(let i=-4;i<=4;i++)b.box(0,.335,.045*i,.617,.04,.034,color,S.paint)
  })
 }
 bin(-.039,0,-.099,jade,.05)
 bin(.46,0,-.865,orange,.196,true)
 bin(-.098,0,-.957,orange,.146)
 bin(-.133,.359,-.947,jade,-.08,true)
 b.cyl(.915,.078,-.466,.184,.151,0x67302c,S.porcelain,19,.227)
 b.cyl(.915,.155,-.466,.203,.003,0x382922,S.matte,17)
 clump(b,r,.915,.16,-.466,.683)
}
function canopy(b:Batch,r:RNG,p:V,size:number){
 for(let i=0;i<27;i++){
  const a=i*2.4,h=r.range(.38,1)*size,d=r.range(-.24,.241)
  const q:V=[p[0]+cos(a)*h,p[1]+d*h,p[2]+sin(a)*h]
  const tip:V=[p[0]+1.45*cos(a)*h,p[1]+(d-.051)*h,p[2]+1.45*sin(a)*h]
  const green=r.pick([0x416b37,0x518432,0x75993e,0x265e38,0x8fac4a])
  b.tube(p,q,.018,bark,S.teak,6,.003)
  quill(b,q,tip,[sin(a),-.18,-cos(a)],.092*size,green,0x82a435,S.matte,.037)
  quill(b,[q[0]-.091*cos(a),q[1],q[2]-.091*sin(a)],[tip[0]+.128*sin(a),tip[1]-.097,tip[2]-.18*cos(a)],[sin(a),.18,-cos(a)],.067*size,green,green,S.matte,-.052)
  if(i%3===2)for(let j=0;j<4;j++)b.oval(q[0]+.03*j,q[1]-.043-.031*(j%2),q[2],.027,.026,.027,0xd3411b,S.porcelain,8,5)
 }
}
function roost(b:Batch,r:RNG){
 const limb=(a:V,q:V,thick:number,narrow:number)=>b.tube(a,q,thick,bark,S.teak,12,narrow)
 limb([-2.437,-.26,-.79],[-2.61,2.84,-.49],.458,.248)
 limb([-2.61,2.84,-.49],[-1.416,5.198,-.92],.261,.149)
 limb([-1.413,5.18,-.92],[1.74,5.73,-1.34],.154,.089)
 limb([-2.54,1.18,-.731],[-1.164,2.106,-.031],.195,.149)
 limb([-1.24,2.095,-.034],[.18,2.187,.015],.137,.064)
 limb([.179,2.188,.015],[.849,2.417,-.017],.063,.022)
 limb([-1.21,2.019,-.032],[-.689,2.618,-.392],.058,.028)
 limb([-2.513,1.36,-.794],[1.39,1.846,-.599],.127,.065)
 limb([1.398,1.846,-.599],[2.527,2.124,-.741],.065,.021)
 for(let i=0;i<6;i++){
  const x=1.68+.148*i
  limb([x,1.86+.034*i,-.65],[x+.42,2.38+.207*i,-.741],.032,.016)
  canopy(b,r,[x+.42,2.38+.207*i,-.741],.557)
 }
 for(let j=0;j<7;j++)canopy(b,r,[-2.034+.6*j,4.879+r.next(),-.75],1.13)
 canopy(b,r,[-.893,2.571,-.623],.395)
 canopy(b,r,[-1.907,2.087,-.332],.461)
 for(let j=0;j<9;j++){
  const a=j*2.4
  clump(b,r,-2.474+.64*cos(a),.024,-.671+.737*sin(a),r.range(.489,1.319))
  limb([-2.437,.493,-.762],[-2.437+1.21*cos(a),0,-.782+1.21*sin(a)],.158,.051)
 }
}
function fisherPost(b:Batch,r:RNG){
 b.cyl(0,.243,0,.144,2.334,0x724737,S.teak,13,.104)
 b.cyl(0,1.402,0,.105,.023,wood,S.teak,13)
 b.cyl(0,.23,0,.155,.144,0x365044,S.marine,16)
 for(let k=0;k<4;k++)b.ring([0,.917+k*.05,0],.132,.048,0xb18d6c,S.teak,23)
 for(let i=0;i<15;i++){
  const u=i*TAU/15,d=.117
  b.tube([d*cos(u),.716,d*sin(u)],[.103*cos(u),1.416,.103*sin(u)],.005,r.chance(.5)?0x936345:0x382622,S.teak,5,.002)
 }
 b.tube([.128,1.027,0],[1.62,.882,.214],.013,0xab8762,S.teak,7)
 b.tube([1.61,.881,.212],[3.46,1.06,.481],.013,0xae8261,S.teak,7)
 b.cyl(3.46,.124,.48,.144,2.274,0x724737,S.teak,11)
}
function clearing(b:Batch,r:RNG){
 for(let n=0;n<38;n++){
  const angle=r.range(0,TAU),radius=r.range(1.74,2.91),x=cos(angle)*radius,z=sin(angle)*radius
  if(z>.493)continue
  clump(b,r,x,.003,z,r.range(.128,.54))
  if(n%3===0)boulder(b,r,x,r.range(.088,.224),z,.199,.177,.334,rock)
 }
 for(let n=0;n<76;n++){
  const x=r.range(-2.117,2.117),z=r.range(-1.23,1.887),a=n*2.4
  const p:V=[x,.009,z],tip:V=[x+.137*cos(a),.016,z+.137*sin(a)]
  quill(b,p,tip,[sin(a),0,-cos(a)],.039,r.pick([0xaf6821,0xcf9127,0x675924,0xd4913c,0xbc9727]),0x9d7232,S.matte,.012)
 }
}
function fernGlen(b:Batch,r:RNG){
 clearing(b,r)
 const logStart:V=[-.041,.055,-.585],end:V=[1.245,.097,.334]
 b.tube(logStart,end,.155,bark,S.teak,19,.133)
 b.tube(end,[1.25,.097,.337],.109,0xc38a5a,S.teak,18)
 b.tube([1.25,.097,.337],[1.253,.097,.338],.084,bark,S.teak,18)
 b.tube([1.253,.097,.338],[1.256,.097,.339],.072,0xb17143,S.teak,18)
 for(let i=0;i<17;i++){
  const u=i*TAU/17,d=r.range(.147,.157),dx=.602*cos(u)*d,dz=-.798*cos(u)*d
  b.tube([-.041+dx,.055+d*sin(u),-.585+dz],[1.245+dx*.875,.097+d*.868*sin(u),.334+dz*.865],.009,r.pick([0x875843,0x34281c,0x4f2e21]),S.teak,6,.008)
 }
 for(let i=0;i<30;i++){
  const u=r.next(),x=-.041+1.281*u,z=-.53+.906*u
  b.oval(x,.16,z,.065,.063,.099,r.pick([0x57662b,0x747338,0x657936]),S.matte,9,6)
 }
 for(let j=0;j<6;j++){
  const x=(j%2?1:-1)*r.range(1.22,2.094),z=r.range(-1.772,-.615)
  const hue=r.pick([0x3e793e,0x6d9138,0x627a23])
  for(let k=0;k<5;k++){
   const angle=TAU*k/5+j*1.374,dx=cos(angle),dz=sin(angle)
   const loc=(t:number,s=0):V=>[x+.861*dx*t-s*dz,.76*Math.sin(2*t),z+.861*dz*t+s*dx]
   for(let i=0;i<14;i++){
    const t=i/14
    b.tube(loc(t),loc(t+1/14),.0054,hue,S.matte,5)
    for(const s of [-1,1])quill(b,loc(t),loc(t+.097,s*(.031+.139*sin(t*3.14))),[dx,.053,dz],.031,hue,0x9db339,S.matte,.016*s)
   }
  }
 }
}
export function habitatMesh(site:Habitat){
 const b=new Batch(),r=new RNG(45291+site.id)
 if(site.id===0)reef(b,r)
 if(site.id===1)baskets(b,r)
 if(site.id===2)roost(b,r)
 if(site.id===3)clearing(b,r)
 if(site.id===4)fisherPost(b,r)
 if(site.id===5)fernGlen(b,r)
 return b
}
