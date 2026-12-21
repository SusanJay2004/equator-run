import {Batch,S,type V} from './geometry'
import {cos,sin,TAU} from './math'
import {DETAIL,FINE,GROUND} from './render'
import type {StreetBuilder} from './roads'
import {appliances} from './fleetYard'
import {garageFloor,station} from './firePlot'

const brick=0xc95b40,umber=0x9a402d,glaze=0x943428,white=0xffedce,ash=0xd9c5a3,slate=0x293f46
const pine=0x10514e,grass=0x19615b,dark=0x102333,cyan=0x65dfeb,red=0xed3024,gold=0xf4b139
const lining=0xffd396,glass=0x3c6371,iron=0x395055,cream=0xffedbb,pi=Math.PI
const front=12.25,top=7.64

// Local +Z faces the boulevard. Fill the curved spandrels right to the
// cream fascia so the openings stay open from either side.
function arch(b:Batch,m:Batch,x:number,y:number,z:number,w:number,rise:number,cap:number,depth:number,parts:number){
 const p=(i:number,r:number,extra=0):V=>[x+(w*.5+r)*cos(i*pi/parts),y+(rise+r)*sin(i*pi/parts),z+extra]
 for(let i=0;i<parts;i++){
  const l=p(i,0),r=p(i+1,0),edge=p(i,0,-depth),other=p(i+1,0,-depth)
  b.quad(l,[l[0],cap,z],[r[0],cap,z],r,brick,S.brick,[l[0],l[1],r[0],cap])
  b.quad(other,[r[0],cap,z-depth],[l[0],cap,z-depth],edge,ash)
  b.quad(l,r,other,edge,ash,S.stucco)
  const a=i+.022,c=i+.978
  const outer=.052*w+((parts>>1)===i?.111:0)
  const inner=-.006*w
  const t=.115+((parts>>1)===i?.057:0)
  m.quad(p(a,inner,t),p(a,outer,t),p(c,outer,t),p(c,inner,t),i%2?white:0xf7dfbb,S.stucco)
  m.quad(p(a,inner,t),p(c,inner,t),p(c,0),p(a,0),ash)
  m.quad(p(a,outer,t),p(a,outer),p(c,outer),p(c,outer,t),white)
  m.beam(p(i,outer+.047,.071),p(i+1,outer+.047,.071),.049,0x743d32)
 }
}

function pitched(b:Batch,t:Batch,x:number,z:number,y:number,w:number,d:number,h:number){
 const a=w*.5,c=d*.5,r=Math.max(.01,a-.82*c)
 for(const s of [-1,1]){
  const p:V=[x-r,y+h,z],q:V=[x+r,y+h,z],l:V=[x-a,y,z+s*c],k:V=[x+a,y,z+s*c]
  b.quad(l,k,q,p,glaze,S.tileRoof,[0,0,w,c])
  b.tri([x+s*a,y,z-c],[x+s*a,y,z+c],[x+s*r,y+h,z],umber,S.brick)
  b.box(x,y-.084,z+s*c,w+.19,.223,.316,slate)
  b.box(x+s*a,y-.084,z,.242,.223,d,slate)
  t.tube(l,p,.145,0xe18a50,0,7);t.tube(k,q,.145,0xe18a50,0,7)
 }
 b.tube([x-r-.135,y+h,z],[x+r+.135,y+h,z],.213,0xcf663f,0,9)
}

// Recessed stair lights and timber sashes. Faces can be rotated as a
// complete unit on the upper galleries and the clock tower.
function sash(m:Batch,f:Batch,x:number,y:number,z:number,w:number,h:number,bright=false,bars=true){
 const half=w*.5
 m.box(x,y,z+.089,w+.339,h+.32,.215,white,S.stucco)
 m.box(x,y,z+.212,w+.009,h+.031,.128,pine)
 m.box(x,y,z+.291,w-.23,h-.22,.051,bright?0xf7b864:glass,bright?S.strip:S.window)
 for(const s of [-1,1]){
  m.box(x,y+s*(h*.5+.17),z+.203,w+.586,.187,.507,s>0?white:ash,S.stucco)
  m.box(x+s*(half+.21),y,z+.191,.108,h+.14,.218,ash,S.stucco)
 }
 m.box(x,y,z+.359,.108,h,.106,pine)
 m.box(x,y+h*.17,z+.359,w,.116,.107,pine)
 if(bars){
  for(const r of [-.29,.293])f.box(x+w*r,y,z+.356,.047,h,.049,grass)
  for(const r of [-.303,-.069,.339])f.box(x,y+h*r,z+.357,w,.049,.048,grass)
  if(!bright)for(const s of [-1,1]){
   f.box(x+s*.208,y,z+.432,.04,.28,.045,gold,S.gilt)
  }
 }
}
function finial(b:Batch,x:number,y:number,z:number){
 b.cyl(x,y+.349,z,.081,.818,pine,0,9,.048)
 b.oval(x,y+.824,z,.142,.194,.142,0xffc563,S.gilt,9,7)
}

