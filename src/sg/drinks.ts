import type {Studio} from './atelier'
import {F} from './fabric'
import {coolers} from './refreshments'
import {pi,pipe,lathe} from './loft'
import {sin,cos,TAU,RNG} from '../math'
import type {V} from '../geometry'

const alloy=0x6d685b,warm=0xffcb83,glass=0x203942,trim=0xf7d797,light=0xe2f9fd,silk=0xfff1cb
const wood=0x885131,black=0x151c24

// Art deco rail, rolled awning, fluted body, order display and a
// different juice colour, fruit pyramid and sign on each pushcart.
export function drinks(q:Studio){
 const {b,w,sign}=q
 const rng=new RNG(7015)
 for(const c of coolers)q.place(c.x,c.y,c.z,c.yaw,()=>{
  const j=c.j,paint=c.accent
  const fruit=[0xc4eb43,0xe3a161,0xff4846,0xffb237,0x81b957][j]
  const ink=[0xd6ff81,0xffd56c,0xff9c92,0xffb9e4,0x7bffeb][j]
  const side=(i:number)=>i*1.638
  b.box(0,.186,0,3.421,.231,2.013,black,F.rubber)
  for(const s of [-1,1]){
   b.box(s*1.603,.607,.068,.156,.974,2.114,paint,F.paint)
   b.box(s*1.681,.631,.068,.016,.552,1.451,black,F.grate)
   for(const k of [-1,1]){
    const x=side(s),z=.926*k
    b.cyl(x,1.745,z,.051,2.659,alloy,F.silver,8)
    b.cyl(x,1.687,z,.061,1.196,trim,F.brass,8)
    b.tube([x-.104,.198,z*.852],[x+.104,.198,z*.852],.162,black,F.rubber,10)
    b.tube([x-.11,.198,z*.852],[x+.11,.198,z*.852],.098,alloy,F.silver,10)
   }
  }
  b.box(0,.587,-.759,3.242,.85,.547,wood,F.flute)
  for(let i=-17;i<=17;i++)b.box(i*.092,.587,-1.058,.067,.842,.086,paint,F.paint)
  b.box(0,1.049,-.749,3.743,.134,.944,silk,F.stone)
  b.box(0,1.086,-1.223,3.634,.019,.026,ink,F.led)
  b.box(0,.234,-1.111,3.362,.052,.071,trim,F.brass)
  b.box(0,1.253,.928,3.362,2.307,.083,glass,F.darkGlass)
  b.box(0,1.237,1.006,3.382,2.295,.068,paint,F.paint)
  w.name(sign,c.english,0,1.712,1.053,2.482,.33,pi,silk)
  for(let i=0;i<2;i++){
   const h=1.458+i*.482
   b.box(0,h,.704,3.255,.046,.328,wood,F.wood)
   b.box(0,h+.022,.519,3.237,.029,.02,warm,F.strip)
   for(let k=0;k<11;k++){
    const x=(k-5)*.264,a=rng.pick([fruit,paint,trim,0x376a68,0xbb4e2b])
    const y=h+.028,t=rng.range(.136,.26)
    b.cyl(x,y+t*.5,.704,.083,t,a,F.glass,7)
    b.cyl(x,y+t+.04,.704,.048,.078,a,F.paint,7,.031)
    b.cyl(x,y+.071,.704,.086,.063,silk,F.paint,7)
   }
  }
  for(let i=0;i<3;i++){
   const x=1.287-.433*i,z=-.764,h=1.229
   b.cyl(x,h,z,.191,.226,alloy,F.silver,11)
   b.cyl(x,h+.353,z,.173,.478,i===1?0xec934e:fruit,F.paint,13,.162)
   b.cyl(x,h+.615,z,.177,.045,black,F.rubber,11)
   b.cyl(x,h+.111,z,.177,.036,light,F.led,11)
   b.box(x,h+.024,z-.19,.105,.059,.038,glass,F.silver)
  }
  const tray=-.978
  b.box(tray,1.142,-.735,1.01,.062,.599,wood,F.wood)
  if(j===0){
   for(let k=0;k<2;k++){
    for(let i=0;i<5-k;i++)for(let l=0;l<3-k;l++){
     const x=tray+(i-2+.5*k)*.178,z=-.722+(l-1+.5*k)*.171
     const y=1.246+k*.124
     if(!l&&!k&&i%2===1){
      const a:V=[x,y,z+.03],p:V=[x,y,z-.016]
      b.tube(a,p,.084,0x6bad41,F.paint,14)
      b.tube(p,[x,y,z-.026],.079,0xfff48a,F.paint,14)
      for(let n=0;n<8;n++){
       const u=n*pi/4+.057,v=u+.655
       b.tri([x,y,z-.027],[x+.07*cos(v),y+.07*sin(v),z-.027],[x+.07*cos(u),y+.07*sin(u),z-.027],fruit,F.paint)
      }
     }else b.oval(x,y,z,.09,.088,.09,k?fruit:0x80ad3b,F.paint,9,5)
    }
   }
  }else if(j===1){
   for(let i=-1;i<=1;i++){
    const x=tray+i*.334,h=i===0?.311:.219
    const base:V=[x,1.173,-.776]
    lathe(b,base,[[0,.12],[.04,.12],[h*.91,.134],[h,.138],[h,.115],[.04,.107]],16,i?0xbb6837:0x847b6c,F.silver)
    pipe(b,t=>[x+.118+.066*sin(pi*t),1.216+(h-.079)*t,-.776],9,.015,alloy,F.brass,6)
    b.cyl(x,1.144+h,-.776,.117,.032,0xc07a46,F.paint,15)
    for(let l=0;l<14;l++){
     const r=rng.range(.019,.088),a=rng.next()*TAU
     b.oval(x+cos(a)*r,1.163+h,-.776+sin(a)*r,.023,.014,.023,0xffd996,F.paint,6,3)
    }
   }
  }else if(j===2){
   for(const s of [-1,1]){
    const x=tray+.221*s,z=-.831+.069*s
    lathe(b,[x,1.176,z],[[0,.071],[.026,.08],[.067,.121],[.139,.177],[.155,.175],[.157,.164]],13,s>0?0x7cbec3:0xf89e83,F.ceramic)
    for(let n=0;n<6;n++){
     const r=.175-.023*n
     b.oval(x,1.321+n*.038,z,r,.056,r,n%3===0?0x991731:n%3===1?0xffc669:0xd43f42,F.paint,12,6)
    }
    b.tube([x,1.328,z],[x+.191*s,1.616,z+.05],.013,light,F.paint,6)
    for(let n=0;n<7;n++)b.oval(x+.068*cos(n),1.461+sin(n)*.021,z-.087,.022,.018,.019,0x732232,F.paint,7,4)
   }
  }else if(j===3){
   for(const s of [-1,1]){
    const x=tray+.253*s
    lathe(b,[x,1.174,-.731],[[0,.134],[.191,.15],[.21,.166],[.228,.151]],12,wood,F.wood)
    for(let n=0;n<7;n++){
     const x0=x+.088*cos(n),z=-.731+.088*sin(n),h=rng.range(.394,.683)
     const stalk=(u:number):V=>[x0+cos(n)*.075*u,1.217+u*h,z+.049*u*sin(n)]
     for(let k=0;k<3;k++){
      b.tube(stalk(k/3),stalk((k+1)/3),.031,n%3===1?0xc5ae64:0x7d9528,F.paint,6)
      b.tube(stalk((k+.853)/3),stalk((k+.989)/3),.034,0x585c28,F.wood,6)
     }
     b.tube(stalk(.993),stalk(1.02),.03,0xf3dda7,F.paint,6)
    }
   }
  }else{
   for(let n=-1;n<=1;n++){
    const x=tray+.337*n,z=-.768+.066*(n===0?1:-1)
    lathe(b,[x,1.174,z],[[0,.092],[.051,.134],[.162,.153],[.244,.127],[.27,.12,0xffffed],[.291,.08,0xffedc2],[.291,.019]],9,fruit,F.paint)
    b.tube([x,1.45,z],[x+.045,1.629,z+.035],.011,paint,F.paint,7)
    b.tube([x+.045,1.629,z+.035],[x+.095,1.647,z+.055],.011,silk,F.paint,7)
   }
  }
  b.box(-.168,1.269,-1.003,.29,.243,.052,black,F.rubber)
  b.box(-.168,1.275,-1.036,.251,.202,.013,glass,F.glass)
  w.name(sign,'S$ '+c.price,-.168,1.271,-1.05,.2,.104,0,ink)
  for(let i=0;i<5;i++){
   b.cyl(.168,1.199+i*.033,-.839,.054,.166,silk,F.paint,9,.079)
   b.cyl(.168,1.278+i*.033,-.839,.082,.011,paint,F.paint,9)
  }
  // Slender crescent canopy with an illuminated rim and folded ribs.
  b.box(0,2.872,0,3.457,.2,2.256,paint,F.paint)
  b.box(0,2.769,-.617,3.011,.029,.106,warm,F.strip)
  b.box(0,2.799,-1.172,3.845,.639,.187,glass,F.fascia)
  b.box(0,2.48,-1.252,3.826,.04,.047,trim,F.brass)
  w.name(sign,c.title,.38,2.89,-1.276,1.789,.356,0,ink)
  w.name(sign,c.english,.38,2.617,-1.276,1.825,.158,0,silk)
  const ring=(r:number,t:number):V=>[-1.269+r*cos(t),2.812+r*sin(t),-1.296]
  pipe(b,v=>ring(.212,v*TAU),21,.018,ink,F.led,6)
  for(let k=0;k<6;k++)b.tube(ring(.018,0),ring(.181,k*TAU/6+.1*j),.013,ink,F.led,5)
  for(let i=0;i<17;i++){
   const x=(i-8)*.235,y=3.233-.107*(x/1.88)**2
   b.box(x,y,.006,.233,.084,2.727,i%2===1?paint:silk,F.silk)
   b.box(x,y-.069,-1.341,.231,.144,.067,i%2===1?paint:silk,F.silk)
  }
  b.beam([-2,3.017,-1.383],[2,3.017,-1.383],.017,ink,F.strip)
  for(const s of [-1,1]){
   b.tube([s*1.724,2.615,0],[s*1.954,3.077,-.95],.027,alloy,F.silver,6)
   b.box(s*1.679,1.972,-.126,.045,.521,.733,glass,F.fascia)
   w.name(sign,c.item,s*1.714,1.979,-.126,.681,.149,s*pi*.5,silk)
  }
  q.light(0,2.348,-1.392,4.16,ink,1.392)
  q.guest(-.161,.243,.094,.006,j+663,undefined,'clerk')
 })
}
