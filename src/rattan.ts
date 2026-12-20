import {Batch,between,cross,Ink,S,sub,unit,V} from './geometry'
import {clamp,cos,lerp,max,min,sin,TAU} from './math'

// Coordinates are metres from the centre of the three contact patches.
// The passenger tub sits on the left, next to the kerb in left-hand traffic.
export const driverX=.431,chairX=-.377,sideX=-.859
export const fore=-.637,aft=.641,outboard=.218,axleY=.238
export const limePaint=[0x10806b,0xc44e35,0x26558e,0xe1bd73,0x852c36,0x397985,0x182e36,0xe89787,0xbbe0cb,0xe7a32f,0x2c4883,0x6195b9]
const ivory=0xffefca,chrome=0xdbeaf2,brass=0xe0a657,hide=0x7c3d23,piping=0xd99658
const tyre=0x191b22,dark=0x233134,white=0xfff6e0,verm=0xcf250e
const hands=[-1,1]
type Section=[z:number,y:number,r:number,h:number]
function skin(b:Batch,a:Section[],shade:Ink,n:number,material:number=S.paint,start=0,end=TAU,curve=false){
 const point=([z,y,w,h]:Section,t:number):V=>[w*cos(t),y+h*sin(t),z]
 const normal=(k:number,t:number)=>unit(cross(sub(point(a[k],t+.14),point(a[k],t-.14)),sub(point(a[min(a.length-1,k+1)],t),point(a[max(0,k-1)],t))))
 const fill=(k:number,u:number,v:number,c:Ink)=>{
  b.quad(point(a[k],u),point(a[k],v),point(a[k+1],v),point(a[k+1],u),c,material,undefined,[normal(k,u),normal(k,v),normal(k+1,v),normal(k+1,u)])
 }
 for(let i=0;i<a.length-1;i++)for(let j=0;j<n;j++){
  const u=lerp(start,end,j/n),v=lerp(start,end,(j+1)/n)
  // Make the two-tone coach line follow the rolled shoulder.
  fill(i,u,v,curve&&sin((u+v)*.5)>.144&&sin((u+v)*.5)<.434?ivory:shade)
 }
}
function pipe(b:Batch,a:V,v:V,d=.012,c:Ink=chrome){b.tube(a,v,d,c,S.chrome,8)}
function cap(b:Batch,x:number,y:number,z:number,r:number,c:Ink=white,s:number=S.front){
 const sign=s===S.brake||s===S.rear?1:-1
 b.tube([x,y,z],[x,y,z+.026*sign],r*1.16,chrome,S.chrome,20)
 b.tube([x,y,z+.026*sign],[x,y,z+.033*sign],r,0x392a1a,S.rubber,18)
 b.oval(x,y,z+.035*sign,r*.948,r*.948,r*.347,c,s,26,12)
 if(s===S.front&&r>.09){
  const at=(u:number,v:number):V=>[x+r*u,y+r*v,z-.036-r*.347*Math.sqrt(max(0,1-(u*u+v*v)/.8987))]
  for(let j=-10;j<=10;j++){
   const u=j*.088,l=Math.sqrt(.842-u*u)
   for(let k=0;k<10;k++){
    const a=at(u,l*(k/5-1)),d=at(u,l*(k/5-.8))
    b.beam(a,d,.00103,j%3?0xfdf6e3:0xf1cc78,S.matte)
   }
  }
  b.ring([x,y,z-.047],.105,.003,brass,S.chrome,28,true)
 }
}
export function wireWheel(b:Batch,fine:boolean){
 const n=fine?40:18
 const through=(x:number,r:number,c:Ink,s:number)=>b.tube([-x,0,0],[x,0,0],r,c,s,n)
 through(.041,axleY-.004,tyre,S.rubber)
 through(.054,.219,tyre,S.rubber)
 through(.056,.204,white,S.rubber)
 through(.057,.169,tyre,S.rubber)
 through(.06,.154,chrome,S.chrome)
 through(.061,.143,0xd2d4b8,S.paint)
 through(.062,.127,dark,S.chrome)
 through(.071,.059,ivory,S.paint)
 through(.079,.045,chrome,S.chrome)
 through(.085,.019,brass,S.chrome)
 for(const s of hands){
  const at=(x:number,r:number,u:number):V=>[x*s,r*sin(u),r*cos(u)]
  for(let j=0;j<(fine?21:9);j++){
   const a=j*TAU/(fine?21:9)
   pipe(b,at(.068,.055,a),at(.063,.135,a+.324),.005)
   if(fine)pipe(b,at(.066,.051,a),at(.065,.136,a-.361),.0034,0x989e9e)
  }
  if(fine)for(let j=0;j<33;j++){
   const a=j*TAU/33
   b.beam(at(.001,.236,a+.061),at(.039,.236,a-.053),.004,0x333037,S.rubber,.006)
  }
 }
}
function fender(b:Batch,x:number,y:number,z:number,c:Ink,front:boolean,detail:boolean){
 const N=detail?24:12
 const path=(s:number,theta:number,t=0):V=>[x+s*(.104-.012*t),y+(.314-.029*t)*cos(theta),z+(.324-.042*t)*sin(theta)]
 for(let j=0;j<N;j++){
  const u=lerp(-1.37,front?1.99:1.728,j/N),v=lerp(-1.37,front?1.99:1.728,(j+1)/N)
  for(const s of hands){
   const a=path(s,u),m=path(s,v)
   b.quad(a,m,path(s,v,2.71),path(s,u,2.71),c,S.paint)
   b.quad(a,path(0,u,-.492),path(0,v,-.492),m,c,S.paint)
   b.beam(path(0,u,-.461),path(0,v,-.461),.039,ivory,S.paint,.024)
   b.beam(path(s,u,2.13),path(s,v,2.13),.012,chrome,S.chrome)
  }
 }
}
function flower(b:Batch,x:number,y:number,z:number,s:number){
 b.place(x,y,z,s*Math.PI/2,()=>{
  b.tube([0,0,0],[0,0,-.012],.082,brass,S.chrome,21)
  b.tube([0,0,-.013],[0,0,-.016],.069,0x103d43,S.paint,21)
  for(let i=0;i<7;i++){
   const t=i/7*TAU
   b.oval(.042*cos(t),.042*sin(t),-.017,.018,.018,.007,i%2?ivory:0xfbac7e,S.paint,7,4)
  }
  b.oval(0,0,-.021,.021,.021,.008,brass,S.chrome,8,5)
 })
}
export function scooterShell(b:Batch,c:Ink,detail=true){
 const N=detail?22:10
 b.place(driverX,0,0,0,()=>{
  // Pressed-steel footwell, ribbed rubber runners, chain case and cooling slots.
  b.box(0,.204,.027,.426,.071,.863,c,S.paint)
  b.box(0,.227,-.055,.414,.061,.659,ivory,S.paint)
  if(detail)for(const s of hands)for(let i=0;i<4;i++)b.box(s*(.067+.036*i),.263,-.079,.019,.013,.587,dark,S.rubber)
  for(const s of hands){
   pipe(b,[s*.213,.224,-.399],[s*.213,.224,.337],.014)
   pipe(b,[s*.087,.254,.698],[s*.053,.448,.258],.065,dark)
   pipe(b,[s*.093,.241,.643],[s*.151,.588,.49],.025)
  }
  b.oval(0,.47,.458,.204,.276,.415,c,S.paint,N,10)
  for(const s of hands){
   b.place(.165*s,0,0,0,()=>{
    skin(b,[[.194,.382,.008,.039],[.243,.42,.097,.126],[.391,.44,.136,.171],[.589,.457,.128,.157],[.79,.449,.083,.118],[.891,.43,.015,.022]],c,N,S.paint,0,TAU,true)
    if(detail)for(let j=0;j<6;j++){
     const a=.349+.042*j
     const x=s*(.134-.016*((a-.46)/.155)**2)
     b.beam([x,.423,a],[x,.493,a-.021],.013,tyre,S.rubber)
    }
    if(detail)flower(b,s*.116,.456,.612,s)
   })
   pipe(b,[s*.222,.324,.224],[s*.212,.317,.774],.009)
  }
  b.oval(.161,.213,.628,.067,.061,.368,chrome,S.chrome,12)
  pipe(b,[.171,.215,.836],[.172,.234,.967],.036)
  b.oval(.172,.235,.971,.026,.021,.007,tyre,S.rubber)
  b.oval(0,.723,.294,.193,.079,.35,dark,S.rubber,N,8)
  b.oval(0,.76,.294,.192,.079,.345,hide,S.cloth,N,8)
  b.oval(0,.744,.294,.199,.018,.348,piping,S.cloth,N,6)
  for(let i=0;i<(detail?8:3);i++){
   const z=.199+i*.04
   b.oval(0,.817-1.6*(z-.29)**2,z,.133,.023,.024,0x884629,S.cloth,10,6)
  }
  for(const s of hands){
   pipe(b,[s*.133,.519,.509],[s*.156,.74,.861])
   pipe(b,[s*.151,.72,.551],[s*.156,.74,.861])
   pipe(b,[s*.156,.74,.861],[s*.156,.773,.901])
  }
  for(let i=0;i<5;i++)pipe(b,[-.156,.735,.66+i*.053],[.156,.735,.66+i*.053])
  b.oval(0,.453,.807,.109,.164,.127,c,S.paint,N,7)
  cap(b,0,.567,.909,.062,verm,S.brake)
  b.box(0,.412,.953,.203,.089,.017,tyre,S.rubber)
  b.panel(0,.411,.962,.189,.08,Math.PI,ivory,S.plate)
  // Convex leg shield and folded edge, with a narrow horn grille.
  const shield=(v:number,s:number):V=>[
   (.197+.088*sin(v*2.46))*s,.199+v*.761,
   -.328-.19*sin(v*1.949)+.094*s*s-.025*v]
  for(let i=0;i<10;i++){
   const last=i*.1,next=last+.1
   for(let j=-6;j<6;j++){
    const u=j/6,v=(j+1)/6
    b.quad(shield(last,u),shield(next,u),shield(next,v),shield(last,v),j===-1||j===0?ivory:c,S.paint)
   }
   for(const s of hands){
    pipe(b,shield(last,s),shield(next,s),.009)
    if(detail)pipe(b,shield(last,s*.857),shield(next,s*.857),.004,brass)
   }
  }
  for(let j=-6;j<6;j++)pipe(b,shield(1,j/6),shield(1,(j+1)/6),.01)
  b.oval(0,.848,-.541,.072,.097,.058,c,S.paint,N)
  b.oval(0,.654,-.53,.073,.188,.064,ivory,S.paint,N)
  if(detail)for(let i=0;i<6;i++)b.box(0,.611+.019*i,-.592,.076+.008*sin(i),.008,.009,dark,S.rubber)
  b.oval(0,.799,-.568,.043,.043,.017,brass,S.chrome,10)
  b.tube([0,.264,-.307],[0,.978,-.543],.065,ivory,S.paint,12)
  b.box(0,.646,-.38,.38,.217,.149,c,S.paint)
  b.box(0,.646,-.306,.284,.156,.017,ivory,S.paint)
  b.oval(0,.701,-.294,.017,.017,.013,chrome,S.chrome,8)
  if(detail)for(const side of hands){
   const g=(v:number):V=>{const a=shield(v,side*.71);a[2]-=.003;return a}
   for(let j=0;j<9;j++)b.beam(g(.047+j*.1),g(.147+j*.1),.003,ivory,S.paint)
  }
  cap(b,.183,.788,-.497,.034,0xffaf42,S.strip)
  cap(b,-.183,.788,-.497,.034,0xffaf42,S.strip)
 })
 for(const a of [-.01,.439]){
  pipe(b,[driverX-.119,.235,a],[sideX+.048,.246,a],.032)
  pipe(b,[driverX-.131,.473,a+.196],[chairX+.12,.239,a],.013)
 }
 pod(b,c,detail)
}
function pod(b:Batch,c:Ink,fine:boolean){
 const n=fine?28:12
 b.place(chairX,0,0,0,()=>{
  // The lower hull is continuous, the upper shell stops at the cut-out.
  const hull:Section[]=[
   [-.936,.469,.007,.006],[-.913,.474,.11,.117],[-.812,.474,.247,.196],[-.62,.477,.322,.23],
   [-.46,.48,.354,.254],[-.34,.48,.362,.278],[.008,.493,.378,.269],[.219,.5,.373,.272],[.386,.495,.359,.288],
   [.508,.49,.344,.279],[.684,.481,.316,.228],[.832,.477,.238,.169],[.891,.461,.116,.106],[.907,.461,.006,.014]
  ]
  skin(b,hull,c,n,S.paint,Math.PI,TAU)
  skin(b,hull.slice(0,6),c,n,S.paint,0,Math.PI)
  skin(b,hull.slice(8),c,n,S.paint,0,Math.PI)
  for(const s of hands){
   const a=s<0?Math.PI-.66:0
   skin(b,hull.slice(5,9),c,fine?8:4,S.paint,a,a+.66)
   const coat:Section[]=hull.map(([z,y,r,h])=>[z,y,r+.004,h+.003])
   const cut=s>0?.167:Math.PI-.41
   skin(b,coat,ivory,5,S.paint,cut,cut+.243)
   if(fine)skin(b,coat,brass,1,S.chrome,s>0?.108:Math.PI-.13,s>0?.13:Math.PI-.108)
   for(let j=0;j<hull.length-1;j++){
    const v=([z,y,r]:Section):V=>[s*r,y,z]
    pipe(b,v(hull[j]),v(hull[j+1]),.013)
   }
   const seat:V=[s*.292,.661,-.34]
   pipe(b,seat,[s*.299,.663,.232],.016,brass)
   pipe(b,[s*.299,.663,.232],[s*.284,.694,.396],.016,brass)
   b.box(s*.284,.518,.037,.036,.266,.71,hide,S.cloth)
   b.beam([s*.279,.573,-.241],[s*.28,.573,.113],.028,piping,S.cloth)
  }
  b.oval(0,.734,-.556,.073,.037,.143,ivory,S.paint,14)
  b.oval(0,.722,-.38,.32,.051,.077,0x3b2c28,S.cloth,n)
  b.oval(0,.66,.338,.305,.266,.096,hide,S.cloth,n,10)
  for(let j=-4;j<=4;j++){
   const x=.052*j
   b.oval(x,.682,.251+.6*x*x,.029,.217-.72*x*x,.024,0x964b27,S.cloth,8)
  }
  b.box(0,.341,-.029,.558,.137,.68,tyre,S.rubber)
  b.oval(0,.43,.113,.283,.067,.254,hide,S.cloth,n,7)
  cap(b,0,.492,-.926,.048,0xffca64,S.strip)
  cap(b,0,.488,.881,.056,verm,S.brake)
  for(const s of hands){
   pipe(b,[s*.234,.65,.46],[s*.172,.716,.781],.011)
  }
  if(fine)for(let j=0;j<6;j++){
   const t=j/5
   pipe(b,[-.17,.803-t*.073,.476+t*.213],[.17,.803-t*.073,.476+t*.213],.011)
  }
  if(fine){
   b.box(0,.821,.597,.402,.093,.21,hide,S.cloth)
   b.box(0,.849,.597,.411,.019,.216,piping,S.cloth)
   b.box(0,.883,.598,.399,.047,.214,0x995130,S.cloth)
   for(const s of hands){
    const x=s*.132
    b.box(x,.837,.596,.032,.153,.222,0x46281b,S.cloth)
    b.box(x,.834,.714,.044,.052,.012,brass,S.chrome)
    b.box(x,.834,.723,.028,.036,.006,0x46281b,S.cloth)
   }
   b.beam([-.047,.831,.715],[.047,.831,.715],.017,0xc77936,S.cloth)
  }
  if(fine)flower(b,-.338,.449,-.55,-1)
  // Curved wind deflector. A clear mesh is added by the dynamic renderer.
  const cut=screenRim
  for(let i=0;i<18;i++){
   const a=cut(i/18),d=cut((i+1)/18)
   pipe(b,a,d,.0089,chrome)
   if(fine)pipe(b,[a[0],.698,a[2]],[d[0],.698,d[2]],.007,brass)
  }
  for(const s of hands){
   pipe(b,[s*.302,.754,-.213],[s*.303,.571,-.178],.011)
   b.oval(s*.344,.66,-.182,.018,.033,.032,chrome,S.chrome,9)
  }
 })
 pipe(b,[chairX-.175,axleY,outboard],[sideX,axleY,outboard],.036)
 fender(b,sideX,axleY,outboard,c,false,fine)
 cap(b,sideX,.426,-.064,.036,0xffc04f,S.strip)
 cap(b,sideX,.39,.515,.043,verm,S.brake)
}
export function screenRim(t:number):V{
 const angle=(t-.5)*Math.PI
 return [.303*sin(angle),.737+.292*cos(angle),-.208-.164*cos(angle)]
}
export const pivotZ=-.528
export function bars(b:Batch,c:Ink,fine=true){
 fender(b,0,axleY,fore,c,true,fine)
 for(const s of hands){
  pipe(b,[s*.079,.247,fore],[s*.066,.796,-.563],.027)
  b.tube([s*.072,.547,-.61],[s*.059,.827,-.575],.046,c,S.paint,12,.052)
  pipe(b,[s*.073,1.061,-.527],[s*.292,1.059,-.427],.021)
  pipe(b,[s*.209,1.081,-.451],[s*.243,1.219,-.504],.007)
  pipe(b,[s*.243,1.219,-.504],[s*.267,1.228,-.503],.009)
  b.oval(s*.299,1.232,-.515,.081,.079,.034,chrome,S.chrome,fine?18:8,7)
  b.oval(s*.299,1.232,-.489,.075,.072,.014,0xa1c5ce,S.window,14,6)
  b.tube([s*.213,1.057,-.459],[s*.359,1.055,-.392],.024,0x392318,S.rubber,12)
  pipe(b,[s*.358,1.055,-.393],[s*.369,1.055,-.387],.023)
  pipe(b,[s*.187,1.087,-.46],[s*.331,1.079,-.445],.006)
  b.box(s*.181,1.077,-.465,.057,.052,.061,dark,S.rubber)
  b.box(s*.187,1.094,-.432,.021,.016,.013,s===1?verm:0xf5d486,S.matte)
 }
 b.cyl(0,1.018,-.528,.067,.189,c,S.paint,14,.087)
 b.oval(0,1.1,-.555,.137,.129,.138,c,S.paint,24,12)
 cap(b,0,1.106,-.626,.118)
 b.oval(0,1.151,-.454,.092,.074,.087,c,S.paint,20)
 b.oval(0,1.098,-.446,.099,.081,.052,ivory,S.paint,16)
}
export function parkedChair(color:number,low=true){
 const b=new Batch(),c=limePaint[color]??limePaint[0]
 scooterShell(b,c,!low)
 b.place(driverX,0,0,0,()=>bars(b,c,!low))
 for(const [x,z] of [[driverX,fore],[driverX,aft],[sideX,outboard]])b.place(x,axleY,z,0,()=>wireWheel(b,!low))
 return b
}
