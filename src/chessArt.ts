import * as T from 'three'
import {glyph} from './xiangqi'
import {RNG,TAU} from './math'

const edge='#23322a',gold='#f3c372',ink='#42271c',light='#eed495'
export const pitch=.0875,tableY=1.009
export const boardW=pitch*9.37,boardH=pitch*10.36
const serif='"STKaiti","KaiTi","Kaiti SC","Songti SC","SimSun","Noto Serif CJK SC",serif'

function image(w:number,h:number,paint:(c:CanvasRenderingContext2D)=>void){
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 paint(canvas.getContext('2d')!)
 const t=new T.CanvasTexture(canvas)
 t.anisotropy=8
 return t
}
function wood(c:CanvasRenderingContext2D,w:number,h:number,seed:number){
 const r=new RNG(seed)
 for(let i=0;i<h*1.98;i++){
  c.globalAlpha=r.range(.019,.127)
  c.strokeStyle=r.chance(.56)?'#47220c':'#fffac5'
  const y=r.range(-21,h+12),x=r.range(-.41*w,w),l=r.range(.12*w,.858*w),a=r.range(0,1.58)
  c.beginPath();c.moveTo(x,y)
  for(let j=1;j<=14;j++){
   const p=x+l*j/14
   c.lineTo(p,y+a*Math.sin(p*.029+y*.003)+Math.sin(.016*p)*a+Math.cos(p*.005+.034*y)*a*1.96)
  }
  c.lineWidth=r.range(.43,2.137)
  c.stroke()
 }
 c.globalAlpha=1
}
export function tabletop(){
 const w=1640,h=1813,p=175
 return image(w,h,c=>{
  const ground=c.createLinearGradient(0,0,w*.62,h)
  ground.addColorStop(0,'#c68643');ground.addColorStop(.16,'#efc37b');ground.addColorStop(.51,'#e2ad64')
  ground.addColorStop(.68,'#e3b36d');ground.addColorStop(1,'#ba793e')
  c.fillStyle=ground;c.fillRect(0,0,w,h);wood(c,w,h,425)
  const line=(x:number,y:number,u:number,v:number,sw=5.6,color=ink)=>{
   c.strokeStyle=color;c.lineWidth=sw;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
  }
  const box=(gap:number,sw:number,color:string)=>{
   c.strokeStyle=color;c.lineWidth=sw;c.strokeRect(gap,gap,w-2*gap,h-2*gap)
  }
  const circle=(x:number,y:number,r:number,sw:number,color:string)=>{
   c.strokeStyle=color;c.lineWidth=sw;c.beginPath();c.arc(x,y,r,0,TAU);c.stroke()
  }
  box(18,37,edge);box(27,5,gold);box(43,14,'#642916');box(57,3,ink)
  box(91,9,ink);box(102,3,ink)
  // Engraved key-fret corners and two coloured seals
  for(let i=0;i<4;i++){
   c.save();c.translate(i%2?w:0,i>=2?h:0);c.scale(i%2?-1:1,i>=2?-1:1)
   c.fillStyle=edge;c.fillRect(0,0,71,71)
   c.beginPath();c.strokeStyle=gold;c.lineWidth=5.7
   c.moveTo(110,14);c.lineTo(14,14);c.lineTo(14,56);c.lineTo(55,56);c.lineTo(55,31);c.lineTo(32,31)
   c.moveTo(33,53);c.lineTo(33,110);c.stroke()
   for(let j=0;j<3;j++){
    line(97+21*j,7,97+21*j,23,3,gold);line(16,164+21*j,34,164+21*j,3,gold)
   }
   c.restore()
  }
  c.save();c.translate(w*.5-4*p,h*.5-4.5*p)
  for(let y=0;y<=9;y++)line(0,y*p,p*8,y*p,y===0||y===9?7:5.1)
  for(let x=0;x<=8;x++){
   if(x===0||x===8)line(x*p,0,x*p,9*p,7)
   else{line(x*p,0,x*p,4*p);line(x*p,5*p,x*p,9*p)}
  }
  for(const y of [0,7]){
   line(3*p,y*p,5*p,(2+y)*p,5.1)
   line(5*p,y*p,3*p,(2+y)*p,5.1)
  }
  for(const y of [2,3,6,7])for(const x of y===2||y===7?[1,7]:[0,2,4,6,8]){
   for(const sx of [-1,1])for(const sy of [-1,1]){
    if(x===0&&sx===-1||x===8&&sx===1)continue
    const u=x*p+sx*12,v=y*p+sy*12
    line(u,v,u+sx*24,v,5);line(u,v,u,v+sy*24,5)
   }
  }
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold 114px '+serif;c.fillStyle=ink
  for(const [i,s] of Array.from('楚河漢界').entries())c.fillText(s,[.972,2.139,5.861,7.028][i]*p,4.548*p)
  c.save();c.translate(4*p,4.5*p)
  c.rotate(-.049)
  c.fillStyle='#ac3620';c.fillRect(-44,-44,88,88)
  c.strokeStyle=light;c.lineWidth=2;c.strokeRect(-39,-39,78,78)
  c.fillStyle='#ffe2a3';c.font='bold 36px '+serif
  for(const [i,a] of ['赤','道','20','70'].entries())c.fillText(a,i%2?18:-18,i>1?19:-17,34)
  c.restore()
  for(const s of [-1,1]){
   const x=4*p+s*111
   circle(x,4.5*p,9,4.6,'#8a542a')
   for(const sy of [-1,1])line(x+17*s,4.5*p+sy*7,x+68*s,4.5*p,2.6)
  }
  c.restore()
  for(const i of [0,1]){
   c.save();if(i){c.translate(w,h);c.rotate(Math.PI)}
   c.textAlign='center';c.fillStyle=ink;c.font='bold 27px '+serif
   for(let j=0;j<9;j++)c.fillText(i?String(1+j):'九八七六五四三二一'[j],w*.5+p*(j-4),h-73)
   c.restore()
  }
 })
}