function tower(b:Batch,m:Batch,f:Batch,x:number,z:number){
 const side=(a:number,fn:()=>void)=>{
  // Geometry for each orientation is emitted into one temporary frame.
  m.place(x,0,z,a,()=>f.place(x,0,z,a,fn))
 }
 b.box(x,19.35,z,9.72,13.7,9.72,brick,S.brick)
 for(const i of [-1,1])for(const j of [-1,1]){
  const xx=x+i*4.582,zz=z+j*4.582
  b.box(xx,19.992,zz,.956,13.32,.956,white,S.stucco)
  b.box(xx,27.81,zz,.641,3.557,.641,white,S.stucco)
  m.box(xx,25.35,zz,1.25,.734,1.25,ash,S.stucco)
  m.box(xx,29.32,zz,.859,.659,.859,ash,S.stucco)
 }
 for(const y of [14.5,16.27,21.46,25.64,26.13,29.48,30.12]){
  b.box(x,y,z,y>25?10.94:10.24,.305,y>25?10.94:10.24,white,S.stucco)
  m.box(x,y+.214,z,10.32,.113,10.32,glaze,S.brick)
 }
 b.box(x,27.811,z,6.84,3.32,6.84,slate)
 for(let j=0;j<4;j++)side(j*pi*.5,()=>{
  for(const a of [-1,0,1]){
   sash(m,f,a*2.443,18.824,4.862,1.398,3.414,j===2&&a===0,false)
   m.box(2.351*a,27.755,4.613,.471,3.431,.479,white,S.stucco)
  }
  for(const a of [-1,1])for(const t of [-1,1]){
   const u=a*1.172+t*2.342
   for(let i=0;i<10;i++)f.box(u,26.599+i*.271,4.536,1.84,.137,.45,pine)
  }
  m.tube([0,23.716,4.86],[0,23.716,5.15],1.812,0xfce7ab,S.strip,40)
  m.ring([0,23.716,5.179],1.804,.23,pine,S.enamel,44,true)
  m.ring([0,23.716,5.233],1.621,.068,0xdd9240,S.gilt,44,true)
  for(let i=0;i<60;i++){
   const p=(r:number):V=>[r*sin(i*TAU/60),23.716+r*cos(i*TAU/60),5.207]
   f.beam(p(1.54),p(i%5?1.47:1.236),i%5?.034:.12,slate)
  }
  m.oval(0,23.716,5.36,.134,.134,.117,glaze,S.gilt)
 })
 pitched(b,m,x,z,30.352,11.6,11.6,3.74)
 b.cyl(x,34.757,z,.106,2.19,slate)
 finial(m,x,35.84,z)
}

