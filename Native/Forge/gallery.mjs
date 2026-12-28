// Pack sixteen in-engine renders for the studio displays. No web resources.
import {createCanvas,loadImage} from '@napi-rs/canvas'
import {writeFileSync} from 'node:fs'
import {join} from 'node:path'
const source=["marinaNight02","jewelDay02","sentosaSun01","lionAtBlue02","hive04","marinaDay02","utown01","skyParkGlow01","supertree01","sentosaCurve01","nap480","nap482","nap485","flyer02","jewelGlow01","lionDay01"]
const width=Number(process.argv[2]||1024),height=width*9/16
const strip=createCanvas(width*4,height*4),ctx=strip.getContext('2d')
const work=process.env.EQUATOR_WORK
ctx.imageSmoothingQuality='high'
for(const [j,key] of source.entries()){
 const frame=await loadImage(join(work,key+'.png'))
 ctx.drawImage(frame,j%4*width,Math.floor(j/4)*height,width,height)
}
writeFileSync(width===1024?'Native/Art/Gallery.jpg':join(work,'indexGallery.jpg'),strip.toBuffer('image/jpeg',95))
