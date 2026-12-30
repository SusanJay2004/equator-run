import {type V} from '../geometry'
import {RNG,cos,sin,clamp} from '../math'
import type {Monuments,Studio} from './atelier'
import {F} from './fabric'
import {garden,coconut} from './trees'
import {boatLane,boardwalkFootprint,rampX,walkY,coveredWalk} from './gatewayRoute'

const ice=0x9af2fb,mint=0x22ffcd,cream=0xffecd0
const pearl=0xd6e2e3,ink=0x122635,slate=0x40576b,coral=0xff5524
const pi=Math.PI

// The existing map traces for the through walkway and lookout take
// different paths. Track the southern viaduct on the through trace, and
// use the space between the two for a bay-facing garden.
function veranda(q:Studio){
 const s=q.a.streets[coveredWalk],{b}=q,rng=new RNG(27893)
 const anchor=(u:number,w:number,h=0):V=>{
  const p=q.r.at(s,u,w)
  return [p.x,p.y+.131+h,p.z]
 }
 const interval=4.12
 const n=100
 const strip=(a:number,b1:number,w0:number,w1:number,h:number,color:number,f:number)=>{
  b.quad(anchor(a,w0,h),anchor(a,w1,h),anchor(b1,w1,h),anchor(b1,w0,h),color,f,undefined,[0,1,0])
 }
 const side=(j:number)=>j*interval+4
 const outline=(t:number,l:number,h:number):V=>{
  const u=(t-4)/interval,a=sin(pi*(u%5)/5)
  return anchor(t,l,h+4.02+1.687*a-.092*l+.37*cos(l*.65))
 }
 for(let j=0;j<n;j++){
  const a=side(j),e=side(j+1),d=(a+e)*.5
  const p=q.r.at(s,d)
  // The upper finish follows the ramps. A box girder below leaves
  // consistent headroom over the navigation lights.
  strip(a,e,-5.57,5.57,0,j%2?0xa27451:0xa97656,F.deck)
  b.beam(anchor(a,0,-.383),anchor(e,0,-.383),11.14,slate,F.steel,.74)
  strip(a,e,-2.192,2.192,.017,0x8d857a,F.slab)
  for(const k of [-1,1]){
   b.beam(anchor(a,5.57*k,-.229),anchor(e,5.57*k,-.229),.23,pearl,F.flute,.633)
   b.beam(anchor(a,5.702*k,-.252),anchor(e,5.702*k,-.252),.055,ice,F.strip,.092)
   if(k<0&&j%20>=15&&j%20<19){
    b.beam(anchor(a,k*5.474,.023),anchor(e,k*5.474,.023),.062,cream,F.led,.023)
    continue
   }
   for(const h of [.23,.961,1.163])b.beam(anchor(a,k*5.45,h),anchor(e,k*5.45,h),.084,h>.8&&h<1?0xffbc83:ink,h>.8&&h<1?F.led:F.steel,.088)
   b.beam(anchor(a,k*5.45),anchor(a,k*5.45,1.19),.118,slate,F.silver)
   b.beam(anchor(a,k*2.16,.026),anchor(e,k*2.16,.026),.069,0xecc598,F.strip,.016)
  }
  // A succession of splayed, shaded bays with a continuous sea view.
  if(j%20<15){
   const knot=(u:number,v:number,h:number)=>outline(u,4.9*v-1.18,h)
   for(let i=0;i<4;i++){
    const l=i*.5-1,r=l+.5
    const tint=i===1||i===2?0x74adbf:0xdde1d3
    b.quad(knot(a,l,0),knot(a,r,0),knot(e,r,0),knot(e,l,0),tint,i===2?F.solar:F.canopy)
    b.quad(knot(a,l,-.06),knot(e,l,-.06),knot(e,r,-.06),knot(a,r,-.06),i===2?0xb2d1d0:0xdbc9aa,F.canopy)
    b.beam(knot(a,l,-.182),knot(a,r,-.182),.158,pearl,F.paint)
   }
   for(const k of [-1,1]){
    b.beam(knot(a,k,-.12),knot(e,k,-.12),.236,pearl,F.paint,.346)
    b.beam(knot(a,k,-.322),knot(e,k,-.322),.137,k<0?ice:cream,F.strip,.06)
    if(j%5===0||j%20===14){
     const [x,y,z]=anchor(a,3.04*k)
     b.tube([x,y,z],anchor(a,3.04*k,2.657),.193,pearl,F.paint,7,.109)
     b.beam(anchor(a,k*3.04,2.279),knot(a,k,-.179),.176,pearl,F.paint)
     b.beam(anchor(a,k*3.04,2.252),knot(a,k*.349,-.179),.152,slate,F.steel)
     b.cyl(x,y+.061,z,.323,.122,slate,F.steel,8)
     if(k===1)q.light(p.x,p.y+3.52,p.z,7.552,0xffdcac,.742)
    }
   }
  }
  q.place(p.x,p.y+.135,p.z,p.yaw,()=>{
   if(j%20===11){
    b.box(0,3.179,0,4.366,.736,.158,ink,F.paint)
    for(const k of [-1,1]){
     b.beam([k*1.878,3.529,0],[k*1.878,5.835,0],.048,slate,F.silver)
     q.w.name(q.sign,k===1?'HARBOURFRONT':'SENTOSA',0,3.188,k*.086,3.877,.47,k===1?pi:0,k===1?ice:cream)
    }
   }
   if(j%5===3){
    b.box(-3.993,.414,0,1.271,.804,3.606,0x685349,F.flute)
    b.box(-3.993,.793,0,1.383,.146,3.756,0xdda96f,F.wood)
    b.box(-3.993,.226,0,1.349,.073,3.694,0xc68653,F.led)
    for(let m=0;m<7;m++)garden(q.leaves,-4.19,.761,(m-3)*.494,rng.range(.793,1.354),rng)
    if(j%20===18)coconut(q.leaves,b,[-4.071,.649,0],rng.range(4.167,6.23),rng,true)
   }
   if(j%5===2){
    b.box(4.57,.372,0,1.313,.735,3.847,pearl,F.stone)
    b.box(4.57,.683,0,1.382,.073,4.01,mint,F.led)
    for(let m=0;m<5;m++)garden(q.leaves,4.526,.69,(m-2)*.711,rng.range(.943,1.546),rng)
   }
   if(j%9===0)q.guest(-3.178,.008,.52,-1.707,j+4336)
   if(j%13===1)q.guest(1.364,.019,.716,.74,j+4558)
  })
 }
}

