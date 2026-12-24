import {Batch,S} from '../../geometry'
import {dragon} from '../../residents'
import {dragonSlide} from '../../voidDeck'
import {Monuments} from '../atelier'
import {F} from '../fabric'

export const playLot={x:259.1,y:3.303,z:-5084.12}
export const teaCentre={x:-340.39,y:3.418,z:-6004.861,yaw:0}
const tile=0x137975,wood=0x713425,trim=0xefb85e,bone=0xffedce,dark=0x1a3335
export function toaPayoh(m:Monuments){
 m.site(playLot.x,playLot.z,610,q=>{
  const {x,y,z}=playLot,b=new Batch()
  b.place(x-dragon.x,y,z-dragon.z,0,()=>dragonSlide(b,b,false))
  const slide=q.chunk.static(b,q.f.standard)!
  const tags=slide.geometry.getAttribute('surface')
  for(let i=0;i<tags.count;i++){
   const s=tags.getX(i)
   if(s===S.mosaic||s===S.sand||s===S.sandstone)tags.setX(i,s===S.mosaic?F.ceramicWall:F.stone)
  }
  q.place(x,y,z,0,()=>{
   const {b,w}=q
   b.box(0,-.256,-1.23,23.64,.897,16.52,tile,F.slab)
   for(const s of [-1,1]){
    w.name(b,'DRAGON',10.03,1.49,2.078+s*.043,1.304,.28,s<0?0:Math.PI,0xffeab7)
    w.name(b,'大巴窑',10.03,1.207,2.078+s*.043,1.068,.252,s<0?0:Math.PI,0x94fff3)
    for(const v of [-10.146,7.584]){
     const u=12.264*s
     b.cyl(u,2.688,v,.091,6.26,dark,F.steel,12,.064)
     b.beam([u,5.7,v],[u-1.346*s,5.974,v],.157,dark,F.steel)
     b.box(u-s,5.866,v,.781,.071,.271,bone,F.led)
     q.light(u-s,5.539,v,11.58,0xffcb7b,2.46)
    }
   }
   for(const u of [-8.7,-2.1,4.531]){
    for(const h of [-1,1])b.box(u+h*.986,.021,6.289,.149,.778,.673,dark,F.steel)
    for(let v=0;v<5;v++)b.box(u,.529,6+v*.135,2.572,.094,.114,wood,F.wood)
    b.box(u,.928,6.542,2.572,.597,.111,wood,F.wood)
   }
   q.light(-6.8,4.117,-2.631,9.78,0xff9b5b,1.74)
   q.light(2.246,3.841,.057,7.664,0x65fff1,1.677)
  })
 })
 m.site(teaCentre.x,teaCentre.z,420,q=>{
  const {x,y,z}=teaCentre,{b,w}=q
  q.place(x,y,z,0,()=>{
   b.box(0,-.576,0,13.88,1.12,8.76,0xdac39d,F.slab)
   b.box(0,3.949,0,14.32,.317,9.19,tile,F.slab)
   b.box(0,3.741,0,13.957,.081,8.936,0x915542,F.wood)
   for(const side of [-1,1]){
    const v=4.384*side,dir=side>0?Math.PI:0
    for(let i=-5;i<6;i++)b.box(i*1.251,3.627,v*.94,.081,.18,.831,wood,F.wood)
    for(const u of [-6.46,-2.186,2.186,6.46]){
     b.box(u,1.885,v*.885,.347,3.89,.449,tile,F.tiles)
     b.box(u,1.617,v*.94,.206,1.846,.051,trim,F.led)
    }
    b.box(0,3.313,v,4.146,.742,.16,dark,F.wood)
    w.name(b,'楼下见',0,3.348,v+side*.093,2.213,.538,dir,0xffda81)
    for(let i=-1;i<=1;i++){
     const u=i*4.336
     b.cyl(u,3.546,side*1.6,.318,.249,0xd88a54,F.brass,24,.209)
     b.cyl(u,3.403,side*1.6,.281,.064,bone,F.led,24)
    }
   }
   for(let i=-1;i<=1;i++)q.place(i*4.336,0,0,0,()=>{
    const col=i?i<0?0x99441d:0x006882:tile
    b.cyl(0,.375,0,.279,.813,0xc0ae82,F.stone,16,.175)
    b.cyl(0,.858,0,.783,.183,col,F.ceramicWall,30)
    b.cyl(0,.944,0,.768,.041,bone,F.silver,30)
    b.cyl(0,.968,0,.754,.023,0xa9582f,F.wood,30)
    for(const s of [-1,1]){
     b.cyl(0,.225,s*.998,.189,.468,col,F.ceramicWall,16,.148)
     b.cyl(0,.438,s*.998,.252,.154,col,F.tiles,20)
     b.cyl(.63*s,1.071,0,.073,.176,bone,F.ceramic,16,.091)
     b.cyl(.63*s,1.161,0,.078,.014,0x4e2616,F.glass,16)
     b.ring([.706*s,1.076,0],.058,.011,bone,F.ceramic,16,true)
     if(i!==0)q.guest(0,0,.998*s,s<0?Math.PI:0,112+i*4+s,.514)
    }
    b.box(-.54,1.052,-.147,.142,.156,.277,wood,F.wood)
    for(const s of [-1,1]){
     b.cyl(-.54,1.142,-.147+.069*s,.032,.036,s<0?trim:bone,F.brass,12)
     b.panel(-.469,1.054,-.147+.066*s,.109,.086,Math.PI/2,trim,F.led)
    }
    if(i){
     b.box(0,.991,0,.852,.029,.951,bone,F.wood)
     for(let j=-4;j<=4;j++)b.tile(j*.095,1.011,0,.004,.856,wood)
     for(let j=-4.5;j<=4.5;j++)b.tile(0,1.012,j*.095,.768,.004,wood)
     for(let j=0;j<21;j++)b.cyl((j%7-3)*.095,1.036,((j*13)%10-4.5)*.095,.041,.041,j%2?wood:trim,F.wood,10)
    }
    q.light(0,3.281,.004,5.1,0xffd699,1.869)
   })
  })
 })
}
