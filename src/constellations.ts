import {abs,cos,floor,hypot,lerp,min,sin,TAU} from './math'

// Positions in a plane facing the esplanade. Depth is real, so a boat or
// drone passing the show sees the folding wings and the layers of petals.
export const fleetSize=2400
export type LED=[number,number,number,number,number] // x, altitude offset, depth, sRGB, intensity
const red=0xff2860,pink=0xff54ad,gold=0xffba49,petal=0xffdafc,aqua=0x3afafc,blue=0x478cff,lime=0x66ffd0
function sparkle(a:LED[],cx:number,cy:number,cz:number,r:number,n:number,color:number){
 for(let i=0;i<n;i++){
  const q=i/n*TAU,w=r*(.4+.6*Math.pow(abs(cos(2*q)),6))
  a.push([cx+w*cos(q),cy+w*sin(q),cz,color,1])
 }
}
function trim(a:LED[]){
 if(a.length<=fleetSize)return a
 return Array.from({length:fleetSize},(_,i)=>a[floor(i*a.length/fleetSize)])
}
export function orchid(){
 const points:LED[]=[]
 for(let j=0;j<5;j++){
  const a=j*TAU/5,s=sin(a),c=cos(a)
  const outer=j===1||j===4
  for(let layer=0;layer<4;layer++){
   const n=128-layer*18
   for(let i=0;i<n;i++){
    const t=i/n*TAU,k=.5+.5*cos(t)
    const x=sin(t)*(.49+.65*k)*(outer?19:14)*(1-.198*layer),y=3+k*(outer?40:34)*(1-.139*layer)
    const z=-7*abs(x)/19+3*cos(t)+2.46*layer+(outer?2.66:-3)
    const color=layer===0?petal:layer===1?pink:layer===2?0xe235e9:red
    points.push([s*y+c*x,c*y-s*x,z,color,layer===0?1:.746])
   }
  }
 }
 for(let i=0;i<177;i++){
  const t=i/177*TAU,r=8+4.6*sin(3*t)
  points.push([sin(t)*r,cos(t)*r,13.29,0xff9958,1.2])
 }
 for(let i=0;i<90;i++){
  const r=6.2*Math.sqrt(i/90)
  points.push([r*cos(i*2.399),r*sin(i*2.399),15.4,gold,1.15])
 }
 for(const side of [-1,1]){
  sparkle(points,side*48,16,7,6,37,gold)
  sparkle(points,side*32,-25,1,4,22,lime)
  sparkle(points,side*51,-11,-11,3,21,petal)
 }
 return trim(points)
}
export function rays(){
 const v:LED[]=[]
 for(const side of [-1,1]){
  for(let j=0;j<10;j++){
   const k=j/9
   for(let i=0;i<94;i++){
    const s=i/94,x=57*s
    const top=19+4.5*sin(TAU*.89*s)-9*s
    const bottom=-9+18*s-5*cos(5*s)+3*s*s
    const y=lerp(top,bottom,k),z=6*cos(s*4)*sin(k*Math.PI)+4*s
    v.push([x*side,y,z,j===0?0xf3ffff:j===9?aqua:j%3?blue:lime,j===0||j===9?1:.68])
   }
  }
  for(let i=0;i<38;i++){
   const t=i/38
   v.push([side*(6.79+3.1*sin(t*4)),18+9*t,5*t,aqua,.91])
   v.push([side*(4+1.07*sin(t*4)),18+7*t,5*t,petal,.92])
  }
  for(let j=0;j<3;j++){
   const x=side*(36+j*10),y=j===1?-16:-9
   for(let i=0;i<26;i++){
    const a=TAU*i/26
    v.push([x+4.2*side*cos(a),y+1.77*sin(2*a),j*-8,0xffbc63,.91])
   }
  }
 }
 for(let i=0;i<100;i++){
  const k=i/100
  v.push([8*k*sin(5*k),-10-k*26,k*2,lime,.92])
 }
 return trim(v)
}
export function skyline(){
 const a:LED[]=[]
 function line(x:number,y:number,u:number,v:number,color:number,z=0,gap=.856,power=1){
  const count=Math.ceil(hypot(x-u,y-v)/gap)
  for(let i=0;i<count;i++)a.push([lerp(x,u,i/count),lerp(y,v,i/count),z,color,power])
 }
 for(const cx of [-19,-3,13]){
  line(cx-7,-20,cx-2,20,0xff905c)
  line(cx+6,-20,cx+6,20,gold)
  for(let j=0;j<10;j++)line(cx-5+j*.422,-18+j*3.62,cx+5,-18+j*3.62,j%2?aqua:blue,1,1.39,.8)
 }
 for(let j=0;j<4;j++){
  for(let i=0;i<=100;i++){
   const x=i/100
   a.push([60*x-34,20+4.56*x+2*sin(x*2.58)+j*.96,-1,gold,1])
  }
 }
 line(-34,20,-35.92,25,petal)
 line(26,25.45,29.66,30,gold)
 for(let j=0;j<2;j++)for(let i=0;i<111;i++){
  const t=i/111*TAU,r=j?13.61:15.3
  a.push([r*cos(t)+42,r*sin(t)+3,2,j?0xde77ff:0xff4894,1])
  if(!j&&i%8===0)line(42,3,42+r*cos(t),3+r*sin(t),0xff80bb,2,1.71,.82)
 }
 for(const side of [-1,1])line(42,3,42+side*9,-20,aqua,2)
 for(const [x,y] of [[-48,8],[-35,-6]]){
  for(const side of [-1,1]){
   line(x-2*side,-20,x-4*side,y-10,0x64fbad)
   line(x-4*side,y-10,x-10*side,y,aqua)
  }
  for(let i=0;i<95;i++){
   const q=i/95*TAU
   a.push([x+12*cos(q),y+3*sin(q),-6,pink,1])
  }
 }
 for(let j=0;j<4;j++)for(let i=0;i<143;i++)a.push([-62+.866*i,-22-2.7*j+1.9*sin(i*.099+j*.481),6+j*1.91,j%2?aqua:blue,1])
 return trim(a)
}
export function heart(t:number){
 const s=sin(t)
 return [16*s*s*s,13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t)+2]
}
export function together(){
 const v:LED[]=[]
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const n=255-17*j
   for(let i=0;i<n;i++){
    const t=i/n*TAU,[x,y]=heart(t),r=2.034-.166*j
    v.push([side*21+x*r,y*r+side*3,4*side+3*sin(t)+j*1.6,j===0?petal:side<0?j%2?pink:red:j%2?aqua:blue,j===0?1:.865])
   }
  }
 }
 sparkle(v,-52,-19,18,4,28,gold)
 sparkle(v,52,29,11,5,28,gold)
 sparkle(v,0,31,4,4,22,gold)
 return trim(v)
}
export function lettering(message:string){
 // Render only once per edit. A coverage grid keeps the strokes of CJK
 // glyphs open, and puts the same budget into a short name or a long one.
 const pad=document.createElement('canvas')
 pad.width=2160;pad.height=256
 const c=pad.getContext('2d',{willReadFrequently:true})!
 c.font='500 168px "Microsoft YaHei","PingFang SC","Noto Sans CJK SC",sans-serif'
 c.textBaseline='middle';c.textAlign='center'
 const w=c.measureText(message).width
 const scale=min(132/(w||168),.235)
 c.fillText(message,1080,132,2080)
 const a=c.getImageData(0,0,pad.width,pad.height).data
 let result:LED[]=[]
 for(let unit=4;unit<=16;unit++){
  result=[]
  for(let y=0;y<256-unit;y+=unit)for(let x=0;x<2160-unit;x+=unit){
   let n=0
   for(let j=0;j<unit;j+=2)for(let k=0;k<unit;k+=2)if(a[((y+j)*2160+x+k)*4+3]>100)n++
   if(n<unit*unit*.061)continue
   const q=(x+unit*.5-1080)*scale
   result.push([q,(128-y-unit*.5)*scale,1.91*cos(q*.055),y<110?0xffdd93:y<154?0xff9c4f:0xff577c,1.11])
  }
  if(result.length<=fleetSize-72)break
 }
 for(const side of [-1,1])sparkle(result,side*min(67,w*scale*.5+10),16,1,3.2,32,0x6adffc)
 return trim(result)
}
