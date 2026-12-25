import * as T from 'three'
import {Batch,V,add,scale,between,sub,unit,cross,tone} from '../geometry'
import {RNG,sin,cos,smooth,TAU,lerp,clamp} from '../math'
import {pipe,pi,lathe,sculpt,bezier,smoothChain,plus,xyz,up,dot,changeY} from './loft'
import {M,castStyles} from './costume'
import type {Passenger} from './attire'
import {F} from './fabric'

export function groom(id:number,b:Batch,metal:Batch,shell:(x:number,y:number)=>number,fine:boolean,guest?:Passenger){
 const st=castStyles[id],n=id%2
 // Close-cropped base below the swept locks.
 function cap(u:number,v:number):V{
  const a=TAU*u
  const r=1.458-.379*cos(a)+.332*smooth(.22,.94,-cos(a))+.36*smooth(.64,1.,cos(a))*(1.-v)
  const t=(.00051+v)*(id===1?r-.051:r)
  const x=(.088+.002*n)*sin(a)*sin(t)
  const y=.126+(.104+.005*n)*cos(t)
  const z=-.002+.002*n-(.113+.008*n)*cos(a)*sin(t)
  return [x,y,z]
 }
 sculpt(b,cap,48,17,guest?.hair??st.hair,M.roots)
 const s=new Salon(id,b,fine)
 const offset=b.vertices
 if(guest&&(guest.n===0||guest.n===4))overTime(s,guest.n,guest.hair)
 else [manta,forge,orchid,monsoon][id](s)
 if(!guest)ornaments(id,metal)
 else earThings(metal,guest.n)
 const tangent=new Float32Array(3*b.vertices)
 tangent.set(s.strands,3*offset)
 return new T.BufferAttribute(tangent,3)
}

// Control points below are in millimetres relative to the jaw hinge. Each
// lock uses a parallel-transported elliptical section, with the root hidden
// inside the skull cap and a thinner tip. The second UV is distance along it.
class Salon{
 readonly rng:RNG
 readonly sty:typeof castStyles[number]
 count=0
 strands:number[]=[]
 constructor(readonly id:number,readonly b:Batch,readonly fine:boolean){
  this.sty=castStyles[id]
  this.rng=new RNG(91+id*3117)
 }
 lock(chain:V[],spread:number,depth:number,c:number,twist=0,sections=0,span=.943){
  const {b,rng}=this
  this.count++
  if(!this.fine&&spread<3.9)return
  const f=smoothChain(chain),slim=spread<1.6
  const n=sections||(slim?10:this.fine?16:10),m=slim?3:this.fine?8:5
  const pigment=tone(c,rng.range(.872,1.082))
  let prevD:V|undefined
  let prev:V[]|undefined,previousN:V[]=[],u:V|undefined
  for(let j=0;j<=n;j++){
   const t=j/n,p=f(t)
   const d=unit(sub(f(Math.min(1,t+.004)),f(Math.max(0,t-.004))))
   const radial=unit(sub(p,[0,123,14]))
   const basis=unit(cross(d,radial))
   if(j===0)u=basis
   const z=unit(cross(d,u!)),x=unit(cross(z,d))
   const fade=Math.max(.014,Math.sin(pi*(.032+.968*(t**1.364))))**span
   const radius=(.211+.789*(1.-smooth(.53,1,t)))*.63+fade*.37
   const a=spread*(.04+.964*fade)*(.83+.24*radius)
   const h=depth*(.023+.976*fade)*(.73+.37*radius)
   const row:V[]=[],normals:V[]=[]
   for(let i=0;i<m;i++){
    const angle=TAU*i/m+twist*t
    let v=plus(p,x,a*cos(angle));v=plus(v,z,h*sin(angle))
    row.push(scale(v,.001))
    normals.push(unit(add(scale(x,h*cos(angle)),scale(z,a*sin(angle)))))
   }
   if(prev)for(let i=0;i<m;i++){
    const l=(i+1)%m
    this.strands.push(...prevD!,...prevD!,...d,...d)
    b.quad(prev[i],prev[l],row[l],row[i],pigment,M.hair,[i/m,(j-1)/n,(i+1)/m,t],[previousN[i],previousN[l],normals[l],normals[i]])
   }
   prevD=d;prev=row;previousN=normals;u=x
  }
 }
 wisps(chain:V[],c:number,d:number,count=3){
  const r=this.rng
  if(this.fine)for(let j=0;j<count;j++){
   const v=chain.map(([x,y,z],k):V=>[x+Math.sin(k*.659+j*7.)*d+r.range(-1.7,1.7),y+(k>1?r.range(-2,2)-1:1)+.39*d,z+r.range(-2,2)-.22*d])
   this.lock(v,r.range(.36,.946),.39,c,.26)
  }
 }
}

