import {Batch,V,tone} from './geometry'
import {A,artUV} from './homeMaterial'
import {walls,headers,insideHeight as H,fixtures} from './apartment'
import {RNG,TAU,sin,cos} from './math'
import {Finish,trophies} from './address'
import {Profile} from './save'
import {pot,plant,stem,mug,vase,frame,books,lamp,drawer,cushion,legs,pendant,half,ink,ivory,cream,umber,teal,red,gold,green,brass,peach,sides,cyan} from './homePieces'

function shell(b:Batch,f:Finish){
 const {trim,paint,wood,wash,tile}=f
 b.tile(-2.7,.008,1.8,15.966,15.116,0xd99b63,A.teak)
 b.tile(2.684,.017,-2.293,5.11,6.837,tile,A.tile)
 b.box(-2.7,H+.082,1.8,16.631,.164,15.811,0xffefd6,A.plaster)
 b.box(-2.7,H+.201,1.8,16.916,.156,16.038,paint,A.teak)
 b.box(-2.7,H+.303,1.8,16.698,.079,15.847,0x9d492c,A.roof)
 for(let i=-42;i<=42;i++)b.box(-2.7+i*.196,H+.366,1.8,.058,.061,15.839,0xb95836,A.base)
 for(const w of walls){
  const h=w.window?.858:H
  b.place(w.x,0,w.z,w.w>w.d?0:half,()=>{
   const t=Math.max(w.w,w.d)
   const base=w.x===-10.65||w.z===9.35||w.x===.136?paint:w.z===-5.75?wash:trim
   b.box(0,h*.5,0,t,h,.166,base,w.x===.136||w.z===1.37?A.wallpaper:A.plaster)
   b.box(0,.091,0,t+.01,.177,.223,wood,A.teak)
   b.box(0,.19,0,t+.006,.033,.245,trim,A.base)
   b.box(0,3.187,0,t,.298,.284,trim,A.plaster)
   b.box(0,3.025,0,t,.053,.334,wood,A.teak)
   b.box(0,2.894,0,t,.052,.211,paint,A.base)
   if(w.window){
    b.box(0,2.937,0,t,.801,.166,base,A.plaster)
    b.box(0,.874,0,t+.195,.11,.372,wood,A.teak)
    b.box(0,.937,0,t+.201,.039,.399,trim,A.base)
    b.box(0,2.572,0,t+.29,.149,.317,wood,A.teak)
    b.box(0,2.334,0,t,.066,.144,trim,A.teak)
    for(let k=1;k<t/.313;k++)b.box(-t*.5+k*.313,2.413,0,.028,.172,.096,trim)
    for(const s of sides){
     const u=s*(t*.5-.025)
     b.box(u,1.679,0,.12,1.693,.284,wood,A.teak)
     b.box(u-s*.105,1.702,0,.097,1.562,.182,tone(paint,.57))
     // Folded shutters, individual slats and brass hardware.
     for(const j of sides)b.place(u-s*.061,0,j*.093,s*j*-.702,()=>{
      b.box(-s*.143,1.686,0,.328,1.526,.076,paint,A.teak)
      for(let i=0;i<15;i++)b.box(-s*.143,1.007+i*.095,0,.26,.058,.113,tone(paint,1.219),A.teak)
      for(const y of [1.127,2.242])b.box(0,y,0,.062,.093,.147,gold,A.metal)
     })
    }
    if(t>2.21)b.box(0,1.698,0,.057,1.578,.113,trim)
   }else if(t>1.11){
    b.box(0,.894,0,t,.078,.202,base===paint?trim:paint,A.base)
    b.box(0,.836,0,t,.026,.209,brass,A.metal)
    const n=Math.ceil(t/.618)
    for(let i=0;i<n;i++){
     const k=(i+.5)*t/n-t*.5
     b.box(k,.503,0,t/n-.079,.512,.181,base===paint?tone(base,.78):tone(wash,.81),A.cane)
    }
   }
  })
 }
 for(const a of headers)b.place(a.x,0,a.z,a.w>a.d?0:half,()=>{
  const t=Math.max(a.w,a.d)
  b.box(0,3.052,0,t,H-2.766,.194,paint,A.teak)
  for(const s of sides){
   b.box(s*(t*.5+.042),H*.5,0,.125,H,.295,wood,A.teak)
   b.box(s*(t*.5+.04),2.497,0,.192,.198,.331,trim,A.teak)
   b.beam([s*(t*.5-.008),2.202,0],[s*(t*.5-.397),2.553,0],.088,wood,A.teak,.202)
  }
  b.box(0,2.596,0,t+.214,.158,.363,wood,A.teak)
  b.box(0,2.777,0,t+.212,.093,.301,trim,A.teak)
  const n=Math.floor(t/.3)
  for(let i=0;i<n;i++){
   const x=(i+.5)*t/n-t*.5
   b.ring([x,2.689,0],.117,.035,brass,A.metal,6,true,0,TAU,.812)
   b.box(x,2.698,0,.05,.066,.051,trim,A.base)
  }
 })
 frame(b,5.427,1.903,2.533,1.095,.548,half,2,false,wood)
 frame(b,-4.631,1.877,.309,1.472,.873,half,14,false,wood)
}

