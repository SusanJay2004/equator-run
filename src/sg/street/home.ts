import type {Piece} from './plan'
import {F} from './finish'
import {porcelain,shade,type Kit,black} from './kit'
import {lamp,pot,stack,tumbler,vase,plate} from './objects'
import {sin,cos} from '../../math'
import type {V} from '../../geometry'

// Channel-tufted upholstery and contrasting piping.
export function cushion(b:Kit,x:number,y:number,z:number,w:number,h:number,d:number,col:number){
 b.round(x,y,z,w,h,d,Math.min(h*.34,d*.334,w*.28),col,F.linen,true)
 const Z=z+d*.501
 b.box(x,y-h*.169,Z,w*.832,.004,.004,shade(col,.804),F.linen)
 b.box(x,y+h*.177,Z,w*.832,.004,.004,shade(col,.935),F.linen)
}
function sofa(b:Kit,w:number,d:number){
 const k=b.p.scheme%2===1?0xdbbb90:b.dye
 for(const s of [-1,1]){
  for(const a of [-1,1])b.cyl((w*.5-.17)*s,.092,(d*.5-.168)*a,.026,.184,b.metal,F.bronze,12,.036)
  b.round((w*.5-.09)*s,.428,0,.178,.637,d,.079,k,F.linen,true)
  b.round((w*.5-.09)*s,.751,.028,.164,.044,d-.14,.017,b.wood,F.oak)
 }
 b.round(0,.186,0,w-.116,.125,d-.11,.049,b.wood,F.oak)
 b.round(0,.536,-d*.393,w-.26,.726,d*.213,.077,k,F.linen)
 const count=Math.max(2,Math.round(w/.873)),span=(w-.359)/count
 for(let i=0;i<count;i++){
  const x=span*(i+.5-count*.5)
  cushion(b,x,.351,.081,span-.014,.239,d-.211,k)
  cushion(b,x,.722,-d*.217,span-.023,.567,.262,k)
 }
 for(const a of [1,-1])b.place(a*(w*.5-.472),.647,-.011,a*.283,()=>{
  cushion(b,0,0,0,.469,.426,.223,a<0?b.metal:porcelain)
  for(let j=-2;j<=2;j++)b.box(.056*j,0,.1116,.011,.26,.004,b.dye,F.linen)
 })
}
function bed(b:Kit,w:number,d:number){
 const wood=b.wood,sheet=0xf7f0e6
 b.round(0,.234,0,w,.419,d-.03,.074,wood,F.oak)
 b.round(0,.514,.034,w-.106,.249,d-.311,.114,sheet,F.linen,true)
 for(let i=0;i<10;i++)b.round((i-4.5)*w*.1,.649,-d*.45,w*.097,1.02,.186,.045,b.dye,F.linen)
 for(const k of [-1,1]){
  cushion(b,.481*k,.734,-.668,.842,.228,.493,sheet)
  cushion(b,.372*k,.781,-.44,.61,.24,.351,b.wall)
 }
 // Layered duvet. Drape each outer edge over the mattress with a
 // rolled-over top and shallow ripples along the long side.
 const point=(i:number,j:number):V=>{
  const u=i/39,v=j/26,t=Math.abs(u-.5)*2
  const y=.727+.015*sin(9*u+v*11)+.008*cos(u*31+v*5)-.243*t**27-.173*v**29+.062*(1.-v)**38
  return [(u-.5)*(w+.024)+.006*sin(v*14),y,-.368+1.622*v+.024*cos(u*8)]
 }
 for(let i=0;i<39;i++)for(let j=0;j<26;j++)b.quad(point(i,j+1),point(i+1,j+1),point(i+1,j),point(i,j),
  j===19||j===24?b.metal:j>=18?b.dye:sheet,F.linen)
 b.round(0,.766,-.272,w*.983,.094,.257,.046,sheet,F.linen,true)
 b.tile(0,.005,.681,w+1.7,d*.864,b.wall,F.carpet)
 b.print(0,2.014,-d*.5+.077,2.133,.927,4,true)
}
function hob(b:Kit,x:number,z:number,y:number){
 b.round(x,y+.015,z,.815,.027,.518,.012,black,F.lacquer)
 for(const s of [-1,1]){
  b.ring([x+.188*s,y+.031,z],.142,.005,0x837973,F.chrome,32)
  b.ring([x+.188*s,y+.031,z],.115,.003,b.metal,F.chrome,24)
 }
 b.cyl(x-.188,y+.134,z,.13,.194,0xb4b3a9,F.chrome,28,.144)
 b.oval(x-.188,y+.23,z,.146,.028,.146,b.ink,F.chrome)
 b.cyl(x-.188,y+.275,z,.021,.038,black,F.plain)
 for(const a of [-1,1])b.box(x-.188+.148*a,y+.186,z,.092,.023,.037,black,F.plain)
}
function tap(b:Kit,x:number,y:number,z:number){
 b.cyl(x,y+.185,z,.021,.372,b.metal,F.chrome,12)
 b.cyl(x,y+.043,z,.034,.077,b.metal,F.chrome)
 b.tube([x,y+.367,z],[x,y+.367,z+.186],.02,b.metal,F.chrome,12)
 b.cyl(x,y+.331,z+.186,.022,.084,b.metal,F.chrome)
 b.box(x+.043,y+.169,z,.077,.022,.029,b.metal,F.chrome)
}
export function cupboards(b:Kit,y:number,z:number,w:number,h:number,d:number,n:number,col:number){
 b.box(0,y+h*.5,z,w-.01,h-.016,d-.034,b.ink,F.plain)
 const step=w/n
 for(let j=0;j<n;j++){
  const x=step*(j+.5-n*.5)
  b.round(x,y+h*.5,z+d*.5-.011,step-.012,h-.019,.042,.009,col,F.oak)
  b.box(x+(j%2===0?1:-1)*(step*.5-.074),y+h*.655,z+d*.5+.029,.018,Math.min(h*.26,.383),.046,b.metal,F.bronze)
 }
}
function galley(b:Kit,w:number,d:number){
 const start=-w*.5
 cupboards(b,.122,0,w,.803,d-.066,Math.ceil(w/.725),b.wood)
 b.box(0,.059,-.054,w-.062,.118,d-.177,b.ink,F.lacquer)
 b.round(0,.954,0,w,.06,d,.016,0xe9dfca,F.stone)
 b.box(0,1.357,-d*.47,w,.77,.049,b.wall,F.tile)
 cupboards(b,1.72,-.147,w,.918,d-.309,Math.ceil(w/.654),b.wall)
 b.emitter(0,1.526,.04,.236)
 b.box(0,1.698,-.038,w-.112,.027,.059,0xffedc5,F.led)
 b.round(start+w*.296,.99,.024,.789,.016,.49,.006,0x555558,F.chrome)
 b.round(start+w*.296,1.001,.024,.743,.014,.433,.005,b.ink,F.lacquer)
 tap(b,start+w*.262,.994,-.211)
 hob(b,w*.213,.031,.988)
 b.box(w*.213,1.662,-.127,.97,.092,.484,0x858b8d,F.chrome)
 pot(b,-w*.424,.985,.042,.493,true)
 for(let i=0;i<3;i++){
  const x=w*.338+i*.124
  b.cyl(x,1.083,.036,.053,.196,i===1?porcelain:b.dye,F.ceramic,16)
  b.cyl(x,1.191,.036,.054,.024,b.wood,F.oak,16)
 }
}
export function stool(b:Kit,x:number,z:number,h:number,seat:number,back=false){
 const r=Math.min(.221,h*.377)
 b.cyl(x,h*.5,z,.023,h,b.metal,F.bronze,14)
 b.cyl(x,.036,z,r,.029,b.ink,F.chrome,24,r*.762)
 b.cyl(x,.064,z,r*.762,.021,b.ink,F.chrome,24,.05)
 b.ring([x,h*.363,z],r*.734,.014,b.metal,F.chrome,17)
 b.box(x,h*.363,z,r*1.48,.012,.022,b.metal,F.chrome)
 b.cyl(x,h-.044,z,r*.931,.041,b.wood,F.oak,24)
 b.cyl(x,h-.018,z,r,.059,seat,F.linen,24,.978*r)
 if(back){
  for(const k of [-1,1])b.tube([x+k*.137,h-.073,z-.098],[x+k*.148,h+.407,z-.218],.018,b.wood,F.oak)
  b.round(x,h+.341,z-.203,.419,.256,.067,.031,seat,F.linen,true)
 }
}

