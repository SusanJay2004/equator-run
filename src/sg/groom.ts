import * as T from 'three'
import {Batch,V,add,scale,between,sub,unit,cross,tone} from '../geometry'
import {RNG,sin,cos,smooth,TAU,lerp,clamp} from '../math'
import {pipe,pi,lathe,sculpt,bezier,smoothChain,plus,xyz,up,dot,changeY} from './loft'
import {M,castStyles} from './costume'
import type {Scalp} from './scalp'
import type {Passenger} from './attire'
import {F} from './fabric'

export function groom(id:number,b:Batch,metal:Batch,shell:(x:number,y:number)=>number,fine:boolean,surface:Scalp|undefined,guest?:Passenger){
 const s=new Salon(id,b,fine,undefined,guest?.hair)
 const offset=b.vertices
 const pinned=guest&&!(id%2)&&(guest.n===0||guest.n===4)
 if(pinned)overTime(s,guest.n,guest.hair,surface!)
 else if(id===1)forge(s,surface!)
 else if(id===3)monsoon(s,surface!)
 else if(id===2)orchid(s)
 else manta(s)
 if(id>=2||pinned)hairline(s,shell)
 if(!guest)ornaments(id,metal)
 else earThings(metal,guest.n)
 const tangent=new Float32Array(3*b.vertices)
 tangent.set(s.strands,3*offset)
 return new T.BufferAttribute(tangent,3)
}