// Bedroom facing the north windows.
function bedroom(b:Batch,f:Finish){
 const {wash,trim,wood,paint}=f
 b.tile(-7.782,.018,-2.217,4.857,2.661,cream,A.rug,0,artUV(9))
 b.place(-7.591,0,-3.601,0,()=>{
  legs(b,2.395,.28,3.2,ink,.109)
  b.box(0,.322,0,2.486,.312,3.296,wood,A.teak)
  b.box(0,.638,-1.622,2.563,1.236,.19,wood,A.teak)
  for(let i=-4;i<=4;i++)b.box(i*.268,.811,-1.511,.25,.796,.066,trim,A.cane)
  cushion(b,0,.587,0,2.422,.323,3.24,cream,true)
  cushion(b,0,.78,.434,2.524,.154,2.41,wash,true)
  cushion(b,0,.814,-.726,2.54,.23,.343,cream,false)
  for(const s of sides){
   cushion(b,s*.592,.851,-1.177,1.107,.251,.573,ivory,true,s*.064)
   cushion(b,s*.867,1.051,-1.238,.512,.346,.278,paint,true,s*.239)
   b.box(s*1.23,.619,.481,.071,.354,2.212,wash,A.cloth)
  }
  b.tile(0,.882,.846,2.49,.799,ivory,A.rug,0,artUV(1))
  for(const z of [.451,1.243])b.box(0,.892,z,2.51,.021,.026,gold,A.cloth)
 })
 for(const s of sides)b.place(-7.591+s*1.787,0,-4.714,Math.PI,()=>{
  drawer(b,0,0,0,.786,.698,.706,f,1,2)
  lamp(b,0,.698,0,.933,ivory,.225)
 })
 b.place(-10.105,0,-.447,half,()=>{
  b.box(0,1.279,.012,3.101,2.418,.91,umber,A.teak)
  for(let i=-1;i<=1;i++){
   const open=i===0
   if(open){
    b.box(0,1.27,.402,.988,2.21,.09,0x251e26)
    b.beam([-.45,2.152,.028],[.45,2.152,.028],.042,gold,A.metal)
    for(let j=-3;j<=3;j++)b.place(j*.127,1.913,-.047,half-.28,()=>{
     b.tube([0,.059,0],[0,.271,0],.012,ivory,A.base,5)
     for(const s of sides)b.beam([0,.105,0],[s*.29,.004,0],.029,wood,A.teak)
     b.box(0,-.347,0,.47,.748,.103,[teal,red,cream,wash,0xdbb245,0x85485d,paint][j+3],A.cloth)
     b.box(0,.003,0,.613,.161,.132,[teal,red,cream,wash,0xdbb245,0x85485d,paint][j+3],A.cloth)
    })
    drawer(b,0,.03,0,.96,.603,.811,f,1,2,true)
   }else{
    b.box(i*1.018,1.256,-.451,1.013,2.337,.081,wood,A.teak)
    for(const y of [.694,1.791]){
     b.box(i*1.018,y,-.508,.863,1.015,.052,trim,A.cane)
     b.box(i*1.018,y,-.543,.796,.942,.037,wash,A.cane)
    }
    b.box(i*.666,1.236,-.588,.071,.464,.1,brass,A.metal)
   }
  }
  b.box(0,2.477,0,3.185,.115,1.017,wood,A.teak)
 })
 b.place(-5.226,0,-2.399,-half,()=>{
  drawer(b,0,0,0,1.79,1.009,.699,f,2,3)
  b.oval(-.1,1.761,.295,.673,.64,.051,brass,A.metal,24,10)
  b.oval(-.1,1.761,.259,.622,.597,.046,0x9ab7c3,A.glass,24,10)
  vase(b,-.518,1.009,0,.912,paint)
  for(let i=0;i<3;i++)b.cyl(.317+i*.134,1.118,0,.049,.221,i%2?cream:peach,A.base,9)
 })
 pendant(b,-7.783,-2.636,.967,trim)
 frame(b,-8.384,1.806,1.235,2.123,1.091,0,11,false,wood)
}

