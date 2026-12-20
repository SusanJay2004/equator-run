import {Batch,Ink,S,tone,V} from './geometry'
import {abs,at,clamp,cos,lerp,max,min,offset,P,RNG,sin,TAU} from './math'
import {DETAIL,FINE,GROUND,SMALL} from './render'
import type {StreetBuilder} from './roads'
import {courtTrees,plaza,shopfronts} from './isleLots'
import {wordmarkUV} from './wayfinding'
import {clubUV} from './marks'
import {kiosk,mealTable} from './market'
import {kitchens,islandTables,seating} from './tasting'
import {umbrella} from './shorefront'

const white=0xfff2da,shade=0xd1bd9c,ochre=0xe8a44c,red=0xcd2d1b,plum=0x642337,green=0x014d4c,lime=0x50894c
const lamp=0xffcd74,ivory=0xffe2ac,neon=0x74f3c6,black=0x1d3234,coal=0x302524,timber=0x6e4430,glass=0x172f3c,brick=0xb63e20
const schemes=[
 [0x4daf94,0x185244,0xfadaa1],[0xe09179,0x8c3538,0xffcb66],[0xffcc58,0x185758,0xa53929],
 [0x62a8ce,0x244468,0xc46a4b],[0xcfaac3,0x642c52,0x20605a],
 [0x8dba72,0x1c443e,0xffdd8d],[0xee9a38,0x893421,0x247675]
]
type Shop=typeof shopfronts[number]
type Strip={b:Batch,m:Batch,d:Batch,c:Batch}
export const makeStrip=():Strip=>({b:new Batch(),m:new Batch(),d:new Batch(),c:new Batch()})
export function fit(f:Strip,x:number,z:number,yaw:number,fn:()=>void,y=0){
 const {b,m,d,c}=f
 b.place(x,y,z,yaw,()=>m.place(x,y,z,yaw,()=>d.place(x,y,z,yaw,()=>c.place(x,y,z,yaw,fn))))
}
export function commit(sc:StreetBuilder,f:Strip,p:P,extra=0){
 sc.attach(f.b,0,1350+extra,p.x,p.z)
 sc.attach(f.m,SMALL,512+extra,p.x,p.z)
 sc.attach(f.d,DETAIL,269+extra,p.x,p.z)
 sc.attach(f.c,FINE,129+extra,p.x,p.z)
}
export function bulb(b:Batch,d:Batch,x:number,y:number,z:number,c=red,k=1){
 b.oval(x,y,z,.226*k,.314*k,.226*k,c,S.strip,8,5)
 for(const v of [-1,1])d.cyl(x,y+v*.301*k,z,.11*k,.056*k,timber,0,7)
 d.cyl(x,y-.437*k,z,.035*k,.248*k,ochre,S.strip,6,.022*k)
 for(let j=-1;j<2;j++)d.cyl(x,y+j*.124*k,z,k*(.228-.018*abs(j)),.016*k,ivory,S.matte,8,.226*k-.018*k*abs(j),false)
}
function windowSet(a:Strip,x:number,y:number,z:number,tint:number,blinds:number,style:number,r:RNG){
 const {b,m,d,c}=a
 b.box(x,y,z,2.168,2.657,.27,white)
 b.panel(x,y,z-.142,1.948,2.473,0,0xffffff,S.casement)
 m.box(x,y-1.358,z-.085,2.446,.168,.596,white)
 const half=style%2===0
 for(const s of [-1,1]){
  const u=x+s*(half?1.246:1.357)
  m.box(u,y-.128,z-.143,half?.496:.638,2.18,.142,blinds,S.shutter,s*(half?.456:0))
  for(const e of [-1,1])d.box(u,y-.128+e*1.067,z-.251,.627,.067,.121,tone(blinds,1.353),S.matte)
  if(half)d.box(u+s*.261,y-.128,z-.28,.083,2.12,.089,tone(blinds,1.428))
 }
 if(style%3===1){
  m.box(x,y+1.35,z,2.961,.173,.339,white)
  m.box(x,y+1.491,z,2.687,.085,.31,blinds)
  m.box(x,y+1.658,z,2.346,.249,.3,white)
 }else{
  const end=(i:number,h:number):V=>[x+1.136*cos(i*Math.PI/9),y+1.18+h*sin(i*Math.PI/9),z-.139]
  for(let i=0;i<9;i++){
   m.tri([x,y+1.182,z-.132],end(i,.545),end(i+1,.545),tint)
   d.quad(end(i,.523),end(i+1,.523),end(i+1,.693),end(i,.693),white)
  }
  d.oval(x,y+1.462,z-.181,.208,.199,.129,ochre,S.porcelain,7,4)
 }
 if(style%3===0||r.chance(.28)){
  m.box(x,y-1.263,z-.411,2.193,.387,.36,r.chance(.65)?brick:blinds,S.matte)
  m.box(x,y-1.024,z-.458,2.161,.241,.33,lime,S.vine)
  if(r.chance(.449))d.box(x-.471,y-1.272,z-.579,.773,.496,.18,0x347b43,S.vine)
  for(let j=-4;j<=4;j++)c.oval(x+j*.22,y+r.range(-1.065,-.874),z-.612,.076,.066,.08,r.pick([0xe92b6c,white,0xff4a52,0xff919a]),0,5,3)
 }else{
  for(const v of [-.74,-1.19])m.box(x,y+v,z-.37,2.143,.06,.084,blinds)
  for(let j=-4;j<=4;j++)d.box(x+j*.24,y-.955,z-.359,.047,.55,.058,blinds)
 }
}
function lintel(a:Strip,x:number,z:number,width:number){
 const {b,m,d}=a
 const pt=(j:number,v:number,dz=0):V=>[x+width*cos(Math.PI*j/12),2.916+v*sin(Math.PI*j/12),z+dz]
 for(let j=0;j<12;j++){
  const p=pt(j,.847),q=pt(j+1,.847)
  b.quad(p,q,[q[0],4.279,z],[p[0],4.279,z],white)
  m.quad(p,pt(j,.847,.462),pt(j+1,.847,.462),q,shade)
  m.quad(pt(j,.84,-.031),pt(j+1,.84,-.031),pt(j+1,.98,-.031),pt(j,.98,-.031),ochre,S.matte)
  d.beam(pt(j,.976,-.089),pt(j+1,.976,-.089),.052,ivory)
 }
 for(const u of [-1,1]){
  m.box(x+u*(width+.16),2.926,z+.153,.776,.212,.817,white)
  d.box(x+u*(width+.16),2.773,z+.153,.616,.113,.718,ochre)
 }
 m.box(x,3.918,z-.034,.527,.589,.252,white)
 d.oval(x,3.924,z-.231,.149,.149,.097,ochre,S.enamel,7,4)
}
function shop(a:Strip,p:Shop,back:boolean,floorY:number){
 const r=new RNG(p.seed+(back?14229:237)),index=(p.store+(back?5:0))%12
 const {b,m,d,c}=a
 const [wall,trim,accent]=schemes[p.style],paint=r.pick([trim,trim,accent])
 const z=-10.91,h=4.21
 for(let k=1;k<p.floors;k++){
  const y=h+(k-1)*3.83
  for(const x of [-4.11,0,4.11])windowSet(a,x,y+1.924,z-.066,accent,trim,p.style,r)
  for(const s of [-1,1]){
   m.box(s*6.277,y+1.861,z-.119,.529,3.898,.371,white)
   d.box(s*6.277,y+1.861,z-.319,.222,2.549,.148,accent,S.flute)
   m.box(s*6.277,y+3.417,z-.143,.836,.319,.539,white)
  }
  if(k>1){
   b.box(0,y,z-.122,13.54,.231,.63,white)
   m.box(0,y-.184,z-.168,13.53,.126,.43,accent)
  }
 }
 b.box(0,floorY,z-.086,13.441,.287,.587,white)
 m.box(0,floorY+.256,z-.162,13.485,.247,.732,trim)
 m.box(0,floorY+.475,z-.318,13.511,.184,.741,ivory)
 for(const s of [-1,1])m.box(s*6.33,floorY+.641,z-.1,.717,1.064,.85,white)
 if(p.style===2||p.style===5||p.style===6){
  b.box(0,floorY+.706,z-.154,7.428,.614,.641,wall)
  b.tri([-3.69,floorY+.982,z-.486],[0,floorY+1.836,z-.486],[3.69,floorY+.982,z-.486],wall)
  for(const s of [-1,1])b.beam([s*3.76,floorY+1.039,z-.453],[0,floorY+1.898,z-.453],.239,white)
  b.oval(0,floorY+1.073,z-.515,.529,.534,.201,white,S.wall,10,5)
  m.oval(0,floorY+1.074,z-.695,.424,.39,.081,accent,S.enamel,10,5)
 }
 b.box(0,4.198,z-.112,13.237,.481,.704,accent,S.wall)
 m.box(0,4.544,z-.12,13.187,.181,.711,white)
 m.box(0,4.023,z-.162,13.284,.086,.771,lamp,S.strip)
 for(const x of [-6.43,6.43]){
  b.box(x,2.18,-10.49,.603,4.375,.719,white,S.wall)
  m.box(x,.573,-10.49,.737,1.081,.848,trim,S.enamel)
  d.box(x,1.103,-10.49,.762,.121,.883,ochre,S.enamel)
  d.panel(x,1.643,-10.865,.343,.846,0,0xffffff,S.porcelain)
 }
 lintel(a,0,-10.781,6.132)
 // Five-foot way. Keep every rigid display on the inset side of the
 // columns so the through route stays usable in the rain.
 for(const s of [-1,1]){
  const x=3.859*s
  m.box(x,1.687,-7.214,4.797,2.944,.213,timber)
  m.window(x,1.641,-7.331,4.538,2.74,0,[9,20,18,4,22,2,0,6,16,17,21,19][index])
  m.box(x,.298,-7.261,4.918,.272,.319,trim)
  d.box(x,1.658,-7.346,.058,2.861,.081,timber)
  d.box(x,2.681,-7.35,4.592,.057,.07,timber)
  d.box(x,3.076,-7.371,4.717,.103,.381,ivory,S.lamp)
  d.box(x,3.884,-8.946,1.761,.137,.233,ivory,S.lamp)
  d.box(x,3.963,-8.946,2.227,.191,.353,black)
  for(const j of [1.291,6.358]){
   m.box(j*s,1.921,-7.298,.309,3.649,.458,accent)
   d.panel(j*s,1.133,-7.54,.277,1.672,0,0xffffff,S.porcelain)
  }
  m.box(.543*s,1.546,-7.231,1.026,2.756,.239,trim,S.shutter)
  m.panel(.543*s,1.823,-7.356,.717,1.786,0,0x193838,S.glass)
  for(let i=0;i<3;i++)d.box(.541*s,1.237+.574*i,-7.378,.736,.061,.092,trim)
  d.box(.162*s,1.454,-7.481,.058,.512,.077,ochre,S.gilt)
 }
 b.box(0,3.497,-7.272,12.314,1.091,.301,paint,S.shutter)
 for(const i of [-1,1]){
  const x=i*3.636
  m.quad([x-2.506,3.806,-7.428],[x+2.506,3.806,-7.428],[x+2.506,3.307,-8.534],[x-2.506,3.307,-8.534],paint,S.canopy,[0,0,5.012,1.25])
  m.panel(x,3.192,-8.534,5.012,.239,0,paint,S.canopy,[0,0,5.012,.239])
 }
 m.box(0,3.341,-7.647,2.767,1.139,.373,timber)
 m.panel(0,3.341,-7.842,2.54,1.038,0,0xffffff,S.signLight,clubUV(index+16))
 const w=p.style%2?4.186:3.964
 b.box(0,4.861,-11.539,w+.186,1.339,.37,trim)
 b.panel(0,4.847,-11.751,w,1.222,0,0xffffff,S.signLight,clubUV(index+16))
 for(const y of [4.208,5.492])m.box(0,y,-11.732,w+.192,.054,.107,ochre,S.gilt)
 if(r.chance(.73)){
  const k=r.chance(.537)?1:-1,x=5.576*k
  m.box(x,3.846,-11.86,.093,.111,2.329,black)
  m.box(x,3.022,-12.136,.277,1.743,1.753,paint)
  d.box(x,2.171,-12.139,.335,.071,1.842,lamp,S.strip)
  for(const s of [-1,1])m.panel(x+.159*s,3.017,-12.132,1.741,1.621,s*Math.PI*.5,0xffffff,S.signLight,clubUV(index+16))
 }
 if(p.style%2===1||p.floors===3)for(const x of [-4.044,4.044]){
  m.box(x,3.41,-10.404,.034,.813,.048,black)
  bulb(m,d,x,2.93,-10.403,r.pick([red,red,ochre,0xed6937]),1.27)
 }
 // A shop-specific detail in each entrance. The camera reads the exposed
 // spines, fruit trays and cooling bread racks from the arcade.
 const s=index%2?1:-1
 const x=4.721*s
 if(index===8||index===5||index===9||index===2||index===10||index===0){
  d.box(x,.703,-7.64,2.067,1.057,.544,timber,S.teak)
  for(let j=0;j<3;j++){
   const y=.278+j*.473
   c.box(x,y,-7.752,2.2,.079,.52,ochre,S.teak)
   for(let k=-5;k<=5;k++){
    const col=r.pick([accent,white,0xf7b567,trim,ivory,0xec594b])
    if(index===8||index===5){
     const h=r.range(.281,.424)
     c.box(x+k*.16,y+h*.5,-7.911,.151,h,.166,col,S.cloth)
     c.box(x+k*.16,y+.091,-8.004,.122,.032,.01,ivory)
    }else{
     const fruit=index===2||index===10
     c.oval(x+k*.176,y+.139,-7.919,.083,index===9?.146:.103,.091,fruit?r.pick([0xf06223,red,0x7f9636,0xfcbd3f]):index===9?r.pick([0xc57c35,0x914524,0xe3ae60]):col,S.matte,6,4)
    }
   }
  }
 }else{
  m.box(x,.756,-7.65,1.339,1.227,.566,trim,S.teak)
  m.box(x,1.399,-7.659,1.41,.114,.599,white)
  m.panel(x,.856,-7.946,1.197,.77,0,0xffffff,S.signLight,clubUV(16+index))
  for(let j=0;j<3;j++){
   const u=x-.423+.416*j
   d.cyl(u,1.569,-7.652,.132,.254,ivory,S.enamel,8,.171)
   d.oval(u,1.812,-7.645,.211,.237,.181,lime,S.vine,6,4)
   for(let v=0;v<6;v++)c.oval(u+r.range(-.186,.186),r.range(1.888,2.132),-7.743,.059,.071,.059,r.pick([0xea3a68,ivory,0xffcf00]),0,5,3)
  }
 }
}
function house(sc:StreetBuilder,a:Strip,p:Shop){
 const {b,m,d}=a
 const [wall,trim,accent]=schemes[p.style],h=4.21+(p.floors-1)*3.83
 sc.shade(p,29,46,.767)
 for(const s of [-1,1]){
  sc.glow(offset(p,p.yaw,11*s),19.667,0xffb858,.764)
 }
 // The second floor projects above both arcades.
 fit(a,p.x,p.z,p.yaw,()=>{
  b.box(0,2.05,0,13.41,4.312,14.28,0x6b3624,S.wall)
  b.box(0,(4.21+h)/2,0,13.418,h-4.21,21.918,wall,S.wall)
  b.box(0,4.197,0,13.41,.156,21.932,0xb7a489)
  m.tile(0,.172,0,13.417,22.097,trim,S.tiles)
  for(const s of [-1,1]){
   m.tile(0,.183,9.827*s,13.34,.144,accent,S.enamel)
   m.tile(0,.183,10.018*s,13.34,.038,ivory)
   const a:V=[-6.766,h+.323,s*10.789],k:V=[6.766,h+.323,s*10.789]
   const v:V=[-6.766,h+2.612,0],u:V=[6.766,h+2.612,0]
   b.quad(a,k,u,v,p.style%2?0xca6347:brick,S.tileRoof,[0,0,13.071,11])
   b.box(s*6.612,h+.177,0,.19,.363,21.684,wall)
   b.tri([s*6.701,h+.312,-10.82],[s*6.701,h+.312,10.82],[s*6.701,h+2.654,0],wall)
   b.beam([-6.766,h+.377,s*10.824],[-6.766,h+2.694,0],.106,white)
   d.box(6.605*s,h*.5,7.087,.091,h,.098,trim)
   b.box(s*6.588,h-.071,0,.297,.519,21.763,white)
  }
  b.box(0,h+2.598,0,13.522,.217,.314,0x842e23)
 })
 for(const k of [0,1])fit(a,p.x,p.z,p.yaw+k*Math.PI,()=>shop(a,p,k===1,h))
}
function gable(a:Strip,p:Shop,side:number){
 const h=4.21+(p.floors-1)*3.83,r=new RNG(p.seed*25+(side+1))
 const {b,m,d,c}=a,[wall,trim,accent]=schemes[p.style]
 const k=r.int(4),u=k%2*.5,v=k>1?0:.5
 const place=offset(p,p.yaw,0,side*6.718)
 fit(a,place.x,place.z,p.yaw+side*Math.PI*.5,()=>{
  b.box(0,1.93,-.066,14.286,4.623,.129,wall,S.wall)
  b.box(0,.411,-.12,14.31,.567,.14,trim)
  b.box(0,4.257,-.099,21.976,.294,.342,white)
  b.box(0,4.508,-.045,21.98,.117,.253,trim)
  b.box(0,2.401,-.151,9.235,3.46,.13,white)
  b.panel(0,2.418,-.239,9.05,3.234,0,0xffffff,S.mural,[u+.011,v+.061,u+.487,v+.449])
  m.box(0,4.126,-.337,9.578,.125,.624,trim)
  d.box(0,4.015,-.509,8.847,.054,.085,lamp,S.lamp)
  for(const s of [-1,1]){
   m.box(6.457*s,h*.48,-.184,.438,h,.344,white)
   m.cyl(5.858*s,h*.5,-.225,.092,h,trim,S.enamel,7)
   for(let i=0;i<h;i+=2.4)d.cyl(5.858*s,i+.766,-.225,.138,.132,ochre,S.gilt,6)
   const x=8.914*s
   b.box(x,h-1.773,-.097,1.628,2.431,.249,white)
   m.panel(x,h-1.756,-.239,1.473,2.274,0,trim,S.shutter,[0,0,1.424,1.996])
   m.box(x,h-2.936,-.232,1.883,.142,.537,white)
  }
  for(let i=1;i<p.floors;i++){
   const y=2.174+i*3.83
   for(const x of [-3.62,0,3.62])windowSet(a,x,y,-.118,accent,trim,p.style,r)
  }
  for(let j=0;j<2;j++){
   const x=-5.397+j*11
   m.box(x,4.901,-.361,1.118,.711,.643,0xcccac1,S.enamel)
   m.box(x-.113,4.901,-.693,.682,.525,.031,0x373736,S.grate)
   d.tube([x-.108,4.901,-.713],[x-.108,4.901,-.736],.218,0x454643,S.matte,10)
   for(let i=0;i<7;i++)c.box(x-.118,4.646+.083*i,-.741,.633,.021,.033,white)
   d.box(x+.366,4.929,-.73,.111,.056,.067,red)
   d.cyl(x,3.972,-.279,.039,1.32,white)
  }
  d.box(-5.25,1.49,-.186,.774,1.259,.34,0xd5cdbb,S.enamel)
  d.panel(-5.245,1.782,-.364,.604,.365,0,0xffffff,S.signLight,clubUV(28))
  m.box(0,h+.536,-.037,6.35,.211,.261,white)
  m.box(0,h+.934,-.057,2.946,.518,.213,trim,S.shutter)
 })
}
function houseRows(sc:StreetBuilder){
 for(const [start,n] of [[0,6],[6,6],[12,6],[18,6],[24,9],[33,9]]){
  const row=shopfronts.slice(start,start+n),a=makeStrip()
  for(const p of row)house(sc,a,p)
  const p=row[0],q=row[n-1]
  const side=Math.sign((p.x-q.x)*cos(p.yaw)+(p.z-q.z)*sin(p.yaw))
  gable(a,p,side)
  gable(a,q,-side)
  commit(sc,a,row[n>>1],n>=9?41:19)
 }
}
function marketWalks(sc:StreetBuilder){
 const b=new Batch(),m=new Batch()
 const x=147.5,z=1585
 b.tile(x,.145,z,203.2,253.481,0xe1d1b3,S.cobbles)
 b.tile(x,.147,z,228.5,197,0xd7c2ab,S.cobbles)
 for(const i of [-1,1]){
  b.tile(x,.15,z+83*i,198,22.52,0xbc795d,S.cobbles)
  b.tile(x+78*i,.152,z,26,184.506,0xcc8d60,S.cobbles)
  b.tile(x,.153,z+67*i,181,1.041,0xbca57b,S.mosaic)
  b.tile(x+62*i,.154,z,1.041,179,0xbca57b,S.mosaic)
  b.tile(x,.159,z+101*i,202,27.36,0xd6a27e,S.cobbles)
  b.tile(x+100*i,.16,z,28.62,124.842,0xdfb597,S.cobbles)
  b.tile(x,.163,z+107*i,32.98,39.22,0xc0836a,S.cobbles)
  b.tile(x+15*i,.165,z,1,248,green,S.tiles)
  b.tile(x,.165,z+16*i,217,1,green,S.tiles)
 }
 for(let i=0;i<64;i++){
  const pos=(j:number,r:number,y:number):V=>[x+r*cos(j*TAU/64),y,plaza.z+r*sin(j*TAU/64)]
  for(const [u,v,y,c] of [[2,30,.169,0xc7986d],[29,29.6,.172,green],[20,20.7,.174,0xffeacd],[12,13,.176,green]]){
   b.quad(pos(i,u,y),pos(i,v,y),pos(i+1,v,y),pos(i+1,u,y),c,S.cobbles)
  }
  b.tri(pos(i,19.96,.18),pos(i+1,19.96,.18),pos(i+.5,14.048,.18),i%2?0xf1dbc1:0x22605a)
 }
 sc.attach(b,GROUND,964,x,z)
 for(const i of [-1,1]){
  const f=makeStrip()
  fit(f,x,z+i*100,i===-1?0:Math.PI,()=>{
   const {b,m,d}=f
   b.box(0,8.928,0,50.559,1.145,1.039,green)
   for(const s of [-1,1]){
    b.beam([s*24,8.944,0],[s*10,12.417,0],.636,green)
    b.beam([s*24,9.435,-.359],[s*10,12.891,-.359],.134,ochre,S.strip)
    b.beam([s*14.517,8.423,0],[s*25.932,6.091,0],.463,green)
    for(let k=0;k<9;k++)m.box(s*(11.677+1.416*k),10.492-.164*k,0,.168,max(.21,2.693-.337*k),.163,ochre)
    for(let j=0;j<3;j++){
     const x=s*(11.6+j*2.529)
     m.cyl(x,7.833,0,.063,1.253,coal,0,6)
     bulb(m,d,x,6.75,0,j===1?ochre:red,2.067)
    }
   }
   b.box(0,10.481,0,21.571,5.13,1.52,green)
   for(const z of [-1,1]){
    b.panel(0,10.478,z*.781,19.026,4.879,z===1?Math.PI:0,0xffffff,S.signLight,clubUV(28))
   }
   for(const y of [7.907,13.019])b.box(0,y,0,22.263,.353,1.861,ochre,S.gilt)
   for(const y of [7.699,13.242])b.box(0,y,0,22.238,.084,1.906,lamp,S.lamp)
  })
  commit(sc,f,at(x,z+i*100))
 }
}
function stalls(sc:StreetBuilder){
 for(const k of kitchens){
  const f=makeStrip()
  const {b,m,d,c}=f
  fit(f,k.x,k.z,k.yaw,()=>{
   const u=k.i%3/3,v=(3-Math.floor(k.i/3))/11
   kiosk(b,d,k.meal,k.i,[u+.002,v-.0896,u+.331,v-.0012])
   b.box(0,.268,2.411,8.61,.293,.474,green)
   b.box(0,3.512,2.319,7.855,.679,.172,green)
   m.panel(0,3.497,2.422,7.693,.644,Math.PI,white,S.signLight,clubUV(28))
   b.panel(.034,1.983,2.293,7.29,2.208,Math.PI,0x568674,S.shutter,[0,0,7.29,2.208])
   for(let j=-2;j<=2;j++)m.box(j*1.619,1.797,2.335,.043,2.707,.119,green)
   m.cyl(3.714,5.317,1.366,.364,1.728,0x686965,S.railSteel,8)
   d.cyl(3.714,6.207,1.366,.486,.197,inkMetal,S.railSteel,8,.319)
   for(const u of [-1,0,1])c.cyl(3.714,5.724+u*.089,1.366,.38,.034,green,0,8)
   for(const u of [-1,1]){
    m.box(4.466*u,1.86,.462,.071,3.018,2.842,k.meal.accent,S.porcelain)
    m.panel(4.552*u,2.061,.291,2.239,2.037,u*Math.PI/2,white,S.signLight,clubUV(28))
   }
  })
  for(const t of islandTables.filter(t=>t.k===k.i)){
   mealTable(d,t.x,t.z,false,k.meal.accent)
   if(t.cover)fit(f,t.x,t.z,t.yaw,()=>umbrella(m,d,c,k.meal.accent,1.093),.538)
   sc.shade(t,5.9,5.9,.466)
   sc.glow(t,8,lamp,.42)
  }
  sc.shade(k,13,16,.689);sc.glow(k.guest,12,0xffbb76,.582)
  commit(sc,f,k)
 }
 const a=makeStrip()
 for(const p of seating){
  fit(a,p.x,p.z,p.yaw,()=>gardenSeat(a))
  sc.shade(p,6.341,2.591,.464)
 }
 for(const seat of seating)sc.placeBench?.(seat)
 commit(sc,a,plaza,39)
}
const inkMetal=0x616267
export function gardenSeat({b,m,d}:Strip){
 for(const s of [-1,1]){
  m.box(s*.94,.36,0,.178,.463,.661,green)
  m.box(s*.94,.836,.287,.092,.796,.093,green)
  d.box(s*1.036,.66,0,.059,.411,.096,green)
  d.box(s*1.036,.875,0,.078,.077,.599,green)
 }
 for(let i=-2;i<3;i++)b.box(0,.599,i*.129,2.411,.086,.119,0xb46736,S.teak)
 for(let i=0;i<3;i++)m.box(0,.849+i*.152,.316,2.415,.131,.089,0xa9562c,S.teak)
}