// Choppy navy bob. Back contours break at the nape so the jacket collar
// is still visible at the normal follow-camera distance.
function manta(s:Salon){
 const {rng,sty}=s
 const colour=()=>rng.pick([sty.hair,0x161523,0x1b1a2f,0x1d2037,0x282a40,0x222034])
 for(let layer=0;layer<2;layer++){
  const steps=layer?26:33
  for(let j=0;j<steps;j++){
   const a=lerp(1.024,TAU-.925,(j+rng.range(-.2,.2))/(steps-1))
   const h=sin(a),d=-cos(a),f=layer*5
   const tip=rng.range(-12.,7.)+24*layer+17*d
   const w=rng.range(-13.,10.)
   const x=sin(a+w*.002),z=-cos(a+w*.002)
   const u:V[]=[
    [-17+17*h,188,8+10*d],[-9+53*h,215+f,9+61*d],
    [h*(85+f),180+rng.range(-8,9),4+d*(96+f)],
    [h*(95+f),124,3+d*(114+f)],[(98+f)*x,69+layer*12,3+(121+f)*z],
    [(92+f)*x+w,tip+18,4+(115+f)*z],[79*x+w*1.13,tip,1+110*z]
   ]
   if(d<.173){u[2][2]-=9;u[3][2]-=11;u[4][2]-=13;u[5][2]-=7;u[6][2]-=10}
   s.lock(u,layer?14.7:23,layer?6.5:13,colour(),rng.range(-.348,.285),19,.691)
   if(layer&&(j%4===0||j===25))s.wisps(u,j%8===0?sty.dye:colour(),6)
  }
 }
 // Asymmetric side part, bent tips and discrete electric-blue underlights.
 for(const sign of [-1,1]){
  const leading=sign>0
  for(let j=0;j<14;j++){
   const d=j/13
   const root=lerp(-27,-18,d)
   const x=sign*(leading?45+d*45:60+d*26)
   const y=(leading?111-46*d:103-45*d)+rng.range(-16,17)
   const z=lerp(-110,-79,d)
   const chain:V[]=[
    [root,199,-4+d*12],[root+sign*22,219-d*4,-40-12*d],
    [sign*(leading?16+29*d:46+15*d),203+9*d,-90+d*15],
    [x*.919,166+rng.range(-7.,9.),z-3],
    [x,y+21,z+rng.range(-5,4)],[x-sign*(1+d*7),y,z+6]
   ]
   const c=colour()
   s.lock(chain,rng.range(7,13.1),rng.range(4,7.31),c,rng.range(-.59,.5),18,1.146)
   if(j%3===0)s.wisps(chain,c,5)
  }
  for(let j=0;j<8;j++){
   const h=j/7
   const x=sign*(65+h*22),z=-81+25*h
   const tip=34+rng.range(-21,20)+h*6
   const chain:V[]=[[27*sign,204,-47],[64*sign,171,-83],[x,100,z-4],[x*1.079,67,z+2],[x*.978,tip,z-2],[x*.863,tip-14,z-11]]
   s.lock(chain,10.,4.11,j===3&&leading?0x2257ce:colour(),.18,18,.659)
   if(j===3||j===5)s.wisps(chain,j===3&&leading?0x4888ff:sty.dye,3.6)
  }
 }
 // A swept fringe in three lengths. Separate the ends into ribbons with
 // different bends. Short hairs lift away from the edge of the bob.
 const r=new RNG(1936)
 for(let i=0;i<18;i++){
  const t=i/17,bend=12*sin(t*pi)
  const x=-24+63*t
  const y=157-33*t+7*sin(5*t)+r.range(-8,8)
  const z=-112+8*t*t
  const tips:V[]=[
   [-29,197,-2],[-29+t*11,217,-57],[x*.59-17,199,-93-4*t],
   [x-11-bend*.481,173+r.range(-6,5),z-2],
   [x-4,y+13,z+r.range(-7,1)],[x+5+r.range(-4,4),y,z+3]
  ]
  const c=i===3?0x2e3859:colour()
  s.lock(tips,r.range(2.39,6.27),r.range(1.59,4.51),c,.45,16,1.272)
  if(!s.fine)continue
  const fly=tips.map(([x,y,z],j):V=>[x+3*sin(i+1.43*j),y-(j===5?r.range(5,16):1),z-2.71])
  s.lock(fly,r.range(.41,1.27),.338,i%5?c:0x344579,.69,13)
  if(!(i%3))s.wisps(fly,c,4.13,2)
 }
 for(const dir of [-1,1])for(let i=0;i<12;i++){
  const t=i/11
  const y=54+57*t+r.range(-12,14)
  const x=(79-25*t)*dir,z=-95-12*t
  const v:V[]=[
   [-20,195,18],[dir*34-9,214,-59],[dir*(60-11*t),180,z+13],
   [x+3*dir,147,z+5],[x-7*dir,y+21,z-2],[x-dir*(18-12*t),y,z+7]
  ]
  const dye=i===1||i===2?0x344f9c:colour()
  s.lock(v,r.range(1.5,4.94),2.165,dye,.83,15,1.321)
  if(i%3===1)s.wisps(v,dye,6.61)
 }
 for(let j=0;j<52;j++){
  const a=lerp(1.003,TAU-1.061,j/51),x=sin(a),z=-cos(a)
  const h=rng.range(-11,39),d=rng.range(-13,13)
  const u:V[]=[[-9,211,3],[x*57,216,13+z*71],[x*96,171,1+z*101],[x*103,93,4+z*126],[x*101+d,48,4+z*121],[x*83+d*1.9,h,7+z*118]]
  s.lock(u,rng.range(1.3,5.9),2.56,(j===2||j===49||j===38)?0x244eab:colour(),rng.range(-.28,.49),18,.672)
  if(j%4===0)s.wisps(u,sty.dye,4.7,2)
 }
 for(let i=0;i<15;i++){
  const y=rng.range(217,237),u=rng.range(-57,69)
  s.lock([[-23,201,3],[-19,222,9],[u*.7,y,31],[u,207,66],[u*1.24,182,78]],rng.range(.43,3.69),.85,colour(),.27)
 }
}
// A silver swept-back crest with the sides cut short.
function monsoon(s:Salon){
 const {rng,sty}=s
 const colour=()=>rng.pick([0xc9c6bb,0xb9b4ac,0xeae7d8,0xd5ccbe,0xc1bcb7,0xaca098])
 for(let i=0;i<41;i++){
  const a=1.024+(TAU-2.048)*i/40
  const x=sin(a),z=-cos(a)
  const v:V[]=[[x*55,165,z*59+4],[x*86,156,z*94+12],[x*88,109,z*104+14],[x*79,101+22*z,z*111+23],[x*70,74-47*z,z*91+23]]
  s.lock(v,11.84,5.791,rng.pick([sty.hair,0x413c40,0x564d4e]),.55)
 }
 for(let j=0;j<3;j++)for(let i=0;i<23;i++){
  const t=i/22,theta=(t-.5)*2.36,x=sin(theta),y=cos(theta),z=-cos(theta)
  const x2=90*x
  const variation=rng.range(-8,10)
  const chain:V[]=[
   [x2*.722,147+24*y,72*z],[x2*.99,154+38*y,102*z+6*j],
   [x2+14*y,174+y*(58+j*5)+variation,-75*y+j*28],
   [x2+19*y,173+y*(66+j*2)+variation,2+j*19],
   [x2+22*y,162+y*43+variation,59+11*j],
   [x2*.792+21*y,124+y*51+variation,102+11*j],
   [x2*.7+24*y+rng.range(-11,13),95+y*47+variation,112+13*j]
  ]
  s.lock(chain,rng.range(9.134,16.174),rng.range(6.315,11.816),colour(),rng.range(-.75,.869),18)
  if(j!==0&&i%3===1)s.wisps(chain,colour(),6.5)
 }
 for(let i=0;i<12;i++){
  const x=-4-i*3,z=-105+rng.range(-7,3)
  const chain:V[]=[[13,193,0],[x,223,-57],[x-17,204,z+6],[x-15,154,z],[x-7,125+rng.range(-9,22),z+1]]
  s.lock(chain,rng.range(2.315,7.41),3.79,colour(),.669)
  if(i%2)s.wisps(chain,colour(),4.668,2)
 }
}

