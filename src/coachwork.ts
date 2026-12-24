import {abs,clamp,cos,lerp,max,min,sin,smooth,TAU} from './math'
import {Batch,S,V,add,between,sub} from './geometry'
import {auto} from './autoglass'
import {alloy,black,body,coal,grid,ice,line3,panel,red,ribbon,sample,shale,sides,smoke,Spec,styling,warm} from './steel'
import {bintang} from './bintang'
import {bintangModel} from './motion'
import {fascias} from './fascias'
import {glazing,seats} from './saloon'

function panels(b:Batch,m:Spec){
 const {length:L,waist,base,r,wheelBox,track,spacing,gt,mid,sport,tall,suv,taxi,classic,van,hatch}=m
 const points=sample(32,f=>L*(f*2-1))
 points.push(m.front,m.postA,m.postC,m.rear,0)
 for(const s of sides){
  points.push(s*(L-.05),s*(L-.116))
  for(const d of sides)for(const w of [.07,.083,.108,.116,.149])points.push(s*spacing+d*(r+w))
  for(let i=0;i<=18;i++)points.push(s*spacing+cos(i*Math.PI/18)*(r+.06994))
 }
 points.sort((a,b)=>a-b)
 const knots=points.filter((z,i)=>abs(z)<=L&&(!i||z-points[i-1]>.0008))
 for(const s of sides){
  const sections=knots.map(z=>m.row(z,s))
  if(taxi){
   // Open the cabin between the two windscreens, retaining the narrow
   // painted belt below each window and a continuous bonnet and boot lid.
   grid(b,sections.map(row=>row.slice(0,11)),body,S.paint)
   for(const end of [-1,1]){
    const cap=sections.filter(row=>end<0?row[10][2]<=m.front:row[10][2]>=m.rear)
    grid(b,cap.map(row=>row.slice(10)),body,S.paint)
   }
  }else grid(b,sections,body,S.paint)
  // Recessed wheel wells, painted arch rolls and a separate hard return
  // around the sill. Wheel rotation stays in an independent object.
  grid(b,sections.map(a=>[a[0],add(a[0],[-s*.327,-.027,0])]),black,auto.deep)
  for(const end of sides){
   const rw=r+.071,skip=tall?.066:classic?.035:.025
   const lip=sample(28,t=>{
    const u=t*Math.PI,z=end*spacing+rw*cos(u),x=m.side(z)
    const pt=(d:number,h:number):V=>[s*(x+d),r+sin(u)*(rw+h),z+cos(u)*h]
    return [pt(-.049,-.006),pt(.003,0),pt(.012,skip*.33),pt(.007,skip*.86),pt(-.037,skip)]
   })
   grid(b,lip,tall?coal:body,tall?auto.satin:S.paint)
   const flange=lip.map(a=>a[0])
   const sideWall=flange.map(p=>[p,add(p,[-s*.219,.01,0]),[s*(track-.35),base,p[2]] as V])
   grid(b,sideWall,black,auto.deep)
  }
  const width=track+.119
  const edge=(z:number,h:number,x=width):V=>[s*x,base+h,z]
  const sill=sample(15,f=>{
   const z=wheelBox*(f*2-1),q=Math.pow(abs(f-.5)*2,2)
   const v=sport?.075+.17*q:.136
   return [edge(z,-.028,width-.246),edge(z,-.028,width+.031),edge(z,.018,width+.05),edge(z,v,width-.028),edge(z,v+.036,width-.116)]
  })
  grid(b,sill,tall?shale:black,auto.carbon)
  ribbon(b,sill.map(a=>add(a[1],[s*.015,.019,0])),.033,classic||suv?alloy:body,classic||suv?S.chrome:S.paint,.013)
  if(suv){
   panel(b,edge(0,-.038,width+.03),.19,.076,wheelBox*1.96,.027,smoke,auto.satin)
   for(let i=-6;i<=6;i++)b.box(s*(width+.028),base+.009,i*.119,.171,.023,.022,coal)
  }
  const shape=(z:number,v:number):V=>{
   const row=m.row(z,s)
   return add(between(row[Math.floor(v)],row[Math.floor(v)+1],v%1),[s*.004,.002,0])
  }
  function seam(z:number,dir:number){
   const edge=sample(16,f=>{
    const v=1+6*f,d=(dir<0?.104:.037)*smooth(.3,.03,f)
    return shape(z-d*dir+.023*Math.sin(f*Math.PI),v)
   })
   line3(b,edge,.0093,black,auto.deep,5)
  }
  const start=-wheelBox+.093,end=wheelBox-.073
  seam(start,-1);seam(end,1)
  const four=suv||taxi||van
  if(four)seam(.053,1)
  for(const x of four?[end-.198,-.15]:[end-.251]){
   const tip=shape(x,3.73)
   b.oval(...tip,.016,.022,.132,black,S.rubber,12,5)
   const handle=(z:number):V=>add(shape(x+z,3.73),[s*.018,0,0])
   b.beam(handle(-.097),handle(.095),.026,classic||suv||taxi?alloy:body,classic||suv||taxi?S.chrome:S.paint,.027)
   b.tube(handle(.11),add(handle(.11),[s*.012,0,0]),.012,coal,S.rubber)
  }
  if(mid||gt){
   const lip=(x:number,y:number,z:number):V=>[s*x,y,z]
   if(mid){
    const a=lip(width-.034,.486,.12),q=lip(width+.049,.737,.835),d=lip(width-.008,.298,.828)
    b.tri(a,q,d,black,auto.perforated)
    b.beam(a,q,.031,body,S.paint);b.beam(d,q,.048,coal,auto.carbon)
   }else{
    for(let i=0;i<3;i++){
     const z=-.723+.084*i
     b.beam(shape(z,3.13),shape(z-.091,2.14),.043,black,auto.deep)
     b.beam(shape(z+.015,3.13),shape(z-.074,2.14),.011,alloy,auto.trim)
    }
   }
  }else if(!tall){
   line3(b,sample(23,t=>add(shape(lerp(start,end,t),3.342),[s*.005,0,0])),.018,classic?alloy:coal,classic?S.chrome:auto.satin)
  }
  const cap=(z:number,x:number,h:number):V=>[s*x,m.skin(x,z)+h,m.depth(z,x)]
  // Bonnet creases follow longitudinal and transverse curvature.
  if(!van){
   const arch=sample(19,f=>{
    const z=lerp(-L+.087,m.front-.015,f),x=lerp(tall?.693:.458,tall?.695:.646,f)+.028*sin(f*Math.PI)
    const h=(sport?.039:.018)*sin(f*Math.PI)
    return [cap(z,x-.111,0),cap(z,x-.021,h),cap(z,x+.002,h+.002),cap(z,x+.05,-.01)]
   })
   grid(b,arch,body,S.paint)
   line3(b,sample(16,t=>cap(lerp(-L+.087,m.front-.012,t),lerp(.578,.769,t),.007)),.011,black,auto.deep,5)
   if(sport)for(let k=0;k<4;k++){
    const z=-1.704+k*.061,w=.156+.008*k
    b.beam(cap(z,.581,.013),cap(z+.027,.581+w,.018),.049,coal,auto.carbon,.029)
   }
  }
  if(sport){
   for(let i=0;i<4;i++){
    const z=1.123+i*.153
    b.beam(cap(z,.697,.031),cap(z+.035,.974,.026),.043,black,auto.carbon,.026)
   }
  }
 }
 b.box(0,base+.066,0,track*1.72,.167,(L-.13)*2,black,auto.deep)
 if(taxi){
  panel(b,[0,m.roof+.153,.097],.724,.235,.357,.06,warm,S.lamp)
  b.label(0,m.roof+.163,.285,.63,.183,Math.PI,35)
  b.label(0,m.roof+.163,-.092,.63,.183,0,35)
 }
 if(hatch||sport||classic){
  const z=hatch?m.postC+.186:L-.217
  const h=hatch?m.roof+.021:m.tail+(mid?.169:classic?.074:.225)
  const wing=(x:number,zPos:number,dh:number):V=>[x,h+dh+.044*x*x,z+zPos-.077*x*x]
  if(!hatch)for(const s of sides){
   const a:V=[s*.559,m.tail-.029,z-.097],q=wing(s*.628,.04,-.017)
   b.beam(a,q,.052,black,auto.carbon,.091)
   b.beam(add(a,[0,0,.164]),q,.031,black,auto.carbon)
  }
  const chord=classic?.245:hatch?.327:.204,half=hatch?.736:1.005
  const blade=sample(21,f=>{
   const x=(2*f-1)*half
   return [wing(x,-chord*.6,-.029),wing(x,-chord*.64,0),wing(x,-chord*.19,.019),wing(x,chord*.37,.033),wing(x,chord*.38,.011),wing(x,-chord*.6,-.029)]
  })
  grid(b,blade,classic||hatch?body:coal,classic||hatch?S.paint:auto.carbon)
  for(const s of sides){
   panel(b,wing(s*half,-.013,.014),.039,hatch?.07:.114,chord*1.29,.015,black,auto.satin)
  }
  b.beam(wing(-.33,chord*.38,.023),wing(.33,chord*.38,.023),.027,red,S.brake,.018)
 }
}
export function coachwork(id:number,steering?:Batch){
 if(id===bintangModel)return bintang(id,steering)
 const spec=styling(id)
 const shell=new Batch(),glass=new Batch(),cabin=new Batch()
 panels(shell,spec);glazing(shell,glass,spec)
 seats(cabin,spec,steering)
 fascias(shell,spec)
 return {shell,glass,cabin,spec}
}
