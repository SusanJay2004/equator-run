import {Batch,type V} from '../geometry'
import {sin,cos,smooth,TAU,lerp,clamp} from '../math'
import {type Variant,hair,shell,belt,lining,piping,material as M} from '../seams'
import {pi,pipe,sculpt,bezier,changeY} from './loft'
import {Salon} from './groom'
import {drape,piece,seam,skirt,tape} from './garment'

const dark=0x171720,silver=0xbebfca,brass=0xdab06a
// Short tapered roots soften the part and the temple fade. The two
// possible face meshes for each outfit share this small fringe.
function parting(s:Salon,style:number,id:number){
 const r=s.rng,bob=style===1||style===7,part=id===5?17:-19
 const direction=id===0||id===12?-1:1
 const swept=style===0||style===8
 for(let j=0;j<69;j++){
  const x=57*((2*j+r.next())/69-1),v=x/57
  const height=174+4.7*sin(x*.097+.73)-15.1*v**4+r.range(-6.4,1.98)
  const z=-94+16*v*v+12*v**4+r.range(-2.4,1.4)
  const lean=(bob?Math.tanh((x-part)*.177)*8:swept?direction*5.86:-.717*v)+r.range(-2.9,1.89)
  const length=r.range(21,46),wide=j%3!==2
  const c:V[]=[
   [x,height-.7,z+4],[x+.39*lean,height+4,z-.73],
   [x+lean,height+length*.36,z-3.4],
   [x+1.84*lean,height+length*.73,z+2.47],
   [x+3.54*lean,height+length*.94,z+16]
  ]
  s.lock(c,wide?r.range(1.19,2.84):.48,wide?1.16:.29,hair,r.range(-1.2,1.31),7,1.188)
 }
 if(style===10)return
 for(const d of [-1,1]){
  for(let i=0;i<27;i++){
   const v=(i+r.next())/27
   const a=lerp(.793,1.57,v),x=sin(a),z=-cos(a)
   const h=159-29*v+r.range(-6.,5.8)-8.6*sin(v*pi)
   const slope=1.22+2.6*cos(a*8.)
   const dx=d*(76.46*x+slope*.82)
   const w:V[]=[
    [d*68*x,h,85*z+2],[dx,h+6,91*z+1],
    [dx+d*(2.27+1.41*v),h+18,92*z+10],
    [dx+d*4.3,h+37+5*sin(5*a),92*z+21],
    [dx+d*1,h+48,85*z+46],
    [dx*.79,h+53,77*z+69]
   ]
   s.lock(w,r.range(.476,2.37),r.range(.429,1.36),hair,slope*.131,7)
  }
 }
}

// Use the same parallel-transport frames as the leads. Pigment comes
// from the person's palette row so a whole hairstyle is one draw call.
function swept(s:Salon,side:number,depth:number){
 const r=s.rng
 for(let j=0;j<31;j++){
  const a=(j+r.range(-.27,.27))/30
  const x=lerp(-68,66,a)*side
  const z=-Math.sqrt(1.-(x/89)**2)
  const height=depth*sin(pi*a)-22*(1.-sin(pi*a))
  const slide=side*lerp(27,8,a)
  const dy=r.range(-4.1,3.3)
  s.lock([
   [x*.91,171+dy,84*z],[x*.94,186+dy+height*.641,96*z],
   [x*.936+slide*.43,207+dy+height,79*z],[x*.91+slide,219+dy+height,45*z],
   [.865*x+slide,228+dy+height*.7,3],[.84*x+slide*.57,213+dy+height*.84,63],
   [.69*x,182+dy,92]
  ],r.range(5.3,10.),r.range(4.72,9.51),hair,.39,12,.762)
 }
 for(let i=0;i<26;i++){
  const a=lerp(.846,TAU-.846,i/25)
  const x=sin(a),z=-cos(a),t=(1+z)*.5
  const h=lerp(181,132,t)
  s.lock([[51*x,206,62*z],[67*x,195,1+78*z],[75*x,h+18,2+99*z],
   [77*x,h+5,3+101*z],[72*x,h-17,26+89*z]],9.84,4.51,hair,-.418,8,.687)
 }
 // Scattered short pieces crossing the parting.
 for(let j=0;j<13;j++){
  const x=side*r.range(-49,31)
  const h=r.range(-4,9)
  s.lock([[x,193,-63],[x+side*3,212+h,-78],[x+side*24,201+h,-90],
   [x+side*33,183+h,-92],[x+side*43,172+h,-86]],r.range(1.3,3.9),1.9,hair,1.37,8)
 }
}