function studio(b:Batch,f:Finish,r:RNG){
 b.place(-2.359,0,-4.963,Math.PI,()=>{
  legs(b,3.465,.776,1.153,umber,.093)
  drawer(b,-1.239,0,0,.761,.802,1.027,f,1,3)
  b.box(0,.815,0,3.469,.077,1.137,f.wood,A.teak)
  b.box(.04,.862,.107,1.352,.013,.522,f.paint,A.cloth)
  b.box(-.273,.954,.233,.069,.261,.083,ink,A.metal)
  frame(b,-.273,1.365,.196,1.11,.572,0,10,true,ink)
  b.box(-.275,.896,-.194,.799,.034,.237,ivory,A.base)
  for(let j=0;j<4;j++)for(let i=0;i<14;i++)b.box(-.642+i*.057,.922,-.256+j*.05,.049,.016,.043,j===0?f.paint:0x33414d)
  b.oval(.328,.896,-.186,.054,.04,.089,teal,A.base,8,4)
  for(const s of sides){
   const x=-.276+s*.782
   b.box(x,1.038,.236,.238,.382,.281,ink)
   for(let i=0;i<2;i++)b.tube([x,.969+i*.154,.091],[x,.969+i*.154,.077],i?.042:.089,i?ivory:gold,A.metal,12)
  }
  b.box(1.389,.957,-.091,.404,.204,.251,umber,A.teak)
  for(let i=0;i<8;i++)b.cyl(1.29+r.next()*.184,1.097,r.range(-.132,-.055),.009,.287,r.pick([red,green,peach,cream]),A.base,5)
  frame(b,1.075,1.292,.337,.935,.523,-.18,0,false,umber)
  mug(b,-1.329,.858,-.314,.091,f.wash)
  lamp(b,-1.422,.861,.168,.824,f.accent,.191)
 })
 b.place(-2.106,0,-3.799,.223,()=>{
  legs(b,.712,.49,.678)
  cushion(b,0,.514,0,.717,.14,.668,f.fabric)
  for(const s of sides)b.beam([s*.251,.496,.291],[s*.272,1.115,.338],.048,f.wood,A.teak)
  cushion(b,0,1.061,.319,.721,.368,.108,f.wash,true)
 })
 for(const s of sides)b.place(s===1?-4.337:-.221,0,s===1?-2.568:-1.817,s*half,()=>{
  const w=s===1?2.84:3.012,h=s===1?2.199:2.122,d=.529
  b.box(0,h*.5,.233,w,h,.074,s===1?f.paint:0x263237,A.teak)
  for(let j=0;j<4;j++)b.box(0,.145+j*.619,0,w,.068,d,f.wood,A.teak)
  for(const j of sides)b.box(w*.489*j,h*.5,0,.073,h,d,f.wood,A.teak)
  if(s===1){
   for(let i=0;i<3;i++)books(b,-.298,.182+i*.619,.048,1.983,r,.409)
   for(let j=0;j<3;j++){
    b.box(1.058,.387+j*.619,.029,.474,.403,.399,ivory,A.base)
    b.panel(1.058,.387+j*.619,-.181,.461,.396,0,ivory,A.print,artUV(6+j))
   }
   plant(b,.864,2.036,-.017,.816,0,ivory)
   vase(b,-.78,2.034,0,1.017,peach)
  }else{
   for(const x of [-.49,.49])b.box(x,1.012,0,.046,1.904,d-.019,f.wood,A.teak)
   for(const i of [0,1,2]){
    b.box(0,.728+i*.619,-.216,w-.147,.014,.037,0xffc77a,A.light)
    for(const x of [-.906,0,.906]){
     b.cyl(x,.2+i*.619,0,.19,.042,ink,A.metal,14)
     b.box(x,.192+i*.619,-.243,.343,.066,.041,brass,A.metal)
    }
   }
   b.box(0,2.103,0,w+.033,.093,d+.034,f.trim,A.teak)
  }
 })
}

