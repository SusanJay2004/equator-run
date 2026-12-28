// Contact sheet for manual review of UE capture passes. Originals are untouched.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {existsSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
const [cols,width,...names]=process.argv.slice(2)
const frame=process.env.EQUATOR_FOCUS?.split(',').map(Number)
if(frame&&(frame.length!==4||frame.some(x=>x<0||x>1)||!(frame[2]*frame[3]>0)))throw Error('Expected four normalized crop values')
const tile=Number(width),row=Math.round(tile*9/16*(frame?frame[3]/frame[2]:1)),path=process.env.EQUATOR_WORK
const grid=createCanvas(Number(cols)*tile,Math.ceil(names.length/Number(cols))*row),ctx=grid.getContext('2d')
ctx.fillStyle='#111820';ctx.fillRect(0,0,grid.width,grid.height)
ctx.imageSmoothingQuality='high';ctx.font='bold 12px Consolas'
for(const [i,name] of names.entries()){
 if(!/^[a-zA-Z0-9_-]+$/.test(name))throw Error('Expected a capture name')
 const x=i%Number(cols)*tile,y=Math.floor(i/Number(cols))*row
 const f=join(path,name+'.png')
 if(existsSync(f)){
  const shot=await loadImage(f)
  if(frame)ctx.drawImage(shot,shot.width*frame[0],shot.height*frame[1],shot.width*frame[2],shot.height*frame[3],x,y,tile,row)
  else ctx.drawImage(shot,x,y,tile,row)
 }
 ctx.fillStyle='#111820';ctx.fillRect(x+2,y+row-17,name.length*7.4+11,15)
 ctx.fillStyle='#ffffff';ctx.fillText(name,x+7,y+row-5)
}
writeFileSync(join(path,process.env.EQUATOR_SHEET||'review.jpg'),grid.toBuffer('image/jpeg',94))