function bob(s:Salon,long:boolean,part:number){
 const r=s.rng
 const bed=drape([[134,89,108,-3],[171,83,99,-9],[193,73,86,-13],[214,51,60,-16],[220,33,48,-16],[226,1,2,-18]])
 piece(s.b,bed,h=>1.048*(1.-smooth(175,207,h)),h=>TAU-1.048*(1.-smooth(175,207,h)),134,226,hair,M.hair,0,29,13)
 for(let i=0;i<38;i++){
  const a=lerp(.846,TAU-.818,(i+r.range(-.132,.131))/37)
  const x=sin(a),z=-cos(a),t=(1.+z)*.5
  const h=(long?-61:1)+r.range(-14,13)+z*(long?-9:12)
  const wave=.043*sin(a*9.)+r.range(-.084,.065)
  const u=sin(a+wave),v=-cos(a+wave)
  const reach=i%3===2?5:1
  s.lock([[part+13*x,184,8+21*z],[part*.7+52*x,218+reach,64*z],
    [x*(83+reach),184+reach,97*z],[x*(94+reach),126,4+117*z],
    [(94+reach)*x,79,8+123*z],[(94+reach)*u,h+49,17+115*v],
    [(long?116:92)*u,h+17,18+118*v],[(long?117:79)*u,h,24+(long?114:102)*v]
   ],r.range(9.77,16.72),r.range(5.91,9.82),hair,r.range(-.72,.55),16,.983)
  if(i%5===0){
   s.lock([[81*x,161,106*z],[97*x,87,116*z],[105*u,h+37,6+121*v],[112*u,h-9,12+118*v]],3.2,2.3,hair,.92,11)
  }
 }
 for(const k of [-1,1]){
  for(let i=0;i<13;i++){
   const t=i/12
   const x=k*lerp(62,91,t)
   const z=lerp(-98,-29,t)
   const h=(part*k>0?92:83)-49*t+r.range(-6.,9.)
   s.lock([[part-6*k,199,-7+21*t],[part+12*k,220+6*t,-47],
    [x*.54,203+10*t,-85+t*14.],[x*.92,178+t*11.,z*.61-39],
    [x*1.06,h+48,z-2],[x+3*k,h+21,z+3],[x+9*k,h-17+8*sin(t*12.8),z+12]],
    r.range(7.,12.6),r.range(4.1,7.3),hair,.86,12,.62)
  }
  s.lock([[part,204,-16],[k*33,211,-63],[k*54,188,-96],[k*61,146,-107],[k*59,132,-103]],3.31,2.8,hair,-.531,10)
 }
 // Soft flyaways brush over the centre part, leaving a taper at the chin.
 for(const k of [-1,1])for(let i=0;i<24;i++){
  const f=(i+r.next())/24,x=lerp(51,94,f),z=lerp(-108,-57,f)
  const h=(long?-31:26)+r.range(-14,34)+16*sin(13*f)
  const v:V[]=[
   [part,198,-16],[part+k*19,227+r.range(-2,4),-53+13*f],
   [k*x*.53,210+11*sin(f*4.4),-94+14*f],[k*x*.924,173+6*cos(f*7),z-6],
   [k*(x+7),133,z-5],[k*(x+6+4*sin(f*7.1)),87,z+5],
   [k*(x+9),h+22,z+3],[k*(x+1+4*sin(f*9)),h,z+9]
  ]
  s.lock(v,r.range(.39,2.93),r.range(.37,1.68),hair,1.29,12)
 }
}
function pinned(s:Salon,style:number){
 const r=s.rng
 const tie=style===3?174:style===11?111:203
 for(let j=0;j<41;j++){
  const a=(j+r.range(-.21,.27))*TAU/41,x=sin(a),z=-cos(a),t=(1+z)*.5
  const dy=r.range(-3.,4.)
  const h=175-t*119+dy
  s.lock([[58*x,h-21,76*z+2],[73*x,h,92*z+6],[80*x,h+24,103*z+9],
    [84*x,h+43,100*z+21],[69*x,228-t*87+dy,81*z+42],
    [49*x,233-t*67+dy,61*z+65],[26*x,lerp(225-t*24,tie,.72),23*z+103],[12*x,tie,11*z+109]
   ],r.range(8.2,13.6),r.range(4.,8.3),hair,-.417,13,.719)
 }
 for(let i=0;i<18;i++){
  const a=TAU*i/18,x=sin(a),y=cos(a)
  const f=r.range(-6,4.4)
  if(style===3){
   s.lock([[11*x,tie,102+11*y],[19*x,tie+19*y,143],[32*x+8,144+21*y,172],
    [33*x+13,88,166+26*y],[25*x+13,33,159+22*y],[17*x+18,1,175+17*y],[13*x+13,-26+f,180+10*y]],
    10.,6.7,hair,.921,14,.64)
  }else{
   const th=tie+11
   s.lock([[18*x,tie+10*y,88],[39*x,th+36*y,104],[43*x+5*y,th+45*y,126],
    [36*x+13*y,th+32*y,149],[14*x+17*y,th+9*y,157],[-3*x,th-12*y,145]],
    12,9,hair,.632,10,.71)
  }
 }
 const b=s.b
 b.oval(0,(tie+5)*.001,.12,.032,.026,.025,style===3?belt:hair,style===3?M.rubber:M.hair,11,8)
 for(const d of [-1,1]){
  for(let i=0;i<8;i++){
   const shift=r.range(-4.6,3.)
   s.lock([[71*d,154,-32],[75*d,137,-54],[77*d,118,-52+shift],[75*d,92+shift,-47+shift],[80*d,71+shift*3.61,-54+shift*2.37]],r.range(.42,2.39),1.43,hair,.39,9)
  }
 }
}
function curls(s:Salon){
 const r=s.rng
 for(let i=0;i<168;i++){
  const a=2.39996*i+r.range(-.094,.094),x=sin(a),z=-cos(a)
  const t=Math.sqrt((i+.31)/168)
  const q=(1.171+.391*z)*t
  const nx=x*sin(q),ny=cos(q),nz=z*sin(q)
  const p:V=[nx*81,123+104*ny,7+nz*112]
  const size=1.-.46*smooth(.709,1.,t)
  const radius=r.range(6.65,13.39)*size,tilt=r.range(-1.43,1.41)
  const dark=r.range(12.21,21.3)*size
  const points:V[]=[]
  for(let j=0;j<=8;j++){
   const v=j/8,b=6.478*v+a+tilt
   const lift=-7.4+(dark+8.4)*sin(v*2.94)
   const h=radius*cos(b),k=radius*sin(b)
   points.push([p[0]+lift*nx+h*z+k*x*ny,p[1]+lift*ny-k*sin(q),p[2]+nz*lift-h*x+k*z*ny])
  }
  s.lock(points,radius*.66,radius*.518,hair,.875,10,.817)
  if(i%5===3)s.lock(points.map(([x,y,z]):V=>[x+4.2*nx,y+5*ny,z+4.8*nz]),r.range(.82,1.36),.71,hair,-.538,9)
 }
}