export function collection(b:Batch,a:Profile,only?:number){
 b.place(-.221,0,-1.817,-half,()=>{
  trophies(a).forEach(({earned,color:c},i)=>{
   if(only===undefined?!earned:i!==only)return
   b.place((i%3-1)*.906,.22+(2-Math.floor(i/3))*.619,0,0,()=>{
    b.cyl(0,.027,0,.163,.054,gold,A.metal,12,.131)
    b.cyl(0,.092,0,.063,.083,brass,A.metal,10)
    if(i===0||i===4){
     b.tube([0,.267,-.042],[0,.267,.042],.166,c,A.metal,22)
     b.ring([0,.267,-.047],.143,.012,ink,A.base,24,true)
     if(!i)b.tube([0,.267,-.071],[0,.267,-.046],.067,ink,A.base,12)
     else for(let k=-1;k<=1;k++){
      b.box(.049*k,.267,-.066,.013,k===0?.188:.132,.01,red)
      b.box(0,.267+.051*k,-.066,k===0?.16:.11,.011,.01,red)
     }
    }else if(i===1||i===6){
     for(const s of sides)for(let k=0;k<3;k++)stem(b,0,.126,0,s*(half+k*.681),.322,.19+k*.024,.149,c)
    }else if(i===2){
     b.box(0,.162,0,.642,.13,.211,ink)
     for(let j=0;j<3;j++)b.box(.018*j,.237+j*.052,0,.518-j*.101,.049,.185,c)
     b.box(.097,.371,0,.098,.083,.114,peach)
    }else if(i===8){
     b.box(0,.219,0,.384,.233,.175,c,A.metal);b.box(-.055,.377,0,.173,.078,.118,ink)
     b.tube([0,.22,-.152],[0,.22,.02],.094,ink,A.base,16)
    }else if(i===7){
     b.oval(0,.182,0,.123,.077,.102,c,A.metal)
     for(let j=-1;j<=1;j++)b.oval(.134*j,.36-.043*Math.abs(j),0,.051,.07,.056,c,A.metal,8,5)
    }else{
     b.cyl(0,.254,0,.069,.249,c,A.metal,12,.17)
     for(const s of sides)b.ring([s*.117,.281,0],.093,.021,gold,A.metal,12,true)
    }
   })
  })
 })
}