export function furnish(b:Kit,q:Piece){
 const {id,w,d,h}=q
 switch(id){
  case 'wall':
   b.box(0,h*.5,0,w,h,d,b.wall,F.plaster)
   for(const k of [-1,1])b.box(0,.082,k*d*.46,w,.167,.044,b.wood,F.oak)
   b.box(0,h-.138,0,w,.11,d+.071,b.wood,F.oak)
   break
  case 'screen':
   for(let k=-9;k<=9;k++)b.box(k*w/19,h*.5,0,.064,h,.19,b.wood,F.oak,.344)
   b.box(0,h,0,w,.098,d,b.metal,F.bronze)
   break
  case 'sofa':sofa(b,w,d);break
  case 'bed':bed(b,w,d);break
  case 'cabinet':cupboards(b,.018,0,w,h,d,5,b.wood);break
  case 'bench':
   cupboards(b,.049,0,w,h-.05,d,1,b.wood)
   b.round(0,h+.006,0,w+.022,.035,d+.021,.014,b.wall,F.stone)
   lamp(b,0,h+.026,0,.478)
   break
  case 'sink':galley(b,w,d);break
  case 'stool':stool(b,0,0,h,b.dye);break
  case 'sideboard':
   cupboards(b,.109,0,w,.468,d,4,b.wood)
   b.box(0,.061,0,w-.114,.102,d-.087,b.ink,F.plain)
   b.round(0,.58,0,w,.041,d,.013,b.wall,F.stone)
   b.print(0,1.644,.076,w*.781,.94,3,true,true)
   for(let i=0;i<2;i++){
    const x=(i?1:-1)*w*.407
    b.round(x,.761,0,.134,.325,.181,.027,b.ink,F.plain)
    b.round(x,.761,.089,.119,.31,.027,.012,black,F.linen)
   }
   stack(b,.41,.603,0)
   break
  case 'island':
   cupboards(b,.034,0,w,h-.072,d*.811,4,b.wood)
   b.round(0,h-.023,0,w,.059,d,.024,porcelain,F.stone)
   vase(b,-w*.337,h,0,.426,b.dye)
   plate(b,.59,h,.018,.144,false)
   tumbler(b,.29,h,.021,1.24)
   break
  case 'coffee':
   b.tile(0,.004,0,w+.86,d+1.27,shade(b.dye,.729),F.carpet)
   b.tile(0,.006,0,w+.691,d+1.131,shade(b.wall,.756),F.cane)
   for(const k of [-1,1])b.round(k*w*.311,h*.463,0,.132,h*.889,d*.764,.043,b.wood,F.oak)
   b.round(0,h-.031,0,w,.061,d,.029,b.wall,F.stone,true)
   stack(b,-w*.243,h,0)
   vase(b,w*.252,h,0,.317,b.dye)
   tumbler(b,.035,h,.171,1.366)
   break
  case 'vanity':
   cupboards(b,.284,0,w,.546,d*.874,3,b.wood)
   b.round(0,.849,0,w,.071,d,.033,b.wall,F.stone)
   b.turn(0,.89,0,[[.12,0],[.135,.004],[.285,.121],[.284,.144],[.267,.145],[.196,.084],[0,.021]],porcelain,F.ceramic,36,.729)
   tap(b,0,.894,-.243)
   b.emitter(0,2.266,.184,.492)
   b.round(0,1.842,-d*.412,1.546,1.188,.084,.039,0xfee0bc,F.led,true)
   b.round(0,1.84,-d*.356,1.504,1.133,.077,.035,0xbbcfdb,F.vanity,true)
   for(let i=0;i<3;i++)b.round(.55,.909+i*.05,.063,.443,.052,.21,.024,i===2?b.dye:porcelain,F.linen)
   vase(b,-.679,.89,.051,.247,b.dye,true)
   break
  case 'bath':{
   const y=.639
   b.turn(0,.021,0,[[.723,0],[.813,.061],[.918,y-.12],[.915,y],[.887,y+.03],[.813,y+.03],[.799,y-.021],[.641,.091],[.01,.074]],porcelain,F.ceramic,48,.61)
   b.oval(0,.491,0,.712,.011,.412,0x8cabb6,F.mirror,36,6)
   b.cyl(-.966,.444,0,.036,.881,b.metal,F.chrome)
   b.box(-.809,.873,0,.394,.061,.069,b.metal,F.chrome)
   b.tube([0,1.706,-.67],[0,2.43,-.67],.029,b.metal,F.chrome)
   b.tube([0,2.411,-.67],[0,2.411,0],.022,b.metal,F.chrome)
   b.cyl(0,2.384,0,.192,.049,b.metal,F.chrome,24)
   b.box(0,.001,0,3.49,.018,2.42,b.floor,F.tile)
   break
  }
  case 'lift':{
   b.box(0,h*.5,0,w,h,d-.04,b.ink,F.lacquer)
   for(const k of [-1,1]){
    b.box(.504*k,1.311,d*.5,.997,2.622,.061,b.metal,F.chrome)
    for(let j=0;j<=7;j++)b.box(k*(1.2+j*.091),1.322,d*.522,.026,2.647,.073,b.metal,F.bronze)
    b.box(k*1.036,1.322,d*.522,.023,2.647,.02,b.light,F.led)
   }
   b.print(0,2.887,d*.51,1.164,.432,8,true,true)
   break
  }
 }
}
