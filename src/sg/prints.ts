import {TAU} from '../math'
import {plates,type ViewCard} from './cards'
type C=CanvasRenderingContext2D
const serial=(i:number)=>String(i+1).padStart(2,'0')
const blue=['#0e4851','#6e2933','#2c2f5b','#97502f','#12273a','#1f4657','#314736','#522646']
const warm=['#76e9d6','#ffbd9f','#d1b4ff','#fed878','#ebb482','#97cfdc','#cedd95','#e5b4c3']
export function photo(src:string):Promise<HTMLImageElement|null>{
 if(!/^data:image\/(?:webp|jpeg|png);base64,/i.test(src))return Promise.resolve(null)
 return new Promise(resolve=>{
  const pic=new Image()
  pic.onload=()=>resolve(pic)
  pic.onerror=()=>resolve(null)
  pic.src=src
 })
}
function plate(c:C,i:number){
 // A separate engraved line motif for each empty location.
 const sign=plates[i].place.id
 const path=(pts:number[][],w=2.23)=>{
  c.lineWidth=w;c.beginPath()
  for(const [x,y] of pts)c.lineTo(x,y)
  c.stroke()
 }
 const arc=(x:number,y:number,r:number,w=r,a=0,b=TAU)=>{
  c.beginPath();c.ellipse(x,y,r,w,0,a,b);c.stroke()
 }
 c.save()
 c.translate(379,153)
 c.strokeStyle=warm[i%8]
 c.lineWidth=2.7
 const circle=(n:number,r:number,u=0)=>[Math.cos(n)*r,Math.sin(n)*r+u]
 if(sign==='sands'){
  for(const x of [-69,-3,64]){
   path([[x-19,71],[x-19,-47],[x+7,-51],[x+7,71]])
   for(let j=-16;j<=5;j+=4)path([[x+j,-49],[x+j,70]],1)
  }
  path([[-108,-61],[84,-71],[106,-70],[93,-56],[-101,-46],[-108,-61]])
 }else if(sign==='flyer'||sign==='uss'){
  for(let n=0;n<2;n++)arc(0,-6,82-8*n)
  if(sign==='flyer'){
   for(let j=0;j<22;j++){
    const a=j*TAU/22
    path([[0,-6],circle(a,79,-6)],1)
    const [x,y]=circle(a,87,-6)
    arc(x,y,5,4)
   }
   path([[-32,102],[0,-6],[33,102]])
  }else{
   c.rotate(-.31)
   for(let j=0;j<8;j++)arc(0,-7,3+j*11,81)
   for(let j=-3;j<=3;j++)arc(0,j*19,Math.sqrt(82**2-(19*j)**2),4)
   arc(0,-6,101,24)
  }
 }else if(sign==='ntu'||sign==='nus'){
  for(let j=0;j<7;j++){
   const h=-66+22*j
   if(sign==='ntu')for(let k=-1;k<=1;k++)arc(k*(67-j*1.71),h,32-j*.856,13)
   else{
    c.beginPath();c.moveTo(-112,h+33);c.bezierCurveTo(-78,h-54,-24,h+28,91,h-16)
    c.lineTo(91,h-2);c.bezierCurveTo(-24,h+46,-78,h-30,-112,h+33);c.stroke()
   }
  }
 }else if(sign==='gardens'||sign==='jewel'){
  const signum=sign==='jewel'?-1:1
  for(let j=-12;j<=12;j++){
   const w=j/12
   c.beginPath();c.moveTo(w*26,82*signum);c.bezierCurveTo(w*11,-4*signum,w*23,-41*signum,w*105,-73*signum);c.stroke()
  }
  arc(0,-74*signum,106,18)
  arc(0,-72*signum,81,12)
 }else if(sign==='merlion'){
  path([[45,-84],[15,-89],[-11,-78],[-23,-81],[-31,-65],[-52,-54],[-70,-31],[-64,-13],[-32,-13],[-39,4],[-54,8],[-45,14],[-22,9],[-5,-5],[3,8],[-6,32],[-22,46],[-9,63],[-44,79],[45,79],[61,66],[41,51],[57,39],[42,24],[64,13],[72,-6],[55,-8],[72,-32],[70,-57],[51,-74],[45,-84]])
  arc(-23,-48,3.9)
  path([[-34,-52],[-24,-57],[-8,-48]])
  for(let j=0;j<4;j++){
   c.beginPath();c.moveTo(-55,-11+j*3);c.quadraticCurveTo(-99,-28+j*3,-111,56+j*5);c.stroke()
   const x=j*13
   path([[x-14,-74],[x+13,-47],[x+13,-27],[x,-12],[x+19,-18],[x+11,15]],1.72)
   arc(19,56-j*9,18+j,11,0,Math.PI)
  }
 }else if(sign==='orchard'){
  for(let j=0;j<14;j++){
   const d=j*7
   c.beginPath();c.moveTo(-89+d,83);c.bezierCurveTo(-162+d,-36,-17+d,2,11+d,-83);c.lineTo(26+d,-78);c.stroke()
  }
  path([[-111,58],[24,58],[48,32],[99,32]])
  for(let j=0;j<4;j++)path([[38+13*j,83],[38+13*j,39]])
 }else if(sign==='forest'){
  for(let j=0;j<9;j++){
   c.beginPath();c.moveTo(-91+j*13,76);c.bezierCurveTo(-78+j*8,-151,116-j*.3,-125,105,66);c.stroke()
  }
  for(let j=0;j<5;j++)path([[-89+11*j,7-j*18],[105-4*j,12-j*15]],1.14)
  path([[-108,76],[111,76]])
 }else if(sign==='clarke'){
  for(let j=0;j<5;j++){
   const x=-88+j*40,y=-5*Math.sin(1.47*j)
   path([[x-19,-22+y],[x,-46+y-14*(j%2)],[x+19,-22+y],[x+19,15],[x-19,15],[x-19,-22+y]])
   for(const i of [-1,1])path([[x+i*12,-14],[x+i*12,-1],[x+i*5,-1],[x+i*5,-14]])
  }
  for(let i=0;i<6;i++)path([[-84+i*4,68-7*i],[-27,69-7*i],[2,65-7*i],[69+i*5,69-7*i]],1.61)
 }else if(sign==='sultan'||sign==='chinatown'){
  for(const k of [-1,0,1]){
   const x=k*67,y=47*Math.abs(k)-36
   if(sign==='sultan'){arc(x,y,28,38,Math.PI,TAU);path([[x,y-34],[x,y-57]])}
   else path([[x-36,y+2],[x-24,y],[x,y-28],[x+25,y],[x+36,y+2]])
   path([[x-29,81],[x-29,y],[x+29,y],[x+29,81]])
   for(let j=0;j<3;j++)path([[x-19+j*15,y+13],[x-19+j*15,y+33],[x-9+j*15,y+33],[x-9+j*15,y+13]])
  }
 }else if(sign==='lotus'){
  for(let j=-5;j<=5;j++){
   c.save();c.translate(0,58);c.rotate(j*.245)
   const h=77+69*Math.cos(j*.261)
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-27,-11,-22,-72,0,-h);c.bezierCurveTo(27,-82,24,-35,0,0);c.stroke();c.restore()
  }
 }else{
  for(let n=0;n<10;n++){
   const pts:number[][]=[]
   for(let x=-110;x<=109;x+=2)pts.push([x,40+n*5-17*Math.sin(n*.117+x*.041+i)])
   path(pts,1.63)
  }
  if(sign==='sentosa')arc(28,-24,34)
  else for(let j=0;j<9;j++){
   c.beginPath();c.moveTo(-77+j,30);c.bezierCurveTo(-63+j*6,-63-j*11,61+j*3,-27-j*9,77,24);c.stroke()
  }
 }
 c.restore()
}
export function printTile(c:C,t:ViewCard,image?:HTMLImageElement|null,vintage=false){
 const i=t.index,key=i%8
 c.save();c.beginPath();c.rect(0,0,512,384);c.clip()
 c.fillStyle='#111a21';c.fillRect(0,0,512,384)
 if(image){
  const fit=Math.min(512/image.naturalWidth,296/image.naturalHeight)
  const w=image.naturalWidth*fit,h=image.naturalHeight*fit
  c.drawImage(image,(512-w)/2,(296-h)/2,w,h)
 }else{
  const bg=c.createLinearGradient(0,0,512,304)
  bg.addColorStop(0,'#101820');bg.addColorStop(1,blue[key])
  c.fillStyle=bg;c.fillRect(0,0,512,301)
  c.fillStyle=warm[key]
  c.textAlign='left'
  c.font='700 17px Arial'
  c.fillText('S G     /     S T U D Y     '+serial(i),23,39)
  c.font='500 35px "Microsoft YaHei",sans-serif'
  c.fillText(t.name,23,149,225)
  c.font='500 16px Arial'
  c.fillText(t.place.en.toUpperCase(),24,180,212)
  c.font='700 14px Arial'
  c.fillText('PHOTO    •    尚未拍摄',24,266)
  plate(c,i)
 }
 c.fillStyle=warm[key];c.fillRect(0,300,512,3)
 c.font='400 40px Arial';c.textAlign='left';c.fillText(serial(i),18,362)
 c.fillStyle='#f3efe8';c.font='600 23px "Microsoft YaHei",sans-serif'
 c.fillText(vintage?'旧城留影':image?t.name:t.place.title,89,341,390)
 c.fillStyle='#bed4d9';c.font='500 16px Arial'
 c.fillText(vintage?'EQUATOR RUN    /    ARCHIVE':image?t.place.en.toUpperCase():'LOTUS GALLERY   /   SINGAPORE   2070',90,366,401)
 c.restore()
}
export async function collectionPrint(src:readonly string[],vintage=0){
 const sheet=document.createElement('canvas')
 sheet.width=2592;sheet.height=2218
 const pictures=await Promise.all(src.map(photo)),n=pictures.filter(Boolean).length
 const c=sheet.getContext('2d')!
 c.fillStyle='#f6f1e4';c.fillRect(0,0,2592,2218)
 c.fillStyle='#132936'
 c.textAlign='left';c.font='900 85px "Microsoft YaHei",sans-serif'
 c.fillText('赤道 2070',87,161)
 c.font='700 37px Arial';c.fillText('L O T U S    G A L L E R Y',644,117)
 c.font='500 27px "Microsoft YaHei",sans-serif';c.fillText('莲花影廊     /     新加坡城市明信片',644,164)
 c.textAlign='right';c.font='400 68px Arial';c.fillText(String(n).padStart(2,'0')+'   /   16',2498,163)
 c.fillStyle='#e65d3b';c.fillRect(568,73,14,105)
 c.fillStyle='#132936';c.fillRect(94,221,2404,4)
 for(let i=0;i<16;i++){
  c.save()
  c.translate(94+606*(i%4),266+464*Math.floor(i/4))
  c.scale(1.144,1.144)
  printTile(c,plates[i],pictures[i],!!(vintage&1<<i))
  c.restore()
 }
 c.fillStyle='#1c4856';c.fillRect(94,2139,2404,3)
 c.textAlign='left';c.font='600 24px Arial'
 c.fillText('EQUATOR  RUN     /     01° N     /     103° E',94,2191)
 c.textAlign='right';c.font='500 21px Arial'
 c.fillText('© OpenStreetMap contributors     •     openstreetmap.org/copyright',2498,2189)
 return new Promise<Blob|null>(done=>sheet.toBlob(done,'image/png'))
}
