import './paper'
import {canvas} from '../../src/sg/mapInk'
import {signage} from '../Sim/harbour'
import {loadCity} from '../../tools/sg/read'
import {join} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
const out=join(process.env.EQUATOR_WORK!,'Art')
const {slots,side}=signage(loadCity())
const ctx=canvas(side,side)
ctx.clearRect(0,0,side,side)
ctx.textBaseline='alphabetic'
ctx.fillStyle='#fff'
for(const [i,p] of slots.entries()){
 const serif=!p.road&&i%5===2&&p.name.length>4
 const font=serif?'Georgia':'Arial'
 const size=p.road?56:92
 ctx.font=(p.road?'600':serif?'500':'800')+' '+size+'px '+font+', "Microsoft YaHei", "Noto Sans SC", sans-serif'
 const g=ctx.measureText(p.name)
 const scaleY=(p.h*(p.road?.76:.804))/Math.max(g.actualBoundingBoxAscent+g.actualBoundingBoxDescent,1)
 const scaleX=p.w*(p.road?.928:.946)/Math.max(g.width,1)
 ctx.save()
 ctx.translate(p.x+p.w/2,p.y+p.h/2)
 ctx.scale(scaleX,scaleY)
 ctx.fillText(p.name,-g.width*.5,(g.actualBoundingBoxAscent-g.actualBoundingBoxDescent)*.5)
 ctx.restore()
}
mkdirSync(out,{recursive:true})
const buffer=(ctx.canvas as unknown as {toBuffer:(t:string)=>Buffer}).toBuffer('image/png')
writeFileSync(join(out,'T_StreetType.png'),buffer)
console.log(slots.length,'plates,',side+'px,',buffer.length,'bytes')
