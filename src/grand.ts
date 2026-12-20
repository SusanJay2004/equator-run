import {Batch,S,V,Ink,tone} from './geometry'
import {abs,cos,sin,lerp,TAU,max,min,clamp,RNG} from './math'
import {berth,doors,partitions,RoomPart,Portal,decks,pilasters,flights,opening,stairB,flightPad,basin,stairHeight} from './liner'
import {Shipyard,white,pearl,navy,putty,brass,cham,warm,red,orange,lagoon,teal,lemon,oak,burl,deep,cyan,steel,wine,banister,crossSection,pennant,edgeStrip} from './shipyard'

const sides=[-1,1],half=Math.PI*.5
const navyBlue=0x152b44,copper=0xdd7c37,plum=0x73183e
const flight=decks[1],sky=decks[2]
function pane(q:Shipyard,w:number,h:number,bridge:boolean,tower:boolean){
 const {keel:b,trim:t,room:r,fine:f}=q
 const lo=bridge?.941:tower?.36:1.214,hi=bridge?4.786:4.649
 const n=max(1,Math.round(w/(bridge?2.72:2.156)))
 b.box(0,lo*.5,0,w,lo,.282,bridge||tower?deep:pearl,S.marine)
 b.box(0,(hi+h)*.5,0,w,h-hi,.289,deep,S.marine)
 t.box(0,h-.289,0,w,.29,.357,pearl,S.marine)
 t.box(0,h-.526,0,w,.081,.372,cham,S.strip)
 t.box(0,lo-.131,0,w,.111,.354,brass,S.gilt)
 t.box(0,hi-.036,0,w,.188,.354,brass,S.gilt)
 const a:V=[-w*.5,lo,0],p:V=[w*.5,lo,0]
 q.glass.quad(a,p,[w*.5,hi,0],[-w*.5,hi,0])
 for(let j=0;j<=n;j++){
  const x=w*(j/n-.5),v=h-lo
  const side=j===0||j===n
  t.box(x,lo+v/2,0,side?.172:.095,v,side?.347:.189,bridge||tower?navy:teal,S.marine)
  if(!bridge)f.box(x,lo+v/2,0,side?.098:.035,v,.355,brass,S.gilt)
  if(!tower&&!bridge&&j>0){
   r.box(x-w*.5/n,3.84,0,w/n,.065,.163,brass,S.gilt)
   // A partially drawn warm pleated curtain leaves a view right through.
   if(j%3!==0)r.box(x-.202,2.514,0,.276,2.47,.134,0xbd7439,S.flute)
  }
 }
 if(!bridge)r.box(0,lo+.035,0,w,.097,.447,navy,S.marine)
}
function bulkhead(q:Shipyard,w:number,h:number,p:RoomPart){
 const {keel:b,trim:t,room:r,fine:f}=q
 const cabin=p.finish==='cabin',honey=p.finish==='teak',dyn=abs(p.x)>43
 const main=cabin?pearl:honey?dyn?0x994823:0x195055:deep
 b.box(0,h*.5,0,w,h,.235,main,cabin?S.marine:S.flute)
 for(const y of [.216,1.152,h-.417])r.box(0,y,0,w,y>1?.118:.298,.283,y>1?brass:navy,y>1?S.gilt:S.marine)
 r.box(0,h-.322,0,w,.063,.296,warm,S.strip)
 const n=max(1,Math.round(w/1.62))
 for(let j=0;j<n;j++){
  const x=w*((j+.5)/n-.5)
  if(cabin){
   r.box(x,2.689,0,w/n*.799,2.344,.271,navy,S.window)
   for(const s of sides){
    f.box(x+s*w/n*.396,2.689,0,.058,2.438,.294,brass,S.gilt)
    f.box(x,2.689+s*1.189,0,w/n*.814,.058,.295,brass,S.gilt)
   }
   t.box(x,3.733,0,w/n*.745,.059,.276,warm,S.lamp)
  }else if(j%2===0){
   r.box(x,2.996,0,.329,3.281,.284,deep,S.marine)
   r.box(x,3.328,0,.166,1.878,.298,cham,S.strip)
   for(const s of sides)f.box(x+s*.193,2.996,0,.042,3.284,.295,brass,S.gilt)
  }else f.box(x+w/n*.5,2.874,0,.051,5.312,.263,brass,S.gilt)
 }
}
function doorway(q:Shipyard,d:Portal){
 const {keel:b,room:r,fine:f,trim:t}=q
 const w=d.width,h=d.height
 const lobby=d.floor===0&&abs(d.x)<3
 for(const s of sides){
  const x=w*s*.5
  b.box(x,2.835,0,.194,5.67,.392,navy,S.marine)
  t.box(x-s*.154,h*.5,0,.139,h,.42,brass,S.gilt)
  r.box(x-s*.242,h*.5,0,.036,h,.423,lobby?cyan:lemon,S.strip)
  for(let i=0;i<3;i++)f.box(x-s*.128,i*.198+.163,0,.278,.078,.464,navy,S.marine)
 }
 b.box(0,(5.671+h)*.5,0,w,5.672-h,.344,navyBlue,S.marine)
 t.box(0,h+.042,0,w,.142,.463,brass,S.gilt)
 t.box(0,5.35,0,w,.083,.384,lemon,S.strip)
 const above=abs(d.x)
 if(d.floor===0&&above>40){
  for(let i=-1;i<=1;i++){
   r.box(i*.935,h+.847,0,.55,.55,.364,brass,S.gilt,0)
   r.box(i*.935,h+.847,0,.391,.391,.384,teal,S.marine)
  }
 }
 if(d.floor===1&&!d.turn&&above<24||d.floor===2&&!d.turn&&above<24||d.floor===0&&above<24){
  const labels=['星 潮 大 堂','环 景 步 道','玻 璃 舞 厅']
  const sub=['A      /      G R A N D   A T R I U M','B      /      P R O M E N A D E','C      /      G L A S S   B A L L R O O M']
  const ext=Math.sign(d.z)
  q.name(0,lobby?5.195:4.58,ext*.231,w-.434,lobby?.812:1.18,ext<0?0:Math.PI,labels[d.floor],lobby?'':sub[d.floor])
  q.name(0,lobby?5.195:4.58,-ext*.231,w-.434,lobby?.812:1.18,ext>0?0:Math.PI,d.floor===0&&d.z<0?'南 岸  ·  EXIT':'外 甲 板  ·  DECK')
 }else if(d.floor===0&&!d.turn&&abs(d.z)<5){
  const k=(d.x>0?2:0)+(above>40?1:0)
  const label=['回 声 乐 室','珊 瑚 酒 吧','珊 瑚 套 舱','航 海 图 室'][k]
  const title=['E C H O    L O U N G E','C O R A L    B A R','P E A R L    S U I T E','C H A R T    R O O M'][k]
  q.name(0,4.536,-Math.sign(d.z)*.232,w-.155,.75,d.z<0?Math.PI:0,label,title)
 }else if(d.floor===1&&!d.turn){
  q.name(0,4.546,Math.sign(d.z)*.232,w-.155,.74,d.z<0?0:Math.PI,d.x<0?'星 光 沙 龙':'贵 宾 休 息 室',d.x<0?'S T A R L I G H T':'M E R I D I A N')
 }else if(d.floor===2&&above>40){
  q.name(0,4.536,d.turn?-.232:Math.sign(d.z)*.232,w-.155,.752,d.turn||d.z<0?0:Math.PI,'驾 驶 台','B R I D G E    /    C')
 }
}
function lounge(q:Shipyard,p:RoomPart){
 const {room:r,fine:f}=q
 const w=p.w,d=p.d,h=p.h
 if(p.finish==='velvet'){
  const main=p.floor===0?0x086668:p.floor===1?(p.x<0?0x195966:plum):0xaf2947
  r.box(0,.294,0,w,.488,d,navy,S.marine)
  r.box(0,.15,0,w+.03,.106,d+.036,brass,S.gilt)
  r.box(0,h*.586,-d*.416,w,.862*h,.311,main,S.flute)
  const n=Math.round(w/1.381)
  for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*(w-.451)
   r.box(x,.551,.155,(w-.521)/n-.025,.339,d-.379,tone(main,1.34),S.cloth)
   f.box(x,.449,.139,(w-.521)/n,.046,d-.329,cham,S.gilt)
   f.box(x,h*.726,-d*.317,(w-.512)/n-.068,h*.531,.225,tone(main,1.23),S.cloth)
  }
  for(const s of sides){
   r.box(s*(w*.5-.154),.487,.057,.302,.731,d-.093,main,S.cloth)
   f.box(s*(w*.5-.154),.859,.057,.312,.067,d-.071,brass,S.gilt)
   f.box(s*(w*.5-.712),.911,-.239,.54,.48,.311,s>0?cham:0xe58f5b,S.cloth,s*.151)
  }
 }else{
  const bridge=p.finish==='screen'&&p.floor===2
  r.box(0,h*.433,0,w-.052,h*.851,d-.087,bridge?navyBlue:teal,S.flute)
  r.box(0,h*.907,0,w,h*.208,d,bridge?deep:pearl,bridge?S.marine:S.onyx)
  for(const y of [.125,h*.768])r.box(0,y,0,w-.028,.064,d-.049,brass,S.gilt)
  r.box(0,h*.682,0,w-.019,.036,d-.041,lemon,S.strip)
  if(p.finish==='screen'){
   const n=bridge?3:2
   for(let i=0;i<n;i++){
    const z=d*((i+.5)/n-.5)
    r.box(.239,h+.375,z,.285,.746,1.133,deep,S.marine)
    r.box(.085,h+.391,z,.042,.567,1.053,i%2?0x01969e:0x057692,S.strip)
    // Banked instruments, sliders, backlit keys and a sonar range dial.
    f.place(.048,h+.389,z,-half,()=>{
     for(let v=0;v<3;v++)f.ring([-.157,0,0],.073+v*.071,.018,cyan,S.strip,12,true)
     for(let l=0;l<5;l++)f.box(.227,-.19+.081*l,0,.248-.023*l,.052,.024,l%2===0?cyan:lemon,S.strip)
    })
    for(let j=0;j<10;j++){
     f.cyl(-.269,h+.034,z+(j-4.5)*.111,.039,.066,j===1?red:j===5?cyan:putty,S.strip,6)
    }
   }
  }else counter(q,p)
 }
}
function counter(q:Shipyard,p:RoomPart){
 const {room:r,fine:f}=q,{d,h}=p
 if(p.x>45&&p.x<61){
  r.box(0,h+.022,0,1.757,.053,3.66,0x116675,S.marine)
  for(const side of sides)for(let i=0;i<3;i++){
   const z=side*(.658+i*.384)
   f.box(-.286,h+.058,z,.661,.046,.29,0xe9c88a,S.cloth,i*.129)
  }
  f.ring([.372,h+.096,0],.313,.038,cham,S.gilt,22)
  f.beam([.208,h+.101,-.261],[.534,h+.101,.271],.038,red,S.strip)
  r.cyl(.194,h+.068,-1.717,.133,.116,brass,S.gilt)
  return
 }
 const bar=p.x< -42||p.x>61
 if(bar){
  r.box(.716,h+.121,0,.41,.251,d-.831,brass,S.gilt)
  for(let j=0;j<13;j++){
   const z=(d-1.35)*(j/12-.5)
   const c=[0x10805a,0x162d46,0xa0582f,0x5b1c2b][j%4]
   const x=.753+sin(j*192)*.079
   f.cyl(x,h+.41,z,.09,.33,c,S.marine,7)
   f.cyl(x,h+.558,z,.091,.111,c,S.marine,7,.041)
   f.cyl(x,h+.648,z,.041,.147,c,S.marine,7)
   f.cyl(x,h+.704,z,.045,.04,brass,S.gilt,7)
   f.cyl(x,h+.413,z,.093,.117,j%2?cham:white,S.marine,7)
  }
 }
 for(const s of sides){
  const z=s*(d*.5-.717)
  r.cyl(-.065,h+.028,z,.416,.048,navy,S.marine,16)
  f.cyl(-.065,h+.062,z,.361,.023,pearl,S.onyx,16)
  f.cyl(-.132,h+.183,z,.132,.186,0xf5e4b9,S.marine,9)
  f.cyl(-.132,h+.279,z,.108,.021,burl,S.marine,9)
  if(!bar){
   r.cyl(.432,h+.372,z-.375*s,.046,.741,brass,S.gilt,7)
   r.cyl(.432,h+.927,z-.375*s,.289,.463,lemon,S.lamp,10,.169)
   f.cyl(.432,h+.711,z-.375*s,.31,.066,cham,S.gilt,10)
  }
 }
}
function paneling(q:Shipyard){
 for(const p of partitions){
  const {x,z,w,d,floor:k,finish,h}=p
  if(finish==='brass'||finish==='lacquer')continue
  const y=decks[k]
  if(h<2){
   const a=finish==='velvet'?(z>0?Math.PI:0):x<0?Math.PI:0
   q.place(x,y,z,a,()=>lounge(q,p))
   continue
  }
  const width=max(w,d),a=w<d?-half:0
  q.place(x,y,z,a,()=>{
   if(finish==='window')pane(q,width,h,k===2&&x>40,k===2&&x<40)
   else bulkhead(q,width,h,p)
  })
 }
 for(const d of doors)q.place(d.x,decks[d.floor],d.z,d.turn?-half:0,()=>doorway(q,d))
}
function stairs(q:Shipyard){
 const {keel:b,trim:t,room:r,fine:f}=q
 for(const s of flights){
  const {from,to,level,z,sign,width}=s
  const y=decks[level],w=width,rise=6,steps=36,length=to-from
  const dir=sign===1?half:-half,m=(from+to)*.5
  const pos=(u:number,h=0,v=0):V=>[sign*(from+length*u),y+rise*u+h,z+v]
  const facing=sign>0?-half:half
  b.beam(pos(0,-.222),pos(1,-.222),w,teal,S.flute,.46)
  for(const side of sides){
   const v=w*.5*side
   t.beam(pos(0,-.139,v),pos(1,-.139,v),.126,brass,S.gilt,.551)
   t.beam(pos(0,.069,v+side*.077),pos(1,.069,v+side*.077),.057,lemon,S.strip,.067)
   banister(q,pos(0,.029,v),pos(1,.029,v),1.77,1)
   for(const k of [0,1]){
    const [x,h,d]=pos(k,0,v)
    r.cyl(x,h+.683,d,.123,1.43,brass,S.gilt,9)
    r.oval(x,h+1.48,d,.178,.182,.178,warm,S.lamp,10,5)
   }
  }
  for(let i=0;i<steps;i++){
   const a=i/steps,p=(i+1)/steps
   const v=w*.428
   const h=.007,z0=rise/steps
   const corners=(x:number,y:number,c:number):V=>{
    const p=pos(x,0,c);p[1]=y;return p
   }
   const flat=(v:number,g:number,c:number,s:number)=>{
    r.quad(corners(a,g,-v),corners(p,g,-v),corners(p,g,v),corners(a,g,v),c,s)
   }
   const g=y+p*rise
   flat(w*.5,g,pearl,S.onyx)
   flat(v,g+h,level?0x095c67:0x153559,S.cloth)
   r.quad(pos(a,0,-w*.5),pos(a,0,w*.5),pos(a,z0,w*.5),pos(a,z0,-w*.5),navy,S.marine)
   f.beam(pos(a,z0,-v),pos(a,z0,v),.025,brass,S.gilt,.028)
   if(i%4===0)r.beam(pos(a-.001,.107,-w*.476),pos(a-.001,.107,w*.476),.028,warm,S.strip,.032)
  }
  // Deck badges on the posts sit outside the traversable width.
  for(const side of sides){
   const [x,h,v]=pos(0,0,(w*.5+.079)*side)
   r.box(x,h+.793,v,.123,.784,.417,navy,S.marine)
   f.box(x-sign*.074,h+.948,v,.044,.074,.29,lemon,S.strip)
  }
 }
}
function compass(q:Shipyard,x:number,y:number,z:number,rad:number){
 const {trim:t,room:r,fine:f}=q
 t.cyl(x,y+.004,z,rad,.016,deep,S.onyx,64)
 for(const d of [1,.971,.77,.72,.377])r.ring([x,y+.019,z],d*rad,.032,brass,S.gilt,64)
 for(let i=0;i<16;i++){
  const a=i*Math.PI/8,R=rad*(i%4===0?.932:i%2?.594:.767)
  const p=(a:number,d:number):V=>[x+cos(a)*d,y+.027,z+sin(a)*d]
  for(const s of sides){
   r.tri([x,y+.027,z],p(a,R),p(a+.19*s,rad*.229),s===1?cham:0xbf7739,S.gilt)
  }
 }
 for(let i=0;i<60;i++){
  const a=i*TAU/60
  f.tile(x+cos(a)*rad*.855,y+.033,z+sin(a)*rad*.855,rad*(i%5?.061:.119),.037,i%5?brass:warm,S.gilt,a)
 }
}
function foyer(q:Shipyard){
 const {keel:b,trim:t,room:r,fine:f}=q
 const y=decks[0]
 for(const p of pilasters){
  const {x,z}=p
  r.cyl(x,y+5.85,z,.364,11.93,teal,S.flute,9)
  for(const k of [0,6]){
   t.cyl(x,y+k+.45,z,.483,.91,brass,S.gilt,10,.376)
   r.cyl(x,y+k+5.349,z,.388,.662,brass,S.gilt,10,.607)
   for(const d of [.234,.373,5.376])r.cyl(x,y+k+d,z,.477,.061,navy,S.marine,10)
   for(const sign of sides){
    r.box(x,y+k+2.894,z+sign*.358,.142,3.281,.117,warm,S.strip)
    for(const h of [1.194,4.576])f.box(x,y+k+h,z+sign*.367,.206,.207,.142,cham,S.gilt)
   }
  }
  q.glow(x,z,7.913,cham,.67)
 }
 for(const s of sides){
  t.box(0,flight-.237,opening.d*s,opening.w*2,.498,.244,teal,S.flute)
  t.box(0,flight-.112,opening.d*s,opening.w*2,.094,.273,cham,S.gilt)
  t.box(0,flight-.457,opening.d*s,opening.w*2,.046,.27,lemon,S.strip)
  for(const x of [-12.77,0,12.77]){
   const wide=x?12.614:9.251,z=opening.d*s
   for(let j=0;j<3;j++){
    const y=sky-.426-.149*j
    r.box(x,y,z,wide-.354*j,.18,.501,j===1?brass:navy,j===1?S.gilt:S.marine)
   }
   for(const sign of sides)for(let j=0;j<4;j++){
    const a=abs(x)>0?x+sign*(6.412-j*.433):sign*(4.58-j*.433)
    r.box(a,sky-.921+.063*j,z,.32,1.425-.276*j,.424,teal,S.flute)
    r.box(a,sky-1.52+.216*j,z,.292,.063,.452,warm,S.strip)
   }
  }
  const u=opening.w*s
  for(const side of sides){
   r.box(u,flight-.234,5.626*side,.231,.465,5.741,teal,S.marine)
   r.box(u,flight-.406,5.626*side,.268,.089,5.741,warm,S.strip)
  }
 }
 // The inlaid floor continues through the side corridors and beneath the
 // galleries. No decals bridge the stairwell openings.
 t.tile(0,y+.013,0,120.631,25.337,0xe7cfa9,S.onyx)
 t.tile(0,y+.025,0,49.75,25.061,0x21525f,S.onyx)
 for(const s of sides){
  r.tile(0,y+.032,s*8.452,49.54,.117,brass,S.gilt)
  r.tile(0,y+.033,s*8.236,49.54,.042,cham,S.gilt)
  t.tile(41.959*s,y+.025,0,36.66,4.427,0x881f38,S.cloth)
  for(const sign of sides)r.tile(41.959*s,y+.033,sign*2.052,36.6,.051,cham,S.gilt)
  for(const u of [33.795,51.48]){
   for(const v of [-8.23,8.23]){
    const x=u*s
    r.tile(x,y+.022,v,12.662,6.38,x>43?0x144451:x>0?0x89314a:0x165c65,S.cloth)
    for(const dir of sides)f.tile(x,y+.027,v+dir*3.025,12.281,.063,cham,S.gilt)
    r.box(x,flight-.61,v,6.61,.489,1.273,navy,S.marine)
    r.box(x,flight-.875,v,6.39,.062,1.093,lemon,S.strip)
    q.glow(x,v,6.88,warm,.66)
   }
  }
  t.tile(s*39.08,flight+.017,0,36.133,13.417,s>0?0xdbcca9:0xc5967e,S.onyx)
  t.tile(s*39.08,flight+.026,0,35.876,3.535,s>0?plum:0x1a464a,S.cloth)
  t.tile(0,flight+.018,s*10.627,49.13,4.165,0x274455,S.onyx)
  for(const x of [32.69,49]){
   r.box(x*s,sky-.492,0,11.528,.352,9.79,navy,S.flute)
   for(let i=0;i<3;i++)for(const sign of sides){
    r.box(x*s,sky-.702,(4.561-.372*i)*sign,10.886-i*.711,.156,.177,i===1?brass:warm,i===1?S.gilt:S.strip)
   }
   compass(q,x*s,flight+.029,0,2.441)
  }
  for(const x of [-65,-38,-20,20,38,65])q.glow(x,s*16,9.36,lemon,.793)
 }
 compass(q,0,y+.042,0,5.747)
 q.glow(0,0,18,lemon,1.044)
 // Cascading prisms form a double spiral above the compass. The shortest
 // pendants are at the outer edge and catch a moving gold highlight.
 const h=sky-.435
 t.cyl(0,h,0,6.53,.218,teal,S.flute,48)
 t.cyl(0,h-.136,0,6.14,.121,0x312635,S.gilt,48)
 for(const radius of [6.41,5.966,4.705,2.435,1.32])t.ring([0,h-.22,0],radius,.091,lemon,S.strip,50)
 for(let k=0;k<3;k++){
  const n=42-k*8,R=4.963-k*1.43
  for(let i=0;i<n;i++){
   const a=i*TAU/n+k*.214,x=R*cos(a),z=R*sin(a)
   const drop=1.85+k*1.135+sin(2*a+k*2.123)*.813+.281*cos(a*5)
   const top=h-drop
   f.box(x,top+drop*.5,z,.027,drop,.027,brass,S.gilt)
   r.cyl(x,top-.424,z,.127,1.231,lemon,S.strip,6,.107)
   f.cyl(x,top-.092,z,.152,.283,brass,S.gilt,6)
   r.cyl(x,top-1.17,z,.021,.411,k%2?warm:cyan,S.lamp,6,.128)
   f.cyl(x,top-.887,z,.131,.083,brass,S.gilt,7)
  }
 }
 t.cyl(0,h-2.81,0,.127,5.66,brass,S.gilt,10)
 t.oval(0,h-5.534,0,.8,.877,.8,warm,S.lamp,14,9)
 for(let i=0;i<3;i++)r.place(0,h-5.534,0,i*Math.PI/3,()=>r.ring([0,0,0],1.273,.087,brass,S.gilt,24,true))
}
export function grand(q:Shipyard){
 paneling(q)
 stairs(q)
 foyer(q)
}