// Control points below are in millimetres relative to the jaw hinge. Each
// lock uses a parallel-transported elliptical section, with the root hidden
// under the scalp and a thinner tip. The second UV is distance along it.
export class Salon{
 readonly rng:RNG
 readonly sty:typeof castStyles[number]
 count=0
 strands:number[]=[]
 constructor(readonly id:number,readonly b:Batch,readonly fine:boolean,readonly swatch?:number,readonly dye?:number){
  this.sty=castStyles[id]
  this.rng=new RNG(91+id*3117)
 }
 // Lay a small fan of fine ribbons just above each guide curve.
 // Each fibre follows the same parallel-transport frame as the lock.
 // The random sequence is independent of the silhouette at lower LOD.
 private threads(curve:{p:V,d:V,x:V,z:V,a:number,h:number}[],c:number,size:number){
  const random=new RNG(this.count*1987+this.id*133)
  const n=curve.length-1
  const total=Math.min(8,Math.ceil(size*.55))
  // The guide can point either way. Its transported z axis often
  // faces the scalp. Find the exposed half from the middle of the
  // stroke, keeping one angle through bends to avoid corkscrews.
  let sx=0,sz=0
  for(let j=1;j<n;j++){
   const {p,x,z}=curve[j],w=sin(pi*j/n)
   const up=sub(p,[0,123,14])
   sx+=w*dot(up,x);sz+=w*dot(up,z)
  }
  const facing=Math.atan2(sz,sx)
  for(let j=0;j<total;j++){
   const pigment=tone(c,random.range(.62,1.54))
   const angle=facing+pi*((j+random.range(.07,.99))/total-.5)*.938
   const spin=random.range(-.72,.72),w=random.range(.123,.386)
   const drift=random.range(.18,1.91),omega=random.range(2.53,8.84)
   const extra=random.range(-.859,4.91),align=TAU*random.next()
   let prev:V[]|undefined,normal:V=[0,0,0]
   for(let k=0;k<=n;k++){
    const {p,d,x,z,a,h}=curve[k],t=k/n
    const curl=sin(t*omega+align)
    const u=angle+spin*t+.119*curl
    const sine=sin(u),cosine=cos(u)
    const binormal=unit(add(scale(x,-a*sine),scale(z,h*cosine)))
    const norm=unit(add(scale(x,h*cosine),scale(z,a*sine)))
    const pull=(drift+.573*curl)*Math.sin(Math.PI*t*.886)
    const base=plus(plus(p,x,(a+pull)*cosine),z,(h+pull)*sine)
    const mid=plus(base,d,t**3*extra)
    const width=w*(.36+.692*smooth(0,.22,t))*(1.-.97*smooth(.68,1.,t))
    const next=[scale(plus(mid,binormal,-width),.001),scale(plus(mid,binormal,width),.001)]
    if(prev){
     const old=curve[k-1].d
     this.strands.push(...old,...old,...d,...d)
     this.b.quad(prev[0],prev[1],next[1],next[0],pigment,M.braid,[0,(k-1)/n,1,t],[normal,normal,norm,norm])
    }
    prev=next;normal=norm
   }
  }
 }
 lock(chain:V[],spread:number,depth:number,c:number,twist=0,sections=0,span=.943,under=false){
  const {b,rng}=this
  this.count++
  if(!this.fine&&spread<3.9&&this.swatch===undefined)return
  const f=smoothChain(chain),slim=spread<1.6
  const n=sections||(slim?10:this.fine?16:10),m=slim?3:this.fine?8:5
  const dye=this.dye===undefined?c:tone(this.dye,.704+Math.min(1.432,(c>>>16&255)*.00715+(c>>>8&255)*.00472))
  const pigment=this.swatch===undefined?tone(dye,rng.range(.872,1.082)):this.swatch
  const curve:{p:V,d:V,x:V,z:V,a:number,h:number}[]=[]
  let strip:number|undefined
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
   if(this.fine&&!under&&spread>=3.471)curve.push({p,d,x,z,a,h})
   const row:V[]=[],normals:V[]=[]
   for(let i=0;i<m;i++){
    const angle=TAU*i/m+twist*t
    let v=plus(p,x,a*cos(angle));v=plus(v,z,h*sin(angle))
    row.push(scale(v,.001))
    normals.push(unit(add(scale(x,h*cos(angle)),scale(z,a*sin(angle)))))
   }
   if(this.swatch!==undefined)strip=b.strandRing(row,normals,t,pigment,2,strip)
   else if(prev)for(let i=0;i<m;i++){
    const l=(i+1)%m
    this.strands.push(...prevD!,...prevD!,...d,...d)
    b.quad(prev[i],prev[l],row[l],row[i],pigment,M.hair,[i/m,(j-1)/n,(i+1)/m,t],[previousN[i],previousN[l],normals[l],normals[i]])
   }
   prevD=d;prev=row;previousN=normals;u=x
  }
  if(curve.length)this.threads(curve,pigment,spread)
 }
 wisps(chain:V[],c:number,d:number,count=3){
  const r=this.rng
  if(this.fine)for(let j=0;j<count;j++){
   const v=chain.map(([x,y,z],k):V=>[x+Math.sin(k*.659+j*7.)*d+r.range(-1.7,1.7),y+(k>1?r.range(-2,2)-1:1)+.39*d,z+r.range(-2,2)-.22*d])
   this.lock(v,r.range(.36,.946),.39,c,.26)
  }
 }
}

