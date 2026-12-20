import {eastWater} from './seaWall'
import {Batch,S,unit,V} from './geometry'
import {abs,at,clamp,cos,floor,hypot,lerp,max,min,sin,smooth,TAU} from './math'
import {DETAIL,GROUND} from './render'
import type {StreetBuilder} from './roads'
import {beachLine,spanY,centre,contourX,drives,east,first,lanes,last,north,radius,south,starLand,west} from './star'

const amber=0xfcc348,linen=0xfff1d9,sky=0x84e9eb,ink=0x2b333b,asphalt=0x434c50
const minZ=1140,sea=-1.73,deep=0x175074
function seaFloor(b:Batch){
 // Never z-fight between a translucent surf overlay and the open sea.
 // The open water, shallows, and sea under the land are a single patch.
 const far=4350
 eastWater(b,-far,minZ,far)
 for(const [a,c] of [[-far,first],[last,far]])b.tile((a+c)/2,sea,(minZ+far)/2,c-a,far-minZ,deep,S.sea)
 for(let i=1;i<contourX.length;i++){
  const a=contourX[i-1],c=contourX[i]
  function facet(n1:number,n2:number,s1:number,s2:number,m1=333,m2=333){
   b.quad([a,sea,n1],[c,sea,n2],[c,sea,s2],[a,sea,s1],deep,m1===m2?S.sea:S.shallows,
    [min(a-first,last-a),m1,min(c-first,last-c),m2],[0,1,0])
  }
  const n=north(a),k=north(c),s=south(a),e=south(c)
  facet(minZ,minZ,n,k,142,0)
  facet(n,k,s,e)
  facet(s,e,s+146,e+146,0,146)
  facet(s+146,e+146,far,far)
 }
}
export function roadDistance(x:number,z:number){
 if(x<west||x>east)return abs(hypot(x-clamp(x,west,east),z-centre)-radius)
 let d=abs(abs(z-centre)-radius)
 if(z>=1440&&z<=1730)for(const a of lanes)d=min(d,abs(x-a))
 else if(z<1440)d=min(d,abs(x-610))
 return d
}
function turf(x:number,z:number){
 const g=starLand(x,z)
 if(g<.131||g>.16)return g
 const edge=roadDistance(x,z)
 return g-.023-.183*(1-smooth(14.8,21,edge))
}
const remnant=Array.from({length:14},(_,j)=>(1-j/13)**1.54)
const dune=(x:number)=>max(north(x),min(south(x),beachLine(x)))
const shoreRow=(x:number,j:number)=>lerp(south(x),dune(x),remnant[j])
// Decals several centimetres wide must lie on the rendered triangles.
// The analytical beach can differ by several cm near a bend or the pier.
export function sandElevation(x:number,z:number){
 let lo=0,hi=contourX.length-1
 while(hi>lo+1){
  const i=(hi+lo)>>1
  if(x<contourX[i])hi=i
  else lo=i
 }
 const a=contourX[lo],b=contourX[hi],t=clamp((x-a)/(b-a))
 const az=south(a),bz=south(b),w=az-dune(a),d=bz-dune(b)
 const m=lerp(az,bz,t)-z,h=lerp(w,d,t)
 let j=1
 while(j<13&&m<h*remnant[j])j++
 const r=remnant[j],s=remnant[j-1]
 const sy=turf(a,az-r*w),qy=turf(b,bz-s*d)
 const y=lerp(sy,qy,t),diagonal=lerp(w*r,d*s,t)
 if(m>diagonal){
  return y+(turf(a,az-w*s)-sy)*clamp((m-diagonal)/max(.00001,w*(s-r)))
 }
 return y+(turf(b,bz-d*r)-qy)*clamp((diagonal-m)/max(.00001,d*(s-r)))
}
function slope(x:number,z:number):V{
 return unit([starLand(x-1,z)-starLand(x+1,z),2,starLand(x,z-1)-starLand(x,z+1)])
}

