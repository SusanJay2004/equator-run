import {Batch,Ink,S,unit,V} from './geometry'
import {abs,at,cos,sin,TAU} from './math'
import {masjid} from './gelam'
import type {StreetBuilder} from './roads'
import {DETAIL,FINE} from './render'

const cream=0xf5e6be,white=0xfff7d8,sand=0xdbb373,amber=0xebad39,brass=0xfac05a,porch=0xf4cd83
const charcoal=0x232730,peacock=0x136452,green=0x0e413b,black=0x172320
const profile=[
 [0,.777],[.037,.838],[.113,.928],[.212,.984],[.302,1],
 [.398,.984],[.484,.939],[.57,.852],[.646,.742],[.709,.619],
 [.775,.457],[.836,.293],[.893,.166],[.94,.093],[.979,.055],[1,.046]
]

// Rolled metal sheets laid along the meridians. Each vertex shares the normal
// of the tangent to the meridian, including at the join below the finial.
export function canopy(b:Batch,x:number,y:number,z:number,r:number,rise:number,n=72){
 const slopes=profile.map((_,k)=>{
  const lo=profile[k?k-1:k],hi=profile[k===profile.length-1?k:k+1]
  return (lo[1]-hi[1])*r/((hi[0]-lo[0])*rise)
 })
 const p=(i:number,j:number):V=>[x+sin(TAU*i/n)*r*profile[j][1],y+rise*profile[j][0],z+cos(TAU*i/n)*r*profile[j][1]]
 const normal=(i:number,j:number):V=>unit([sin(TAU*i/n),slopes[j],cos(TAU*i/n)])
 for(let i=0;i<n;i++){
  for(let j=0;j<profile.length-1;j++){
   const k=j+1,q=i+1
   b.quad(p(i,j),p(q,j),p(q,k),p(i,k),0xffc857,S.dome,[i/n,profile[j][0],q/n,profile[k][0]],
    [normal(i,j),normal(q,j),normal(q,k),normal(i,k)])
  }
 }
 const tip=y+rise
 b.cyl(x,tip+.092*r,z,r*.052,.247*r,brass,S.dome,10,.022*r)
 for(const [h,a] of [[.042,.071],[.142,.049],[.212,.028]])b.oval(x,tip+h*r,z,r*a,r*a,r*a,brass,S.dome,n>28?14:7,5)
 // A thin curved crescent with tapered tips, standing on the topmost bead.
 const radius=.096*r,cy=tip+.312*r
 const moon=(i:number,inner:boolean):V=>{
  const angle=.708+i*(TAU-1.416)
  const m=radius*(inner?1-.30*sin(Math.PI*i):1)
  return [x+cos(angle)*m,cy-sin(angle)*m,z+.29*cos(angle)*m]
 }
 for(let j=0;j<22;j++){
  const a=j/22,t=(j+1)/22
  b.quad(moon(a,false),moon(a,true),moon(t,true),moon(t,false),0xffdd71,S.dome)
 }
}

function tower(b:Batch,mid:Batch,x:number,z:number,front:boolean){
 b.box(x,8.87,z,5.2,17.74,5.2,cream,S.wall)
 for(const [y,w,c] of [[4.22,5.5,green],[10.29,5.43,sand],[16.65,5.58,green],[17,5.89,white],[17.66,6.27,charcoal]]){
  b.box(x,y,z,w,.32,w,c)
 }
 b.cyl(x,21.5,z,2.463,8.45,white,S.wall,12,1.977)
 b.cyl(x,25.62,z,2.16,.87,black,0,12,3.1)
 b.cyl(x,26.18,z,3.2,.335,white,0,12)
 b.cyl(x,28.73,z,1.664,5,peacock,S.wall,12)
 b.cyl(x,31.26,z,2.09,.42,charcoal,0,16)
 b.cyl(x,31.63,z,1.602,.358,cream,0,16)
 canopy(b,x,31.78,z,1.993,3.19,16)
 for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
  mid.place(x,0,z,a,()=>{
   mid.panel(0,10.15,-2.613,1.44,8.16,0,green,S.pierced,[0,0,4,21])
   for(const s of [-1,1]){
    mid.box(s*1.04,10.05,-2.65,.197,10.81,.244,white)
    mid.box(s*2.23,9.67,-2.65,.32,13.62,.32,cream)
    mid.box(s*2.21,18.58,-2.36,.55,1.7,.55,cream)
    mid.cyl(s*2.21,19.69,-2.36,.44,.86,brass,S.dome,6,0)
   }
  })
 }
 for(let i=0;i<12;i++)mid.place(x,0,z,i*TAU/12,()=>{
  mid.beam([0,17.68,-2.515],[0,25.47,-2.051],.104,sand)
  mid.cyl(0,28.66,-2.18,.129,4.7,white,0,6,.102,false)
  mid.panel(0,27.028,-2.866,1.509,1.23,0,cream,S.pierced,[0,0,4,4])
  mid.panel(0,28.88,-1.844,.75,2.5,0,0xffbc56,S.lamp)
  mid.box(0,27.73,-2.889,1.58,.146,.17,amber)
  if(front)mid.panel(0,23.6,-2.306,.611,2.33,0,green,S.pierced,[0,0,2,7])
 })
}

