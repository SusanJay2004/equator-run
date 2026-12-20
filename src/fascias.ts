import {abs,cos,lerp,max,min,sin,smooth,TAU} from './math'
import {Batch,S,V,add,between} from './geometry'
import {auto} from './autoglass'
import {alloy,black,body,coal,grid,ice,line3,panel,red,ribbon,sample,shale,sides,smoke,Spec,warm} from './steel'

function crest(b:Batch,p:V,sign:number,size:number){
 const x=size*.62,y=size*.384
 for(const s of sides){
  const top=add(p,[s*x,y*.53,0]),inner=add(p,[s*x*.56,y*.53,0])
  const base=add(p,[0,-y,0])
  b.tri(top,inner,base,alloy,auto.badge)
  b.beam(top,base,.009,ice,S.chrome)
  b.beam(add(top,[0,.018,sign*.001]),add(p,[s*.006,.026,0]),.011,alloy,auto.badge)
 }
}
function diffuser(b:Batch,m:Spec){
 const {base,length,track,mid,gt,sport,classic}=m
 const a=base+.086
 const pipes=mid?3:gt||classic?2:1
 for(const s of sides){
  if(mid&&s>0)continue
  for(let i=0;i<pipes;i++){
   const x=mid?(i-1)*.211:s*(pipes>1?.556+.193*i:.723)
   const y=mid?.315+(i%2)*.021:a+.063,z=length+(mid?.082:.064)-.1*x*x
   const r=mid?.093:pipes>1?.081:.087
   b.tube([x,y,z-.201],[x,y,z],r,smoke,auto.satin,20,r+.003)
   b.tube([x,y,z-.023],[x,y,z+.014],r+.004,alloy,S.chrome,22)
   b.tube([x,y,z+.013],[x,y,z+.016],r-.009,black,auto.deep,22)
  }
 }
 for(let i=-4;i<=4;i++){
  const x=i*.16,z=length-x*x*.16
  if(mid?abs(i)<2:abs(i)>3)continue
  b.quad([x,a-.172,z-.42],[x,a-.154,z+.051],[x,a+.054,z+.045],[x,a+.035,z-.39],coal,auto.carbon)
  b.beam([x,a-.16,z+.05],[x,a+.044,z+.041],.016,shale,auto.carbon)
 }
}
export function fascias(b:Batch,m:Spec){
 const {classic,tall,taxi,van,suv,hatch,gt,sport,mid,track,base,length:L}=m
 for(const end of sides){
  const front=end<0,z=end*L,w=m.side(z),lipY=base-(sport?.017:0)
  const shoulder=m.shoulder(z)
  const at=(x:number,y:number,out=.0):V=>[x,y,m.depth(z,x)+end*out]
  const strip=(l:number,r:number,y:number,h:number,out:number,c:number,s:number,curve=(f:number)=>0)=>
   grid(b,sample(15,f=>{
    const x=lerp(l,r,f),v=y+curve(f)
    return [at(x,v-h*.5,out),at(x,v+h*.5,out)]
   }),c,s)
  const band=(s:number,x0:number,x1:number,y0:number,y1:number,t0:number,t1:number,c:number,id:number,out:number)=>
   grid(b,sample(12,f=>{
    const x=s*lerp(x0,x1,f),low=lerp(y0,y1,f),high=lerp(t0,t1,f)
    return [at(x,low,out),at(x,high,out)]
   }),c,id)
  const hull=sample(44,f=>{
   const x=(2*f-1)*(w-.021),y=m.skin(x,z),edge=smooth(.87,w,abs(x))
   return [at(x,lipY,-.016),at(x,base+.072,.009),at(x,y-.151,.009),
    at(x,y-.038-.022*edge,.002),at(x,y-.007-.014*edge,-.008),at(x,y-.01*edge,-.027)]
  })
  grid(b,hull,body,S.paint)
  for(const s of sides){
   const side=m.row(z,s),corner=hull[s===1?hull.length-1:0]
   grid(b,[[side[0],side[1],side[2],side[3],side[4],side[5]],[...corner]],body,S.paint)
   const cuts=side.slice(5)
   for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],q=cuts[j]
    b.quad(a,q,at(q[0],m.skin(q[0],z)-.031,.004),at(a[0],m.skin(a[0],z)-.031,.004),body,S.paint)
   }
  }
  const valence=sample(41,f=>{
   const x=(f*2-1)*w,h=lipY+(sport?.087:.053)*smooth(.61,.97,abs(x))-.024
   return [at(x,h,-.137),at(x,h-.008,.085),at(x,h+.017,.096),at(x,h+.048,.061),at(x,h+.108,-.034)]
  })
  grid(b,valence,classic?alloy:black,classic?S.chrome:auto.carbon)
  ribbon(b,valence.map(row=>row[2]),.011,classic?black:shale,classic?S.rubber:auto.satin)
  if(front){
   const ledY=shoulder-(tall?.206:mid?.056:classic?.182:.112)
   const shelf=mid?.563:tall?.426:classic?.435:.505
   const lower=lipY+.064,upper=mid?.492:tall?ledY+.089:classic?ledY+.081:ledY-.068
   // Deep outer grille with a continuous inside bevel and three recessed slats.
   const inlet=sample(18,t=>{
    const x=(2*t-1)*shelf,low=lower+.067*smooth(shelf-.12,shelf,abs(x))
    const top=upper-.058*smooth(shelf-.17,shelf,abs(x))
    return [at(x,low,.018),at(x,top,.018)]
   })
   grid(b,inlet,black,auto.perforated)
   for(const a of [0,1])ribbon(b,inlet.map(row=>add(row[a],[0,0,-.012])),.027,classic||suv?alloy:coal,classic||suv?S.chrome:auto.trim)
   for(const row of [inlet[0],inlet.at(-1)!])b.beam(row[0],row[1],.02,shale,auto.satin)
   if(tall||classic){
    for(let i=-5;i<=5;i++){
     const x=shelf*.16*i
     b.beam(at(x,lower+.041,.046),at(x,upper-.026,.033),suv?.047:.018,suv?alloy:smoke,auto.satin)
    }
   }else{
    for(let j=1;j<=3;j++)strip(-shelf+.046,shelf-.046,lerp(lower,upper,j/4),.012,.031,smoke,auto.satin)
   }
   for(const s of sides){
    if(classic||suv){
     const count=suv?1:2
     for(let i=0;i<count;i++){
      const x=s*(suv?.7:.564+i*.245),y=ledY,r=suv?.14:.112
      const center=at(x,y,.022)
      b.tube(add(center,[0,0,.071]),center,r+.022,black,auto.trim,24)
      b.tube(center,add(center,[0,0,-.016]),r+.009,alloy,S.chrome,24)
      b.tube(add(center,[0,0,-.018]),add(center,[0,0,-.024]),r,ice,S.front,28)
      b.tube(add(center,[0,0,-.025]),add(center,[0,0,-.026]),r*.797,smoke,auto.trim,24)
      b.oval(...add(center,[0,0,-.029]),r*.629,r*.629,.012,ice,auto.projector,14,8)
     }
     strip(.561*s,.841*s,ledY-.208,.034,.028,warm,auto.indicator)
     if(suv){
      b.tube(at(s*.766,base+.148),at(s*.766,base+.148,.06),.077,black,S.rubber,13)
      b.tube(at(s*.766,base+.148,.06),at(s*.766,base+.148,.062),.056,ice,auto.projector,13)
     }
    }else{
     const x0=mid?.511:hatch?.492:.539,x1=mid?.955:.911
     const angle=van?-.015:mid?.112:.057
     const cutoff=mid?.066:.108
     band(s,x0,x1,ledY-cutoff,ledY-cutoff+angle-.026,ledY+.026,ledY+.026+angle,black,auto.trim,.026)
     strip(s*x0,s*x1,ledY+.016,.02,.044,ice,S.front,f=>f*angle-.011*sin(f*Math.PI))
     for(let i=0;i<(mid?3:2);i++){
      const x=x0+.107+i*(mid?.106:.139)
      const v=ledY-.048+angle*(x-x0)/(x1-x0)
      const c=at(x*s,v,.043)
      b.tube(add(c,[0,0,.032]),add(c,[0,0,-.014]),mid?.04:.049,alloy,S.chrome,16)
      b.tube(add(c,[0,0,-.016]),add(c,[0,0,-.019]),mid?.03:.038,ice,auto.projector,16)
     }
     strip(x0*s,x1*s,ledY-cutoff-.009,.016,.054,warm,auto.indicator,f=>f*(angle-.016))
     const tip=at(s*x1,ledY+angle+.015,.049),toe=at(s*(x1-.091),mid?lower+.039:ledY-.176,.057)
     if(gt||mid)line3(b,[tip,at(s*(x1+.007),ledY-.019,.049),toe],.026,ice,S.front,9)
     const v=ledY-cutoff-.048
     if(v-lower>.07){
      const outer=x1+.024
      band(s,shelf+.064,outer,lower,lower+.057,v-.064,v+.021,black,auto.perforated,.03)
      for(let j=0;j<2;j++)strip((shelf+.097)*s,(outer-.039)*s,lower+.055+j*.058,.015,.038,smoke,auto.satin,f=>.014*f)
     }
    }
   }
   const emblemY=classic||suv?ledY:shoulder-.055
   crest(b,at(0,emblemY,.045),end,.116)
   if(!sport){
    panel(b,at(0,base+.161,.054),.497,.132,.056,.027,black,auto.satin)
    b.label(0,base+.161,-L-.086,.456,.117,0,taxi?33:classic?34:32,false)
   }
   strip(-.676,.676,shoulder+.004,.007,.008,coal,S.rubber)
  }else{
   const led=shoulder-(tall?.22:classic?.193:.119)
   strip(-.898,.898,led-.028,classic?.255:.181,.017,black,auto.trim,f=>.027*cos(2*f*Math.PI))
   strip(-.827,.827,base+.156,.261,.021,black,auto.perforated,f=>.043*cos(2*f*Math.PI))
   for(const s of sides){
    if(classic||mid){
     for(let i=0;i<2;i++){
      const x=s*(.515+.243*i),y=led-.017+i*.016,r=classic?.085:i?.093:.071
      const c=at(x,y,classic?.03:.043)
      b.tube(add(c,[0,0,-.083]),c,r+.024,black,auto.trim,22)
      b.tube(c,add(c,[0,0,.016]),r,red,S.brake,26)
      b.tube(add(c,[0,0,.018]),add(c,[0,0,.019]),r*.677,0x510f0d,auto.trim,19)
      b.oval(...add(c,[0,0,.024]),r*.349,r*.349,.012,red,auto.led,14,6)
     }
    }else if(tall){
     panel(b,at(s*.782,led-.061,.054),.174,.429,.123,.037,black,auto.trim)
     for(let i=0;i<3;i++)panel(b,at(s*.79,led-.207+i*.139,.124),.129,.075,.028,.016,i===1?warm:red,i===1?auto.indicator:S.brake)
    }else{
     const angle=gt?.021:hatch?.068:.042
     for(let k=0;k<(gt?2:1);k++){
      const w=gt?.032:.049
      strip((gt?.247:.34)*s,.884*s,led-.056*k,w,.04,red,S.brake,f=>angle*f)
      strip(.884*s,(gt?.786:.662)*s,led-.054*k+angle,.032,.043,red,S.brake,f=>-.052*f)
     }
     strip(.46*s,.82*s,led-.097,.014,.042,warm,auto.indicator,f=>angle*f)
     strip(.786*s,.923*s,base+.275,.023,.049,red,auto.reflector,f=>.018*f)
     if(hatch)strip(.066*s,.376*s,led-.008,.014,.031,red,auto.led)
    }
    b.beam(at(s*.38,base+.31,.023),at(s*.735,base+.318,.038),.027,coal,auto.trim)
   }
   crest(b,at(0,led-.01,.045),end,.147)
   const ph=mid?.568:shoulder-.42
   panel(b,at(0,ph,.053),.589,.198,.065,.03,black,auto.deep)
   b.label(0,ph,L+.089,.525,.149,Math.PI,taxi?33:classic?34:32,false)
   for(const s of sides)b.box(s*.145,ph+.096,L+.079,.071,.013,.021,ice,auto.reflector)
   diffuser(b,m)
  }
 }
}
