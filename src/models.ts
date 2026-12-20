import * as T from 'three'
import {Batch,S,V,Ink,add,between,scale,sub,cross,unit} from './geometry'
import {abs,at,clamp,cos,dist,dist2,floor,heading,lerp,max,min,mix,offset,P,RNG,sin,smooth,TAU} from './math'
import {bintangModel,cars,paint} from './vehicles'
const trim=0x18202b,jet=0x0f131b,black=0x141821,carbon=0x262931,chrome=0xb6c7ce,rubber=0x27272b
const red=0xff190b,head=0xf1fbff,amber=0xff9b24,glass=0x1a3544,white=0xf4f1e7,blue=0x2157af
export const playerPaint=0x00ffff
export function wheelSpecs(model:number){
 if(model===bintangModel)return {r:.341,spacing:1.354,track:.834}
 const tall=model===1||model===7,short=model===2
 return {r:tall?.427:model===3?.356:.369,spacing:short?1.21:tall?1.56:1.405,track:tall?.916:short?.829:.917}
}
type Section=[number,number,number,number,number]
function loft(b:Batch,curves:V[][],c:Ink,s:number,smooth=true){
 const length=curves.length,n=curves[0].length
 const normal=(i:number,j:number)=>{
  const a=curves[i][max(0,j-1)],k=curves[i][min(n-1,j+1)]
  return unit(cross(sub(k,a),sub(curves[min(i+1,length-1)][j],curves[max(i-1,0)][j])))
 }
 for(let i=0;i<length-1;i++)for(let j=0;j<n-1;j++){
  b.quad(curves[i][j],curves[i][j+1],curves[i+1][j+1],curves[i+1][j],c,s,undefined,
   smooth?[normal(i,j),normal(i,j+1),normal(i+1,j+1),normal(i+1,j)]:undefined)
 }
}
// Up close the car has separate moving wheels and a detailed cabin. From
// another block keep the same open profile, rear fins, livery and whitewalls.
function distantRoadster(c:Ink,hi:boolean){
 const b=new Batch(),{r,track,spacing}=wheelSpecs(bintangModel)
 const pearl=0xffefcb
 for(const k of [-1,1]){
  const rows:V[][]=[]
  for(const z of [-2.276,-1.92,-1.343,-.961,-.766,0,.717,1.069,1.358,1.831,2.255]){
   const w=(.989-.138*smooth(1.716,2.269,abs(z)))*k,h=.857-.164*smooth(1.651,2.283,abs(z))
   const hole=abs(abs(z)-spacing)<.42
   const up=abs(z)>.93
   rows.push([[w*.897,hi&&hole?.56:.211,z],[w,h-.141,z],[w*.918,h+.061,z],[w*.783,h,z]])
   if(up){
    b.box(k*.155,h+.014,z,.181,.026,.36,pearl,S.paint)
   }
  }
  loft(b,rows,c,S.paint)
  b.box(k*.436,.828,.311,.591,.524,.192,0x4c1e1a,S.cloth)
  b.beam([k*.861,.84,-.777],[k*.751,1.373,-.428],.041,chrome,S.chrome)
  b.tube([k*.654,.61,-2.271],[k*.654,.61,-2.386],.169,head,S.front,10)
  b.tube([k*.651,.61,2.252],[k*.651,.61,2.314],.107,red,S.rear,10)
  for(const s of [-1,1]){
   const x=k*track,z=s*spacing
   if(!hi){
    b.tube([x-k*.154,r,z],[x+k*.173,r,z],r,rubber,S.rubber,14)
    b.tube([x+k*.174,r,z],[x+k*.181,r,z],r*.784,pearl,S.matte,14)
    b.tube([x+k*.181,r,z],[x+k*.198,r,z],r*.574,chrome,S.chrome,14)
   }
  }
 }
 b.box(0,.491,0,1.593,.492,4.47,c,S.paint)
 b.box(0,.738,0,1.634,.031,1.639,0x4d1811,S.cloth)
 for(const k of [-1,1]){
  b.box(0,.714,k*1.331,1.637,.268,1.076,c,S.paint)
  b.box(0,.655,k*2.022,1.573,.092,.453,c,S.paint)
  b.box(0,.348,k*2.287,1.779,.094,.097,chrome,S.chrome)
 }
 b.quad([-.859,.809,-.792],[.859,.809,-.792],[.756,1.364,-.431],[-.756,1.364,-.431],glass,S.window)
 b.beam([-.761,1.374,-.429],[.761,1.374,-.429],.041,chrome,S.chrome)
 return b
}
export function carShell(model:number,c:Ink=playerPaint,hi=true){
 if(model===bintangModel)return distantRoadster(c,hi)
 const driven=c===playerPaint&&hi
 const b=new Batch(),spec=cars[model],patrol=model===6,taxi=model===5,exotic=model===3,hatch=model===2,retro=model===4,van=model===7,suv=model===1,tall=suv||van
 if(patrol)c=0x183259
 if(taxi)c=0x1b65bc
 const {r,spacing,track}=wheelSpecs(model)
 const length=hatch?1.99:tall?2.54:2.306
 const width=track+.15
 const belt=exotic?.839:van?1.29:suv?1.16:hatch?.99:.956
 const roof=exotic?1.22:suv?1.89:van?2.22:hatch?1.52:retro?1.39:taxi||patrol?1.52:1.347
 const hood=van?.95:tall?.864:exotic?.637:.746
 const base=tall?.27:.17
 const arches=(z:number)=>{
  const d=abs(abs(z)-spacing)
  return d<r+.063?r+Math.sqrt(max(0,(r+.065)**2-d*d)):base
 }
 const shoulder=(z:number)=>z<-.46?lerp(belt,hood,clamp((-z-.46)/(length-.46))**1.47):belt+.036*z
 const w=(z:number)=>width-(tall?.049:.083)*smooth(spacing,0,abs(z))-.108*smooth(length-.43,length,abs(z))
 const zs=[-length,-length+.098,-length+.3,-spacing-r-.085,0,length-.29,length-.09,length]
 for(const s of [-1,1]){
  if(hi)for(let i=0;i<=12;i++)zs.push(s*spacing+cos(i*Math.PI/12)*(r+.061))
  else zs.push(s*spacing-.415,s*spacing,s*spacing+.415)
 }
 zs.sort((a,b)=>a-b)
 const slices=zs.filter((z,i)=>abs(z)<=length&&(!i||z-zs[i-1]>.001))
 for(const s of [-1,1]){
  const curves:V[][]=slices.map(z=>{
   const h=shoulder(z),a=w(z),g=hi?arches(z):base
   const mid=max(lerp(g,h,.56),g+.015),k=max(h-.084,mid+.018)
   return [[s*(a-.087),g,z],[s*(a-.023),mid,z],[s*a,k,z],[s*(a-.068),h+.007,z],[s*(a-.227),h+.024,z],[0,h-.009,z]]
  })
  loft(b,curves,c,S.paint)
  for(let i=0;i<slices.length-1;i++){
   const za=slices[i],zb=slices[i+1],a=curves[i][0],d=curves[i+1][0]
   if(hi&&abs(abs((za+zb)/2)-spacing)<r+.1){
    b.quad(a,d,add(d,[-s*.19,-.028,0]),add(a,[-s*.19,-.028,0]),black,S.rubber)
   }
  }
  b.box(s*(track+.026),base+.043,0,.13,.105,(spacing-r-.072)*2,trim)
  if(hi){
   b.box(s*(track+.083),base+.064,0,.034,.042,(spacing-r-.083)*2,c,S.paint)
   for(const end of [-1,1]){
    for(let i=0;i<16;i++){
     const f=(j:number):V=>[s*(track+.15),r+sin(j*Math.PI/16)*(r+.037),end*spacing+cos(j*Math.PI/16)*(r+.043)]
     b.beam(f(i),f(i+1),.042,tall?jet:c,tall?S.rubber:S.paint)
    }
   }
   const x=s*(width-.072)
   b.box(x,.76,.46,.043,.033,.245,trim)
   b.beam([x,.757,.687],[s*(track-.03),base+.109,.73],.012,trim)
   b.beam([x,.803,-.793],[s*(track-.024),base+.117,-.808],.012,trim)
  }
 }
 b.box(0,base+.06,0,track*1.76,.119,length*1.96,jet,S.rubber)
 for(const flip of [-1,1]){
  const z=length*flip,h=shoulder(z),a=w(z)
  b.box(0,(h+base)*.5,z-flip*.055,(a-.036)*2,h-base,.119,c,S.paint)
  b.box(0,base+.028,z,(a+.01)*2,.116,.162,trim,S.rubber)
  if(hi)for(const s of [-1,1]){
   b.quad([s*(a-.09),base,z],[s*a,h-.101,z],[s*(a-.067),h,z],[0,h-.012,z],c,S.paint)
  }
 }
 // Curved windshield, dark roof and raked C-pillars.
 const rear=van?length-.145:hatch||suv?length-.28:retro?1.27:taxi?1.5:1.66
 const front=van?-1.86:exotic?-1.125:-.986
 const backTop=tall||hatch?rear-.13:retro?.77:.69
 const frontTop=van?-1.39:tall?-.59:exotic?-.187:-.296
 const widthTop=(tall?.85:hatch?.718:exotic?.668:.746),low=track-.056
 const frames:Section[]=[
  [front,low,.8,shoulder(front)+.011,shoulder(front)+.023],
  [frontTop,widthTop,.74,roof-.056,roof-.014],
  [(frontTop+backTop)*.5,widthTop,.72,roof-.037,roof+.016],
  [backTop,widthTop-.017,.72,roof-.034,roof],
  [rear,low,.72,shoulder(rear)+.021,shoulder(rear)+.026]
 ]
 for(const s of [-1,1]){
  for(let i=0;i<4;i++){
   const [z,x,a,y,h]=frames[i],[q,w,k,v,t]=frames[i+1],roofPanel=i>0&&i<3
   b.quad([s*x,y,z],[s*a*x,h-.004,z],[s*k*w,t-.004,q],[s*w,v,q],roofPanel?trim:glass,S.window)
   b.quad([s*a*x,h-.004,z],[0,h,z],[0,t,q],[s*k*w,t-.004,q],roofPanel&&retro?c:glass,roofPanel&&retro?S.paint:S.window)
   b.quad([s*low,shoulder(z),z],[s*x,y,z],[s*w,v,q],[s*low,shoulder(q),q],van&&i>1?c:glass,van&&i>1?S.paint:S.window)
   b.beam([s*x,y,z],[s*w,v,q],i===3?.09:.049,c,S.paint)
  }
  const cp:V=[s*(widthTop-.018),roof-.052,backTop]
  b.tri(cp,[s*(low+.063),belt+.018,rear+.046],[s*(low+.013),belt+.014,backTop-.11],c,S.paint)
  b.beam([s*low,belt+.012,.17],[s*(widthTop+.005),roof-.038,.17],.054,jet)
  b.beam([s*low,shoulder(front),front],[s*(low+.014),shoulder(rear)+.011,rear],.041,trim)
  b.beam([s*(low+.011),belt,-.665],[s*(width+.093),belt+.11,-.664],.052,jet)
  b.box(s*(width+.118),belt+.134,-.654,.227,.105,.165,c,S.paint,s*.31)
  b.box(s*(width+.111),belt+.133,-.585,.19,.082,.057,chrome,S.chrome,s*.31)
  if(hi&&!tall&&!hatch){
   b.beam([s*.673,belt+.052,1.568],[s*.727,roof-.003,.701],.055,c,S.paint)
   for(let j=0;j<7;j++){
    const f=j/8,y=lerp(roof-.017,belt+.082,f),z=lerp(.784,1.626,f)
    b.box(s*.344,y,z,.695,.019,.04,trim)
   }
   b.beam([s*.537,hood+.026,-2.178],[s*.652,belt+.024,-.98],.024,c,S.paint)
  }
 }
 // Fascias are model-specific; the GT carries twin separated horizontal rear lamps.
 const tail=shoulder(length),zt=length+.01,frontZ=-length-.013
 b.box(0,tail-.148,zt,1.835,.204,.052,jet)
 b.box(0,tail-.487,zt+.014,1.658,.222,.055,trim)
 b.box(0,tail-.421,zt+.062,.55,.181,.032,black)
 b.label(0,tail-.421,zt+.082,.485,.138,Math.PI,taxi?33:retro?34:32,false)
 b.box(0,hood-.255,frontZ,1.79,.253,.053,jet)
 b.box(0,hood-.384,frontZ-.004,.856,.204,.066,trim,S.grate)
 b.box(0,base+.007,frontZ,.97,.066,.238,black)
 const taillight=driven?S.brake:S.rear
 for(const s of [-1,1]){
  if(retro){
   for(let i=0;i<2;i++){
    const dx=s*(.543+.251*i)
    b.tube([dx,tail-.147,zt],[dx,tail-.147,zt+.06],.101,red,taillight,12)
    b.tube([dx,hood-.201,frontZ],[dx,hood-.201,frontZ-.07],.103,head,S.front,12)
   }
  }else{
   b.box(s*.565,tail-.127,zt+.04,.648,.046,.032,red,taillight)
   b.box(s*.679,tail-.192,zt+.039,.412,.027,.03,red,taillight)
   b.box(s*.9,tail-.133,zt-.075,.054,.068,.25,red,taillight)
   b.box(s*.666,hood-.138,frontZ-.03,.442,.068,.038,head,S.front)
   b.box(s*.861,hood-.204,frontZ-.03,.04,.151,.041,head,S.front)
   if(hi){
    b.box(s*.569,tail-.233,zt+.039,.183,.02,.03,amber,S.strip)
    b.box(s*.659,hood-.305,frontZ-.033,.411,.142,.04,carbon,S.grate)
    b.box(s*.843,tail-.475,zt+.039,.154,.027,.073,red,S.rear)
   }
  }
  if(hi){
   for(const dx of [0,.185]){
    const x=s*(.554+dx)
    b.tube([x,base+.136,zt-.069],[x,base+.136,zt+.125],.088,chrome,S.chrome,14)
    b.tube([x,base+.136,zt+.124],[x,base+.136,zt+.132],.071,jet,S.rubber,14)
   }
   for(let j=1;j<=3;j++)b.box(s*.141*j,base+.039,zt+.051,.028,.135,.153,jet)
   b.beam([s*.061,tail-.109,zt+.054],[0,tail-.179,zt+.054],.019,chrome,S.chrome)
  }
 }
 if(model===0||exotic||hatch){
  for(const s of [-1,1])b.beam([s*.58,tail+.002,length-.319],[s*.58,tail+.171,length-.166],.058,trim)
  b.box(0,tail+.186,length-.155,2.043,.055,.22,trim,S.window)
  b.box(0,tail+.173,length-.045,.614,.024,.035,red,taillight)
  for(const s of [-1,1])b.box(s*1.015,tail+.181,length-.154,.037,.143,.285,trim)
 }
 if(taxi){
  b.box(0,roof+.125,.12,.7,.24,.36,amber,S.lamp)
  b.label(0,roof+.128,.31,.619,.202,Math.PI,35)
  b.label(0,roof+.128,-.068,.619,.202,0,35)
 }
 if(patrol){
  const phosphor=0xe1f85d,sky=0x5dc7ff,dark=0x11203d
  b.box(0,roof+.072,.02,1.39,.102,.31,jet)
  b.box(0,roof+.17,.02,1.344,.106,.303,chrome,S.chrome)
  b.box(0,roof+.248,.02,1.391,.032,.342,dark)
  b.box(0,.578,-2.373,.942,.181,.039,dark)
  b.box(0,.409,-2.383,1.18,.053,.043,trim)
  b.box(0,.256,-2.363,1.793,.028,.042,phosphor,S.strip)
  b.tube([0,.548,-2.397],[0,.548,-2.426],.065,chrome,S.chrome,8)
  b.box(0,.398,-2.419,.429,.13,.025,black)
  b.label(0,.398,-2.435,.403,.106,0,34,false)
  b.box(0,.673,2.371,1.754,.035,.029,phosphor,S.strip)
  b.box(0,tail+.034,2.193,1.645,.057,.185,dark,S.paint)
  for(const s of [-1,1]){
   const light=s<0?S.blue:S.red,ink=s<0?0x1675ff:0xff260d
   for(let k=0;k<4;k++)b.box(s*(.116+.151*k),roof+.171,.02,.143,.116,.324,ink,light)
   b.box(s*(width-.048),.626,.001,.069,.581,1.835,white,S.paint)
   b.box(s*(width-.011),.627,.001,.023,.353,1.839,blue)
   b.box(s*width,.822,.001,.015,.041,1.84,phosphor,S.strip)
   b.box(s*width,.404,.001,.016,.036,1.842,sky,S.strip)
   b.label(s*(width+.006),.638,0,1.457,.313,s*Math.PI/2,36,false)
   b.box(s*.456,.514,-2.42,.067,.555,.097,black,S.rubber)
   b.box(s*.275,.548,-2.41,.216,.058,.021,ink,light)
   b.box(s*.791,.384,-2.356,.143,.047,.035,0xc5e8fd,S.front)
   for(let k=0;k<4;k++)b.beam([s*(.072+k*.179),.693,2.391],[s*(.171+k*.179),.832,2.391],.071,phosphor,S.strip)
   if(hi){
    b.tube([s*.532,1.053,1.938],[s*.558,1.793,2.142],.015,jet,S.rubber,5,.009)
    for(let k=0;k<6;k++){
     const f=k/6,t=(k+1)/6,u=lerp(-2.239,-1.021,f),v=lerp(-2.239,-1.021,t)
     b.beam([s*(.299+.19*f),shoulder(u)+.033,u],[s*(.299+.19*t),shoulder(v)+.033,v],.041,sky,S.strip)
    }
    for(let k=0;k<3;k++)b.box(s*.194,.603-.051*k,-2.403,.331,.008,.025,chrome,S.chrome)
    b.box(s*.686,.394,2.378,.293,.043,.039,ink,light)
   }
  }
 }
 if(suv||van){
  for(const s of [-1,1])b.box(s*.68,roof+.046,.48,.085,.093,2.44,black)
 }
 if(!hi)for(const sign of [-1,1])for(const s of [-1,1]){
  const x=track*sign,z=spacing*s
  b.tube([x-sign*.125,r,z],[x+sign*.147,r,z],r,rubber,S.rubber,10)
  b.tube([x+sign*.149,r,z],[x+sign*.16,r,z],r*.691,steelGrey,S.chrome,10)
 }
 return b
}
const steelGrey=0x798299
export function tyre(model:number,sign:number){
 const b=new Batch(),{r}=wheelSpecs(model)
 const hub=r*.715
 b.tube([-.151,0,0],[.151,0,0],r,rubber,S.rubber,24)
 b.tube([sign*.15,0,0],[sign*.157,0,0],hub,chrome,S.chrome,24)
 b.tube([sign*.157,0,0],[sign*.161,0,0],hub*.94,jet,S.rubber,24)
 b.tube([sign*.161,0,0],[sign*.165,0,0],hub*.75,0x555765,S.chrome,18)
 const count=model===3?5:7
 for(let i=0;i<count;i++){
  const a=i*TAU/count
  for(const s of [-1,1])b.beam([sign*.188,0,0],[sign*.169,hub*.951*cos(a+.14*s),hub*.951*sin(a+.14*s)],.025,model===4?0xbea272:chrome,S.chrome)
 }
 b.tube([sign*.17,0,0],[sign*.194,0,0],.065,black,S.rubber,12)
 return b
}
export function boat(stripe=0x29e4e3,hull=white){
 const b=new Batch()
 const section=(z:number,w:number,h:number):V[]=>[[-w,h,z],[-w*.9,h-.58,z],[0,-.39,z],[w*.9,h-.58,z],[w,h,z]]
 const cs=[section(-4.3,.015,1.26),section(-3,.86,1.1),section(-1.7,1.42,1.05),section(.57,1.49,.89),section(3,1.38,.83)]
 loft(b,cs,hull,S.paint)
 for(const s of [-1,1]){
  for(let i=0;i<cs.length-1;i++){
   const u=cs[i][s<0?0:4],v=cs[i+1][s<0?0:4]
   b.beam(u,v,.103,stripe,S.strip)
   b.beam([u[0]*.95,u[1]-.29,u[2]],[v[0]*.95,v[1]-.29,v[2]],.133,stripe,S.paint)
   b.quad(u,v,[0,v[1],v[2]],[0,u[1],u[2]],0x845b38,S.wall)
  }
  b.box(s*.62,1.23,.54,.71,.39,1,white)
  b.box(s*.62,1.52,1.01,.68,.69,.26,trim)
  b.box(s*.77,.6,3.28,.65,1.29,.75,trim,S.paint)
  b.box(s*.77,.87,3.674,.54,.046,.046,red,S.rear)
  b.beam([s*1.21,1,-1.6],[s*1.21,1.91,-.77],.084,chrome,S.chrome)
  b.beam([s*1.21,1.91,-.77],[s*1.35,1.04,1.57],.083,white)
  b.box(s*.77,1.19,3.27,.61,.038,.67,stripe,S.paint)
  b.box(s*.77,.992,3.671,.485,.131,.045,black,S.grate)
  b.box(s*.77,.559,3.661,.424,.068,.068,chrome,S.chrome)
  for(let j=0;j<5;j++)b.box(s*.77,.41+j*.045,3.667,.46,.02,.07,black)
  b.box(s*1.39,.923,1.88,.073,.09,.36,s<0?red:0x38ff99,S.neon)
  b.tube([s*1.21,1.105,-1.77],[s*.44,1.325,-3.47],.034,chrome,S.chrome)
  b.tube([s*1.21,1.052,-1.77],[s*1.21,1.23,-1.77],.037,chrome,S.chrome)
  b.tube([s*.44,1.116,-3.47],[s*.44,1.325,-3.47],.035,chrome,S.chrome)
 }
 b.quad([-1.21,1,-1.6],[1.21,1,-1.6],[1.21,1.91,-.77],[-1.21,1.91,-.77],glass,S.window)
 b.box(0,.54,3,2.66,.72,.13,white)
 b.box(0,1.02,2.18,2.62,.36,1.32,stripe,S.paint)
 for(let i=-2;i<=2;i++){
  b.box(i*.476,1.208,2.18,.461,.037,1.21,white,S.cloth)
  b.box(i*.476,1.227,2.57,.46,.022,.084,stripe,S.cloth)
 }
 b.box(0,1.365,-.762,2.34,.36,.457,trim)
 b.ring([.62,1.5,-.34],.19,.038,black,S.rubber,15,true)
 for(const s of [-1,1])b.beam([.62,1.484,-.366],[.62+s*.175,1.544,-.345],.04,chrome,S.chrome)
 return b
}
export function speedboatPilot(coat=0x13747a){
 const b=new Batch(),skin=0xde9660
 b.cyl(.62,1.649,.467,.183,.414,coat,S.cloth,12,.221)
 b.oval(.62,1.807,.443,.243,.091,.17,coat,S.cloth)
 b.cyl(.62,1.93,.442,.084,.16,skin,S.skin)
 b.oval(.62,2.033,.409,.145,.171,.159,skin,S.skin)
 b.oval(.62,2.083,.459,.159,.162,.175,jet,S.cloth)
 b.oval(.62,2.174,.44,.184,.106,.216,coat,S.cloth)
 b.oval(.62,2.142,.268,.175,.03,.147,coat,S.cloth)
 b.oval(.62,2.064,.29,.149,.052,.054,trim,S.window)
 b.cyl(.62,1.701,.458,.197,.272,0xff5a26,S.cloth,12,.231)
 b.cyl(.62,1.689,.458,.221,.045,white,S.strip)
 for(const s of [-1,1]){
  const elbow:V=[.62+.28*s,1.55,.236]
  b.tube([.62+.193*s,1.798,.451],elbow,.103,coat,S.cloth,8,.079)
  b.tube(elbow,[.62+.159*s,1.532,-.313],.076,skin,S.skin,8,.051)
  b.oval(.62+.159*s,1.54,-.324,.059,.066,.074,skin,S.skin)
 }
 return b
}
export function helicopter(){
 const b=new Batch()
 b.oval(0,1.58,-.31,1.32,1.26,2.37,0xff5b23,S.paint,18,12)
 b.oval(0,1.83,-1.02,1.255,1.02,1.79,glass,S.window,18,12)
 b.tube([0,1.69,1],[0,2.19,6.83],.7,white,S.paint,10,.157)
 b.beam([0,1.61,6.63],[0,3.86,7.26],.242,0xfe6523,S.paint,.72)
 b.box(0,2,5.8,3.01,.112,.654,trim)
 b.box(0,3.95,7.16,.22,.18,.29,red,S.red)
 b.cyl(0,2.99,.03,.164,.73,chrome,S.chrome)
 b.oval(0,2.52,.59,.71,.62,1.39,0x34374a,S.paint,12,6)
 b.tube([0,1.68,1.95],[0,2.08,6.13],.384,trim,S.paint,10,.11)
 b.oval(0,.559,-1.44,.437,.328,.427,steelGrey,S.chrome,12,8)
 b.cyl(0,.293,-1.44,.244,.092,white,S.front)
 b.cyl(0,3.34,.03,.462,.113,trim,S.chrome)
 b.cyl(0,3.446,.03,.235,.141,chrome,S.chrome)
 b.beam([0,1.092,-2.369],[0,1.878,-2.836],.078,trim)
 b.beam([0,1.878,-2.836],[0,2.638,-2.149],.072,trim)
 b.beam([0,2.638,-2.149],[0,2.878,-1.096],.076,trim)
 for(const s of [-1,1]){
  b.beam([s*1.121,1.054,-1.190],[s*1.277,1.784,-1.167],.067,trim)
  b.beam([s*1.277,1.784,-1.167],[s*.987,2.513,-1.18],.078,trim)
  b.beam([s*.987,2.513,-1.18],[0,2.876,-1.11],.063,trim)
  b.beam([s*.993,1.196,-1.95],[s*1.1,1.494,-1.83],.06,trim)
  b.beam([s*1.1,1.494,-1.83],[s*1.045,2.2,-1.832],.062,trim)
  b.beam([s*1.045,2.2,-1.832],[s*.543,2.64,-1.84],.067,trim)
  b.tube([s*.55,2.581,1.31],[s*.536,2.592,2.284],.286,steelGrey,S.chrome,12,.223)
  b.tube([s*.536,2.592,2.284],[s*.536,2.592,2.295],.174,jet,S.rubber,12)
  for(let i=0;i<7;i++)b.box(s*.789,2.648,.315+i*.089,.044,.264,.036,black)
  b.box(s*1.351,1.476,.724,.058,.08,.254,jet)
  b.box(s*1.35,1.211,.25,.069,.125,1.553,0xc6271d,S.strip)
  b.box(s*1.33,2,.248,.073,.65,.066,trim)
  b.box(s*1.36,1.353,-.156,.064,.083,.336,steelGrey,S.chrome)
  b.beam([s*.487,2.002,1.84],[s*.221,2.343,5.37],.099,red,S.strip)
  b.beam([s*.415,1.895,2.31],[s*.171,2.229,5.78],.053,amber,S.strip)
  b.box(s*.13,3.226,7.061,.061,.47,.482,white,S.strip)
  b.box(s*.165,3.126,7.031,.057,.092,.34,blue,S.strip)
  b.box(s*.165,3.326,7.091,.058,.092,.34,blue,S.strip)
  b.beam([s*1.19,.129,-2.026],[s*1.19,.129,2],.158,jet)
  b.beam([s*1.19,.129,-2.026],[s*1.19,.326,-2.21],.148,jet)
  for(const i of [-1,1])b.beam([s*.62,1,i*1.04],[s*1.19,.145,i*1.23],.107,jet)
  b.box(s*1.277,1.49,.25,.104,.83,1.56,white)
  b.box(s*1.303,1.98,.27,.126,.64,1.33,glass,S.window)
  b.box(s*1.52,2,5.84,.17,.13,.28,s<0?red:0x41feb7,S.lamp)
 }
 return b
}
export function rotor(tail=false){
 const b=new Batch(),d=tail?1.18:6.24
 for(let i=0;i<(tail?3:4);i++)b.place(0,0,0,i*TAU/(tail?3:4),()=>{
  b.box(d*.5,0,0,d,.059,tail?.088:.207,jet)
  b.box(d,0,0,d*.089,.061,tail?.088:.211,amber,S.strip)
 })
 return b
}