// Pointed plaster arch, with a radial return, not a rectangular inset.
export function ogee(b:Batch,x:number,y:number,z:number,w:number,h:number,trim:number,edge:Ink,core:Ink,s=0,n=16,depth=.18){
 const crown=h*.37,spring=y+h-crown,r=w*.5
 const p=(k:number,a:number,d:number):V=>{
  const t=k*2/n-1,v=abs(t)
  return [x+(r+a)*sin(t*Math.PI/2),spring+(crown+a)*(cos(v*Math.PI/2)-.217*sin(Math.PI*v)),z+d]
 }
 for(let k=0;k<n;k++){
  const a=p(k,0,0),next=p(k+1,0,0)
  b.quad(a,next,p(k+1,trim,0),p(k,trim,0),edge)
  b.quad(a,p(k,0,depth),p(k+1,0,depth),next,edge)
  if(s!==-1){
   const m=p(k,0,depth),q=p(k+1,0,depth)
   b.quad([m[0],spring,z+depth],m,q,[q[0],spring,z+depth],core,s,
    [k*6/n,0,(k+1)*6/n,3])
  }
 }
 if(s!==-1)b.panel(x,(y+spring)/2,z+depth,w,spring-y,0,core,s,[0,0,6,9])
 for(const a of [-1,1])b.box(x+a*(r+trim*.5),(spring+y)*.5,z+depth*.5,trim,spring-y,depth,edge)
}