// The shorter hairs at the hairline have their own guides. Project the first
// two control points into the actual subdivided forehead so the hairs curve
// out of the skin, even on a temple with a steep falloff in depth.
function hairline(s:Salon,shell:(x:number,y:number)=>number){
 const red=s.id===2,rng=new RNG(1703+s.id*991)
 const coat=red?[0x401323,0x65202b,0x4e1021,0x591327,0x8a1a32]:[0x403339,0x51464a,0x8a7f7f,0x3c3438,0x645656]
 const project=(x:number,y:number)=>1000*shell(x*.001,y*.001)
 for(let layer=0;layer<3;layer++){
  const count=[164,111,58][layer]
  if(!s.fine&&layer!==2)continue
  for(let i=0;i<count;i++){
   const x=53*(2*(i+rng.next())/count-1),q=x/53
   const peak=Math.exp(-((x-(red?5:-9))**2)/67)
   const h=(red?174:177)+1.65*sin(.19*x)+.92*sin(.4*x)-14*Math.abs(q)**3-4*peak
   const y=h+rng.range(-6.3,2)+3.6*layer
   const sweep=red?sin(x*.107-1.27)*2-2:Math.tanh((x+17)*.227)*5.3
   const tilt=rng.range(-3.86,2.19)+sweep
   const dx=x+.34*tilt
   const z=project(x,y),z1=project(dx,y+5)
   const toss=rng.range(-4.5,3.44),tall=rng.range(3.2,7.1)
   const arc=layer===0?rng.range(11,23):rng.range(23,33)+layer*2.7
   const w=[rng.range(.134,.311),rng.range(.421,1.73),rng.range(1.98,4.7)][layer]
   const guide:V[]=[
    [x,y,z+.682],[dx,y+5,z1-.68],
    [x+tilt,y+9+layer,z1-1.35-tall*.49],
    [x+tilt*1.59+toss*.48,y+arc*.71,z1+3.05-tall*.67-1.4*layer],
    [x+tilt*2.3+toss,y+arc,z1+(layer===0?8:13)+toss],
    [x+tilt*2.9+toss,y+arc+4,z1+(layer===0?17:32)]
   ]
   s.lock(guide,w,w*.67,rng.pick(coat),rng.range(-.79,.93),layer>0?12:8,.974)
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
   const tip=rng.range(-11.,21.)+23*layer+18*d
   const w=rng.range(-13.,10.)
   const x=sin(a+w*.002),z=-cos(a+w*.002)
   const u:V[]=[
    [-17+17*h,188,8+10*d],[-9+53*h,215+f,9+61*d],
    [h*(85+f),180+rng.range(-8,9),4+d*(96+f)],
    [h*(95+f),124,3+d*(114+f)],[(98+f)*x,69+layer*12,3+(121+f)*z],
    [(92+f)*x+w,tip+18,4+(115+f)*z],[79*x+w*1.13,tip,1+110*z]
   ]
   if(d<.173){u[2][2]-=9;u[3][2]-=11;u[4][2]-=13;u[5][2]-=7;u[6][2]-=10}
   s.lock(u,layer?12.7:18,layer?5.8:11,colour(),rng.range(-.348,.285),19,.691)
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
// Short taper below a long ash side part. Lay each guide onto the actual
// crown. The first and last few mm run under the scalp, so a side angle
// never sees a straight cut through the roots or a separate helmet rim.
function monsoon(s:Salon,surface:Scalp){
 const rng=new RNG(527893)
 const charcoal=[0x241e24,0x403738,0x463c3b,0x312a2d,0x4d4243]
 const smoke=[0x50494b,0x7b706e,0x595254,0x646065,0x474047,0x93837d]
 const silver=[0x978f90,0x8b8283,0xb7aea8,0x756e70,0xb4aea7,0x948f8d,0xa59e9c]
 const arc=(a:number,t:number,mm:number)=>surface(unit([76*sin(a),104*cos(a)*sin(t),-105*cos(a)*cos(t)]),mm)
 // Short strands hug the two temples and the nape. Stagger the roots
 // through the fade. The arc angle wraps from the forehead over the crown.
 for(let i=0;i<84;i++){
  const a=lerp(-1.252,1.252,(i+rng.range(-.42,.42))/83)
  const loose=rng.range(-.05,.05),tilt=rng.range(-.08,.08)
  const length=rng.range(.31,.73)
  const end=3.411-.447*smooth(.62,1.26,Math.abs(a))+rng.range(-.12,.19)
  const h=rng.range(1.74,5.11)
  const p=[arc(a,2.02,-2),arc(a+loose,2.44,3.8),arc(a+tilt*.71,end-length,h),
           arc(a+tilt*.98,end-length*.54,h*.82),arc(a+loose,end,1.14),arc(a+tilt,end+.16,-3)]
  s.lock(p,rng.range(4.19,8.21),rng.range(1.92,3.88),rng.pick(charcoal),rng.range(-.74,.83),13)
 }
 for(const side of [-1,1])for(let j=0;j<66;j++){
  const u=(j+rng.next())/66
  const a=side*(1.347-.421*u),drift=rng.range(-.058,.062)
  const start=lerp(.18,.719,u)+rng.range(-.141,.081)
  const end=lerp(2.03,3.047,u)+rng.range(-.31,.23)
  const bounce=rng.range(-.02,.09),lift=rng.range(1.,3.21)+3*u
  const v:V[]=[
   arc(a,start,-2.61),arc(a+drift,start+.31,1.24),
   arc(a-side*bounce,lerp(start,end,.45),lift),arc(a-side*(bounce+.048),lerp(start,end,.697),lift+.6),
   arc(a-side*.131,end,2.34),arc(a-side*.113,end+.33,-1.53)
  ]
  s.lock(v,j%4?rng.range(2.14,5.37):.741,rng.range(1.1,2.48),rng.pick(u>.72?smoke:charcoal),-.197+drift,13)
 }
 // A low dense layer closes the part. More open layers catch the key
 // light and drift sideways before tapering into the short back.
 for(let tier=0;tier<3;tier++){
  const count=tier===0?53:tier===1?66:87
  for(let i=0;i<count;i++){
   const a=lerp(-1.12,1.105,(i+rng.range(-.32,.41))/(count-1))
   const d=a<-.286?-1:1,part=Math.exp(-(((a+.286)*7)**2))
   const span=1.-smooth(.359,1.173,Math.abs(a))
   const tip=rng.range(-.084,.089)
   const swing=d*(.047+.186*span)*(.77+.17*tier)+.043*sin(11*a)+tip*.44
   const lift=rng.range(1.38,4.85)+tier*3.63+span*(6.52+tier*2.81)
   const start=.572+.111*part+rng.range(-.098,.097)
   const high=rng.range(-.098,.141)+.14*tier
   const stop=rng.range(2.695,3.166)-.09*tier-.204*(1.-span)
   const v:V[]=[
    arc(a,start,-4.91),
    arc(a+swing*.18,start+.049,lift*.326),
    arc(a+swing*.46,.737+.04*tier+high*.16,lift*.89+1.31),
    arc(a+swing*.928,1.057+high*.293,lift+2.31),
    arc(a+swing,1.433+high*.413,lift*.87),
    arc(a+swing*.83+tip,1.887+high*.709,lift*.724),
    arc(a+swing*.533+tip,2.268+high*.614,lift*.615),
    arc(a+swing*.34+tip,stop-.104,lift*.361),
    arc(a+swing*.28+tip,stop+.14,rng.range(.67,4.17))
   ]
   const c=rng.pick(!tier||!span&&rng.chance(.72)?smoke:silver)
   const fly=tier===2&&i%3===0
   s.lock(v,fly?rng.range(.32,1.19):rng.range(4.74-tier*.694,8.71-tier*1.59),
          fly?.521:rng.range(2.72-tier*.439,5.27-tier*.719),c,rng.range(-1.083,.79),fly?19:24,1.13)
   if(tier===2&&i%2===1)s.wisps(v,c,2.51,2)
  }
 }
 // Loose S-shaped fringe in three broken groups on the long side.
 for(let j=0;j<71;j++){
  const u=(j+rng.next())/71
  const r=rng.range(-1,1)
  const x=lerp(15,71,u)+3.7*sin(u*13.8)+r*3
  const y=158.-28.6*Math.exp(-(((u-.162)/.249)**2))-13.1*Math.exp(-(((u-.647)/.161)**2))+r*14.21+2.8*sin(j*17.4)
  const z=-109.3+u*u*47.2+rng.range(-4.13,4.34)
  const a=-.16+u*.823,shift=6.24*sin(u*9.26)+r*4.2
  const locks:V[]=[
   arc(a,1.373,-4),
   arc(a-.179,1.233,13.+shift*.23),
   arc(a-.146,.858,24.77+shift*.62),
   [x*.41-19+shift,200.9+shift*.65+u*2.,-101.+u*u*30.64+r*4.17],
   [x*.86-7.7+shift,178.-u*5+shift*.42,z-4.71+r*3.91],
   [x+shift*.364,lerp(169,y,.48),z-2.53],
   [x+r*3,y,z+1.72+r*3.8]
  ]
  // Carry the fringe over the part in a single flowing arc. A large
  // reversal at the third knot used to fold several dark bundles under
  // the key light, especially on the outer side of the fringe.
  const old=locks[3]
  const guide=locks[2],out=locks[4]
  guide[0]=lerp(guide[0],lerp(locks[1][0],out[0],.217),.776)
  guide[2]=lerp(guide[2],lerp(locks[1][2],out[2],.782)-5.53,.617)
  locks[3]=[lerp(guide[0],out[0],.367)-2.68+shift*.236,
             lerp(guide[1],out[1],.428)+2.761+shift*.141,
             Math.min(lerp(guide[2],out[2],.61)-7.25,old[2]-.947)]
  const w=j%3===1?rng.range(.39,1.01):rng.range(2.11,4.45)
  const c=rng.pick(j%6===2?smoke:silver)
  s.lock(locks,w,w*rng.range(.38,.72),c,.31+r*.653,29,1.173)
  if(j%3===2)s.wisps(locks,c,2.841,2)
 }
 // Short side brushed away from the part. A few narrow tips fall
 // towards the eyebrow while the rest bend around the temple.
 for(let j=0;j<47;j++){
  const u=(j+rng.next())/47
  const a=-.308-.649*u
  const b=a-.144-rng.range(.023,.144)
  const rise=rng.range(-5.3,4.15)
  const v=[arc(a,.601,-3.31),arc(a-.074,.665,10.23+rise*.41),
           arc(b+.014,.875,18.31+rise),arc(b-.059,1.102+u*.314,15.52+rise),
           arc(b-.071,1.473+u*.473,12.73+rise),arc(b-.04,1.927+u*.638,4.13)]
  if(j%4===1){
   const tail=rng.range(.341,.693)+u*.195
   v[2]=arc(b+.103,.812,13.01+rise)
   v[3]=arc(b-.012,.762,15.73+rise)
   v[4]=arc(b-.076,.57+.064*u,9.27+rise)
   v[5]=arc(b-.172,tail,3.74)
  }
  const c=rng.pick(silver)
  s.lock(v,rng.range(.86,3.43),rng.range(.89,2.13),c,-.596,18)
  if(j%3===2)s.wisps(v,c,2.6,2)
 }
 // Fine strands bridge the long silver sweep and the darker crop.
 if(s.fine)for(const side of [-1,1])for(let j=0;j<93;j++){
  const t=(j+rng.range(-.31,.31))/93
  const a=side*(.412+t*.746)
  const w=rng.range(.65,1.37),r=rng.range(-.093,.093)
  const p=[arc(a,.541,-1.6),arc(a+.049*side,.669,7.36*w),
           arc(a+(.123+r)*side,.889+r,16.3*w),arc(a+(.218+r)*side,1.19,15.21*w),
           arc(a+(.201+r)*side,1.453+r,14.2*w),arc(a+(.193+r)*side,1.917+r,10.3*w),
           arc(a+.143*side,2.099+rng.range(-.16,.46),5.21*w)]
  const c=rng.pick(t>.691?smoke:silver)
  s.lock(p,rng.range(.16,1.044),rng.range(.19,.69),c,r,16)
 }
}

function orchid(s:Salon){
 const {rng,sty}=s
 const colour=()=>rng.pick([0x5d1828,0x561628,0x65202a,0x731727,0x711f2e,0x471625])
 // Direct the roots from the skin to a tie above the occipital bone.
 // Short detail strands break up the lifted hairline around the temples.
 for(let j=0;j<87;j++){
  const a=(j+rng.range(-.47,.47))*TAU/87,x=sin(a),z=-cos(a),u=(1+z)*.5
  const q=rng.range(-5.8,4.3),h=178.-u*114+q
  const p:V[]=[
   [53*x,h-19,62*z+5],[73*x,h-2,94*z+2-23*Math.max(0,z)+9*Math.max(0,-z)],[81*x+2*sin(a*8.2),h+19,104*z+7-13*Math.max(0,z)],
   [84*x+3*sin(a*8.2),h+44,104*z+20-8*Math.max(0,z)],[72*x,229-u*93+q,85*z+40],
   [52*x,235-u*38+q,56*z+64],[32*x,227-u*17,33*z+88],[14*x,216-u*6,12*z+102]
  ]
  s.lock(p,rng.range(6.01,11.),rng.range(3.91,7.46),colour(),rng.range(-.8,.91),23,.768)
  if(j%4===0)s.wisps(p,colour(),4.41,2)
 }
 for(let i=0;i<57;i++){
  const a=(i+rng.range(-.36,.4))*TAU/57,x=sin(a),d=cos(a),f=rng.range(.674,1.218)
  const w=rng.range(-9,8),k=rng.range(-.67,.53)
  const path:V[]=[
   [12*x,203,85+d*13],[16*x,231,95+d*18],[27*x,241+20*d,134+d*24],
   [46*x,209+23*d,177+34*d],[52*x-7+w,145,191+38*d],
   [40*sin(a+k)-17+w,81,214+36*d],[34*sin(a+.73*k)-14+w*1.41,16,224+37*cos(a+.53*k)],
   [30*sin(a-.33*k)+13+w,-49,212+28*d+w*.62],
   [21*sin(a-1.31*k)+15+w*1.73,-124*f,195+35*cos(a-.7*k)]
  ]
  s.lock(path,rng.range(7.1,14.9),rng.range(5.74,11.3),i%13===2?sty.dye:colour(),x*.53,24,.862)
  if(i%5===0)s.wisps(path,i%3?colour():sty.dye,4.84,2)
 }
 for(const sign of [-1,1]){
  for(let i=0;i<21;i++){
   const u=i/20,h=rng.range(-12,11)
   const z=rng.range(-3.98,2.1)
   const wave=sin(u*9.3+sign)*3.24,aside=sign<0?u*3.8:3.6*sin(u*4.3)
   const v:V[]=[
    [sign*7,194,-34],[sign*(16+u*31),213+h*.338,-73],[sign*(36+u*24)+4*sign,188+h*.61,-101+8*u+wave],
    [sign*(49+u*25+wave)-aside,147,-102+16*u+z],[sign*(55+u*26)-3.1,111+u*14,-94+18*u+z+wave],
    [sign*(67+u*21+wave),68+u*29,-76+22*u],[sign*(68+u*12+wave)+aside,39+u*27+h,-81+27*u+z],
    [sign*(58+u*21+wave)+aside*1.5,14+u*26+h*1.4+4.7*wave,-91+32*u+z]
   ]
   s.lock(v,rng.range(2.29,6.21),rng.range(1.34,3.71),colour(),.83+wave*.071,25,1.189)
   if(i%5===0)s.wisps(v,i===5?0x9a182b:colour(),4.67,2)
  }
 }
 // Overlapping lengths under the fine parted hair. Follow the sweep
 // to the tie so the silhouette still has depth against a sunset.
 for(let i=-10;i<=10;i++){
  const t=i*.1,e=t*t,x=56*t,w=sin(i*.841),c=colour()
  s.lock([
   [x*.457,174,-41],[x*.915,212-7.4*e,-77+18*e],
   [x,230-14.7*e+w,-56+11*e],[x*.993+w,238.51-15.7*e+.852*w,-23+4*e],
   [x*.948+1.2*w,241.33-14.16*e+.89*w,12+4*e],[x*.883,237.46-11.21*e,42],
   [x*.654,232.27-9.23*e,67],[x*.477,222.92-12*e,82],[x*.24,210,93]
  ],7.71,5.597,c,w*.37,19,.934,true)
 }
 // Finer loosely gathered hairs across the temples and around the tie.
 if(!s.fine)return
 for(const side of [-1,1])for(let j=0;j<83;j++){
  const t=(j+rng.next())/83,x=sin(t*2.65),z=-cos(t*2.65)
  const q=rng.range(-6.3,4.3),u=.5*(1+z)
  const a=177-u*127+q,h=rng.range(-2.7,2.87)
  const v:V[]=[
   [side*52*x,a-12,65*z],[side*73*x,a-2+h,88*z+1-18*Math.max(0,z)],
   [side*(84*x+2*sin(t*19)),a+21,105*z+6-10*Math.max(0,z)],
   [side*(88*x+4*sin(t*14.3)),a+41,106*z+17],
   [side*(79*x+5*sin(t*12.1)),235-u*89+q*.724,88*z+39-h],
   [side*(60*x+2*h),243-u*38+q*.48,58*z+71],
   [side*(29*x+h),233-u*16+q,31*z+82],[side*12*x,212+h,12*z+98]
  ]
  const hue=j%8===3?sty.dye:colour()
  s.lock(v,rng.range(.241,.973),rng.range(.237,.536),hue,.07,25,1.21)
  if(j%6===2)s.wisps(v,hue,3.06,2)
 }
 for(let j=0;j<71;j++){
  const a=j*2.4,x=sin(a),z=cos(a),w=rng.range(-7,7),sway=sin(7.6*a)*4
  const h=rng.range(-145,-69),q=rng.range(-7.9,7.3)
  const v:V[]=[
   [16*x,207,97],[16*x,229,104+17*z],[34*x,247+20.47*z+.816*sin(3*a),145+27*z],
   [53*x+w*.61,207+16*z,180+37*z],[54*x-10+w,134+sway,197+41*z],
   [50*x-16+w,79+sway,217+42*z],[46*x-11+sway,22,226+44*z],
   [42*x+16+sway,-46+q,213+33*z+w],[36*x+27+2*q,h,179+41*z+q]
  ]
  s.lock(v,rng.range(.231,.81),.299,j%7===1?sty.dye:colour(),.74,31,1.23)
 }
}
function forge(s:Salon,surface:Scalp){
 const {rng,sty,fine}=s
 const colour=()=>rng.pick([0x1e1516,0x221714,0x160f11,0x241414,0x321f1b,0x1a1113])
 // The short crop grows out of the temple fade. A spiral distribution
 // keeps successive rows from making a line of identical curls.
 const count=fine?484:214
 for(let j=0;j<count;j++){
  const a=j*2.39996323+rng.range(-.073,.073)
  const u=sin(a),w=-cos(a),t=Math.sqrt((j+.66)/count)
  const b=(1.232+.374*w-.064*w*w)*t
  const x=u*sin(b),y=cos(b),z=w*sin(b)
  const size=(1.-.496*smooth(.64,1,t))*rng.range(.845,1.11)
  const center=surface(unit([x*77,y*104,z*103]),2.15+1.343*size)
  const normal=unit([x*1.2,y,z*.87])
  const base=unit(cross(normal,[0,0,-1]))
  const tangent=unit(cross(normal,base))
  const lean=rng.range(-1.9,1.9)
  const a0=unit(add(scale(base,cos(lean)),scale(tangent,sin(lean))))
  const b0=unit(cross(normal,a0))
  const phase=rng.range(0,pi)
  const curve:V[]=[]
  const radius=rng.range(5.26,9.52)*size
  const top=rng.range(8.74,15.24)*size+1.35
  const step=fine?9:6
  const tilt=rng.range(-11,5)
  for(let j=0;j<=step;j++){
   const v=j/step,t=phase+v*5.64
   const p=plus(plus(center,a0,radius*cos(t)),b0,radius*sin(t)*.91+tilt*v)
   curve.push(plus(p,normal,-8.+(top+8.)*sin(v*2.84)))
  }
  const c=rng.chance(.049)?sty.dye:colour()
  s.lock(curve,rng.range(4.18,7.56)*size,rng.range(3.87,6.21)*size,c,.482,fine?16:9,.758)
  if(fine&&j%3===1)s.wisps(curve,colour(),1.32,1)
 }
 // Short overhanging wisps, interspersed with the fine baby hair.
 for(let i=0;i<56;i++){
  const x=rng.range(-56,56),a=x/56
  const rise=1.-a*a
  const y=159+22*rise+rng.range(-6.8,4.2),z=-70-28*rise
  const r=rng.range(-13,14)
  const v:V[]=[
   [x*.86,y+5,z+17],[x+r*.35,y+20,z+6],[x+r*.76,y+19,z-2],
   [x+r,y+10,z-5],[x+r*.74,y+2,z-5.84],[x+r+rng.range(-7,4),y+rng.range(-4.43,4),z-4.31]
  ]
  s.lock(v,rng.range(.784,2.132),1.553,colour(),.39,14,1.012)
  if(i%2===0)s.wisps(v,0x1c1115,1.28,2)
 }
}

function overTime(s:Salon,n:number,hair:number,surface:Scalp){
 const {b,rng}=s,high=n===0
 // Follow the skull from the hairline over the crown to the pinned end.
 // The low style also sweeps over the top. A direct line to the nape
 // would pass through the forehead and expose a horizontal ring.
 const bun=high?227:91,Z=high?87:137
 const centre:V=[0,bun,Z]
 for(let k=0;k<62;k++){
  const a=TAU*(k+rng.range(-.1,.1))/62,u=sin(a),v=cos(a)
  const line=.668-.392*smooth(.32,1.213,Math.acos(v))-.891*smooth(.06,.93,-v)+rng.range(-.052,.051)
  const root=unit([u*.832,line,-v]),focus=unit([0,high?.753:.076,1])
  const path:V[]=[surface(root,-2.9)]
  for(let j=1;j<=10;j++){
   const t=j/10
   const aim=between(root,focus,t)
   aim[0]+=.083*t*sin(3*a+.62)*sin(pi*t)
   aim[1]+=(high?.14:.572)*smooth(-.78,.723,v)*sin(pi*t)
   const lift=(3.2+9.1*sin(pi*t)+.936*cos(k*2.69))*smooth(0,.266,t)
   path.push(surface(unit(aim),lift))
  }
  path.push(plus(centre,[u*.57,v,.47],18))
  const dye=tone(hair,rng.range(.823,1.53))
  s.lock(path,8.8,6.31,dye,rng.range(-.49,.371),23,.52)
  if(k%2===0)s.wisps(path,dye,1.08,2)
 }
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
   const q=.076*s
   b.tube([q,.093,-.009],[q+s*.013,.093,-.009],.0154,0x17101c,F.rubber,22,.013)
   b.tube([q+s*.013,.093,-.009],[q+s*.017,.093,-.009],.013,bronze,F.steel,8,.009)
   b.tube([q+s*.017,.093,-.009],[q+s*.018,.093,-.009],.005,st.lit,F.led,12)
  }else if(id===2){
   const x=.086*s
   b.tube([s*.063,.082,-.004],[x,.063,-.003],.00183,bronze,F.steel,7,.00261)
   b.oval(x,.063,-.003,.0047,.0047,.0047,st.band,F.led,9,7)
   pipe(b,t=>[x+.002*cos(TAU*t),.042+.02*cos(TAU*t),-.004+.019*sin(TAU*t)],24,.0016,bronze,F.steel,5)
   b.beam([x,.043,-.006],[x,.007,-.004],.0029,st.lit,F.led)
   b.oval(x,.007,-.004,.0047,.009,.005,0xfa2b85,F.paint,6,5)
  }
 }
 if(id===3){
  // Short brushed titanium ear cuffs leave the eyes clear.
  for(const side of [-1,1]){
   const loop=(t:number):V=>[side*(.081+.004*sin(t*pi)),.093+.014*cos(t*4.77),-.011-.01*sin(t*4.77)]
   pipe(b,loop,20,.00212,silver,F.steel,7)
   for(const y of [.085,.092])
    b.tube([.082*side,y,-.019],[.09*side,y,-.019],.0035,st.lit,F.brass,7)
  }
 }
 if(id===2){
  // Braided clasp
  for(let i=0;i<3;i++)pipe(b,t=>[.044*sin(TAU*t),.218+.034*cos(TAU*t)-.005*i,.122-.019*cos(TAU*t)+.006*i],36,.00484,i===1?st.lit:bronze,i===1?F.led:F.steel,6)
 }
}