function gallery(b:Batch,m:Batch,f:Batch){
 b.box(0,10.506,0,44.32,5.834,24.5,brick,S.brick)
 for(const y of [7.52,8.09,12.673,13.439]){
  b.box(0,y,0,44.83,.283,25.27,white,S.stucco)
  m.box(0,y-.214,0,44.47,.098,24.89,ash,S.stucco)
 }
 pitched(b,m,0,0,13.692,45.32,26.19,3.782)
 for(const s of [-1,1]){
  const x=s*29.76
  b.box(x,6.815,0,15.42,13.361,25,brick,S.brick)
  for(const a of [-1,1])for(const k of [-1,1]){
   const q=x+7.331*a,z=k*12.11
   b.box(q,6.768,z,1.04,13.293,1.083,white,S.stucco)
   for(let i=0;i<18;i++)f.box(q,1.21+i*.632,z,1.17,.182,1.218,ash,S.stucco)
  }
  for(const y of [.871,5.515,6.11,7.72,12.57,13.507]){
   b.box(x,y,0,15.94,.29,25.573,white,S.stucco)
   m.box(x,y-.231,0,15.712,.136,25.37,ash,S.stucco)
  }
  pitched(b,m,x,0,13.781,16.642,26.31,3.173)
  for(const a of [0,pi])m.place(x,0,0,a,()=>f.place(x,0,0,a,()=>{
   for(let i=-1;i<=1;i++){
    sash(m,f,i*4.316,3.057,12.5,2.406,3.196,(i+s)%3===0)
    sash(m,f,i*4.316,10.216,12.5,2.214,3.688,s>0&&i!==1)
   }
  }))
  const turn=s>0?-pi*.5:pi*.5
  m.place(x,0,0,turn,()=>f.place(x,0,0,turn,()=>{
   for(let i=-2;i<=2;i++){
    sash(m,f,i*4.7,3.07,7.714,2.667,3.57,i===0)
    sash(m,f,i*4.7,10.204,7.714,2.326,3.675,i===2||i===-1)
   }
  }))
  b.box(s*12.62,3.837,-11.75,17.82,7.395,1.23,0xc5b893,S.stucco)
  for(const u of [3.79,21.48]){
   const d=u===3.79?1.36:1.51
   b.box(s*u,3.872,0,d,7.52,24.493,brick,S.brick)
  }
  b.box(s*12.62,3.869,11.644,1.46,7.393,1.197,brick,S.brick)
 }
 for(let j=0;j<2;j++){
  const turn=j*pi
  b.place(0,0,0,turn,()=>m.place(0,0,0,turn,()=>f.place(0,0,0,turn,()=>{
   for(let i=-6;i<=6;i++){
    const x=i*3.226
    if(i&&!(Math.abs(i)===1&&!j))sash(m,f,x,10.462,front,1.837,2.724,i===-4||i===2||i===6)
    if(!i||(!j&&Math.abs(i)===1))continue
    m.box(x,12.342,front+.209,2.171,.128,.398,ash,S.stucco)
    f.box(x,12.139,front+.185,.23,.376,.367,white,S.stucco)
   }
   if(j){
    for(const s of [-1,1]){
     for(let i=0;i<4;i++)sash(m,f,s*(6.257+i*4.148),3.899,12.384,2.38,3.55,i===1)
     m.box(s*12.49,.75,12.457,17.333,.963,.341,brick,S.brick)
     m.box(s*12.49,1.331,12.537,17.295,.165,.561,white,S.stucco)
     m.box(s*12.49,6.535,12.467,17.541,.222,.387,ash)
    }
   }
   arch(b,m,0,4.657,front,6.237,2.254,top,1.14,19)
   if(!j)for(const sign of [-1,1]){
    arch(b,m,sign*8.18,4.711,front,7.511,2.117,top,1.207,21)
    arch(b,m,sign*17.022,4.711,front,7.472,2.117,top,1.207,21)
   }
   for(const s of [-1,1])for(const offset of [3.79,12.62,21.48]){
    const x=s*offset
    m.box(x,2.046,front+.058,1.027,3.825,.31,white,S.stucco)
    for(const y of [.633,1.151,4.474,4.722]){
     m.box(x,y,front+.074,1.335,y===.633?.801:.189,.511,y===.633?ash:white,S.stucco)
    }
    m.box(x,3.91,front+.095,1.174,1.081,.385,ash,S.stucco)
    m.box(x,2.947,front+.305,.195,.591,.242,iron)
    f.beam([x,3.192,front+.371],[x,3.494,front+.857],.065,pine)
    f.beam([x,3.487,front+.857],[x,3.282,front+.857],.053,iron)
    m.cyl(x,3.073,front+.857,.159,.472,lining,S.lamp,8,.211)
    m.cyl(x,3.375,front+.857,.286,.132,pine,0,8,.087)
    m.cyl(x,2.817,front+.857,.195,.102,iron,0,8,.165)
    for(const v of [-1,1])f.box(x+.14*v,3.057,front+.977,.031,.481,.045,iron)
   }
  })))
 }
 // Central curved pediment with medallion and a projecting sign tablet.
 b.box(0,12.478,front-.239,9.58,3.754,1.279,brick,S.brick)
 for(const s of [-1,1]){
  b.box(s*4.682,11.53,front+.319,.684,6.033,.489,white,S.stucco)
  m.box(s*4.682,14.42,front+.311,.991,.391,.873,ash,S.stucco)
  finial(m,s*4.682,14.621,front+.31)
  const p:V=[s*4.891,14.658,front+.63],q:V=[0,16.944,front+.63]
  b.tri(p,q,[0,13.51,front+.626],brick,S.brick)
  b.tri(p,[0,13.51,front+.626],[s*4.891,13.51,front+.626],brick,S.brick)
  b.beam(p,q,.439,white,S.stucco,.454)
  m.beam([p[0],p[1]-.413,p[2]],[q[0],q[1]-.413,q[2]],.139,white,S.stucco)
 }
 b.box(0,10.635,front+.367,8.771,4.667,.496,white,S.stucco)
 b.box(0,10.655,front+.641,8.21,4.122,.18,pine)
 for(const y of [8.355,12.929])m.box(0,y,front+.691,9.541,.253,.555,ash,S.stucco)
 m.tube([0,14.42,front+.574],[0,14.42,front+.854],1.304,glaze,S.enamel,36)
 m.ring([0,14.42,front+.884],1.291,.149,white,S.stucco,36,true)
 for(let i=0;i<8;i++)f.beam([0,14.412,front+.929],[.925*cos(i*.7854),14.412+.925*sin(i*.7854),front+.929],.282,gold,S.gilt)
 m.oval(0,14.42,front+1.07,.41,.581,.129,cream,S.strip)
 tower(b,m,f,-29.76,5.24)
}