function face(m:Batch,f:Batch,door:boolean){
 const z=door?-25.61:-21.65
 if(door){
  m.box(0,10.84,-22.63,14.21,21.68,5.64,porch,S.wall)
  for(const [y,w,k,c] of [[.67,14.56,.92,sand],[1.28,14.12,.215,green],[14.422,14.28,.33,peacock],[17.33,14.28,.27,white],[20.12,14.55,.592,green],[20.82,14.84,.434,white],[21.114,15,.2,charcoal]])
   m.box(0,y,-22.77,w,k,5.668,c)
  m.panel(0,15.88,z,13.85,2.4,0,peacock,S.pierced,[0,0,46,7])
  for(let i=-5;i<=5;i++){
   m.box(i*1.298,21.75,-25.231,.81,1.168,.702,cream)
   m.cyl(i*1.298,22.67,-25.231,.555,.97,sand,0,4,0)
  }
  ogee(m,0,.18,z-.168,9.64,13.87,.485,cream,green,0,32,.245)
  ogee(m,0,.18,z-.181,8.23,12.977,.237,green,peacock,S.pierced,24,.18)
  ogee(f,0,.18,z-.217,6.62,10.917,.092,brass,0x37261b,0,24,.136)
  for(let i=-4;i<=4;i++){
   f.box(i*.68,3.382,z-.112,.665,6.4,.085,0x6a4125,S.teak)
   f.box(i*.68,3.382,z-.167,.061,6.45,.024,amber)
  }
  f.panel(0,7.121,z-.123,6,.863,0,green,S.pierced,[0,0,26,4])
  for(const s of [-1,1]){
   f.box(s*.22,2.72,z-.271,.091,.81,.124,brass,S.dome)
   m.box(s*6.428,10.86,z+.16,.91,21.36,.919,white)
   m.cyl(s*6.428,22.583,z+.16,.817,2.637,peacock,0,8,.24)
   m.cyl(s*6.428,24.31,z+.16,.212,1.831,brass,S.dome,8,.033)
   for(const y of [2.2,5.81,10.04,14.71,19.67])f.box(s*6.428,y,z+.16,1.067,.156,1.11,amber)
  }
 }
 for(const s of [-1,1]){
  const l=door?3:5
  for(let i=0;i<l;i++){
   const x=s*(door?9.872+4.83*i:2.36+4.66*i),p=door?-23.35:z
   if(door)m.box(x,6.12,p+1,4.784,12,2.035,porch,S.wall)
   ogee(m,x,.295,p-.244,3.87,7.81,.23,white,green,0,12,.166)
   ogee(f,x,1.175,p-.254,2.616,5.954,.19,sand,black,S.pierced,12,.11)
   m.box(x,8.647,p-.11,4.84,.209,.37,peacock)
   for(const dx of [-.953,.953]){
    const xx=x+dx
    m.panel(xx,10.257,p-.13,1.32,2.593,0,peacock,S.pierced,[0,0,4,9])
    f.box(xx,8.923,p-.214,1.55,.164,.276,white)
    f.box(xx,11.74,p-.214,1.565,.164,.276,cream)
   }
   if(door){
    m.box(x,12.45,p+1.22,4.855,.717,3.174,charcoal)
    m.box(x,12.915,p+.921,4.838,.284,3.354,cream)
   }
   ogee(m,x,13.81,z+ (door?3.742:-.09),2.41,3.92,.231,white,peacock,S.pierced,10,.122)
   f.cyl(x+s*2.163,4.24,p-.42,.185,7.83,cream,0,8,.161,false)
   for(const h of [1.1,4.81,7.79])f.box(x+s*2.163,h,p-.42,.554,.213,.53,white)
  }
 }
}

export function buildMasjid(sc:StreetBuilder){
 const {x,z}=masjid,b=new Batch(),m=new Batch(),f=new Batch()
 sc.shade(masjid,68,58,.96)
 b.box(x,9.365,z,52.31,18.73,42.975,cream,S.wall)
 for(const [h,v,extra,c] of [[.631,1,.38,sand],[12.91,.52,.58,green],[18.395,.39,.57,charcoal],[18.87,.48,.79,white],[19.48,.844,.87,charcoal]])b.box(x,h,z,52.31+extra,v,42.975+extra,c)
 b.cyl(x,20.75,z,11.8,6.32,cream,0,44)
 b.cyl(x,23.52,z,12.27,.644,charcoal,0,48)
 b.cyl(x,24.21,z,11.996,1.272,green,0,44)
 b.cyl(x,24.854,z,12.03,.285,amber,S.dome,64)
 canopy(b,x,24.873,z,14.48,18.184)
 for(let k=0;k<48;k++)m.place(x,0,z,k*TAU/48,()=>{
  m.panel(0,21.676,-11.831,1.288,2.76,0,peacock,S.pierced,[0,0,4,10])
  m.panel(0,24.2,-12.026,1.443,.726,0,0x422f21,S.pierced,[0,0,8,3])
 })
 for(const a of [-1,1])for(const d of [-1,1]){
  const tx=x+a*24.86,tz=z+d*20
  tower(b,m,tx,tz,d===1)
  sc.glow(at(tx,tz+d*4),16,0xffbd65,.569)
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2,shift=i%2?-4.69:0
  const ox=x+sin(a)*(-shift),oz=z+cos(a)*shift
  m.place(ox,0,oz,a,()=>f.place(ox,0,oz,a,()=>face(m,f,i===2)))
 }
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const u=x+s*(6.654+i*5.496)
   sc.glow(at(u,z+25),11,0xffd981,.456)
  }
 }
 sc.attach(b,0,1660,x,z)
 sc.attach(m,DETAIL,506,x,z)
 sc.attach(f,FINE,174,x,z)
}