type Vertex={x:number,z:number,v:V,n:V}
function heightField(sc:StreetBuilder){
 const chunks=new Map<string,{b:Batch,x:number,z:number}>()
 const sector=(x:number,z:number)=>{
  x=floor(x/235)*235+117;z=floor(z/235)*235+117
  const k=x+'/'+z
  if(!chunks.has(k))chunks.set(k,{b:new Batch(),x,z})
  return chunks.get(k)!.b
 }
 let prev:Vertex[]=[]
 for(const x of contourX){
  const a=north(x),b=south(x),k=max(a,min(b,beachLine(x)))
  const row:Vertex[]=[]
  function add(z:number){
   const v:V=[x,turf(x,z),z]
   row.push({x,z,v,n:slope(x,z)})
  }
  for(let j=0;j<92;j++)add(lerp(a,k,j/92))
  for(let j=0;j<remnant.length;j++)add(shoreRow(x,j))
  if(prev.length)for(let j=1;j<row.length;j++){
   const p=prev[j-1],q=row[j-1],r=row[j],s=prev[j]
   const shore=j>92&&x>-530&&x<856,material=shore?S.beach:S.forest
   const tone=shore?0xead1a0:0x78954e
   const batch=sector(p.x,p.z)
   // Each bank of a triangle strip has a different beach width.
   // Interpolate the width and the normalised depth independently so
   // neighbouring strips share the *same* wave at their seam.
   const uv:[number,number,number,number]=shore
    ?[south(p.x)-beachLine(p.x),remnant[j-92],b-k,remnant[j-93]]
    :[p.x,b-r.z,q.x,b-q.z]
   batch.quad(s.v,r.v,q.v,p.v,tone,material,uv,[s.n,r.n,q.n,p.n])
  }
  prev=row
 }
 for(const a of chunks.values())sc.attach(a.b,GROUND,1980,a.x,a.z)
}