function earphones(b:Batch){
 for(const k of [-1,1]){
  const y=.098
  b.oval(.09*k,y,.008,.02,.045,.038,dark,M.rubber,12,8)
  b.oval(.103*k,y,.008,.016,.04,.034,belt,M.metal,14,8)
  b.tube([.113*k,y,.008],[.12*k,y,.008],.024,dark,M.rubber,17)
  pipe(b,t=>[.1205*k,y+sin(5.73*t+.21)*.021,.008+cos(5.73*t+.21)*.021],24,.0012,piping,M.glow,4)
  b.box(k*.118,.099,.007,.006,.019,.004,silver,M.metal)
 }
 const curve=(t:number,z:number,r:number):V=>[(.103+r)*cos(pi*t),.119+(.111+r)*sin(pi*t),z+.003*sin(pi*t)]
 for(const z of [-.004,.019]){
  pipe(b,t=>curve(t,z,0),31,.00419,dark,M.rubber,7)
  pipe(b,t=>curve(t,z,.00372),31,.00127,silver,M.metal,5)
 }
 // The sprung outer band stays clear of the crown. A padded sling
 // carries the headset on two pivots and sits just inside the hair.
 sculpt(b,(u,v)=>curve(.186+.628*v,lerp(-.006,.021,u),-.011-.003*cos(pi*(u-.5))),9,25,belt,35)
 for(const z of [-.005,.02])pipe(b,t=>curve(.186+.628*t,z,-.011),28,.0021,dark,M.rubber,6)
 for(const t of [.187,.813]){
  for(const z of [-.004,.019])b.tube(curve(t,z,.001),curve(t,z,-.012),.0026,silver,M.metal,7)
 }
}
export function eyewear(b:Batch,id:number,compact=false){
 if(![4,8,13,14].includes(id))return
 const shade=id===8||id===14,slim=!shade
 const col=slim?brass:dark
 const ring=compact?14:23,sides=compact?3:5
 for(const k of [-1,1]){
  const oval=(t:number,r=1):V=>{
   const a=TAU*t
   const f=(x:number)=>Math.sign(x)*Math.pow(Math.abs(x),slim?.9:.69)
   return [k*(.035+r*f(cos(a))*.0257),.112+r*f(sin(a))*(slim?.018:.0154),-.117+r*cos(a)*.00441]
  }
  if(shade)sculpt(b,oval,compact?14:20,compact?1:2,0x222734,M.glass,k<0)
  pipe(b,t=>oval(t),ring,slim?compact?.00169:.00122:.0025,col,M.metal,sides)
  pipe(b,bezier(oval(0),[k*.076,.112,-.094],[k*.079,.117,-.039],[.08*k,.111,.011]),compact?5:10,slim?compact?.0016:.00113:.0021,col,M.metal,sides)
 }
 pipe(b,t=>[(t-.5)*.019,.114+.003*sin(pi*t),-.122-.0021*sin(pi*t)],compact?4:7,compact?.00183:.0015,col,M.metal,sides)
}