function kitchen(b:Batch,f:Finish){
 b.place(4.336,0,-4.999,Math.PI,()=>{
  b.box(0,1.142,0,1.194,2.234,1.046,tone(f.paint,.76),A.base)
  for(const [y,h] of [[.795,1.467],[1.903,.687]]){
   b.box(0,y,-.523,1.145,h,.122,f.wash,A.base)
   b.box(.446,y,-.634,.045,.461,.13,brass,A.metal)
  }
  for(let k=0;k<3;k++)b.box(-.278+.191*k,1.311-k*.093,-.598,.069,.081,.022,[red,gold,teal][k])
  b.panel(-.202,1.884,-.592,.438,.261,0,ivory,A.print,artUV(0))
 })
 b.place(2.031,0,-5.176,Math.PI,()=>{
  drawer(b,0,0,0,3.246,1.029,.851,f,5,2,true)
  b.box(.009,1.041,0,1.318,.017,.727,0xa9b8b4,A.metal)
  b.box(.009,1.057,0,1.201,.017,.581,0x495866,A.metal)
  b.cyl(0,1.281,.361,.038,.471,brass,A.metal)
  b.box(0,1.509,.18,.059,.055,.411,brass,A.metal)
  b.cyl(0,1.459,-.023,.042,.104,brass,A.metal)
  plant(b,1.229,1.039,.098,.688,2,ivory)
  mug(b,-1.076,1.042,-.1,.081,peach)
 })
 b.place(4.681,0,-2.147,-half,()=>{
  drawer(b,0,0,0,4.313,1.027,.769,f,6,2,true)
  b.box(1.386,1.038,-.026,1.271,.026,.666,ink,A.base)
  for(const s of sides){
   b.cyl(1.393+.297*s,1.069,-.026,.231,.03,0x303d40,A.metal,16)
   b.ring([1.393+.297*s,1.092,-.026],.167,.013,brass,A.metal,18)
  }
  b.cyl(1.087,1.188,0,.189,.189,green,A.metal,12)
  b.cyl(1.087,1.306,0,.201,.043,ivory,A.metal,12,.081)
  b.cyl(1.087,1.348,0,.061,.056,umber,A.base)
  for(let i=0;i<4;i++){
   const x=-1.821+.238*i
   b.cyl(x,1.201,.068,.103,.337,i%2?f.paint:f.trim,A.base,12)
   b.cyl(x,1.38,.068,.113,.051,gold,A.metal,12)
   b.panel(x,1.187,-.036,.119,.078,0,ivory,A.print,artUV(4+i%3))
  }
 })

 b.place(1.883,0,-.577,0,()=>{
  drawer(b,0,0,0,2.289,1.026,1.166,f,3,3)
  b.tile(0,1.039,0,2.376,1.235,f.tile,A.tile)
  b.box(.201,1.14,.029,.681,.211,.381,teal,A.metal)
  b.box(.201,1.369,.139,.671,.626,.168,0x19343a)
  b.box(.201,1.641,-.027,.672,.211,.481,f.fabric,A.metal)
  for(let i=0;i<3;i++){
   b.tube([i*.14+.043,1.641,-.28],[i*.14+.043,1.641,-.233],.034,ivory,A.light,10)
   b.cyl(i*.168+.041,1.482,-.109,.044,.104,ink,A.metal)
  }
  mug(b,.125,1.25,-.068,.079,ivory)
  mug(b,.938,1.039,-.167,.083,f.paint)
  b.cyl(-.651,1.079,0,.364,.087,ivory,A.base,16,.389)
  for(let i=0;i<7;i++){
   const x=-.651+.151*sin(i*2.173),y=1.158+i*.031,z=.158*cos(i*2.173)
   b.oval(x,y,z,.106,.109,.105,i%3?peach:green,A.leaf,8,4)
  }
 })
 for(const s of sides){
  b.place(1.883+s*.646,0,.474,0,()=>{
   legs(b,.381,.609,.387,umber,.051)
   b.ring([0,.239,0],.232,.023,brass,A.metal,14)
   b.cyl(0,.685,0,.284,.137,f.fabric,A.cloth,18,.281)
  })
  pendant(b,1.883+.633*s,-.576,.716,f.trim)
 }
 frame(b,.291,1.883,-2.542,2.059,1.095,half,11,false,f.wood)
 b.place(2.617,0,6.843,0,()=>{
  b.cyl(0,.381,0,.363,.755,umber,A.teak,12,.136)
  b.cyl(0,.774,0,.873,.098,f.wood,A.teak,32,.908)
  b.tile(0,.829,0,.74,1.44,cream,A.rug,0,artUV(15))
  for(const s of sides){
   b.cyl(s*.56,.836,0,.211,.022,ivory,A.base,16,.218)
   b.cyl(s*.56,.878,0,.13,.071,f.paint,A.base,16,.182)
   mug(b,s*.376,.83,.431*s,.064,ivory)
   b.place(1.11*s,0,0,-half*s,()=>{
    legs(b,.571,.464,.578)
    cushion(b,0,.521,0,.582,.145,.529,f.fabric)
    for(const k of sides)b.box(.225*k,.785,.23,.061,.588,.071,f.wood,A.teak)
    b.box(0,.971,.241,.499,.252,.059,f.trim,A.cane)
   })
  }
  vase(b,0,.831,0,.982,f.trim)
 })
 pendant(b,2.617,6.843,1.289,f.paint)
}