export function lid(piece:number){
 return image(384,384,c=>{
  const ink=piece>0?'#b41c12':'#091817'
  const fill=c.createRadialGradient(154,161,12,199,203,204)
  fill.addColorStop(0,'#ffefc4');fill.addColorStop(.718,'#f6dca1')
  fill.addColorStop(.88,'#e8bc80');fill.addColorStop(.951,'#ffdfa5');fill.addColorStop(1,'#daa262')
  c.fillStyle=fill;c.fillRect(0,0,384,384)
  wood(c,384,384,417+piece)
  c.translate(192,192)
  c.shadowColor='#fff4c4';c.shadowOffsetY=3
  for(const [r,l] of [[164,9.2],[147,3.8]]){
   c.beginPath();c.arc(0,0,r,0,TAU);c.strokeStyle=ink;c.lineWidth=l;c.stroke()
  }
  c.fillStyle=ink;c.textBaseline='middle';c.textAlign='center'
  c.font='bold 228px '+serif
  const name=glyph(piece),bounds=c.measureText(name)
  const y=(bounds.actualBoundingBoxAscent-bounds.actualBoundingBoxDescent)*.5
  c.fillText(name,0,y,232)
  c.strokeStyle=ink;c.lineWidth=2.6;c.lineJoin='round'
  c.strokeText(name,0,y,232)
 })
}

export function drop(){
 return image(96,96,c=>{
  const g=c.createRadialGradient(48,48,1,48,48,47)
  g.addColorStop(0,'#1d100b');g.addColorStop(.631,'#1b0c08df')
  g.addColorStop(.789,'#1b0c087f');g.addColorStop(1,'#20100b00')
  c.fillStyle=g;c.fillRect(0,0,96,96)
 })
}
