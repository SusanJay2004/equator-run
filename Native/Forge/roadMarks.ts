/** Lettering for the fictional road fleet. One ink mask per character,
 * enough padding for mip sampling when the vehicle recedes. */
import {createRequire} from 'node:module'
import {join,resolve} from 'node:path'
import {readFileSync,writeFileSync} from 'node:fs'
const {createCanvas,GlobalFonts}=createRequire(resolve('Native/package.json'))('@napi-rs/canvas') as typeof import('@napi-rs/canvas')
const work=process.env.EQUATOR_WORK!
const dir=join(work,'Art')
const fonts=join(process.env.EQUATOR_CONTENT||join(work,'..','Equator','Content'),'IsleData','Type')
if(!GlobalFonts.registerFromPath(join(fonts,'BarlowCondensed-SemiBold.ttf'),'Road Stamp'))throw Error('Fleet font')
const side=1024,pad=128
const canvas=createCanvas(side,side),ctx=canvas.getContext('2d')
ctx.fillStyle='black'
ctx.fillRect(0,0,side,side)
ctx.fillStyle='white'
ctx.textBaseline='alphabetic'
ctx.textAlign='left'
ctx.font='134px "Road Stamp"'
for(const [i,g] of Array.from('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ ').entries()){
 if(g===' ')continue
 const x=(i%8)*pad,y=Math.floor(i/8)*pad
 const m=ctx.measureText(g)
 const w=m.actualBoundingBoxRight+m.actualBoundingBoxLeft,h=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent
 if(!(w>1&&h>16&&Number.isFinite(w+h)))throw Error('Glyph metrics '+g)
 const width=g==='1'?53:g==='I'?22:g==='W'||g==='M'?85:g==='J'?60:73
 ctx.save()
 ctx.translate(x+(pad-width)*.5,y+12)
 ctx.scale(width/w,104/h)
 ctx.fillText(g,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent)
 ctx.restore()
 const pixels=ctx.getImageData(x,y,pad,pad).data
 let ink=0
 for(let a=0;a<pad*pad;a++)if(pixels[a*4]>127){
  if(a%pad<7||a%pad>120||a<7*pad||a>=pad*121)throw Error('Atlas boundary '+g)
  ink++
 }
 if(ink<841||ink>9400)throw Error('Unusable ink coverage '+g)
}
const path=join(dir,'T_RoadMarks.png')
writeFileSync(path,canvas.toBuffer('image/png'))
const file=join(dir,'manifest.json'),items=JSON.parse(readFileSync(file,'utf8'))
items.RoadMarks={path,mode:'type',w:side,h:side}
writeFileSync(file,JSON.stringify(items,null,2))
console.log('36 road glyphs + space,',path)