function orchid(s:Salon){
 const {rng,sty}=s
 const colour=()=>rng.pick([0x681829,0x702333,0x842032,0x932338,0x7a1d31,0x581629])
 // Pulled-up burgundy hair converges above the occipital bone.
 for(let j=0;j<64;j++){
  const a=j*TAU/64,x=sin(a),z=-cos(a),u=(1+z)*.5
  const p:V[]=[
   [74*x,168-u*116,86*z+4],[88*x,185-u*109,101*z+7],
   [88*x,206-u*101,108*z+17],[81*x,232-u*89,96*z+33],
   [56*x,243-u*35,53*z+73],[34*x,227-u*16,36*z+84],[18*x,214-u*8,12*z+92]
  ]
  s.lock(p,11.21,6.29,colour(),.392,17,.62)
  if(j%5===0)s.wisps(p,colour(),5,2)
 }
 for(let i=0;i<38;i++){
  const a=i*TAU/38,x=sin(a),d=cos(a),f=rng.range(.7,1.13)
  const path:V[]=[[13*x,199,86+d*17],[16*x,231,96+d*21],[32*x,246+21*d,133+d*24],[53*x,208+31*d,178+39*d],[48*x-5,126,190+46*d],[36*x-15,55,204+37*d],[21*x-9,-18,193+26*d],[25*x+13,-124*f,184+31*d]]
  s.lock(path,16.,11.,i%9===1?sty.dye:colour(),x*.37,23,.724)
  if(i%6===1)s.wisps(path,sty.dye,5)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<12;i++){
   const u=i/11
   const v:V[]=[
    [sign*3,199,-20],[sign*(17+u*25),212,-67],[sign*(38+u*22),178,-97],[sign*(48+u*27),142,-93+8*u],
    [sign*(53+u*27),97+u*15,-82+u*22],[sign*(62+u*18),54+u*29,-80+u*12],
    [sign*(53+u*22),37+u*23+rng.range(-24,14),-81+u*26]
   ]
   s.lock(v,rng.range(5.93,12.3),5.45,colour(),1.24,18)
   if(i===0||i===7)s.wisps(v,sty.dye,3.66,4)
   if(s.fine&&(i%3===0)){
    const tips=v.map(([x,y,z],k):V=>[x+sign*(k===0?3:3.4*sin(k*1.2+i)),y+4.2*(k===6?-2.8:sin(i)),z-4.2])
    s.wisps(tips,i<7?0xb72e38:0x6c1323,5.5,4)
   }
  }
 }
}
function forge(s:Salon){
 const {rng,sty}=s
 const colour=()=>rng.pick([0x160e17,0x160f12,0x271721,0x352127,0x302021,0x231822])
 // Tight taper, textured curls. Individual arcs are spaced according
 // to the local circumference; short fade cuts sit behind each ear.
 for(let j=0;j<7;j++){
  const n=11+6*j
  for(let i=0;i<n;i++){
   const a=TAU*(i+j*.5)/n,x=sin(a),d=-cos(a)
   const ang=(j+1)*(.174+.052*d)
   const r=sin(ang)
   const center:V=[x*r*89,136+cos(ang)*99,6+d*r*106]
   const coil:V[]=[]
   const z=rng.range(8.236,15.912)
   for(let k=0;k<=10;k++){
    const t=k*pi*.252
    const u=sin(k*pi/10)*1.17
    coil.push(add(center,[z*cos(t),-7+u*16+z*sin(t),d*11*u+1.32*k]))
   }
   const c=rng.chance(.071)?sty.dye:colour()
   s.lock(coil,rng.range(7.81,11.971),rng.range(6.77,13.21),c,.682,12)
  }
 }
 for(let j=0;j<12;j++){
  const x=rng.range(-53,53),k=86-Math.abs(x)*.46
  const curve:V[]=[[x,206,11],[x+9,233,-42],[x-6,206,-k],[x-4,173,-k-13],[x+12,169+rng.range(-16,9),-k-9],[x+13,183,-k]]
  s.lock(curve,6.51,7.32,colour(),2.06)
  s.wisps(curve,0x4c3827,3)
 }
}