// The hairline follows the lower seam of the hat. The pinna remains
// exposed, and the longer tail exits through the rear strap.
function underHat(s:Salon,femme:boolean,straw:boolean){
 const r=s.rng
 const long=femme&&straw
 const n=long?55:37
 for(let j=0;j<n;j++){
  const a=lerp(1.27,TAU-1.27,(j+r.range(-.17,.17))/(n-1)),x=sin(a),z=-cos(a)
  const h=long?r.range(-33,13):r.range(26,58)+52*(1-smooth(-.19,.61,z))
  const path:V[]=[
   [71*x,174,6+82*z],[79*x,151,6+101*z],[79*x,132,6+102*z],
   [74*x,104,9+98*z],[71*x,.73*h+24,6+89*z],[65*x,h,3+74*z]
  ]
  if(long){
   path[3]=[86*x,94,7+108*z]
   path[4]=[86*x+4.31*sin(4*a),40,13+99*z+4.03*cos(a*8)]
   path[5]=[79*x-3.41*cos(3*a),h-9.1*cos(4*a),7+88*z+5.3*sin(a*4.)]
  }
  s.lock(path,r.range(6.12,10.25),long?7.237:4.928,hair,r.range(-1.417,.83),10,.772)
 }
 for(const side of [-1,1]){
  for(let j=0;j<9;j++){
   const u=j/8,x=side*(62+12*u)
   const a=side*(72+7.4*u),z=-67+46*u
   const end=(long?73:108)+r.range(-8,8)+9*(1-u)
   s.lock([[x,166,z+2],[a,148,z],[a+side,136,z+5],
    [side*(73+u*7),lerp(end,134,.41),z*.78+1],[side*(72+6*u),end,z*.631+4]],
    r.range(2.126,3.977),r.range(2.021,3.253),hair,.53,8)
  }
  if(straw)for(let j=0;j<12;j++){
   const u=j/11
   s.lock([[side*11,183,-54],[side*25,163+8*u,-89],[side*(46+12*u),151+12*u,-84],
     [side*(64+4*u),138+8*u,-71],[side*72,119+10*u,-51]],3.344,2.171,hair,.47,8)
  }
 }
 if(femme&&!straw){
  s.b.oval(0,.128,.115,.032,.02,.024,belt,35,12,6)
  for(let j=0;j<24;j++){
   const a=TAU*j/24,x=sin(a),z=cos(a)
   s.lock([[x*13,151,72+10*z],[x*16,129,114+12*z],[x*34,107,144+21*z],
    [x*31-7,48,151+26*z],[x*22+7,-13,136+17*z],[x*17-5,r.range(-133,-52),145+21*z]],
    9.364,7.501,hair,.815,13)
  }
 }
}
// Measured occipital sections of the sixteen close-up heads. This layer
// closes the silhouette between locks. It turns inward at the hairline and
// around the pinna so individual tapered strands can break up its edge.
function roots(b:Batch,id:number,style:number){
 const cut=new Salon((id+5)%4,b,false,hair)
 const r=cut.rng
 const cap=style===4||style===5||style===6
 const h=cap?164:223.7
 const curve=drape([[28,52,61,3],[47,63,72,4],[67,69,81,4],
   [88,74,96,5],[101,77,105,5],[120,79.4,112,5],[139,80.6,114,4.7],
   [151,80.3,113.8,4.82],[162,79.3,111.5,4.6],[178,76,104.5,3.48],
   [192,69.2,95,2.84],[206,57.5,78.5,1.76],[217,43,55,3.94],
   [224,14,18,5],[225,.5,.7,5]],0,(a,y)=>.52*sin(28*a+.027*y)+.36*sin(13*a-.053*y),.915)
 function edge(a:number){
  const arc=Math.acos(clamp(cos(a),-1,1))
  const low=33.+6.*sin(7*a+id)*sin(a*2)+5*(id%3)
  return 166.-17.*smooth(.25,.99,arc)-42.*smooth(.91,1.34,arc)+29*smooth(1.27,1.508,arc)
   -(136.-low)*smooth(1.78,2.381,arc)+1.73*sin(a*18.+id)
 }
 sculpt(b,(u,v)=>{
  const a=u*TAU
  const y=lerp(Math.min(h-1,edge(a)),h,v)
  const lift=-(1.-smooth(.0,.117,v))*9.2
  return curve(a,y,lift)
 },68,37,hair,M.hair)
 const N=cap?47:79
 for(let j=0;j<N;j++){
  const a=lerp(1.141,TAU-1.141,(j+r.range(-.37,.37))/(N-1))
  const start=cap?158.:r.range(182.,211.)
  const end=Math.min(start-14.,edge(a)+r.range(-4.,6.))
  const spin=(id%2?-1:1)*r.range(.041,.217)
  const chain:V[]=[]
  for(let k=0;k<=5;k++){
   const t=k/5,y=lerp(start,end,t)
   const u=a+spin*(1.-t)+.022*sin(t*pi)
   const p=curve(u,y,k===0?-3:k===5?-6:r.range(.12,1.87))
   chain.push([1000*p[0],1000*p[1],1000*p[2]])
  }
  cut.lock(chain,r.range(1.97,4.71),r.range(1.035,2.215),hair,r.range(-.65,.56),8,.896)
 }
}
function baseball(b:Batch,high:boolean){
 const base=high?154:151
 const crown=drape([[base,88,120,4],[177,86,114,3.88],[209,74,87,5.7],[229,44,50,6],[237,21,23,7],[239,1,2,7]],0,
  (a,h)=>-1.6*(1.-smooth(161,231,h))*Math.pow(Math.abs(cos(a*3)),17),.967)
 skirt(b,crown,base,239,shell,31,0,36,14)
 skirt(b,crown,base,base+14,belt,35,-5.2,29,3)
 tape(b,crown,base+3,2.13,belt,36,2.08,32)
 b.oval(0,.239,.006,.008,.004,.008,belt,35,9,5)
 for(let i=0;i<6;i++){
  const a=TAU*i/6
  seam(b,crown,a,base+1,237,.92,lining,36,1.4,12)
  b.oval(...crown(a+pi/6,208,1.7),.0031,.0029,.0033,dark,35,6,4)
 }
 const peak=(s:number,t:number):V=>{
  const u=s*2-1,p=crown(u*1.15,base+2)
  const z=-.168+.0145*Math.abs(u)**3+.057*Math.pow(u,8)
  return [lerp(p[0],.089*u,t),lerp(p[1],.155-.018*u*u,t),lerp(p[2],z,t)]
 }
 sculpt(b,peak,24,4,shell,31)
 sculpt(b,(s,t)=>changeY(peak(s,t),-.004),24,4,belt,31,true)
 pipe(b,t=>changeY(peak(t,1),-.002),25,.0025,belt,35,4)
 pipe(b,t=>changeY(peak(t,.87),.001),25,.0007,lining,36,4)
 piece(b,crown,-.21,.21,172,206,belt,38,3.1,6,4)
 for(const dir of [-1,1])seam(b,crown,h=>dir*(.03+.0051*(h-181)),181,198,1.92,piping,38,5.4,4)
}
function boater(b:Batch){
 const crown=drape([[161,87,119,4.8],[185,94,109,8],[222,91,102,8],[234,86,98,8],[237,63,81,8],[238,0,0,8]])
 const straw=0xd2a267
 skirt(b,crown,161,238,straw,34,0,29,14)
 skirt(b,crown,166,188,belt,35,2.3,29,3)
 tape(b,crown,187,1.94,lining,36,2.1,29)
 const brim=(s:number,t:number):V=>{
  const a=TAU*s
  return [(.089+.061*t)*sin(a),.168-.009*t+.008*cos(2*a-1.)*t,.008-(.104+.058*t)*cos(a)]
 }
 sculpt(b,brim,32,4,straw,34)
 pipe(b,t=>brim(t,1.),32,.0027,belt,34,4)
}
function hood(b:Batch){
 const curve=drape([[-87,116,108,24],[-45,122,122,26],[9,114,126,18],[94,111,134,6],[156,106,132,4],
  [189,96,118,-2],[224,73,83,1],[243,46,48,6],[249,7,7,9]],0,(a,h)=>3.8*cos(12.*a+h*.014)+1.56*cos(21*a+h*.057))
 const edge=(h:number)=>.322+.313*smooth(-78,62,h)-.635*smooth(119,202,h)
 piece(b,curve,edge,h=>TAU-edge(h),-81,249,shell,34,1.2,33,24)
 piece(b,curve,edge,h=>TAU-edge(h),-81,249,belt,31,-4.,32,18)
 for(const k of [-1,1]){
  seam(b,curve,h=>edge(h)*k,-71,207,4.61,belt,34,-1.,21)
  seam(b,curve,h=>(edge(h)+.086)*k,-71,218,1.94,lining,36,2.97,19)
 }
 seam(b,curve,pi,13,247,2.19,belt,34,1.61,16)
}
export function streetHair(b:Batch,q:Variant,s=new Salon(q.design%4,b,false,hair),glasses=true){
 const {style,femme,design:id}=q
 if(style!==9)roots(b,id,style)
 if(style===1||style===7)bob(s,style===7,id===5?17:-19)
 else if(style===2||style===3)pinned(s,id)
 else if(style===8){swept(s,id===10?1:-1,5);earphones(b)}
 else if(style===0)swept(s,id===0?-1:1,id===0?13:4)
 else if(style===10)curls(s)
 else if(style===4||style===5||style===6){
  underHat(s,femme,style===6)
  if(style===6)boater(b)
  else baseball(b,style===5)
 }
 else if(style===9)hood(b)
 if([0,1,2,3,7,8,10].includes(style))parting(s,style,id)
 if(glasses)eyewear(b,id)
 if(femme&&style!==9)for(const k of [-1,1]){
  const col=id%3?brass:silver
  b.oval(k*.081,.065,.0,.0042,.0052,.0041,col,M.metal,8,5)
  if(id%3)pipe(b,t=>[k*.081,.054+.011*cos(TAU*t),.011*sin(TAU*t)],14,.00181,col,M.metal,4)
 }
}