// Open bays. Each locker has its own coat, reflective tape, boots and
// helmet. No full room is hidden behind a solid door.
function equipment(m:Batch,f:Batch){
 for(let i=0;i<7;i++){
  const x=1.128*(i-3)
  m.box(x,1.511,-10.718,1.042,2.542,.725,iron)
  m.box(x,1.52,-10.344,.897,2.391,.048,dark)
  for(const y of [.791,2.216])m.box(x,y,-10.145,.974,.068,.415,0x748990)
  // Two boots and a long coat on the hook.
  for(const s of [-1,1]){
   f.oval(x+s*.156,.378,-10.066,.119,.111,.253,0x162936,0,7,4)
   f.cyl(x+s*.156,.558,-10.177,.128,.392,0x202a36,0,8,.144)
   f.cyl(x+s*.156,.703,-10.177,.146,.061,gold,0,8)
   f.tube([x+s*.241,1.992,-10.132],[x+s*.331,1.224,-10.024],.119,slate,0,7,.105)
   f.tube([x+s*.31,1.339,-10.04],[x+s*.302,1.408,-10.066],.123,gold,0,7,.125)
  }
  m.box(x,1.49,-10.133,.573,1.122,.289,0x343b45)
  for(const y of [1.114,1.578])f.box(x,y,-9.981,.582,.104,.026,0xe8f565,S.strip)
  f.box(x,1.479,-9.954,.019,1.094,.024,0xb6c7c7)
  const c=i===3?white:i%3?gold:red
  m.oval(x,2.344,-10.148,.206,.222,.255,c,S.enamel,10,6)
  f.oval(x,2.318,-10.118,.246,.035,.333,c,S.enamel,12,4)
  f.box(x,2.443,-9.935,.161,.078,.047,cream,S.strip)
 }
 m.box(0,3.115,-10.899,8.42,.268,.331,red)
 for(let i=0;i<6;i++){
  const x=(i-2.5)*1.213
  m.box(x,4.628,-10.959,1.153,2.312,.28,0x749b96,S.window)
  f.box(x,4.716,-10.765,1.153,.087,.131,white)
 }
}
function hose(m:Batch,f:Batch,x:number,y:number,z:number){
 m.tube([x,y,z-.131],[x,y,z+.265],.599,red,S.enamel,24)
 m.tube([x,y,z+.268],[x,y,z+.32],.529,dark,0,24)
 for(let j=0;j<4;j++)f.ring([x,y,z+.34],.466-.109*j,.077,0xbf3c1b,0,24,true)
 m.tube([x,y,z+.328],[x,y,z+.384],.137,gold,S.gilt,12)
 for(let i=0;i<3;i++){
  const k=i*TAU/3
  f.beam([x,y,z+.382],[x+.594*cos(k),y+.594*sin(k),z+.382],.075,red,S.enamel)
 }
}
function storage(m:Batch,f:Batch,x:number){
 m.box(x,1.412,-10.332,6.648,2.303,.913,0x3b5961)
 for(let i=0;i<4;i++){
  const u=x+(i-1.5)*1.636
  m.box(u,1.399,-9.868,1.54,2.171,.067,red,S.enamel)
  f.box(u,1.359,-9.813,1.52,.098,.028,white,S.strip)
  for(const s of [-1,1]){
   f.box(u+s*.146,1.319,-9.775,.044,.29,.047,iron,S.railSteel)
   for(let j=0;j<6;j++)f.box(u+s*.352,2.054+j*.043,-9.822,.444,.026,.026,dark)
  }
 }
 for(const u of [-1,1])hose(m,f,x+u*1.88,3.536,-10.981)
}
function workshop(b:Batch,m:Batch,f:Batch){
 // The back wall and radial brick piers leave four sight lines right
 // from the street to the hooks. The arches continue into the ceiling.
 b.box(0,7.63,0,43.61,.21,24.1,0x64726a,S.stucco)
 for(const u of [-8.18,8.18,-17.022,17.022]){
  if(Math.abs(u)<10)m.place(u,0,0,0,()=>f.place(u,0,0,0,()=>equipment(m,f)))
  else storage(m,f,u)
  for(const j of [-1,1]){
   const x=u+j*2.524
   for(let i=0;i<3;i++){
    const z=(i-1)*7.351
    m.box(x,6.945,z,.095,.114,7.41,pine)
    m.box(x,6.841,z,.388,.177,3.475,iron)
    m.box(x,6.741,z,.336,.054,3.35,cream,S.lamp)
   }
   m.box(x,garageFloor+.013,2.391,.149,.021,22.55,0xf8af37,S.mark)
   f.box(u+j*2.36,.247,2.366,.063,.014,22.51,white)
  }
  for(const x of [u-3.351,u+3.351]){
   m.box(x,2.494,11.062,.117,4.54,.16,slate,S.railSteel)
   f.box(x,3.171,11.19,.083,.286,.079,cyan,S.strip)
  }
  m.box(u,5.567,10.75,6.897,.72,.846,0x4e5d63)
  m.box(u,5.562,11.207,6.993,.722,.156,red,S.enamel)
  for(let i=0;i<5;i++)f.box(u,5.26+i*.129,11.304,6.872,.047,.057,0xb62c26)
  m.box(u,5.211,11.24,6.922,.161,.238,gold,S.gilt)
  for(const s of [-1,1]){
   m.cyl(u+2.959*s,.977,12.62,.089,1.505,0x394346,S.railSteel)
   for(let k=0;k<3;k++)m.cyl(u+2.959*s,.73+.305*k,12.62,.093,.147,0xfdb539,S.strip)
  }
 }
 for(const j of [-1,1]){
  const x=j*12.62
  m.box(x,7.089,0,16.307,.514,1.165,pine)
  m.box(x,6.819,0,16.425,.12,1.235,iron)
  for(let i=-3;i<=3;i++)f.box(x+2.163*i,6.317,0,.109,.931,.13,iron)
  f.box(x,5.813,0,16.264,.073,.083,red)
  f.tube([x-j*7.722,6.133,-10.994],[x-j*7.722,6.133,11.179],.099,red,S.enamel)
  for(let i=0;i<7;i++)m.box(j*3.078,.55+i*.43,0,.223,.39,22.006,i%2?0xeee0cd:0xd5c7b5,S.stucco)
 }
 // Three rows of ribs and pendant lamps mark the public passage.
 for(const z of [-8,-4,0,4,8]){
  m.box(0,6.713,z,6.343,.28,.32,white,S.stucco)
  m.cyl(0,5.977,z,.052,1.49,iron)
  m.cyl(0,5.222,z,.373,.264,pine,0,12,.155)
  m.oval(0,5.056,z,.238,.219,.238,lining,S.lamp,12,7)
  for(const s of [-1,1]){
   m.box(s*3.04,3.433,z,.392,6.444,.637,white,S.stucco)
   m.beam([s*2.866,5.436,z],[s*1.626,6.665,z],.244,pine)
  }
 }
 for(const s of [-1,1]){
  m.box(s*2.772,1.324,1,.25,2.18,3.01,slate)
  m.box(s*2.624,1.35,1,.074,1.82,2.744,0xe3d1ad,S.stucco)
  for(let i=-3;i<=3;i++)f.box(s*2.56,1.36+i*.193,1,.085,.033,2.59,0x8f8567)
 }
}

