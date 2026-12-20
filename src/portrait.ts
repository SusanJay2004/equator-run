import {Batch,V,sub,cross,unit} from './geometry'
import {abs,cos,sin,TAU,lerp,clamp,min,smooth} from './math'
import {Variant,material as M,gold,lining,belt,white,shell,hair,skin,piping,lip,black,pearl,sides,tailor,rope} from './seams'

function femmeArch(s:number,q:Variant):V[]{
 const y=q.femme?.13:.126
 return [[s*.014,y,-.1],[s*.027,y+.0021,-.099],[s*.039,y+.004,-.096],[s*.049,y+.0048,-.091],[s*.059,y+.003,-.084],[s*.068,y-.002,-.073]]
}
function eyes(b:Batch,q:Variant){
 const n=q.player?12:6
 for(const s of sides){
  const inX=.016*s,outX=.061*s,y=.108
  // Almond-shaped whites wrap around the face. The corner at the temple
  // is set back and slightly higher than the inner corner.
  const lower:V[]=[
   [inX,y-.001,-.1],[.028*s,y-.004,-.101],[.043*s,y-.0062,-.0964],[.055*s,y-.003,-.0872],[outX,y+.0035,-.0812]
  ]
  const upper:V[]=[lower[0],[.027*s,y+.008,-.1018],[.041*s,y+.01,-.0981],[.054*s,y+.0085,-.089],lower[4]]
  for(let j=0;j<4;j++)b.quad(upper[j],upper[j+1],lower[j+1],lower[j],0xfbe2cf,M.eye,undefined,[s*.36,0,-.94])
  const x=(q.design>=24?.039:.036)*s
  b.oval(x,y+.0007,-.0997,.0089,.00915,.00284,0x623b32,M.iris,n,5)
  b.oval(x,y+.0017,-.10203,.00578,.00651,.00195,0x1e141c,M.iris,n,4)
  b.oval(x-.00286,y+.0041,-.10358,.00192,.00181,.0011,white,M.glow,6,3)
  const arch=femmeArch(s,q)
  rope(b,arch,q.femme?.00213:.0036,hair,M.brow,7,.066)
  if(q.player){
   rope(b,upper,.00147,0x2a1719,M.eye)
   b.beam(lower[1],lower[2],.00093,0x994e40,M.eye)
   if(q.femme)b.tube(upper[3],[s*.067,.117,-.079],.002,0x20151a,M.eye,6,.00061)
   b.tube([s*.021,.121,-.102],[s*.043,.124,-.094],.001,0x9c4c40,M.cheek,6,.0006)
   b.tube([s*.043,.124,-.094],[s*.062,.12,-.081],.0008,0xb4654c,M.cheek,6,.0003)
   if(q.femme)for(let j=0;j<7;j++)b.tube([s*(.059+.002*j),y+.004+.0011*j,-.083+.00165*j],[s*(.064+.002*j),y+.008+.0016*j,-.084+.0019*j],.00121,0x27151b,M.eye,5,.00024)
  }
 }
}
export function face(b:Batch,q:Variant){
 const {femme,level,player}=q,n=level===0?6:level===1?10:player?24:16
 const jaw=femme?.046:.058
 if(level<2){
  b.oval(0,.098,-.007,.092,.13,.098,skin,M.face,n,level?6:4)
  if(level)for(const s of sides){
   b.oval(.037*s,.104,-.098,.009,.006,.004,black,M.iris,5,3)
   b.beam([s*.017,.121,-.106],[s*.053,.127,-.094],.005,hair,M.brow)
  }
  if(level)b.box(0,.052,-.099,.036,.004,.011,lip,M.cheek)
  return
 }
 tailor(b,[
  [-.004,.019,.04,-.046],[.003,jaw*.729,.059,-.03],[.019,jaw*1.063,.077,-.015],
  [.048,femme?.069:.078,.087,-.007],[.068,.078,.093,-.004],
  [.088,.085,.097,-.002],[.111,.087,.098,.0005],[.127,.088,.098,0],
  [.147,.089,.102,.005],[.178,.086,.096,.008],[.201,.068,.08,.009],
  [.223,.038,.041,.011],[.228,.002,.002,.011]
 ],skin,M.face,n,true)
 eyes(b,q)
 // Bridge, alar wings and the slight shadow below the tip.
 tailor(b,[[.062,.004,.01,-.098],[.068,.007,.011,-.101],[.075,.0087,.0124,-.102],[.082,.008,.013,-.099],[.115,.006,.009,-.093],[.129,.013,.006,-.092]],skin,M.face,player?12:6)
 for(const s of sides){
  b.oval(.01*s,.07,-.102,.0046,.0038,.0041,skin,M.face,7,4)
  if(player)b.oval(s*.007,.0668,-.1091,.0032,.00116,.0028,0x753725,M.cheek,6,4)
  b.oval(.084*s,.084,-.001,.012,.025,.014,skin,M.face,8,5)
  if(player){
   b.oval(.0935*s,.085,-.002,.003,.014,.008,0xbf6952,M.cheek,8,4)
   if(femme)for(let i=0;i<5;i++)b.oval((.045+.004*i)*s,.087+.0034*sin(i*4),-.084+.0024*i,.00089,.00089,.00085,0x984f37,M.cheek,5,3)
  }
  // The two lip crescents meet only at the corners.
  b.tri([0,.046,-.0992],[.008*s,.049,-.098],[s*.023,.046,-.092],lip,M.cheek)
  b.quad([0,.046,-.0992],[.023*s,.0425,-.092],[s*.016,.041,-.095],[0,.041,-.0998],lip,M.cheek)
  b.quad([0,.041,-.0996],[s*.023,.046,-.092],[s*.012,.037,-.096],[0,.0346,-.098],lip,M.cheek)
  b.tube([0,.0414,-.101],[s*.023,.0459,-.093],.00121,0x542829,M.brow,6,.00064)
  if(femme){
   b.cyl(s*.092,.06,-.009,.0038,.008,gold,M.metal,6)
   b.ring([s*.093,.045,-.01],.014,.0028,gold,M.metal,player?16:8,true)
  }
 }
 if(q.design===14||q.design===8||q.fight&&q.design===3){
  tailor(b,[[-.018,.015,.023,-.059],[-.007,.042,.047,-.046],[.013,.061,.079,-.017],[.038,.07,.09,-.003]],hair,M.hair,12)
  for(const s of sides)b.tube([s*.009,.056,-.095],[s*.034,.047,-.085],.006,hair,M.hair,7,.004)
 }
}
function frames(b:Batch,q:Variant){
 const {level,design}=q
 if(level<1||q.player||!(design===0||design===4||design===5||design===9||design===14))return
 const tint=design===4||design===9?nvy:gold,width=design===5?.031:.027
 for(const s of sides){
  const x=.039*s
  b.ring([x,.105,-.109],width,.0036,tint,M.metal,12,true,0,TAU,.729)
  b.beam([x+.027*s,.108,-.108],[.091*s,.099,.003],.004,tint,M.metal)
  if(design===4||design===9)b.oval(x,.105,-.108,width,.019,.004,0x212536,M.glass,9,3)
 }
 b.beam([-.011,.11,-.109],[.011,.11,-.109],.004,tint,M.metal)
}
const nvy=0x222035
function cutHair(b:Batch,q:Variant){
 const long=q.style!==4&&q.style!==5&&q.style!==6&&(q.femme&&q.style!==3||q.style===8)
 const n=q.player?72:24,m=q.player?17:8,hat=q.style===4||q.style===5||q.style===6
 function strand(a:number,t:number):V{
  const side=smooth(.676,1.118,abs(a)),back=smooth(.512,3.11,abs(a))
  const f=a-.249*sin(Math.PI*t)+.024*sin(a*4.02+t*3.48)
  const ripple=sin(19*a+.394)*.00127+sin(41*a)*.00066
  const corner=(.473+.062*side),u=clamp(t/corner),v=clamp((t-corner)/(1-corner))
  const curve=sin(Math.PI*.5*u)
  const loose=.011*sin(8*a+.71)+.0051*sin(19*a-.69)
  const fall=long?(q.style===7?-.119:-.009)+.015*cos(3*a)+.018*sin(7*a):.058-.039*back
  const fringe=.159+.015*cos(a*3.307+.78)+.0047*sin(a*12.)
  const hem=lerp(fringe,fall+loose,side)
  const end=lerp(hem-.013,hem+.012,sin(a*17)*.5+.5)
  const dip=sin(Math.PI*.5*u)
  const brim=.189-.039*side
  const y=.261-(.261-brim)*(1.-cos(u*Math.PI*.5))+.005*cos(2*f+.8)*dip*(1-v)+(end-brim)*v
  const taper=.023*smooth(.722,1,v)
  const r=curve*(.982+(.07*sin(v*2.964)-taper)*side+ripple*8+.022*cos(a*5)*u)*(hat?1-.19*smooth(.105,.169,y):1)
  const z=.008+.111*back*v*(long?.37:.16)
  return [sin(f)*r*(.106+.007*side+.01*back),y,z-cos(f)*r*(.126-.009*back)]
 }
 const profile=Array.from({length:n},(_,i)=>Array.from({length:m+1},(_,j)=>strand(i*TAU/n-Math.PI,j/m)))
 const norm=(i:number,j:number)=>{
  if(j<1)return [0,1,0] as V
  const dl=sub(profile[(i+1)%n][j],profile[(i+n-1)%n][j])
  const dv=sub(profile[i][min(j+1,m)],profile[i][j-1])
  return unit(cross(dl,dv))
 }
 for(let i=0;i<n;i++){
  const next=(i+1)%n
  for(let j=1;j<=m;j++){
   const a=profile[i],c=profile[next],u=i/n
   b.quad(a[j-1],c[j-1],c[j],a[j],hair,M.hair,[u,(j-1)/m,(i+1)/n,j/m],[norm(i,j-1),norm(next,j-1),norm(next,j),norm(i,j)])
   if(j===m){
    const underside=(v:V):V=>[v[0]*.682,v[1]+.009,v[2]*.69]
    b.quad(a[j],c[j],underside(c[j]),underside(a[j]),hair,M.hair)
   }
  }
 }
 const count=q.player?21:7
 for(let i=0;i<count;i++){
  const a=-1.394+2.788*i/(count-1)
  const points:V[]=[]
  for(let j=0;j<=5;j++){
   const t=.273+j*.144
   const v=strand(a+.048*sin(t*3.137-i),t)
   points.push([v[0]*1.027,v[1]+.003-.021*t**8,v[2]*1.026])
  }
  if(q.player)rope(b,points,.00196,hair,M.welt,5,.047)
 }
 for(const s of sides){
  const p:V[]=[[.081*s,.194,-.059],[.086*s,.153,-.057],[.088*s,.092,-.061],[.081*s,.06,-.065],[.077*s,.018,-.06]]
  rope(b,p,.008,hair,M.hair,6,.09)
  if(q.player){
   b.oval(.091*s,.043,-.045,.006,.006,.006,gold,M.metal,8,4)
   b.ring([.092*s,.028,-.046],.014,.0026,gold,M.metal,14,true)
  }
 }
}
function crown(b:Batch,q:Variant){
 const {level,style,player,femme}=q
 const n=level===0?6:player?22:10,m=level===0?3:player?10:6
 if(player&&femme){
  cutHair(b,q)
  if(style===3||style===2){
   b.oval(0,.218,.101,.067,.059,.061,hair,M.hair,14,8)
   b.oval(0,.211,.136,.049,.052,.029,piping,M.textile,14,8)
   if(style===3&&q.design!==24)for(let i=0;i<12;i++){
    const a=i*TAU/12,x=.024*sin(a)
    rope(b,[[0,.224,.141],[x,.201,.184],[x,.151,.211+.017*cos(a)],[x*1.245,.032,.225+.028*cos(a)],[x+.026,-.087+.033*sin(i),.262+.015*cos(a)]],.023,hair,M.hair,6,.163)
   }
  }
  return
 }
 const band=style===4||style===6
 const long=femme&&[1,2,7,8].includes(style)
 const cropped=!femme&&style!==2||style===5
 const scarf=style===9
 const c=scarf?lining:hair
 if(scarf){
  b.oval(0,.127,.029,.123,.142,.119,c,M.textile,n,m)
  b.oval(0,-.004,.057,.162,.143,.094,c,M.textile,n,m)
  for(const s of sides)b.tube([s*.071,.192,-.026],[s*.095,-.085,-.001],.036,c,M.textile,n,.063)
  b.beam([-.101,-.042,-.047],[.074,-.094,-.09],.067,c,M.textile,.061)
  if(level)b.beam([.098,-.035,-.05],[-.057,-.114,-.096],.048,shell,M.textile)
  return
 }
 b.oval(0,.163,.019,.105,.097,.112,hair,M.hair,n,m)
 b.oval(0,.113,.056,.093,.105,.066,c,M.hair,n,m)
 if(long){
  const fall=style===7?-.119:style===8?.008:-.021
  b.oval(0,.094,.092,.109,.106-fall*.36,.053,c,M.hair,n,m)
  for(const s of sides)b.oval(s*.079,.091,.013,.038,.12,.103,c,M.hair,n,m)
  const count=player?19:level?7:3
  for(let k=0;k<count;k++){
   const a=2.87*(k/(count-1)-.5)
   const x=.097*sin(a),z=.116*cos(a)+.014,dy=fall+.016*sin(k*3.62)
   b.tube([x,.162,z],[x*1.119,.041,z+.008],.03,c,M.hair,6,.026)
   b.tube([x*1.119,.041,z+.008],[x*1.069,dy,z+.021],.027,c,M.hair,6,.004)
   if(player&&k%2===0)b.tube([x*1.19,.137,z*1.19],[x*1.355,dy+.004,z*1.343],.005,c,M.welt,5,.0006)
  }
 }
 if(style===3||style===2){
  b.oval(0,.229,.103,.056,.052,.056,hair,M.hair,n,m)
  b.oval(0,.228,.144,.049,.049,.024,piping,M.textile,n,m)
  if(style===3){
   const count=player?12:level?5:2
   for(let i=0;i<count;i++){
    const a=i*TAU/count,x=.028*sin(a)
    rope(b,[[0,.23,.144],[x,.199,.203],[x*1.25,.052,.222+.029*cos(a)],[x+.021,-.058+.038*sin(i),.241+.019*cos(a)]],.024,hair,M.hair,6,.18)
   }
  }
 }
 if(style===10)for(let i=0;i<10;i++){
  const a=i*TAU/10
  b.oval(.072*sin(a),.188+.029*sin(i*4),.077*cos(a)+.016,.045,.056,.047,hair,M.hair,6,4)
 }
 if(!band&&level){
  const count=player?16:6
  for(let i=0;i<count;i++){
   const f=2*(i/(count-1)-.5),x=f*.083
   const cut=style===3||style===7?-.032*abs(f):cropped?.021:.021*abs(f)+.013*sin(4*f)
   const bottom=.155+cut
   const end:V=[x-.013,bottom,-.106+f*f*.039]
   const mid:V=[x+.006,.194,-.087+f*f*.039]
   const top:V=[x*.754,.238-.013*f*f,-.03]
   b.tube(top,mid,.021,hair,M.hair,7,.0174)
   b.tube(mid,end,.018,hair,M.hair,7,.002)
   if(player&&i%2===0){
    b.tube([top[0],top[1]+.017,top[2]-.011],[x+.011,.199,mid[2]-.017],.002,hair,M.welt,5,.0034)
    b.tube([x+.011,.199,mid[2]-.017],[x-.013,bottom,end[2]-.003],.0034,hair,M.welt,5,.0003)
   }
  }
 }
 for(const s of sides){
  b.tube([s*.082,.169,-.022],[s*.085,.095,-.039],.017,hair,M.hair,6,.005)
  if(femme&&!band&&level)b.tube([s*.086,.192,-.044],[s*.071,.022,-.064],.016,hair,M.hair,8,.002)
 }
}
function cap(b:Batch,q:Variant){
 const {level,style}=q,n=level===0?6:16
 if(style===6){
  b.cyl(0,.194,0,.119,.139,0xdbaf7d,M.thread,n,.096)
  b.cyl(0,.184,0,.185,.018,0xe6bf86,M.thread,n,.196)
  b.cyl(0,.203,0,.117,.029,belt,M.textile,n,.114)
 }else if(style===4||style===5){
  b.oval(0,.194,.012,.12,.094,.129,shell,M.textile,n,level?6:3)
  b.oval(0,.164,-.089,.11,.014,.109,shell,M.rubber,n,level?4:3)
  if(level)b.cyl(0,.283,.011,.011,.014,piping,M.thread,8)
  b.box(0,.211,-.116,.041,.018,.007,pearl,M.thread)
 }else if(style===8){
  for(const s of sides){
   b.beam([s*.109,.111,-.002],[s*.076,.233,-.012],.024,belt,M.rubber,.035)
   b.tube([s*.088,.083,-.014],[s*.138,.083,-.014],.056,belt,M.rubber,n)
   b.tube([s*.139,.083,-.014],[s*.147,.083,-.014],.043,piping,M.metal,n)
   b.tube([s*.148,.083,-.014],[s*.151,.083,-.014],.032,shell,M.metal,n)
  }
  b.ring([0,.162,-.012],.099,.027,belt,M.rubber,n,true,.58,Math.PI-.58,1.119)
 }
 if(q.fight)b.cyl(0,.172,0,.113,.034,piping,M.textile,18,.11)
}
export function portrait(q:Variant){
 const b=new Batch()
 face(b,q);crown(b,q);cap(b,q);frames(b,q)
 return b
}