function paving(sc:StreetBuilder){
 for(const s of [-1,1]){
  const b=new Batch(),trim=new Batch()
  const x0=s<0?west:east
  function slice(i:number,r:number,h:number):V{
   const t=i*Math.PI/140
   return [x0+s*(radius+r)*sin(t),h,centre-(radius+r)*cos(t)]
  }
  function strip(i:number,a:number,c:number,h:number,h1:number,color:number,mat:number,range=1){
   const d=i*Math.PI*radius/140
   b.quad(slice(i,a,h),slice(i,c,h1),slice(i+range,c,h1),slice(i+range,a,h),color,mat,[a+10,d,c+10,d+range*3.253],[0,1,0])
  }
  for(let i=0;i<140;i++){
   strip(i,-10.21,10.21,.009,.009,asphalt,S.road)
   for(const k of [-1,1]){
    strip(i,10*k,18.25*k,.14,.14,0xbfb29f,S.concrete)
    strip(i,10*k,10*k,-.12,.156,0xabab9d,S.curb)
    strip(i,17.99*k,18.25*k,.146,-.177,0x90906c,S.curb)
    strip(i,10*k,10.34*k,.16,.16,0xc2bba4,S.curb)
    strip(i,12.6*k,13*k,.156,.156,0xae7e62,S.mosaic)
    strip(i,.07*k,.214*k,.041,.041,linen,S.mark)
    strip(i,9.32*k,9.47*k,.041,.041,amber,S.mark)
    strip(i,9.59*k,9.72*k,.041,.041,amber,S.mark)
    if(!(i%2))strip(i,4.73*k,4.91*k,.043,.043,linen,S.mark)
    if(i%10===5){
     const lamp=slice(i,11.72*k,.17)
     trim.place(...lamp,-s*Math.PI*i/140,()=>{
      trim.cyl(0,3.7,0,.123,7.4,ink,S.matte,7,.082)
      trim.cyl(0,.48,0,.223,.96,ink,S.matte,8,.16)
      trim.beam([0,6.182,0],[-s*k*2.98,7.93,0],.135,linen)
      trim.box(-s*k*2.58,7.91,0,1.38,.14,.51,sky,S.lamp)
      for(let j=0;j<4;j++)trim.box(.155*s*k,4.4+.29*j,0,.29,.124,.33,j%2?amber:sky,S.strip)
     })
     sc.glow(at(lamp[0],lamp[2]),21,0xffc783,.6)
    }
    if(!(i%3)){
     const a=slice(i,k*17.68,.114),p=slice(min(i+3,140),k*17.68,.114)
     trim.cyl(a[0],.7,a[2],.073,1.3,ink,S.matte,6)
     for(const dy of [.48,1.09])trim.beam([a[0],dy,a[2]],[p[0],dy,p[2]],.097,dy===.48?ink:amber,dy===.48?0:S.strip)
    }
   }
  }
  sc.attach(b,GROUND,1920,x0+s*105,centre)
  sc.attach(trim,DETAIL,690,x0+s*105,centre)
 }
}
function promenades(sc:StreetBuilder){
 const b=new Batch()
 const tile=(x:number,z:number,w:number,d:number)=>{
  b.box(x,.019,z,w,.235,d,0xaca895,S.concrete,0,false)
 }
 // A walking lane around each block keeps the traffic pavement clear.
 for(const z of [1440,1730])for(let i=1;i<drives.length;i++){
  const l=drives[i-1]+(i===1?0:10),r=drives[i]-(i===drives.length-1?0:10)
  const x=(l+r)*.5
  for(const k of [-1,1]){
   tile(x,z+14.26*k,r-l,8.47)
   b.tile(x,.144,z+16*k,r-l,.631,0xad7154,S.mosaic)
   b.tile(x,.144,z+17.5*k,r-l,.161,linen,S.strip)
  }
 }
 for(const x of lanes){
  for(const k of [-1,1]){
   const cx=x+14.26*k
   tile(cx,1585,8.47,270)
   b.tile(x+16*k,.144,1585,.631,269.96,0xab7f62,S.mosaic)
  }
  for(const z of x===610?[1744.26]:[1425.74,1744.26]){
   tile(x,z,20,8.47)
   b.box(x,.075,z+(z<1585?4.16:-4.16),20,.17,.273,0xc9c1a8,S.curb)
  }
 }
 for(const k of [-1,1])tile(610+14.26*k,1373,8.47,114)
 sc.attach(b,GROUND,2230,135,1585)
}
// Two opposed inclined ribs form a double eye over the shipping channel.
export function causeway(b:Batch,d:Batch){
 const copper=0xf97842,pearl=0xf8f5dc,pine=0x195863
 for(let u=0;u<2;u++){
  const z0=1056+132*u
  function bow(s:number,t:number):V{
   const a=4*t*(1-t),spread=13.5-10*a+6.1*sin(TAU*t)
   return [610+s*spread,spanY(z0+132*t)+.415+a*(u?46:55),z0+132*t]
  }
  for(let s of [-1,1]){
   const p=bow(s,0),q=bow(s,1)
   for(const end of [p,q]){
    b.cyl(end[0],.94,end[2],3.46,7.47,0x737879,S.wall,9,2.8)
    b.cyl(end[0],(end[1]+2.64)*.5,end[2],1.39,end[1]-2,pearl,S.wall,9,1.157)
    for(const y of [4.538,5.39,6.24])b.cyl(end[0],y,end[2],1.46,.224,sky,S.strip,9)
   }
   for(let i=0;i<40;i++){
    const a=bow(s,i/40),c=bow(s,(i+1)/40),main=(s===1)!==!!u
    b.beam(a,c,2.04,main?pearl:copper,S.enamel,1.6)
    b.beam([a[0]+s*.948,a[1]+.45,a[2]],[c[0]+s*.948,c[1]+.45,c[2]],.164,main?sky:0xffb545,S.neon)
    if(i>=4&&i<=36&&i%2===0){
     const k=[-1,1]
     for(const dir of k){
      const z=a[2]+dir*4.3
      const h=spanY(z)
      b.beam(a,[610+9.986*s,h+1.082,z],.083,pearl,S.railSteel)
      d.cyl(610+9.967*s,h+1.073,z,.247,.32,pine,S.railSteel,6)
      d.cyl(610+9.967*s,h+1.335,z,.218,.199,sky,S.neon,6,.132)
     }
    }
    if(s===-1&&i>=4&&i<=36&&i%4===0){
     const e=bow(1,i/40)
     b.beam(a,e,.649,0x6c898c,S.wall)
     b.beam([a[0],a[1]-.36,a[2]],[e[0],e[1]-.36,e[2]],.122,amber,S.strip)
    }
   }
  }
 }
}
export function starCoast(ground:Batch,sc:StreetBuilder){
 seaFloor(ground)
 heightField(sc)
 paving(sc)
 promenades(sc)
 const span=new Batch(),wires=new Batch()
 causeway(span,wires)
 sc.attach(span,0,1710,610,1187)
 sc.attach(wires,DETAIL,670,610,1187)
}