function marketGarlands(sc:StreetBuilder){
 const f=makeStrip(),{b,m,d,c}=f
 const rope=(a:V,h:V,sag:number,n:number,phase:number)=>{
  const at=(t:number):V=>[lerp(a[0],h[0],t),lerp(a[1],h[1],t)-sag*4*t*(1-t),lerp(a[2],h[2],t)]
  for(let i=0;i<n;i++){
   const u=i/n,v=u+1/n
   m.beam(at(u),at(v),.036,coal)
   const [x,y,z]=at((u+v)*.5)
   const lantern=(i+phase)%4===2
   if(lantern){
    m.cyl(x,y-.247,z,.037,.494,coal,0,5)
    bulb(m,d,x,y-.788,z,(i+phase)%12===2?0xff9723:0xff4024,1.284)
   }else{
    d.cyl(x,y-.146,z,.028,.312,coal,0,5)
    m.oval(x,y-.332,z,.121,.159,.125,(i+phase)%3===0?neon:lamp,S.lamp,6,4)
   }
  }
 }
 // Long festoons attach to the upper storeys above the walkways.
 for(const s of [-1,1]){
  for(const [i,d] of [39,61,78].entries()){
   const x=147.5+s*d
   rope([x,8.657,1494],[x,9.04,1676],2.559,58,i)
  }
  for(let i=-1;i<=1;i++){
   const z=1585+i*43
   const end=1585+(i===0?-18:56*i)
   rope([147.5+s*89.5,8.787,z],[147.5+s*55.5,5.167,end],1.241,11,i+s+3)
  }
  for(const t of [-1,1]){
   const x=147.5+s*20
   for(const i of [0,1,2]){
    const z=1585+t*(39+13.83*i)
    sc.glow(at(x,z),18,i===1?0xff9f67:0xffda97,.472)
   }
  }
 }
 commit(sc,f,plaza,96)
}
function gardenWalk(sc:StreetBuilder){
 const {b,m,d,c}=makeStrip()
 const r=new RNG(75741)
 for(const [i,p] of courtTrees.entries()){
  const {x,z}=p
  const tint=i%3===0?0x196358:0xa75137
  b.cyl(x,.233,z,2.303,.332,0xc9bfab,S.granite,16,2.213)
  m.cyl(x,.525,z,2.192,.473,tint,S.mosaic,20,2.312)
  m.cyl(x,.758,z,2.364,.145,0xfac78b,S.enamel,20)
  d.cyl(x,.848,z,2.254,.087,0x613d25,S.matte,20)
  d.cyl(x,.723,z,2.357,.053,lamp,S.strip,24)
  for(let j=0;j<13;j++){
   const a=j*2.423,v=j%2===1?1.747:1.418
   const u=x+v*sin(a),w=z+v*cos(a)
   d.oval(u,.946,w,.679,.447,.712,r.pick([0x216845,0x307545,0x43853c]),S.vine,6,4,true)
   for(let k=0;k<4;k++){
    const alpha=a+k*TAU*.25
    const t=alpha+.561
    const leaf:V=[u+.814*sin(t),1.14+.144*k,w+.814*cos(t)]
    const foot:V=[u,.915,w]
    d.tri(foot,[u+.643*sin(alpha),1.284+.069*k,w+.643*cos(alpha)],leaf,r.pick([0x6b9b36,0x246733,0x408548]),S.foliage)
    if((j+k)%3===1)c.oval(leaf[0],leaf[1]-.072,leaf[2],.093,.181,.093,i%2?0xff5372:0xf8a13e,S.matte,6,4)
   }
  }
  sc.shade(p,6.7,6.7,.414)
  sc.glow(p,11,lamp,.348)
 }
 sc.attach(b,SMALL,634,plaza.x,plaza.z)
 sc.attach(m,DETAIL,423,plaza.x,plaza.z)
 sc.attach(d,DETAIL,293,plaza.x,plaza.z)
 sc.attach(c,FINE,219,plaza.x,plaza.z)
}
export function shellVillage(sc:StreetBuilder){
 houseRows(sc)
 marketWalks(sc)
 stalls(sc)
 marketGarlands(sc)
 gardenWalk(sc)
}