// Paired piles outboard of the channel, a curved edge stiffener and
// two rows of recessed lamps. Keep the race opening entirely clear.
function crossing(q:Studio){
 const {b}=q
 for(const [id,mid,dir,w,drop] of [
  [198404,164,-1,2.1,.63],[coveredWalk,47,1,11.13,.943],
  [199303,183,1,2.4,.641],[198854,7,1,10.61,1.433],
  [198855,105,-1,13.97,1.433],[199309,261,1,2.6,.712],
  [199305,160,1,1.713,1.882],[197875,776,-1,1.711,1.882]
 ]){
  const s=q.a.streets[id],isTrain=s.kind===9
  const pos=(u:number,v=0,h=0):V=>{
   let line=s,d=mid+u*dir
   if(id===198854&&d<0){
    line=q.a.streets[199308]
    d+=q.r.length(line)
   }
   d=clamp(d,0,q.r.length(line))
   const p=q.r.at(line,d,v*dir)
   return [p.x,p.y-drop+h,p.z]
  }
  for(const k of [-1,1]){
   const u=k*46.4
   const [x,y,z]=pos(u)
   const r=1.071+w*.039
   if(isTrain&&id===197875)continue
   b.cyl(x,(y-4)*.5,z,r,y+4,0xa9a399,F.stone,12,r*.932)
   b.cyl(x,-1.43,z,r+.387,1.163,slate,F.rubber,12)
   b.cyl(x,-.82,z,r+.372,.193,0xec993e,F.paint,12)
   for(const l of [-1,1]){
    b.beam([x,y-1.866,z],pos(u,l*w*.396,-.117),.771,pearl,F.stone,.664)
    b.beam([x,y-1.629,z],pos(u+l*6.327,0,-.156),.728,pearl,F.stone,.438)
   }
   b.beam(pos(u,-w*.481,-.118),pos(u,w*.481,-.118),1.981,0xaba697,F.stone,.819)
   b.cyl(x,y-.863,z,r+.108,.177,k>0?mint:coral,F.strip,14)
   if(isTrain)b.beam(pos(u,-.75,-.334),pos(u,4.26,-.334),1.21,slate,F.steel,.84)
  }
  if(isTrain)continue
  for(let j=0;j<20;j++){
   const a=-46.4+4.64*j,e=a+4.64
   const deep=(d:number)=>-.052-.549*(d/46.4)**2
   for(const k of [-1,1]){
    const off=k*(w*.5-.267)
    const t=(u:number,v:number)=>pos(u,off,deep(u)+v)
    b.beam(t(a,.025),t(e,.025),.528,slate,F.steel,.476)
    b.beam(t(a,-.199),t(e,-.199),.603,0xffd9ac,F.led,.051)
    b.beam(t(a,-.269),t(e,-.269),.622,ink,F.steel,.106)
   }
   if(w>5){
    const t=j%2===1?1:-1
    b.beam(pos(a,t*(w*.5-.48),-.021),pos(e,-t*(w*.5-.48),-.012),.176,0x818d98,F.silver,.186)
    b.beam(pos(a,-w*.438,0),pos(a,w*.438,0),.19,slate,F.steel,.157)
    if(j%3===0){
     const [x,y,z]=pos(a)
     b.cyl(x,y-.296,z,.329,.12,ink,F.steel,8)
     b.cyl(x,y-.37,z,.234,.056,ice,F.bulb,8)
     q.light(x,y-.45,z,7.28,0x87ecff,.618)
    }
   }
  }
  if(id===198855||id===198404){
   const k=id===198855?1:-1
   for(const side of [-1,1]){
    const u=side*27
    const [x,y,z]=pos(u,(id===198855?10:2)*k,-.24)
    const az=q.r.at(s,mid+u*dir).yaw+(dir<0?pi:0)
    const c=side*k===1?coral:mint
    b.beam([x,y+.811,z],pos(u,w*.433*k,.844),.433,ink,F.steel,.514)
    q.place(x,y,z,az,()=>{
     b.box(0,0,0,.52,1.572,4.159,ink,F.rubber)
     b.beam([0,.564,-1.502],[0,1.17,-1.502],.151,ink,F.steel)
     b.beam([0,.564,1.502],[0,1.17,1.502],.151,ink,F.steel)
     for(let m=0;m<3;m++){
      const d=(m-1)*1.142
      for(const l of [-1,1])b.beam([k*.373,.541*l,d+side*.424],[k*.373,0,d-side*.316],.139,c,F.strip)
     }
     q.light(0,-.473,0,9.26,c,.871)
    })
   }
  }
 }
}
export function gateway(m:Monuments){
 m.site(-3175,2799,1667,q=>{promenade(q);veranda(q);crossing(q)})
}