function apron(g:Batch,m:Batch,f:Batch){
 g.tile(0,garageFloor-.009,8.749,84.012,50.502,0x787775,S.concrete)
 g.tile(0,garageFloor,0,43.67,24.56,0x75888b,S.workfloor)
 g.tile(0,garageFloor+.011,8.713,5.93,50.535,0xc2b6a1,S.terrazzo)
 for(const j of [-1,1]){
  g.tile(j*2.727,.242,8.02,.199,49.11,pine,S.enamel)
  g.tile(j*2.401,.245,8.02,.102,49.11,0xc55432,S.enamel)
  g.tile(j*17.407,.229,23.311,29,20.65,0x72767b,S.road)
  g.tile(j*12.6,.246,23,.143,20.44,white,S.mark)
  g.tile(j*21.746,.246,23,.143,20.44,gold,S.mark)
  g.tile(j*8.157,.243,30.833,6.236,.156,white,S.mark)
  for(const x of [8.18,17.022]){
   g.tile(j*x,.241,23.05,.245,6.731,white,S.mark)
   for(const u of [-1,1])g.tile(j*x+u*.754,.241,25.347,.246,2.459,white,S.mark,u*.657)
   for(let k=0;k<6;k++)f.tile(j*x,.248,14.331+.133*k,6.71,.061,slate,S.grate)
  }
  g.quad([j*2.954,.234,33.56],[j*22.031,.234,33.56],[j*22.031,.026,34.614],[j*2.954,.026,34.614],0x95948c,S.curb)
  for(let i=0;i<9;i++)g.tile(j*2.21,.247,15.9+i*1.824,.29,.436,white,S.mark)
  // Hydrant, chain, side caps and a little brass collar.
  const x=j*29.76,z=13.43
  m.cyl(x,.751,z,.223,1.1,red,S.enamel,12)
  m.cyl(x,1.126,z,.282,.082,glaze,S.enamel,16)
  m.oval(x,1.312,z,.236,.119,.236,red,S.enamel,13,6)
  f.cyl(x,1.446,z,.075,.082,gold,S.gilt,6)
  m.tube([x-.427,.895,z],[x+.427,.895,z],.132,red,S.enamel,10)
  for(const s of [-1,1]){
   m.tube([x+s*.39,.895,z],[x+s*.506,.895,z],.143,ash,S.railSteel,9)
   for(let i=0;i<=8;i++){
    const k=i/8
    f.ring([x+s*(.492-.265*k),.77-.13*sin(k*pi),z+.098*k],.023,.009,slate,0,6,i%2===1)
   }
  }
 }
}
export function buildStation(sc:StreetBuilder){
 const b=new Batch(),m=new Batch(),f=new Batch(),g=new Batch()
 const {x,z}=station
 b.place(x,0,z,0,()=>m.place(x,0,z,0,()=>f.place(x,0,z,0,()=>{
  gallery(b,m,f)
  workshop(b,m,f)
  appliances(m,f)
  g.place(x,0,z,0,()=>apron(g,m,f))
 })))
 sc.shade(station,92,37,.65)
 for(const i of [-2,-1,0,1,2]){
  sc.glow({x:x+8.254*i,z:z+12.951},15.7,i===0?0xffcf87:0xffdeb4,.539)
  sc.glow({x:x+8.254*i,z:z+3.051},11.6,0xcff3fa,.33)
  sc.glow({x:x+8.254*i,z:z-7.581},12.3,0xffe5c0,.39)
 }
 sc.attach(b,0,1478,x,z)
 sc.attach(m,DETAIL,456,x,z)
 sc.attach(f,FINE,138,x,z)
 sc.attach(g,GROUND,645,x,z)
}
