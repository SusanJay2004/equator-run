import * as T from 'three'
import {Batch} from './geometry'
import {Variant,material as M,lining,piping,belt} from './seams'
import {collection,cuts,selection} from './wardrobe'
import {aquaKit} from './aquaKit'
import {portrait} from './portrait'
import {tailoring} from './tailor'
import {streetwear} from './streetwear'
import {guestLook,personal} from './guests'

// One indexed buffer per silhouette and level. A single row of a floating-
// point texture holds all twelve affine transforms and ten palette slots.
// Crowd density therefore has no effect on draw calls for a given cut.
export function tailorBuffers(q:Variant){
 const {body,legs,arms,head}=q.design===44?aquaKit(q):q.level===2?{...tailoring(q),head:portrait(q)}:streetwear(q)
 if(q.design>=24&&q.design<30)personal(body,head,q.design-24)
 if(q.design===21)patrolVest(body,head,q.level)
 if(q.design===46){
  const glow=0xf1fa68,steel=0x263139
  body.box(0,.198,.011,.34,.462,.308,0x172833,M.textile)
  body.box(0,.017,0,.393,.07,.341,steel,M.rubber)
  for(const y of [.319,.127]){
   body.box(0,y,.011,.353,.032,.327,glow,M.glow)
   body.box(0,y,.011,.357,.013,.331,0xbdd7d6,M.thread)
  }
  body.box(0,.397,.014,.019,.142,.334,0x273849,M.textile)
  for(let i=0;i<2;i++){
   const t=i?1:-1
   body.box(t*.113,.245,-.163,.084,.092,.044,steel,M.textile)
   body.box(t*.113,.264,-.188,.082,.014,.018,0xa0b3b0,M.metal)
   arms[i][0].cyl(0,-.159,0,.076,.036,glow,M.glow,9)
   arms[i][1].cyl(0,-.211,0,.062,.043,glow,M.glow,9)
   legs[i][1].cyl(0,-.16,0,.083,.041,glow,M.glow,9)
   legs[i][1].cyl(0,-.16,0,.085,.016,0xb6c1b1,M.thread,9)
   head.beam([.107*t,.18,0],[.067*t,.004,-.049],.014,steel,M.rubber)
   head.beam([.067*t,.004,-.049],[0,-.012,-.078],.014,steel,M.rubber)
  }
  body.box(0,.219,-.154,.022,.405,.016,steel,M.rubber)
  body.box(.117,.398,-.149,.067,.094,.042,0x202733,M.rubber)
  body.beam([.132,.406,-.151],[.162,.554,-.149],.009,steel,M.rubber)
  head.oval(0,.207,-.004,.152,.119,.158,lining,M.rubber,14,7)
  head.oval(0,.186,-.008,.17,.013,.197,lining,M.rubber,16,5)
  head.oval(0,.201,-.007,.154,.013,.164,steel,M.rubber,16,4)
  head.box(0,.249,-.152,.088,.067,.026,0x963534,M.rubber)
  head.box(0,.248,-.169,.06,.011,.008,0xffecb2,M.metal)
  head.box(0,.248,-.169,.011,.048,.008,0xffecb2,M.metal)
 }
 if(q.design===47){
  body.oval(0,.476,-.016,.137,.041,.129,0xfff2d4,M.textile,14,6)
  body.beam([-.095,.457,-.106],[-.11,.32,-.144],.061,0xfff9da,M.textile,.019)
  body.beam([-.11,.32,-.144],[-.089,.217,-.133],.063,0xfff6df,M.textile,.019)
  body.box(-.086,.233,-.141,.062,.012,.016,0xcd3b29,M.thread)
 }
 if(q.design===18){
  body.box(0,.129,-.14,.294,.53,.026,lining,M.textile)
  body.box(0,.067,-.157,.191,.13,.013,belt,M.textile)
  body.box(0,.124,-.166,.191,.012,.012,piping,M.thread)
  for(const s of [-1,1])body.beam([s*.116,.385,-.139],[s*.111,.474,-.029],.023,lining,M.textile)
 }
 const pieces:Batch[]=[body,head,legs[0][0],legs[0][1],arms[0][0],arms[0][1],legs[1][0],legs[1][1],arms[1][0],arms[1][1],legs[0][2],legs[1][2]]
 const arrays=pieces.map(b=>b.pack())
 const vertices=arrays.reduce((n,a)=>n+a.coords.length/5,0)
 const total=arrays.reduce((n,a)=>n+a.indices.length,0)
 const coords=new Float32Array(vertices*5),tags=new Uint8Array(vertices*4),dirs=new Int8Array(vertices*3),ids=new Uint8Array(vertices)
 const indices=vertices>65535?new Uint32Array(total):new Uint16Array(total)
 let offset=0,k=0
 for(let i=0;i<arrays.length;i++){
  const a=arrays[i],size=a.coords.length/5
  coords.set(a.coords,offset*5);tags.set(a.tags,offset*4);dirs.set(a.dirs,offset*3)
  ids.fill(i,offset,offset+size)
  for(let j=0;j<a.indices.length;j++)indices[k++]=a.indices[j]+offset
  offset+=size
 }
 return {coords,dirs,tags,ids,indices}
}
export type Garment=ReturnType<typeof tailorBuffers>
export function design(q:Variant,packed?:Garment){
 const {coords,tags,dirs,ids,indices}=packed??tailorBuffers(q)
 const geometry=new T.InstancedBufferGeometry()
 const data=new T.InterleavedBuffer(coords,5),palette=new T.InterleavedBuffer(tags,4)
 geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
 geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
 geometry.setAttribute('tint',new T.InterleavedBufferAttribute(palette,3,0,true))
 geometry.setAttribute('surface',new T.InterleavedBufferAttribute(palette,1,3))
 geometry.setAttribute('normal',new T.BufferAttribute(dirs,3,true))
 geometry.setAttribute('joint',new T.BufferAttribute(ids,1))
 geometry.setIndex(new T.BufferAttribute(indices,1))
 return geometry
}
export const npcLook=(index:number,level:number):Variant=>{
 const [top,style,femme]=cuts[index]
 return {top,style,femme:!!femme,level,player:false,fight:false,design:index}
}
export function mainLook(kit:number,foe:number):Variant{
 const a=selection(kit)
 return {top:foe?6:a.top,style:foe?[0,0,2,10][foe]:a.hair,femme:!foe||foe===2,level:2,player:true,fight:foe>0,design:foe}
}
export const staffLook=(femme:boolean,level:number):Variant=>({design:18,top:1,style:4,player:false,fight:false,level,femme})
export const patrolLook=(femme:boolean,level:number):Variant=>({design:21,top:1,style:4,player:false,fight:false,level,femme})
function patrolVest(body:Batch,head:Batch,level:number){
 const navy=0x19263e,reflect=0xbaff70,patch=0x2b475f
 body.box(0,.217,0,.336,.336,.306,navy,M.textile)
 body.box(0,.048,0,.361,.072,.328,0x151926,M.rubber)
 body.box(0,.264,.158,.298,.074,.009,patch,M.textile)
 for(const s of [-1,1]){
  body.beam([s*.112,.371,-.133],[s*.129,.465,-.045],.061,navy,M.textile)
  body.beam([s*.129,.465,-.045],[s*.127,.369,.126],.061,navy,M.textile)
  for(const side of [-1,1]){
   body.box(s*.127,.303,side*.156,.021,.164,.011,reflect,M.glow)
   body.box(0,.221+s*.028,side*.157,.317,.011,.012,reflect,M.glow)
  }
  body.box(s*.159,.081,-.064,.07,.123,.121,patch,M.rubber)
  if(level>0){
   body.box(s*.075,.144,-.164,.099,.096,.037,patch,M.textile)
   body.box(s*.075,.163,-.182,.089,.018,.011,navy,M.rubber)
   body.box(s*.121,.427,-.089,.034,.013,.049,reflect,M.thread)
   for(let i=0;i<3;i++)body.beam([s*(.024+i*.033),.275,.172],[s*(.043+i*.033),.295,.172],.006,0xdaf9ed,M.thread)
  }
 }
 body.box(-.082,.328,-.16,.067,.114,.05,0x151823,M.rubber)
 body.box(-.082,.344,-.189,.047,.017,.006,0x8df0eb,M.glow)
 body.tube([-.099,.38,-.163],[-.113,.461,-.134],.006,navy,M.rubber,6)
 body.box(.081,.333,-.159,.055,.061,.023,0xffc85e,M.metal)
 body.box(0,.048,-.167,.069,.053,.015,0x798d99,M.metal)
 head.box(0,.209,-.119,.042,.039,.008,0xe9c66b,M.metal)
 head.oval(0,.162,-.108,.091,.006,.094,navy,M.rubber,12,4)
 if(level){
  head.oval(-.111,.106,-.009,.021,.036,.03,patch,M.rubber,8,5)
  head.tube([-.119,.108,-.009],[-.109,.067,-.085],.005,navy,M.rubber,5)
  head.tube([-.109,.067,-.085],[-.056,.047,-.114],.005,navy,M.rubber,5)
  head.oval(-.054,.048,-.118,.019,.011,.011,0x161f2e,M.rubber,6,4)
 }
}
// Spread this work over the same workers as the road blocks. A numeric ID
// names each reusable cut, independent of the tint or animation of a person.
export function castPattern(index:number):[number,Variant]|undefined{
 const i=index%cuts.length,l=Math.floor(index/cuts.length)
 if(l<3)return [i+l*32,npcLook(i,l)]
 index-=cuts.length*3
 if(index<collection.length)return [1200+index,mainLook(index,0)]
 index-=collection.length
 if(index<6)return [400+index,staffLook(!!(index%2),Math.floor(index/2))]
 if(index<9)return [1456+index-5,mainLook(0,index-5)]
 if(index<15)return [1500+index-9,guestLook(index-9)]
}