function lounge(b:Batch,f:Finish,r:RNG){
 const {wood,trim,paint,fabric}=f
 b.tile(-7.401,.022,5.36,5.034,4.76,cream,A.rug,0,artUV(1))
 b.place(-5.259,0,5.555,-half,()=>{
  legs(b,4.039,.301,1.374,ink,.131)
  cushion(b,0,.296,0,4.183,.302,1.428,tone(fabric,.73))
  for(let k=-1;k<=1;k++){
   cushion(b,1.222*k,.467,-.158,1.206,.269,1.091,fabric,true)
   cushion(b,1.222*k,.83,.484,1.214,.782,.395,fabric,true)
  }
  for(const s of sides){
   cushion(b,1.942*s,.608,-.044,.334,.464,1.412,tone(fabric,.969),true)
   cushion(b,s*1.472,.828,.111,.54,.596,.241,s===1?f.wash:trim,true,s*.249)
   cushion(b,s*1.028,.771,.09,.417,.432,.263,paint,true,-s*.17)
  }
 })
 lamp(b,-5.416,0,8.239,2.027,trim,.321)
 b.place(-7.657,0,5.441,half,()=>{
  legs(b,2.062,.406,.941)
  b.box(0,.419,0,2.165,.114,.948,wood,A.teak)
  b.tile(0,.48,0,1.902,.804,trim,A.cane)
  mug(b,.637,.479,.184,.081,paint)
  b.box(.396,.516,-.194,.391,.053,.248,umber,A.base,-.145)
  b.tile(.396,.551,-.194,.391,.249,cream,A.print,-.145,artUV(14))
  vase(b,-.64,.481,.036,.734,cream)
 })
 b.place(-10.087,0,5.367,half,()=>{
  drawer(b,0,0,0,4.014,.688,.794,f,6,1)
  frame(b,0,1.838,.364,2.919,1.604,0,0,true,0x17202b)
  b.box(0,.788,-.177,1.692,.119,.156,ink)
  b.box(0,.801,-.261,.146,.011,.021,cyan,A.light)
  plant(b,-1.674,.69,.037,.87,1,teal)
  books(b,1.634,.687,-.053,.624,r,.324)
  for(const s of sides)b.box(1.583*s,1.776,.366,.043,1.11,.039,0x80efed,A.light)
 })
 b.place(-9.683,0,8.288,half+.216,()=>{
  b.box(0,.846,0,.823,1.585,.829,umber,A.teak)
  b.box(0,.853,-.411,.723,1.487,.043,ink)
  for(const y of [.49,1.102,1.421]){
   const r=y>.55?y>1.3?.073:.184:.286
   b.tube([0,y,-.469],[0,y,-.42],r,0x283845,A.base,18)
   b.ring([0,y,-.467],r,.018,gold,A.metal,26,true)
   b.oval(0,y,-.465,r*.419,r*.419,.08,ink,A.base)
  }
  plant(b,0,1.647,0,.848,1,trim)
 })

 b.place(-8.588,0,1.914,Math.PI,()=>{
  drawer(b,0,0,0,2.566,.848,.683,f,4,2)
  b.box(.086,.92,0,1.031,.138,.634,umber,A.teak)
  b.cyl(.165,1.014,0,.309,.048,ink,A.metal,28)
  for(const r of [.211,.251,.28])b.ring([.165,1.043,0],r,.011,0x344448,A.metal,24)
  b.cyl(.165,1.05,0,.087,.026,red,A.base,16)
  b.cyl(.165,1.076,0,.014,.044,brass,A.metal,9)
  b.beam([-.281,1.141,.216],[-.028,1.083,-.018],.036,cream,A.metal)
  b.box(-.261,1.068,.207,.106,.117,.11,gold,A.metal)
  for(const s of sides)frame(b,.921*s,1.223,.091,.542,.531,.111*s,s===1?14:7)
  frame(b,0,2.257,.364,2.047,1.124,0,7,false,wood)
 })
 b.place(4.806,0,1.544,-half,()=>{
  drawer(b,0,0,0,2.276,.936,.568,f,3,2,true)
  lamp(b,-.79,.942,0,.853,f.accent,.209)
  plant(b,.81,.942,0,.663,2,paint)
  frame(b,0,1.928,.312,1.92,.945,0,2,false,wood)
  b.box(.012,.976,.047,.568,.063,.386,umber,A.teak)
  b.tile(.012,1.014,.047,.559,.37,cream,A.print,0,artUV(15))
 })
 for(const q of fixtures)if(q.tag==='pot'&&q.x>-.1&&q.z<9)plant(b,q.x,0,q.z,1.525,1,trim)
 b.tile(-.805,.024,8.198,1.549,1.212,cream,A.rug,0,artUV(9))
 cushion(b,-.741,.139,8.397,1.037,.223,.792,f.fabric,true)
 for(const s of sides)b.oval(-.748+.421*s,.24,8.401,.113,.144,.395,f.fabric,A.cloth)
 b.oval(-.744,.261,8.679,.44,.152,.113,fabric,A.cloth)
 pot(b,.104,.016,8.361,.138,.102,teal)
}
export function rooms(b:Batch,f:Finish){
 const r=new RNG(10853)
 shell(b,f);bedroom(b,f);studio(b,f,r);kitchen(b,f);lounge(b,f,r)
}
export function fan(b:Batch){
 b.cyl(0,.269,0,.036,.59,ink,A.metal,10)
 b.cyl(0,.029,0,.174,.176,umber,A.teak,14)
 b.oval(0,-.083,0,.141,.092,.139,0xffdc8e,A.light)
 for(let i=0;i<5;i++)b.place(0,0,0,i*TAU/5,()=>{
  b.beam([0,0,0],[0,0,-.47],.051,brass,A.metal)
  b.quad([-.114,.042,-.306],[.061,-.021,-.328],[.141,-.04,-1.22],[-.114,.013,-1.16],0x925235,A.teak)
  b.beam([-.114,.042,-.306],[-.114,.013,-1.16],.031,0x61402d,A.teak)
 })
}
