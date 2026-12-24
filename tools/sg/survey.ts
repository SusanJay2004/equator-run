import {parseIsland} from '../../src/sg/atlas'
import {mapBox,drawChart,islandNames,sourceText} from '../../src/sg/mapInk'
async function open(){
 const c=document.querySelector('canvas')!
 const read=async(path:string)=>new Uint8Array(await(await fetch('/assets/'+path)).arrayBuffer())
 const [v,e]=await Promise.all(['singapore.sgmap','relief.sgh'].map(read))
 const a=await parseIsland(v,e)
 const ctx=c.getContext('2d')!
 console.log('Island ready',Math.round(performance.now()),'ms')
 Object.assign(window,{survey:(x:number,z:number,w:number,dev=true)=>{
  c.width=innerWidth;c.height=innerHeight
  const box=mapBox(x,z,w,w*c.height/c.width)
  drawChart(ctx,a,box,{grid:true,names:true,dev})
  if(!dev){islandNames(ctx,box)
   ctx.font='bold 23px Arial';ctx.fillStyle='#ffbd73';ctx.fillText('EQUATOR   /   2070',30,44)
   ctx.font='13px Microsoft YaHei';ctx.fillStyle='#d2e3e7';ctx.fillText('新加坡   ·   全岛路网     /     01° 17′ N',31,68)
  }
  sourceText(ctx)
 }})
}
void open()