// Level stone coping above the sloping boardwalk. The toe extends below
// the downhill edge. Only the narrow underside of the lip is illuminated.
function bowl({b}:Studio,x:number,y:number,z:number){
 const n=32
 const point=(i:number,r:number,h:number):V=>[x+r*sin(i*2*pi/n),y+h,z+r*cos(i*2*pi/n)]
 const band=(r:number,h:number,R:number,H:number,col:number,surface:number)=>{
  for(let i=0;i<n;i++)
   b.quad(point(i,r,h),point(i+1,r,h),point(i+1,R,H),point(i,R,H),col,surface)
 }
 band(1.298,-.188,1.317,.069,0x414d50,F.stone)
 band(1.317,.069,1.388,.092,0x786e60,F.stone)
 band(1.388,.092,1.492,.472,0x858781,F.stone)
 band(1.492,.472,1.503,.497,0xdda461,F.brass)
 band(1.503,.497,1.529,.511,0xffc68d,F.strip)
 band(1.529,.511,1.546,.536,0x807568,F.stone)
 band(1.546,.536,1.546,.585,0xc5b8a2,F.stone)
 band(1.546,.585,1.524,.605,0xe0d3ba,F.stone)
 band(1.524,.605,1.349,.605,0xbbb19e,F.stone)
 band(1.349,.605,1.332,.586,0xb2a693,F.stone)
 band(1.332,.586,1.332,.499,0x766751,F.stone)
 for(let i=0;i<n;i++)
  b.tri(point(i,1.332,.499),point(i+1,1.332,.499),[x,y+.534,z],0x57412b,F.mulch)
}