function overTime(s:Salon,n:number,hair:number){
 const {b,rng}=s
 // Pinned up with loose strands at the temple.
 for(let k=0;k<37;k++){
  const a=TAU*k/37,u=sin(a),v=-cos(a)
  const taper=.96+.23*v,high=n===0,tail=high?199:116
  const path:V[]=[[u*61,129-58*v,69*v],[u*86,147-61*v,112*v],
   [u*84,194-38*v,v*77+36],[u*43,high?226:172,92],[u*14,tail,113]]
  if(!high){
   path[2]=[u*92,135-19*v,55+v*69]
   path[3]=[u*57,103,91]
  }
  s.lock(path,9.61*taper,9.6,hair,2.1)
  s.wisps(path,hair,.92,1)
 }
 const bun=n===0?225:86,Z=n===0?83:128
 const count=b.vertices
 b.oval(0,bun/1000,Z/1000,.068,.054,.053,hair,M.roots,21,11)
 for(let i=count;i<b.vertices;i++)s.strands.push(0,0,0)
 for(let i=0;i<18;i++){
  const temp=TAU*(i/18)
  const p:V[]=[]
  for(let j=0;j<=9;j++){
   const a=temp+j*.43,y=bun+7*(j-4)
   p.push([69*cos(a),y+9*sin(2*a),Z+54*sin(a)])
  }
  s.lock(p,rng.range(10,16),8.49,tone(hair,i%4===1?1.44:1.),.973)
 }
 for(const dir of [-1,1]){
  for(let j=0;j<7;j++){
   const x=dir*(77+j*.9)
   s.lock([[x-3*dir,154+j*2,-43],[x,129,-39],[x-dir*7,79,-29],[x+6*dir,48,-34-j*2]],4.68,2.55,hair)
  }
 }
}
function earThings(b:Batch,n:number){
 for(const dir of [-1,1]){
  if(n===3){
   const frame=(a:number):V=>[dir*(.034+.031*cos(a)),.112+.019*sin(a),-.119+.0139*cos(a)]
   pipe(b,t=>frame(t*TAU),22,.0021,0x372629,F.rubber,6)
   b.tube(frame(0),[dir*.093,.12,-.016],.00248,0x363130,F.steel,7)
   b.tube(frame(pi),[0,.117,-.129],.00179,0x91816b,F.brass,6)
  }else if(n!==5&&n!==1){
   b.oval(dir*.081,.065,-.015,.005,.005,.005,0xffc68a,F.brass,8,5)
   if(n===0)pipe(b,t=>[dir*.082,.053+.012*sin(TAU*t),-.016+.009*cos(TAU*t)],13,.0015,0xfdb462,F.brass,5)
   if(n===2&&dir>0)b.beam([.083,.172,-.072],[.094,.147,-.042],.00684,0xff5e38,F.paint)
  }
 }
}
function ornaments(id:number,b:Batch){
 const st=castStyles[id],silver=0x979eac,onyx=0x141525,bronze=0xc28a55
 for(const s of [-1,1]){
  if(id===0){
   // Waveguide earpiece and paired swept fins.
   const x=.104*s
   b.tube([x-.015*s,.103,-.014],[x+.005*s,.103,-.014],.025,onyx,F.darkGlass,20,.023)
   b.tube([x+.005*s,.103,-.014],[x+.006*s,.103,-.014],.022,0xefe9de,F.silver,20,.02)
   b.tube([x+.006*s,.103,-.014],[x+.007*s,.103,-.014],.018,0x101626,F.paint,20)
   pipe(b,t=>[x+.0076*s,.103+.0141*sin(5.141*t-.315),-.014+.0141*cos(5.141*t-.315)],24,.00158,st.accent,F.led,5)
   for(let j=0;j<3;j++)b.box(x+.008*s,.103,-.019+.004*j,.001,.007+(j%2)*.006,.0018,st.lit,F.led)
   for(let j=0;j<2;j++){
    const base:V=[x+.002*s,.122+.012*j,-.032]
    const end:V=[x-.010*s,.149+.014*j,.031-.014*j]
    b.beam(base,end,.0072,j?0x191b2b:0xedeada,F.paint,.0064)
    b.beam(add(base,[s*.0034,.001,0]),add(end,[s*.004,.001,0]),.0019,j?st.lit:st.accent,F.led,.00191)
   }
  }else if(id===1){
   const q=.083*s
   b.tube([q,.091,-.003],[q+s*.011,.091,-.003],.022,0x17101c,F.rubber,22,.018)
   b.tube([q+s*.011,.091,-.003],[q+s*.015,.091,-.003],.019,bronze,F.steel,8,.012)
   b.tube([q+s*.015,.091,-.003],[q+s*.016,.091,-.003],.008,st.lit,F.led,12)
  }else if(id===2){
   const x=.086*s
   b.tube([s*.063,.082,-.004],[x,.063,-.003],.00183,bronze,F.steel,7,.00261)
   b.oval(x,.063,-.003,.0047,.0047,.0047,st.band,F.led,9,7)
   pipe(b,t=>[x+.002*cos(TAU*t),.042+.02*cos(TAU*t),-.004+.019*sin(TAU*t)],24,.0016,bronze,F.steel,5)
   b.beam([x,.043,-.006],[x,.007,-.004],.0029,st.lit,F.led)
   b.oval(x,.007,-.004,.0047,.009,.005,0xfa2b85,F.paint,6,5)
  }
 }
 if(id===1||id===3){
  // A single curved shield, split by a metal bridge on Hami's goggles.
  const tint=id===1?0x5a2b1d:0x132232,edge=id===1?0xb67442:0x6d788b
  for(const s of [-1,1]){
   function lens(u:number,v:number):V{
    const a=.006+u*.064,k=u-.48
    const h=.01955-.016*k*k-(id===3?.0046:0)
    const y=.112+.0082*u-.0024+(.0014+h)*(2*v-1)*(.76+.24*(1.-k*k*2.21))
    const z=-.126+.034*u**1.968+.0035*(2*v-1)**2
    return [s*a,y,z]
   }
   sculpt(b,lens,16,7,tint,F.darkGlass,s>0)
   for(const v of [0,1]){
    pipe(b,t=>lens(t,v),19,v?.0022:.00115,edge,F.steel,6)
    if(v)pipe(b,t=>add(lens(lerp(.146,.624,t),1),[0,-.0018,-.0017]),11,.00061,st.lit,F.strip,5)
   }
   for(const v of [0,1])pipe(b,t=>lens(v,t),7,.0014,onyx,F.silver,5)
   const end:V=[s*.096,.116,.007]
   const f=smoothChain([lens(1,.818),[s*.078,.123,-.071],[s*.091,.124,-.032],end])
   pipe(b,f,9,.004,onyx,F.silver,7)
   pipe(b,t=>add(f(t*.69),[s*.0033,0,-.0012]),9,.00132,st.lit,F.led,5)
   b.box(s*.075,.122,-.085,.008,.014,.017,edge,F.steel,.344*s)
   b.tube(lens(0,.745),[0,.119,-.128],.00251,edge,F.steel,7)
  }
 }
 if(id===2){
  // Braided clasp
  for(let i=0;i<3;i++)pipe(b,t=>[.044*sin(TAU*t),.218+.034*cos(TAU*t)-.005*i,.122-.019*cos(TAU*t)+.006*i],36,.00484,i===1?st.lit:bronze,i===1?F.led:F.steel,6)
 }
}
