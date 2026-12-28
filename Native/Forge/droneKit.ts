import {createRequire} from 'node:module'
import {resolve,join} from 'node:path'
import {writeFileSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
const {createCanvas,GlobalFonts}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas') as typeof import('@napi-rs/canvas')
const folder=join(process.env.EQUATOR_CONTENT||join(process.env.EQUATOR_WORK!,'..','Equator','Content'),'IsleData','Type')
if(!GlobalFonts.registerFromPath(join(folder,'NotoSansCJKsc-Medium.otf'),'Signal Ink'))throw Error('Missing Noto')
const table=Buffer.alloc(65536*289)
const c=createCanvas(48,48),p=c.getContext('2d')
p.font='42px "Signal Ink"';p.fillStyle='#fff';p.textBaseline='middle';p.textAlign='left'
let count=0
for(let cp=32;cp<=0xffff;cp++){
 const ch=String.fromCharCode(cp)
 if(!/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Latin}0-9 ,.!?+♥❤&·_\-]/u.test(ch))continue
 p.clearRect(0,0,48,48)
 const at=cp*289
 table[at]=Math.max(5,Math.min(47,Math.round(p.measureText(ch).width)))+1
 p.fillText(ch,1,23)
 const a=p.getImageData(0,0,48,48).data
 for(let i=0;i<2304;i++)if(a[4*i+3]>112)table[1+at+(i>>3)]|=1<<(i&7)
 count++
}
const packed=deflateSync(table,{level:6})
writeFileSync(join(folder,'Lights.eqd'),packed)
console.log('Noto luminous alphabets',count,packed.length)