// A pedestrian-area feature lies on top of the sea. Build its actual
// perimeter at walking height. Rendering it in the terrain mask would
// leave a second, flat copy on the surface of the strait.
function promenade(q:Studio){
 const a=q.a.cell(-3180,2877).areas.find(boardwalkFootprint)
 if(!a)return
 const {b,leaves}=q,rng=new RNG(751325)
 const points=a.points,spans:number[][]=[]
 const edge=(x:number,z:number,X:number,Z:number,end=false)=>{
  const count=Math.ceil(Math.hypot(x-X,z-Z)/3.29)
  for(let i=0;i<count;i++){
   const at=(j:number,h:number):V=>{
    const v=z+(Z-z)*j/count
    return [x+(X-x)*j/count,walkY(v)+h,v]
   }
   const left=at(i,0)
   b.beam(at(i,-.498),at(i+1,-.498),.25,pearl,F.flute,1.042)
   b.beam(at(i,-.779),at(i+1,-.779),.289,0xfcaa60,F.led,.084)
   if(end)continue
   b.beam(left,at(i,1.174),.103,ink,F.steel)
   b.beam(at(i,.196),at(i+1,.196),.077,slate,F.steel)
   b.beam(at(i,1.156),at(i+1,1.156),.127,0xac774d,F.wood)
   b.beam(at(i,.94),at(i+1,.94),.061,cream,F.led,.041)
   if(i%3===1&&!boatLane(left[0],left[2])){
    const mid=at(i,-.654)
    b.cyl(mid[0],(mid[1]-3.48)*.5,mid[2],.449,mid[1]+3.48,0x8e9391,F.stone,9,.614)
   }
  }
 }
 const slabs=new Set([2579.6,2589,2998])
 for(let j=0,i=points.length-2;j<points.length;i=j,j+=2){
  const x=points[i],z=points[i+1],X=points[j],Z=points[j+1]
  slabs.add(z)
  spans.push([x,z,X,Z])
  edge(x,z,X,Z,Math.min(z,Z)>2997||Math.max(z,Z)<2539)
 }
 for(let z=2998;z<=3050;z+=4)slabs.add(z)
 for(const k of [-1,1])edge(rampX(2998)+11.34*k,2998,rampX(3050)+11.34*k,3050)
 const rows=Array.from(slabs).sort((a,b)=>a-b)
 const pt=(x:number,z:number,h=0):V=>[x,walkY(z)+h,z]
 const slab=(c:number,d:number,u:number,v:number,z:number,Z:number)=>{
  b.quad(pt(c,z),pt(u,Z),pt(v,Z),pt(d,z),0xb38661,F.deck)
  b.quad(pt(c,z,-.897),pt(d,z,-.897),pt(v,Z,-.897),pt(u,Z,-.897),0x6c7277,F.stone)
 }
 for(let i=1;i<rows.length;i++){
  const z=rows[i-1],Z=rows[i],y=(z+Z)*.5
  if(y>=2998){
   slab(rampX(z)-11.34,rampX(z)+11.34,rampX(Z)-11.34,rampX(Z)+11.34,z,Z)
   continue
  }
  const hits=spans.filter(([,a,,c])=>(a<y)!==(c<y)).map(([x,h,X,H])=>(u:number)=>x+(u-h)*(X-x)/(H-h))
   .sort((a,b)=>a(y)-b(y))
  for(let j=0;j+1<hits.length;j+=2){
   const a=hits[j],b=hits[j+1]
   slab(a(z),b(z),a(Z),b(Z),z,Z)
  }
 }
 // Island entrance and sheltered lookout above the west-facing dock.
 for(let j=0;j<14;j++){
  const z=3001+j*3.628,y=walkY(z),x=rampX(z)
  for(const k of [-1,1]){
   const p=x+k*8.866
   bowl(q,p,y,z)
   if(j>1&&j%3===1)coconut(leaves,b,[p,y+.507,z],rng.range(6.885,9.57),rng,true)
   for(let n=0;n<8;n++)garden(leaves,p+sin(n*.785),y+.489,z+cos(n*.785),rng.range(.868,1.28),rng)
   if(j%4===2)q.light(p,y+2.45,z,9.88,0xffb572,.721)
  }
 }
 // Land the pier shoes in the second pair of planters. A rotated
 // portal put a free-standing light fin across the deck approach.
 const gateZ=3001+3.628
 q.place(rampX(gateZ),walkY(gateZ),gateZ,0,()=>{
  for(const k of [-1,1]){
   b.box(k*8.866,.729,0,1.392,.459,1.191,slate,F.steel)
   b.beam([k*8.866,.919,0],[k*9.644,6.409,0],.757,pearl,F.paint,1.023)
   b.beam([k*9.176,3.107,0],[k*5.59,5.67,0],.54,slate,F.steel,.616)
   for(const face of [-1,1]){
    b.beam([k*8.907,1.21,face*.384],[k*9.452,5.076,face*.384],.026,ice,F.led,.119)
    for(let l=0;l<3;l++){
     const x=k*(8.225+l*.463)
     b.beam([x,5.728,face*.721],[x+k*.307,6.548,face*.721],.027,l===0?coral:cream,F.strip,.168)
    }
   }
  }
  b.box(0,6.132,0,20.317,1.911,1.423,ink,F.flute)
  b.box(0,7.147,0,20.518,.124,1.461,cream,F.strip)
  b.box(0,5.124,0,20.423,.118,1.436,slate,F.steel)
  q.w.name(q.sign,'RESORTS WORLD SENTOSA',0,6.136,-.737,14.712,1.194,0,cream)
  q.w.name(q.sign,'SENTOSA BOARDWALK',0,6.136,.737,13.947,1.191,pi,ice)
 })
 const y=walkY(2832)
 q.place(-3192.73,y,2863.71,.291,()=>{
  b.cyl(0,.105,0,8.43,.211,0xab754e,F.wood,36)
  for(let i=0;i<12;i++){
   const a=pi*i/6
   q.place(0,0,0,a,()=>{
    if(i%3){
     b.box(0,.364,7.418,3.574,.545,.913,slate,F.grate)
     b.box(0,.559,7.418,3.681,.173,1.14,0xdeab72,F.wood)
     b.box(0,.428,6.958,3.52,.054,.063,cream,F.strip)
    }
    if(i%3===0){
     b.cyl(.03,.403,7.331,1.643,.761,pearl,F.flute,16,1.88)
     coconut(leaves,b,[.03,.758,7.331],rng.range(6.59,9.32),rng,true)
     for(let j=0;j<9;j++)garden(leaves,1.096*sin(j*.7),.746,7.331+cos(j*.7),rng.range(.888,1.27),rng)
    }
    const fin=(r:number,a:number):V=>[r*sin(a),3.439+(r-4.61)**2*.067+sin(a*3)*.367,r*cos(a)]
    const l=.071,h=pi/6-.071
    for(const [s,t] of [[.29,3.147],[3.147,6.97]]){
     b.quad(fin(s,l),fin(s,h),fin(t,h),fin(t,l),i%2?0x409ba4:0xdac5a6,F.paint)
     b.beam(fin(s,l),fin(t,l),.146,pearl,F.silver,.271)
     b.beam(fin(s,h),fin(t,h),.092,ice,F.led)
    }
   })
  }
  b.cyl(0,2.14,0,.631,4.271,0xb2bbc2,F.silver,24,.374)
  b.cyl(0,4.963,0,.581,.081,ice,F.strip,16)
  q.light(0,3.363,0,9.776,0x8cfcff,1.093)
  q.guest(1.254,.221,4.945,-.82,7718)
  q.guest(.243,.221,4.511,2.14,145218)
 })
 for(const [x,z] of [[-3178,2672],[-3180,2701],[-3182,2737],[-3180,2787],[-3191,2830],[-3192,2897],[-3191,2918],[-3162,2804],[-3164,2745],[-3165,2702]]){
  for(const k of [-1,0,1]){
   const v=z+k*4.56
   b.cyl(x,y+.371,v,1.672,.772,0xb6beba,F.flute,14,1.988)
   b.cyl(x,y+.718,v,2.021,.13,0xffc179,F.wood,14)
   if(!k)coconut(leaves,b,[x,y+.726,v],rng.range(6.67,10.979),rng,true)
   for(let n=0;n<9;n++)garden(leaves,x+1.25*sin(n*.698),y+.789,v+1.28*cos(n*.698),rng.range(.797,1.492),rng)
  }
 }
}
