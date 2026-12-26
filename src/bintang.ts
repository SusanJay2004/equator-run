import {Batch,S,V} from './geometry'
import {abs,cos,lerp,max,sin,smooth,TAU} from './math'
import {auto} from './autoglass'
import {alloy,black,body,coal,grid,ice,line3,panel,red,ribbon,sample,sides,smoke,Spec,styling,warm} from './steel'

const pearl=0xffefcb,gold=0xe1ae50,veneer=0x7b3217,wine=0x6b1616,hide=0x92281e,linen=0xebc691
const L=2.268,waist=.856,front=-.767,back=.743
function width(z:number){
 return 1.004+.045*Math.exp(-(((abs(z)-1.314)/.449)**2))-.138*smooth(1.737,L,abs(z))-.039*smooth(.777,.065,abs(z))
}
function crown(z:number){
 return .866+.067*Math.exp(-(((abs(z)-1.29)/.429)**2))-.249*smooth(1.594,2.514,-z)-.129*smooth(1.748,2.552,z)-.016*smooth(.496,0,abs(z))
}
function surface(x:number,z:number){
 const u=abs(x)/width(z)
 return crown(z)+.035*(1-u*u)-.025*u**9+.033*Math.exp(-(((u-.792)/.124)**2))*smooth(.451,1.28,abs(z))
}
function curve(x:number,z:number){return z-Math.sign(z)*x*x*.211*smooth(1.732,L,abs(z))}
const hood=(x:number,z:number,height=0):V=>[x,surface(x,z)+height,curve(x,z)]
function well(c:Spec,z:number){
 const d=abs(abs(z)-c.spacing),r=c.r+.071
 if(d<r)return c.r+Math.sqrt(max(0,r*r-d*d))
 return lerp(c.r,.194,smooth(r,r+.068,d))
}
function star(b:Batch,x:number,y:number,z:number,r:number){
 b.ring([x,y,z],r,.009,gold,auto.badge,28,true)
 for(let i=0;i<8;i++){
  const a=i*TAU/8,p:V=[x+r*.934*cos(a),y+r*.934*sin(a),z]
  for(const s of sides)b.tri([x,y,z+.003],p,[x+r*.323*cos(a+s*.396),y+r*.323*sin(a+s*.396),z],i%2?gold:pearl,auto.badge)
 }
}
function skin(b:Batch,c:Spec){
 const knots=sample(60,f=>L*(2*f-1))
 knots.push(front,back)
 for(const s of sides){
  for(let j=0;j<=30;j++)knots.push(s*c.spacing+(c.r+.071)*cos(Math.PI*j/30))
  for(const j of sides)for(const d of [.072,.083,.115,.142,.188])knots.push(s*c.spacing+j*(c.r+d))
 }
 const zs=knots.sort((a,d)=>a-d).filter((z,i)=>!i||z-knots[i-1]>.0001)
 for(const s of sides){
  const flank=(z:number)=>{
   const w=width(z),y=crown(z),k=well(c,z)
   const p=(x:number,y:number):V=>[x*s,y,curve(x,z)]
   return [p(w-.07,k),p(w-.037,k+.014),p(w-.031,k+.032),
    p(w-.061,lerp(k,y,.354)),p(w-.011,lerp(k,y,.772)),p(w,y-.065),
    p(w-.014,y-.041),hood((w-.038)*s,z),hood((w-.077)*s,z),
    hood((w-.121)*s,z),hood((w-.147)*s,z)]
  }
  const rows=zs.map(flank)
  grid(b,rows,body,S.paint)
  grid(b,rows.map(([p])=>[p,[p[0]-s*.286,p[1],p[2]]]),black,auto.deep)
  for(const k of sides){
   const edge=k<0?rows[0]:rows.at(-1)!
   const cap=edge.map(([x,y])=>[x*.884,y,curve(.884*x,k*L)-.007*k] as V)
   grid(b,[edge,cap],body,S.paint)
   const end=zs.filter(z=>k<0?z<=front:z>=back)
   grid(b,end.map(z=>sample(23,u=>hood(s*(width(z)-.147)*(1-u),z))),body,S.paint)
   for(const [a,d] of [[.031,.112],[.131,.143]]){
    grid(b,end.map(z=>[hood(a*s,z,.006),hood(d*s,z,.006)]),pearl,S.paint)
   }
   const arc=sample(26,u=>{
    const a=Math.PI*u,z=k*c.spacing+(c.r+.07)*cos(a)
    return [s*(width(z)-.035),c.r+(c.r+.07)*sin(a)+.018,curve(width(z)-.035,z)] as V
   })
   line3(b,arc,.015,alloy,S.chrome,5)
  }
  const strip=(z:number,h:number,t=0):V=>[s*(width(z)+t),h,curve(width(z)+t,z)]
  line3(b,sample(45,u=>{const z=lerp(-L+.072,L-.043,u);return strip(z,crown(z)-.053,.007)}),.019,alloy,S.chrome)
  ribbon(b,sample(12,u=>strip(lerp(-.86,.86,u),.284,-.01)),.046,alloy,S.chrome,.027)
  for(const z of [-.574,.552]){
   const path=sample(12,u=>strip(z+Math.sign(z)*(.108*u-.037),.301+.506*u,-.031+.033*u))
   ribbon(b,path,.011,coal,auto.deep)
  }
  b.box(s*.988,.712,.418,.058,.047,.172,smoke,S.chrome)
  b.box(s*1.028,.719,.433,.038,.028,.165,alloy,S.chrome)
  for(let i=0;i<4;i++){
   const z=-.907+i*.063
   b.beam(strip(z,.505,-.034),strip(z+.081,.681,-.011),.014,coal,S.rubber,.017)
   b.beam(strip(z-.012,.505,-.03),strip(z+.069,.681,-.007),.009,alloy,S.chrome,.014)
  }
  roundel(b,s)
  // The two light-catching fins define the haunches above the rear axle.
  line3(b,sample(21,u=>hood(s*(width(.854+u*1.19)-.213),.854+u*1.19,.009)),.014,pearl,S.paint,5)
 }
 for(const k of sides){
  const z=L*k
  grid(b,sample(26,f=>{
   const x=(f*2-1)*(width(z)-.045),top=surface(x,z),q=curve(x,z)
   return [[x*.99,.196,q-k*.053],[x,.237,q],[x,top-.075,q+k*.017],[x,top-.038,q+k*.013],[x,top,q]]
  }),body,S.paint)
 }
 b.box(0,.237,0,1.45,.13,3.921,black,auto.deep)
}
function roundel(b:Batch,s:number){
 // Hand-painted racing roundel on the curved doors.
 const p=(u:number,v:number,h=0):V=>{
  const x=.947+.129*v-.113*v*v+.034*u*u
  return [s*(x+h),.543+v,-s*u]
 }
 const edge=sample(48,u=>p(.192*cos(TAU*u),.192*sin(TAU*u)))
 for(let i=0;i<48;i++)b.tri(p(0,0),edge[i],edge[i+1],pearl,S.paint)
 line3(b,edge,.009,coal,S.paint,6)
 for(const j of sides){
  const x=j*.071
  for(const y of [-.087,0,.087])b.beam(p(x-.039,y,.009),p(x+.039,y,.009),.019,black,S.matte)
  for(const a of sides)for(const k of sides){
   if(j===-1&&a===1&&k===1)continue
   b.beam(p(x+a*.042,0,.009),p(x+a*.042,k*.087,.009),.019,black,S.matte)
  }
 }
}
function ends(b:Batch){
 // An inset grille, vertical bumper guards, separate brightwork, fluted
 // lenses and a ring of rivets are visible in the car-to-car shots.
 panel(b,[0,.471,-L-.019],1.216,.279,.094,.117,alloy,S.chrome)
 panel(b,[0,.471,-L-.073],1.172,.244,.056,.103,black,auto.deep)
 for(let i=-3;i<=3;i++)b.box(0,.475+i*.027,-L-.105,1.129-.008*i*i,.008,.013,smoke,auto.satin)
 star(b,0,.473,-L-.129,.093)
 for(const end of sides){
  const p=sample(32,f=>{
   const x=f*1.932-.966
   return [x,.306+abs(x)*.029,end*(L+.11-.138*x*x-.213*smooth(.823,.993,abs(x)))] as V
  })
  line3(b,p,.087,alloy,S.chrome,10)
  for(const [i,q] of p.entries())if(!i||i===32||abs(q[0])>.769)b.oval(...q,.043,.043,.043,alloy,S.chrome,10,6)
  line3(b,p.map(([x,y,z])=>[x,y,z+.039*end]),.021,black,S.rubber)
  for(const s of sides){
   b.oval(s*.646,.325,end*(L+.064),.052,.145,.056,alloy,S.chrome,12,8)
   b.box(s*.646,.326,end*(L+.118),.069,.178,.025,coal,S.rubber)
  }
 }
 for(const s of sides){
  const x=.726*s,z=-L+.08
  b.oval(x,.629,z+.091,.181,.182,.276,body,S.paint,20,12)
  b.tube([x,.631,z-.083],[x,.631,z-.17],.169,alloy,S.chrome,28,.151)
  b.oval(x,.63,z-.165,.134,.134,.041,0xf9e6b6,auto.reflector,18,10)
  b.ring([x,.631,z-.19],.133,.009,alloy,S.chrome,36,true)
  b.oval(x,.645,z-.19,.081,.071,.025,0xffebbb,auto.projector,18,8)
  for(let i=-4;i<=4;i++)b.box(x+i*.021,.63,z-.21,.004,.206-.005*i*i,.004,ice,auto.reflector)
  b.oval(s*.761,.411,z-.111,.083,.033,.031,warm,auto.indicator,14)
  b.oval(s*.467,.271,L-.173,.098,.118,.321,smoke,S.chrome,12)
  b.tube([s*.467,.251,L-.043],[s*.467,.251,L+.195],.048,alloy,S.chrome,16)
  b.tube([s*.467,.251,L+.194],[s*.467,.251,L+.201],.038,black,auto.deep,16)
  for(let i=0;i<2;i++){
   const dx=s*(.513+i*.218),u=curve(dx,L)
   b.tube([dx,.61,u-.055],[dx,.61,u+.093],.11,alloy,S.chrome,28)
   b.tube([dx,.61,u+.092],[dx,.61,u+.109],.097,0x772222,S.paint,28)
   b.oval(dx,.61,u+.104,.086,.087,.033,i?red:0xe73526,i?S.brake:S.rear,18,10)
   b.ring([dx,.61,u+.133],.046,.007,red,auto.led,24,true)
  }
 }
 panel(b,[0,.538,L+.024],.594,.178,.076,.032,black,auto.deep)
 // Hand-cut numerals on the original studio's black registration plate.
 const strokes=['afgcd','abgfe','afgedc','abcdefg']
 for(const [i,code] of strokes.entries()){
  const x=(i-1.5)*.109,y=.529
  for(const [j,c] of ['a','g','d'].entries())if(code.includes(c))b.box(x,y+(1-j)*.05,L+.069,.067,.011,.009,pearl,S.matte)
  for(const [j,c] of ['f','e','b','c'].entries())if(code.includes(c))b.box(x+(j<2?-.034:.034),y+(j%2?-.027:.027),L+.069,.01,.047,.009,pearl,S.matte)
 }
 star(b,0,.736,L+.044,.054)
}
function interior(b:Batch,helm=b){
 b.box(0,.267,.024,1.722,.04,1.675,black,S.rubber)
 b.box(0,.688,back,1.68,.399,.128,wine,S.cloth)
 b.box(0,.616,front,1.75,.52,.081,black,S.rubber)
 panel(b,[0,.761,front+.173],1.659,.252,.189,.079,veneer,S.matte)
 for(let i=0;i<8;i++){
  const grain=sample(21,u=>[1.594*(u-.5),.663+i*.027+.006*sin(i*17+u*8),front+.271] as V)
  ribbon(b,grain,.002,0x9c542a,S.matte)
 }
 const x=.391,y=1.023,w=-.264
 for(const [j,pos] of [-.523,-.317,.091,.287,.49,.681].entries()){
  const r=j===3||j===4?.091:.056
  b.ring([pos,.769,-.485],r,.012,alloy,S.chrome,24,true)
  b.tube([pos,.769,-.518],[pos,.769,-.482],r-.004,black,S.rubber,24)
  for(let i=0;i<=16;i++){
   const a=i*4.808/16-.833
   b.box(pos+r*.78*cos(a),.769+r*.78*sin(a),-.478,.006,.006,.006,i>12?red:linen,S.lamp)
  }
  b.beam([pos,.769,-.478],[pos+.067*cos(j*1.72)*r*12,.769+.78*sin(1.72*j)*r,-.478],.005,red,S.strip)
 }
 b.tube([x,.716,-.481],[x,y,w],.056,black,S.rubber,12)
 for(const s of sides){
  helm.ring([x,y,w+s*.005],.191,.016,s<0?alloy:veneer,s<0?S.chrome:S.matte,40,true)
  helm.beam([x,y,w],[x+s*.185,y+.026,w],.026,alloy,S.chrome,.012)
 }
 helm.beam([x,y,w],[x,y-.186,w],.03,alloy,S.chrome,.014)
 helm.tube([x,y,w-.034],[x,y,w+.035],.052,coal,S.chrome,12)
 b.box(0,.488,.035,.207,.185,1.392,wine,S.cloth)
 b.cyl(0,.643,-.128,.014,.221,alloy,S.chrome)
 b.oval(0,.749,-.128,.035,.034,.035,pearl,S.matte,13,9)
 for(const s of sides){
  const q=x*s
  panel(b,[q,.777,.281],.574,.567,.239,.09,hide,S.cloth)
  panel(b,[q,.559,.017],.559,.149,.612,.054,wine,S.cloth)
  for(let i=-3;i<=3;i++){
   b.oval(q+i*.065,.815,.151,.036,.223,.044,hide,S.cloth,10,7)
   b.oval(q+i*.065,.624,-.017,.037,.047,.241,hide,S.cloth,10,7)
  }
  for(const k of sides){
   b.oval(q+.231*k,.798,.145,.066,.29,.08,wine,S.cloth,10,8)
   b.beam([q+.226*k,.591,.072],[q+.226*k,1.004,.088],.007,linen,S.matte)
  }
  b.box(s*.842,.623,.01,.088,.433,1.44,hide,S.cloth)
  b.box(s*.792,.7,.024,.112,.041,.318,wine,S.cloth)
  b.box(s*.769,.733,.186,.041,.067,.031,alloy,S.chrome)
  b.box(s*.823,.778,-.315,.061,.033,.145,alloy,S.chrome)
  // Polished hoops behind the two headrests.
  line3(b,sample(26,u=>[q+.238*cos(Math.PI*u),.837+.343*sin(Math.PI*u),.544]),.052,alloy,S.chrome,10)
  b.oval(q,1.053,.292,.15,.111,.121,wine,S.cloth,18,8)
 }
 panel(b,[0,.941,.652],1.415,.144,.348,.066,black,S.rubber)
 for(const s of sides){
  b.box(s*.467,.967,.656,.083,.112,.386,0x914723,S.matte)
  b.box(s*.467,1.028,.671,.091,.018,.076,gold,S.chrome)
 }
}
export const roadsterPane=(_front:boolean,u:number,t:number):V=>[u*(.852-t*.093),.857+t*.486-.022*u*u,front+.257*t+.181*u*u]
function screen(b:Batch,g:Batch,moving:boolean){
 const line=(u:number,t:number)=>roadsterPane(true,u,t)
 grid(g,sample(8,v=>sample(28,a=>line(2*a-1,v))),0x5aa9ab,auto.glass)
 for(const k of [0,1]){
  const edge=sample(32,u=>line(u*2-1,k))
  line3(b,edge,.043,black,S.rubber)
  line3(b,edge.map(([x,y,z])=>[x,y+.013,z]),.033,alloy,S.chrome)
 }
 for(const s of sides){
  line3(b,sample(12,u=>line(s,u)),.057,alloy,S.chrome,10)
  b.beam(line(s,0),[s*1.087,.997,-.517],.036,alloy,S.chrome)
  b.oval(s*1.073,1.028,-.571,.091,.087,.144,alloy,S.chrome,20,10)
  b.tube([s*1.073,1.028,-.53],[s*1.073,1.028,-.486],.079,black,auto.trim,20)
  b.tube([s*1.073,1.028,-.486],[s*1.073,1.028,-.482],.07,alloy,S.chrome,20)
  if(moving)continue
  const v=s*.376
  line3(b,sample(10,u=>line(v-.28+u*.544,.057)),.014,coal,S.rubber)
  b.beam([s*.392,.827,-.813],line(v,.059),.013,alloy,S.chrome)
 }
 panel(b,[0,1.258,-.427],.239,.066,.051,.028,alloy,S.chrome)
 b.box(0,1.289,-.463,.025,.097,.032,coal,S.rubber)
}
export function bintang(id:number,steering?:Batch,moving=false){
 const spec={...styling(id),length:L,base:.194,belt:waist,roof:1.431,classic:true,front,rear:back}
 const shell=new Batch(),glass=new Batch(),cabin=new Batch()
 skin(shell,spec);ends(shell)
 screen(shell,glass,moving)
 interior(cabin,steering)
 return {shell,glass,cabin,spec}
}
