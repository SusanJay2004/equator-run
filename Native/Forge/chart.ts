import './paper'
import {sheet,boxOf,detail} from '../Sim/chart'
import {canvas,drawChart} from '../../src/sg/mapInk'
import {loadCity} from '../../tools/sg/read'
import {existsSync,readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'
import {deflateSync,inflateSync} from 'node:zlib'

const wk=process.env.EQUATOR_WORK!
const dest=join(wk,'Chart')
mkdirSync(dest,{recursive:true})
const {pixels:n}=sheet
const a=loadCity(),c=canvas(n,n,true)
const check=process.argv.includes('check'),refresh=process.argv.includes('refresh')
let total=0,bytes=0,created=0
const offset=Number(process.env.EQUATOR_PAGE||0)
for(const level of [4,3,2,1,0]){
 const {span,u,v}=boxOf(level)
 let count=0
 for(let y=0;y<v;y++)for(let x=0;x<u;x++){
  const left=sheet.x+x*span,top=sheet.z+y*span
  if(!level&&!detail(left+.5*span,top+.5*span))continue
  const file=join(dest,level+'_'+x+'_'+y+'.eqz')
  if((!refresh||total<offset)&&(check||existsSync(file))){
   const packet=readFileSync(file)
   if(check&&inflateSync(packet).length!==4*n*n)throw Error('invalid tile '+file)
   bytes+=packet.length
  }else{
   c.resetTransform();c.clearRect(0,0,n,n)
   drawChart(c,a,{left,right:left+span,top,bottom:top+span},{names:false})
   if(level===4||(level===0&&x===55&&y===43)){
    writeFileSync(join(wk,'Atlas'+level+'.png'),(c.canvas as any).toBuffer('image/png'))
   }
   const raw:Buffer=(c.canvas as any).data()
   if(!created&&!raw.equals(Buffer.from(c.getImageData(0,0,n,n).data)))throw Error('Expected RGBA8')
   created++
   const packet=deflateSync(raw,{level:4})
   if(total%157===0&&!inflateSync(packet).equals(raw))throw Error(file)
   writeFileSync(file,packet)
   bytes+=packet.length
  }
  count++;total++
  if(!check&&created===160){
   console.log('batch',total,'MB',Math.round(process.memoryUsage().rss/1048576))
   writeFileSync(join(wk,'ChartPage.txt'),String(total))
   process.exit(73)
  }
 }
 console.log('layer',level,'tiles',count,'total',total,'MB',Math.round(bytes/1048576))
}
if(!check)writeFileSync(join(dest,'chart.json'),JSON.stringify(sheet))
console.log(check?'Verified':'Exported',total,bytes)
