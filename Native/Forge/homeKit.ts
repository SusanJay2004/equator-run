import './paper'
import {Batch,S} from '../../src/geometry'
import {fixtures} from '../../src/apartment'
import {artUV} from '../../src/homeMaterial'
import {collection,fan,rooms} from '../../src/homeRooms'
import {grow,rooftop} from '../../src/homeRoof'
import {furnishings} from '../../src/address'
import {newRun} from '../../src/sg/book'
import {apartmentShell} from '../../src/sg/venues/terrace'
import {writeProp} from './kitWriter'

const channels=[S.matte,0,0,0,0,S.neon,S.chrome,206,207,208,S.cloth,213,209,204,205,210,S.cloth,211,S.window,S.concrete,S.cloth,212,S.paint]
function piece(id:number,build:(b:Batch)=>void){
 const mesh=new Batch()
 build(mesh)
 const raw=mesh.pack()
 for(let i=3;i<raw.tags.length;i+=4){
  const v=channels[raw.tags[i]]
  if(v===undefined)throw Error('Unassigned home surface '+raw.tags[i])
  raw.tags[i]=v
 }
 const size=writeProp(id,[raw])
 if(id<=298)console.log(id,raw.indices.length/3,'faces',size,'bytes')
}
piece(292,rooftop)
piece(293,fan)
const standIn=new Batch()
apartmentShell(standIn);writeProp(294,[standIn])
for(const [j,f] of furnishings.entries())piece(295+j,b=>rooms(b,f))
piece(299,b=>{
 b.ring([0,.007,0],.204,.027,0xfff087,5,24)
 b.cyl(0,.043,0,.094,.047,0xff4529,5,16)
})
piece(300,b=>{
 b.oval(0,0,0,.309,.125,.16,0xff7934,5,24,11)
 b.tri([.191,0,0],[.489,.062,-.195],[.489,.062,.195],0xe74719,5)
 b.oval(-.179,.105,0,.043,.027,.038,0x112738,0,12,8)
 b.ring([0,-.171,0],.506,.057,0x73ffe8,5,36)
 for(const s of [-1,1])b.oval(.014,.033,.133*s,.071,.052,.079,0xd8a458,5,9,7)
})
piece(301,b=>{
 for(let i=0;i<7;i++)b.oval(.497*Math.sin(i*.898),.213,.497*Math.cos(i*.898),.071,.079,.073,i%2?0xf6a238:0xffefd2,5,6,4)
})
const profile=newRun().profile
for(let j=0;j<9;j++)piece(302+j,b=>collection(b,profile,j))
for(let row=0;row<3;row++)for(let j=0;j<9;j++)
 piece(311+9*row+j,b=>grow(b,row,(j+2)*.1))
for(let j=0;j<16;j++)piece(338+j,b=>{
 b.panel(-10.087-.294,1.838,5.367,2.919,1.604,Math.PI/2,0xffffff,14,artUV(j))
})


// Thin ambient occlusion under raised furniture and the balcony rails.
const shadow=new Batch()
for(const {x,z,w,d,h,tag} of fixtures){
 const wall=tag==='wall'
 const small=Math.min(w,d)
 const strength=wall?0x785911:small<.71?0xb94417:h<.94?0xa96612:0xc19c11
 const reach=wall?.714:h<.84?.519:.87
 shadow.tile(x,.028,z,w+reach,d+reach,strength,214,0,[0,0,1,1])
}
writeProp(403,[],[shadow])
for(const [j,ink] of [0xa10000,0x710000,0xc80000].entries()){
 const pad=new Batch()
 pad.tile(0,0,0,1,1,ink,214,0,[0,0,1,1])
 writeProp(404+j,[],[pad])
}
