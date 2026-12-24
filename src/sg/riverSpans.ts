import type {V} from '../geometry'
import {TAU,sin,cos} from '../math'
import {F} from './fabric'
import {Monuments,Studio} from './atelier'
import {channelProfile,riverCrown,riverSpan,spans} from './roadbed'
import type {Street} from './atlas'


const white=0xd6d4c6,cream=0xf9eee1,granite=0xaca898,sand=0xb69e84,gold=0xd99e46,iron=0x293c45,red=0x944837
const amber=0xffb750,ice=0x70d6f8,lighting=0xffe8ac,mint=0x3cedce
type Floor=(t:number)=>number
const legs=[-1,1]
function lantern(q:Studio,x:number,y:number,z:number,big=false){
 const b=q.b,a=big?1.27:.91
 b.cyl(x,y+.437*a,z,.211*a,.875*a,iron,F.flute,10,.152*a)
 b.cyl(x,y+1.405*a,z,.093*a,2.809*a,iron,F.steel,8,.056*a)
 for(const v of [.128,.76,.94,2.381,2.466,2.683])b.cyl(x,y+v*a,z,.154*a,.061*a,gold,F.brass,10)
 for(const t of big?[-1,0,1]:[0]){
  const u=t*.617*a,v=t?2.654:3.31
  if(t){
   b.beam([x,y+2.18*a,z],[x+u,y+2.52*a,z],.082,iron,F.steel)
   b.beam([x,y+2.64*a,z],[x+u,y+2.61*a,z],.061,gold,F.brass)
  }
  b.cyl(x+u,y+v*a,z,.16*a,.17*a,iron,F.steel,9,.239*a)
  b.oval(x+u,y+(v+.366)*a,z,.247*a,.343*a,.247*a,lighting,F.led,10,8)
  b.cyl(x+u,y+(v+.677)*a,z,.159*a,.077*a,gold,F.brass,9,.063*a)
 }
 if(big)q.light(x,y+3.643*a,z,7.212,0xffd68f,1.17)
}
function masonry(q:Studio,x:number,y:number,z:number,width:number,h:number){
 const b=q.b
 b.box(x,y+h*.5,z,width,h,1.78,white,F.stone)
 for(let j=0;j<Math.floor(h/.5);j++)b.box(x,y+.26+.492*j,z,width+.101,.438,1.875,j%3?white:cream,F.stone)
 for(const dy of [.31,h-.81,h-.14])b.box(x,y+dy,z,width+.33,.224,2.016,sand,F.stone)
 b.box(x,y+h+.078,z,width+.47,.262,2.122,cream,F.stone)
 for(const t of legs){
  b.box(x,y+h*.548,z+t*.952,width*.555,h*.481,.046,granite,F.stone)
  b.box(x,y+h*.548,z+t*.993,width*.071,h*.42,.063,amber,F.whitebar)
 }
}
function portal(q:Studio,x:number,y:number,z:number,r:number,h:number){
 const b=q.b
 for(let j=-12;j<12;j++){
  const p=(j:number,k:number,v:number):V=>{
   const t=j*TAU/48
   return [x+sin(t)*(r+k),y+h+cos(t)*(r+k)*.634,z+v]
  }
  const mat=j%4===0?cream:white
  for(const s of legs){
   const a=s*.794
   b.quad(p(j,0,a),p(j+1,0,a),p(j+1,.667,a),p(j,.667,a),mat,F.stone)
   b.beam(p(j,.123,a),p(j+1,.123,a),.071,gold,F.brass)
  }
  b.quad(p(j,0,-.797),p(j+1,0,-.797),p(j+1,0,.797),p(j,0,.797),granite,F.stone)
  b.quad(p(j,.669,-.798),p(j+1,.669,-.798),p(j+1,.669,.798),p(j,.669,.798),sand,F.stone)
  b.beam(p(j,.011,0),p(j+1,.011,0),.092,lighting,F.bulb)
 }
}
function suspension(q:Studio,a:number,h:Floor){
 const b=q.b,r=2.764
 for(const t of legs){
  const z=t*(a-4.344),y=h(z)
  for(const side of legs){
   const x=side*r
   masonry(q,x,y-.8,z,1.286,9.026)
   b.cyl(x,y+8.771,z,.671,1.117,cream,F.stone,12,.473)
   b.oval(x,y+9.479,z,.344,.481,.344,gold,F.brass,9,6)
   b.cyl(x,y+9.969,z,.093,.44,iron,F.steel,7)
   lantern(q,x*1.462,y-.094,z+t*2.06,true)
   for(const d of [6,11.6,18.13,26]){
    const v=z-d*t
    b.beam([x,y+8.476,z],[x,h(v)+.255,v],.123,white,F.steel)
   }
   b.beam([x,y+8.48,z],[x,.143,t*(a+8.232)],.167,white,F.steel)
  }
  portal(q,0,y,z,r-.56,4.57)
  b.box(0,y+6.853,z,r*2,.903,1.46,white,F.stone)
  b.box(0,y+7.513,z,r*2,.357,1.795,cream,F.stone)
  for(const v of legs)q.w.name(q.sign,'CAVENAGH',0,y+6.845,z+.747*v,3.77,.389,v>0?Math.PI:0,iron)
 }
 for(const s of legs){
  const x=r*s,w=a-4.345
  const wire=(i:number,dy=0):V=>[x,6.074+dy+3.418*(i/18)**2,i*w/18]
  for(let i=-18;i<18;i++){
   b.beam(wire(i),wire(i+1),.136,white,F.steel)
   b.beam(wire(i,.113),wire(i+1,.113),.04,ice,F.strip)
   const v=i*w/18
   b.beam([x,h(v),v],wire(i),i%3?.044:.081,white,F.steel)
   if(i%3===0)b.oval(x,wire(i)[1],v,.095,.095,.095,amber,F.bulb,6,4)
  }
 }
}
function arches(q:Studio,a:number,h:Floor,steel:boolean){
 const b=q.b,d=steel?8.75:8.857,w=a-(steel?4.49:2.66)
 const colour=steel?0xeae9e2:0xe1dfce,accent=steel?ice:amber
 for(const x of [-d,0,d]){
  const top=(u:number)=>h(w)+1.31+(steel?9.62:11.78)*(1-u*u)
  const pt=(j:number,dy=0):V=>[x,top(j/24)+dy,w*j/24]
  for(let j=-24;j<24;j++){
   const z=j*w/24,y=h(z)
   const size=steel?.426:.777
   b.beam(pt(j),pt(j+1),size,colour,F.stone,size)
   b.beam(pt(j,size*.56),pt(j+1,size*.56),steel?.143:.185,steel?red:sand,F.steel)
   b.beam(pt(j,size*.682),pt(j+1,size*.682),.079,accent,F.whitebar)
   if(steel){
    b.beam(pt(j,.993),pt(j+1,.993),.242,white,F.steel)
    b.beam(pt(j,.165),pt(j+1,.953),.121,cream,F.steel)
    b.beam(pt(j,.956),pt(j+1,.121),.111,white,F.steel)
    b.beam(pt(j),pt(j,.911),.101,cream,F.steel)
   }
   const v=top(j/24)-y
   if(v>.02&&!(j%2)){
    b.box(x,y+v*.5,z,steel?.183:.298,v,steel?.182:.389,colour,steel?F.steel:F.stone)
    for(const side of legs)b.box(x+side*.109,y+v*.5,z,.039,v*.876,.092,accent,F.strip)
    if(steel&&j>=-20&&j<20){
     const j1=j<0?j+2:j-2
     b.beam([x,y+.264,z],pt(j1,-.023),.112,white,F.steel)
    }
   }
   if(!(j%4)&&Math.abs(j)<=16){
    if(x<d){
     const v=top(j/24)+.136
     b.box(x+d/2,v,z,d,.355,.22,colour,F.stone)
     b.box(x+d/2,v-.21,z,d-.49,.064,.12,lighting,F.led)
     if(steel&&j<16)b.beam([x,v,z],[x+d,top((j+4)/24)+.133,z+w/6],.114,white,F.steel)
    }
    b.tube([x-.423,top(j/24),z],[x+.423,top(j/24),z],.197,iron,F.steel,8)
   }
  }
  for(const t of legs){
   const z=t*w,y=h(z)
   b.box(x,y+.544,z,.869,1.425,1.969,granite,F.stone)
   if(steel){
    masonry(q,x,y-.522,z,1.29,6.791)
    b.cyl(x,y+6.86,z,.334,1.088,white,F.flute,12,.266)
    b.oval(x,y+7.447,z,.257,.257,.257,lighting,F.led,9,6)
   }
  }
 }
 if(steel)for(const side of legs)for(const k of legs)portal(q,k*d/2,h(w),side*w,(d-1.24)/2,3.742)
 for(const t of legs)for(const side of legs){
  const x=side*(d+.486),z=t*(w+2.067)
  if(!steel){
   b.box(x,h(z)+.362,z,.869,1.174,.938,sand,F.stone)
   b.box(x,h(z)+1.017,z,1.176,.221,1.246,cream,F.stone)
   lantern(q,x,h(z)+1.123,z,true)
   b.tube([x,h(z)+.639,z-.493],[x,h(z)+.639,z+.493],.383,iron,F.steel,18)
   for(const s of legs)b.ring([x,h(z)+.639,z+s*.497],.281,.036,gold,F.brass,18,true)
  }else lantern(q,x+.635*side,h(z),z)
 }
}
function abutment(q:Studio,width:number,a:number,kind:number){
 const {b}=q,r=width/2
 for(const s of legs){
  const v=s*(a+.87)
  // Tie the full width of the approach into the embankment, including
  // the projecting ends over its skew southwest bank.
  if(kind!==2){
   b.box(0,-.479,v,width,.975,7.14,granite,F.slab)
   for(const t of legs){
    b.box(t*(r-.394),-.321,v,.814,.758,6.412,sand,F.stone)
    b.box(t*(r-.153),.109,v,.321,.184,6.412,cream,F.stone)
    b.box(t*(r-.143),-.044,v,.071,.043,6.41,amber,F.strip)
   }
   for(let j=-1;j<=1;j++){
    b.box(j*(r-.794),-2.226,v-s*.614,1.538,3.888,3.19,sand,F.stone)
   }
   if(kind===0){
    b.box(0,-.048,v+s*5.27,width,.141,4.852,granite,F.slab)
    for(const t of legs){
     b.box(t*(r+.16),.526,v+s*5.414,.879,1.165,2.673,white,F.stone)
     b.box(t*(r+.16),1.188,v+s*5.414,1.16,.189,2.67,iron,F.steel)
    }
   }
  }else{
   b.box(0,-.784,v,.854,1.615,2.26,granite,F.stone)
  }
 }
}
function crossing(q:Studio,site:typeof spans[number]){
 const {b}=q,{length,width,angle,kind,x,z,name}=site
 const a=length/2,r=width/2
 const h=(u:number)=>channelProfile(riverCrown[name],(u+a)/length)+(kind===2?.115:.058)
 q.place(x,0,z,angle,()=>{
  const x0=kind===2?7.13:0
  abutment(q,width,a,kind)
  const glint=kind===1?mint:kind===2?amber:ice
  for(const side of legs){
   const line=(u:number,y:number,d:number):V=>[side*d,h(u)+y,u]
   for(let j=-24;j<24;j++){
    const z=j*a/24,v=(j+1)*a/24
    const A=(d:number,y=0)=>line(z,y,d),B=(d:number,y=0)=>line(v,y,d)
    if(kind===2){
     b.quad(A(0,-.041),B(0,-.041),B(1.26,-.041),A(1.26,-.041),sand,F.slab,undefined,[0,1,0])
    }else if(!kind){
     for(const u of [.736,2.104]){
      b.beam(A(u,-.036),B(u,-.036),.033,iron,F.steel)
     }
    }
    if(kind===1){
     b.beam(A(5.248,-.036),B(5.248,-.036),.084,lighting,F.strip)
     b.beam(A(5.127,-.03),B(5.127,-.03),.043,iron,F.steel)
    }
    b.quad(A(x0,-.041),B(x0,-.041),B(r,-.041),A(r,-.041),kind===1?0xd5c7b7:0xdbd2bf,F.slab,undefined,[0,1,0])
    b.quad(A(x0,-.595),B(x0,-.595),B(r,-.595),A(r,-.595),iron,F.steel,undefined,[0,-1,0])
    b.quad(A(r,-.584),B(r,-.584),B(r),A(r),granite,F.stone)
    b.beam(A(r,-.358),B(r,-.358),.124,white,F.stone)
    b.beam(A(r,-.241),B(r,-.241),.038,glint,F.whitebar)
    b.beam(A(r,1.161),B(r,1.161),.105,iron,F.steel)
    b.beam(A(r,1.065),B(r,1.065),.041,lighting,F.strip)
    b.beam(A(r,.137),B(r,.137),.113,white,F.stone)
    b.beam(A(r,.123),A(r,1.18),.083,cream,F.steel)
    if(kind===1){
     b.beam(A(r,.189),B(r,1.019),.053,white,F.steel)
     b.beam(A(r,1.019),B(r,.189),.053,white,F.steel)
    }else{
     for(let t=1;t<=4;t++){
      const u=z+(v-z)*t*.2
      b.beam(line(u,.167,r),line(u,1.108,r),.027,white,F.steel)
     }
    }
    if(j%8===0&&Math.abs(j)<22){
     b.box(r*side,h(z)+.648,z,.314,1.426,.353,white,F.stone)
     b.box(r*side,h(z)+1.438,z,.41,.192,.424,iron,F.steel)
     b.oval(r*side,h(z)+1.703,z,.144,.213,.144,lighting,F.led,7,5)
     q.light(r*side,h(z)+1.858,z,5.094,0xffcb84,.556)
    }
   }
   for(const t of legs){
    const v=t*(a-1.071)
    b.box(side*(r-1.419),-2.619,v,3.07,5.118,2.469,granite,F.stone)
   }
  }
  if(!kind)suspension(q,a,h)
  else arches(q,a,h,kind===1)
 })
}
function colonnade(q:Studio,s:Street){
 const r=q.r,len=r.length(s),w=s.width*.5+.078
 for(const side of legs)for(let j=0;j<=8;j++){
  const p=r.at(s,j*len/8,w*side)
  q.place(p.x,p.y,p.z,p.yaw,()=>{
   if(j===0||j===8){
    q.b.box(0,-2.533,0,1.79,5.011,3.112,sand,F.stone)
    lantern(q,0,0,0,true)
   }else{
    q.b.cyl(0,.513,0,.174,1.027,iron,F.flute,8)
    q.b.cyl(0,1.109,0,.24,.161,gold,F.brass,8)
    if(j%2===0)lantern(q,0,1.144,0)
    else q.b.oval(0,1.294,0,.177,.164,.177,amber,F.bulb,9,6)
   }
  })
 }
}
export function riverBridges(m:Monuments){
 for(const a of spans)m.site(a.x,a.z,1277,q=>crossing(q,a))
 m.site(-451,-408,904,q=>{
  for(const s of m.r.a.streets)if(riverSpan(s)==='coleman'&&s.kind<=4)colonnade(q,s)
 })
}
