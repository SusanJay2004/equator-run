import {Batch,S,V} from './geometry'
import {carriageDoors,coachGap,platformHeight,routeColors,trackHeight} from './rail'
import {panel} from './railDecor'

const steel=0x8f9eaa,ink=0x132331,titanium=0x36404a,white=0xdee4df,cream=0xfffcf4,teal=0x158478,amber=0xe8ad2f
const sides=[-1,1]
const level=platformHeight-trackHeight
const width=1.571
function spine(b:Batch,color:number,glass:Batch,label:typeof panel){
 // Wrapped bodysides are lofted at the shoulder and sill, with genuine
 // openings between the vertical posts. Nothing covers the camera windows.
 b.box(0,.64,0,18.028,level*2-1.279,3.135,titanium,S.railSteel)
 b.box(0,level-.109,0,18.039,.211,3.207,0x7f969d,S.enamel)
 b.box(0,.427,0,16.718,.466,2.892,ink,S.rubber)
 b.box(0,3.462,0,18.086,.225,2.982,white,S.enamel)
 b.box(0,3.67,0,15.384,.233,2.261,0xa2aeb4,S.railSteel)
 for(const s of sides){
  const z=width*s
  b.quad([-9,3.279,z+s*.029],[9,3.279,z+s*.029],[9,3.577,1.374*s],[-9,3.577,1.374*s],white,S.paint)
  b.box(0,3.188,z,18.04,.296,.119,white,S.enamel)
  b.box(0,3.309,z+s*.064,18.079,.058,.045,color,S.strip)
  b.quad([-8.88,.19,s*1.409],[8.88,.19,s*1.409],[8.88,.665,z+s*.038],[-8.88,.665,z+s*.038],0x34505d,S.paint)
  b.box(0,.727,z,17.863,.286,.089,color,S.enamel)
  for(const [x,w] of [[-7.79,2.433],[-2.87,4.093],[2.87,4.093],[7.79,2.433]]){
   b.box(x,1.364,z,w,1.085,.127,white,S.enamel)
   b.box(x,1.081,z+s*.069,w,.39,.028,color,S.paint)
   b.box(x,1.778,z+s*.061,w,.33,.044,ink)
   b.box(x,2.943,z,w,.302,.122,ink,S.enamel)
   for(const u of sides)b.box(x+u*(w*.5-.146),2.393,z,.294,1.044,.131,ink,S.enamel)
   b.box(x,2.302,z,.064,1.019,.117,titanium,S.railSteel)
   const yaw=s>0?Math.PI:0
   glass.panel(x,2.354,z,w-.462,.946,yaw,0x38546a,S.window)
   label(b,x,1.435,z+s*.071,1.585,.333,yaw,86)
  }
  for(const d of carriageDoors){
   for(const u of sides)b.box(d+u*.869,1.841,z,.115,2.334,.157,ink,S.enamel)
   b.box(d,3.114,z+s*.086,1.239,.107,.069,0x87ffd2,S.strip)
  }
  for(let j=-3;j<=3;j++)b.box(j*2.016,3.832,s*.714,1.349,.134,.751,0x7d898a,S.grate)
 }
}
function cab(b:Batch,glass:Batch,accent:number,forward:boolean,label:typeof panel){
 const x=9.018
 // Each successive section is inset from the previous one. The dark belt
 // and headlight housings turn the front corner, as on the running cars.
 const section=(y:number,f:number,w:number):V[]=>[[x-.14,y,-1.568],[x+.204,y,-1.491],[x+f-.093,y,-w],[x+f,y,-w*.67],[x+f,y,w*.67],[x+f-.093,y,w],[x+.204,y,1.491],[x-.14,y,1.568]]
 const rim=[section(.21,.427,1.223),section(.607,.693,1.298),section(.821,.932,1.33),section(1.409,.927,1.338),section(1.626,.89,1.28),section(2.987,.556,1.298),section(3.267,.49,1.244),section(3.58,.191,1.16)]
 for(let j=0;j<rim.length-1;j++){
  const a=rim[j],q=rim[j+1]
  const color=[ironBlue,accent,white,ink,ink,ink,white][j]
  for(let i=0;i<7;i++)(j===4&&i>0&&i<6?glass:b).quad(a[i],a[i+1],q[i+1],q[i],color,j===4?S.window:S.paint)
 }
 b.box(x+.014,3.546,0,.347,.073,2.675,white,S.enamel)
 b.box(x+.373,1.312,0,.956,.327,2.807,0x2f4549,S.enamel)
 b.box(x+.139,1.584,0,1.018,.29,2.813,ink,S.enamel)
 b.box(x+.054,1.75,0,.872,.106,2.761,ironBlue,S.enamel)
 b.box(x+.239,3.118,0,.495,.322,2.719,ink,S.enamel)
 b.box(x+.881,1.211,0,.14,.278,1.358,0x152e33,S.enamel)
 label(b,x+.96,1.215,0,1.178,.261,Math.PI/2,86)
 for(const s of sides){
  const lamp=forward?0xfaf8ce:0xff3024
  b.box(x+.887,1.169,s*1.033,.142,.291,.512,ink,S.enamel)
  b.box(x+.983,1.184,s*1.021,.036,.101,.397,lamp,S.neon)
  b.box(x+.989,1.089,s*1.156,.045,.048,.134,lamp,S.neon)
  b.beam([x+.878,1.568,s*1.319],[x+.543,3.047,s*1.294],.069,ink,S.enamel,.096)
  b.beam([x+.88,1.613,s*1.036],[x+.799,1.817,s*.55],.028,ink)
  b.beam([x+.781,1.836,s*.832],[x+.788,1.847,s*.062],.024,ink)
  b.box(x-.918,1.181,s*1.37,.132,1.491,.079,accent,S.enamel)
 }
 b.box(x+.982,.435,0,.36,.288,.401,ink)
}
const ironBlue=0x334858
function bogies(b:Batch){
 for(const s of sides){
  b.box(s*6.065,.414,0,3.211,.339,2.248,ink,S.railSteel)
  b.box(0,.344,s*1.247,8.223,.285,.412,0x384459)
  for(const w of sides)for(const k of sides){
   const x=s*6.141+k*1.033
   b.tube([x,.344,w*.671],[x,.344,w*.911],.351,0x3e424b,S.railSteel,10)
   b.tube([x,.344,w*.911],[x,.344,w*.963],.211,0x53616c,S.railSteel,8)
  }
 }
}
function saloon(b:Batch,line:number,label:typeof panel){
 const seat=line?0x3e87b5:0x2aa393
 b.tile(0,level,.006,18.03,3.021,0x858787,S.enamel)
 for(const s of sides){
  b.box(0,level+.031,s*1.487,17.9,.055,.09,amber,S.enamel)
  b.box(0,3.337,s*.939,17.796,.082,.396,cream,S.strip)
  b.box(0,3.298,s*1.281,17.87,.183,.251,0xadbab5,S.grate)
  b.box(0,2.862,s*.682,17.29,.051,.053,0xb7bfbd,S.railSteel)
  for(let j=-6;j<=6;j++){
   const x=j*1.285,z=s*.682
   b.tube([x,2.86,z],[x,3.34,z],.032,steel,S.railSteel,6)
   for(const j of [-1,1]){
    const a=x+j*.294
    b.box(a,2.736,z,.054,.223,.021,0x51605f,S.enamel)
    b.beam([a,2.658,z],[a-.112,2.497,z],.031,amber,S.enamel)
    b.beam([a,2.658,z],[a+.112,2.497,z],.031,amber,S.enamel)
    b.box(a,2.497,z,.244,.034,.032,amber,S.enamel)
   }
  }
  for(const x of carriageDoors){
   const yaw=s===1?0:Math.PI
   b.box(x,3.085,1.412*s,1.999,.426,.231,white,S.enamel)
   label(b,x,3.086,1.288*s,1.964,.372,yaw,76+line)
   b.box(x,level+.015,s*1.402,1.677,.044,.273,0xffd736,S.enamel)
   for(const side of sides){
    b.box(x+.94*side,1.897,s*1.469,.126,2.115,.12,0xb7c9be,S.railSteel)
    b.tube([x+side*.992,level,s*.946],[x+side*.992,2.872,s*.946],.036,steel,S.railSteel,7)
    b.box(x+side,1.254,s*1.224,.096,.819,.56,ink,S.enamel)
    b.box(x+side,1.884,1.227*s,.054,.527,.552,0xbcd5d4,S.railSteel)
   }
  }
  for(const u of sides){
   const z=s*1.241,x=2.87*u
   b.box(x,1.038,z,3.583,.339,.461,0x526263,S.enamel)
   for(let j=-3;j<=3;j++){
    const color=j!==-3?seat:0xf07868
    const cx=x+j*.492
    b.box(cx,1.283,z,.468,.127,.469,color,S.enamel)
    b.beam([cx,1.253,z+.149*s],[cx,1.798,z+.236*s],.468,color,S.enamel,.112)
   }
   b.box(x,1.872,z+.239*s,3.581,.037,.046,steel,S.railSteel)
   b.box(x,2.796,z+.24*s,3.567,.044,.042,steel,S.railSteel)
   const angle=s<0?Math.PI:0
   label(b,x-1.123,2.927,z+.237*s,.982,.206,angle,85)
   b.box(7.755*u,1.152,z,1.826,.222,.469,seat,S.enamel)
   b.box(7.755*u,1.55,z+s*.168,1.826,.628,.126,seat,S.enamel)
  }
 }
 for(const x of [-5.74,0,5.74]){
  b.tube([x,level,0],[x,3.346,0],.044,0xadb9b8,S.railSteel,8)
  b.cyl(x,.887,0,.083,.086,ink,S.railSteel)
  b.cyl(x,1.609,0,.058,.41,line?amber:teal,S.enamel,8)
  for(const s of sides)b.beam([x,2.446,0],[x,2.86,s*.682],.041,steel,S.railSteel)
 }
}
function coupling(b:Batch,x:number){
 b.box(x,.655,0,1.094,.4,2.732,titanium,S.rubber)
 b.box(x,3.311,0,1.094,.451,2.623,titanium,S.rubber)
 for(const s of sides)for(let j=-2;j<=2;j++)b.box(x+.191*j,2.01,s*1.293,.154,2.57,.24,titanium,S.rubber)
 b.tile(x,.854,0,1.093,2.451,steel,S.railSteel)
}
function slide(b:Batch,x:number,s:number,w:number,color:number){
 const a=x+w*.402,z=width*s
 b.box(a,1.329,z,.791,.965,.091,white,S.railSteel)
 b.box(a,2.882,z,.791,.241,.091,ironBlue,S.enamel)
 b.box(a,1.947,z,.791,.176,.101,ink,S.enamel)
 b.box(a,1.098,z+s*.053,.791,.368,.022,color,S.paint)
 for(const side of sides)b.box(a+side*.349,2.41,z,.089,.907,.092,ink,S.enamel)
 b.box(a-w*.371,1.836,z,.053,2.226,.136,amber,S.enamel)
 b.box(a+w*.357,1.477,z+s*.063,.046,.414,.054,ink,S.enamel)
}
export function carriage(line:number,unit?:number,label=panel){
 const ink=routeColors[line],outside=new Batch(),inside=new Batch(),glass=new Batch()
 const left=new Batch(),right=new Batch(),fixed=new Batch(),detail=new Batch(),windows=new Batch()
 for(let n=-1;n<=1;n++){
  if(unit!==undefined&&unit!==n)continue
  const x=unit===undefined?n*coachGap:0
  outside.place(x,0,0,0,()=>glass.place(x,0,0,0,()=>{
   spine(outside,ink,glass,label)
   if(n)outside.place(0,0,0,n<0?Math.PI:0,()=>glass.place(0,0,0,n<0?Math.PI:0,()=>cab(outside,glass,ink,n===1,label)))
  }))
  inside.place(x,0,0,0,()=>saloon(inside,line,label))
  detail.place(x,0,0,0,()=>bogies(detail))
  for(const a of carriageDoors)for(const side of sides){
   slide(side<0?left:right,x+a,-1,side,ink)
   slide(fixed,x+a,1,side,ink)
   for(const s of sides)windows.panel(x+a+side*.402,2.402,s*width,.644,.749,s>0?Math.PI:0,0x52727e,S.window)
  }
  if(n!==1)coupling(outside,x+.5*coachGap)
 }
 const names=[new Batch(),new Batch()]
 for(let i=0;i<2;i++){
  const face=names[i],tag=78+line*2+i
  const span=unit===undefined?coachGap:0
  if(unit===undefined||unit===1){
   label(face,span+9.603,3.142,0,1.71,.261,Math.PI*.5,tag)
   label(face,span+9.008,3.126,0,1.704,.337,-Math.PI*.5,tag)
  }
  if(unit===undefined||unit===-1)label(face,-span-9.008,3.091,0,1.854,.361,Math.PI*.5,tag)
 }
 const far=new Batch()
 for(const n of [-1,0,1]){
  if(unit!==undefined&&unit!==n)continue
  const x=unit===undefined?n*coachGap:0
  far.box(x,1.916,0,18.302,3.33,3.182,white,S.enamel)
  far.box(x,2.328,0,18.41,1.18,3.272,ink)
  far.box(x,1.04,0,18.38,.482,3.263,ink,S.strip)
  for(const s of sides)for(let i=-3;i<=3;i++)far.box(x+i*2.501,2.354,s*1.663,2.083,.832,.077,cream,S.tram)
  if(n){
   far.box(x+n*9.31,2.28,0,.486,1.5,3.017,titanium,S.window)
   for(const k of sides)far.box(x+n*9.33,1.38,k*1.11,.52,.321,.445,n<0?0xff4a2d:cream,S.neon)
  }
 }
 return {outside,glass,windows,left,right,fixed,detail,inside,names,far}
}
export function screenGate(leaf:number){
 const b=new Batch()
 for(const n of [-1,0,1])for(const a of carriageDoors){
  const x=n*coachGap+a+leaf*.407
  b.box(x,.397,0,.797,.782,.119,0x66757a,S.railSteel)
  b.box(x,.596,0,.795,.324,.135,0xa8b5b2,S.enamel)
  b.box(x,.897,0,.797,.115,.125,0x2c3947,S.enamel)
  b.box(x,.978,0,.797,.052,.119,amber,S.enamel)
  b.box(x-.366*leaf,.467,0,.056,.92,.151,ink)
 }
 return b
}
