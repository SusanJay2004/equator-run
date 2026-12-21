import * as T from 'three'
import {TAU,cos,sin,RNG} from './math'
import {centre,hingeY,bumpers,rollover,scoop,tuners,rails,sides} from './pins'

const ink='#101329',sea='#1ddacc',red='#f45132',gold='#ffbd4c',paper='#fff0be',pink='#ff61a1'
const face=' "Barlow Condensed","Arial Narrow",sans-serif'
export function pinPrint(){
 const c=document.createElement('canvas'),g=c.getContext('2d')!
 c.width=1200;c.height=2000;g.scale(2,2)
 const rung=(x:number,y:number,r:number,fill:string,edge='',w=1)=>{
  g.beginPath();g.arc(x,y,r,0,TAU)
  g.fillStyle=fill;g.fill()
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
 }
 const line=(x:number,y:number,a:number,b:number,w:number,color:string)=>{
  g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke()
 }
 const label=(s:string,x:number,y:number,size:number,w:number,color:string,tilt=0)=>{
  g.save();g.translate(x,y);g.rotate(tilt)
  g.font='800 '+size+'px'+face;g.textBaseline='middle';g.textAlign='center'
  g.fillStyle=color;g.fillText(s,0,0,w);g.restore()
 }
 const gem=(x:number,y:number,r:number,color:string)=>{
  g.fillStyle=color;g.beginPath()
  for(let j=0;j<8;j++){
   const a=TAU*j/8,u=j%2?.28:1
   g.lineTo(x+r*u*cos(a),y+r*u*sin(a)*1.39)
  }
  g.fill()
 }
 const panel=(x:number,y:number,w:number,h:number,r:number,color:string,edge='',stroke=1)=>{
  g.fillStyle=color;g.beginPath();g.roundRect(x-w*.5,y-h*.5,w,h,r);g.fill()
  if(edge){g.strokeStyle=edge;g.lineWidth=stroke;g.stroke()}
 }
 const radiance=g.createLinearGradient(0,0,140,1000)
 radiance.addColorStop(0,'#411e44');radiance.addColorStop(.283,'#13264b')
 radiance.addColorStop(.64,'#172034');radiance.addColorStop(.863,'#271329');radiance.addColorStop(1,'#0e0d21')
 g.fillStyle=radiance;g.fillRect(0,0,600,1000)
 // Screen-printed sunburst, hand lettering, double keylines and foil work.
 for(let j=0;j<66;j++){
  const a=TAU*j/66
  g.beginPath();g.moveTo(centre,476)
  for(const t of [a,a+.049])g.lineTo(centre+1320*cos(t),476+1320*sin(t))
  g.fillStyle=j%3?'#13294460':'#d45a4824';g.fill()
 }
 for(let j=0;j<12;j++){
  g.strokeStyle=j%3?'#cc4b483d':'#5f81b258';g.lineWidth=j%3?3.1:5.9
  g.beginPath();g.ellipse(centre,476,102+j*16,150+j*25,0,0,TAU);g.stroke()
 }
 const r=new RNG(761475)
 for(let j=0;j<133;j++){
  const x=r.range(34,499),y=r.range(56,953)
  if(j%6)rung(x,y,r.range(.57,2.6),j%2?'#ffd27095':'#ff669098')
  else gem(x,y,5,j%3?pink:gold)
 }
 for(const s of sides){
  const u=centre+s*205
  for(let j=0;j<3;j++){
   const v=u-s*j*13
   g.strokeStyle=[red,gold,paper][j];g.lineWidth=6
   g.beginPath();g.moveTo(v,680);g.lineTo(v,604)
   g.bezierCurveTo(v,503,v-s*121,469,v-s*40,351)
   g.lineTo(v-s*51,259);g.stroke()
  }
  panel(u,340,52,116,22,ink,red,3)
  panel(u,577,47,92,17,ink,gold,3)
  gem(centre+s*177,391,12,sea)
  label('BANK',centre+s*172,471,24,62,paper,s*1.571)
  const px=centre+s*143
  for(let k=0;k<9;k++){
   const h=11+5.4*k
   panel(px+k*s*8,845+k*7.3,4.4,h,2.1,k%3?red:gold)
  }
 }
 for(const rail of rails){
  if(rail.kind==='gate'||rail.kind==='target')continue
  const {x,y,x2,y2}=rail
  g.lineCap='round'
  line(x,y+4,x2,y2+4,rail.r*2+17,'#100f248e')
  line(x,y,x2,y2,rail.r*2+9,rail.kind==='sling'?red:'#8a5136')
  line(x,y,x2,y2,rail.r*2+4,paper)
  line(x,y,x2,y2,rail.r*2+1,ink)
 }
 panel(centre,94,294,55,27,ink,gold,3)
 label('M I D N I G H T',centre,94,38,248,paper)
 for(const s of sides)gem(centre+s*134,94,8,red)
 // An escapement dial sits between the pop bumpers.
 const dial=(x:number,y:number,r:number,c:string)=>{
  rung(x,y,r,ink,c,4);rung(x,y,r-5,'#251930','#d84c37',2)
  for(let i=0;i<60;i++){
   const a=TAU*i/60,w=i%5?1.1:3.8
   line(x+cos(a)*(r-10),y+sin(a)*(r-10),x+cos(a)*(r-11-w*2),y+sin(a)*(r-11-w*2),w,i%5?gold:paper)
  }
 }
 dial(centre,292,129,gold)
 for(const [i,p] of rollover.entries()){
  const c=[gold,pink,sea][i]
  rung(p.x,p.y,29,ink,c,3)
  label('ABC'[i],p.x,p.y+1,32,33,c)
 }
 for(const [i,p] of bumpers.entries()){
  const c=[pink,sea,gold,sea,pink][i]
  rung(p.x,p.y,p.r+19,ink,c,5)
  rung(p.x,p.y,p.r+12,'#523031',paper,1.5)
  for(let k=0;k<10;k++){
   const a=k*TAU/10
   rung(p.x+cos(a)*(p.r+16),p.y+sin(a)*(p.r+16),2.8,paper)
  }
 }
 for(const p of tuners)rung(p.x,p.y,32,ink,sea,2)
 for(const s of sides){
  const x=centre+s*109
  for(let j=0;j<4;j++)line(x,441+j*16,x+s*(44-j*6),460+j*16,8,j%2?red:gold)
 }
 panel(centre,461,214,103,11,ink,red,5)
 panel(centre,461,202,91,6,'#23142a',gold,2)
 label('AMBER',centre,450,63,166,paper)
 label('M I L E   •   1 9 7 6',centre,490,20,172,gold)
 for(const s of sides)gem(centre+96*s,450,9,red)
 dial(scoop.x,scoop.y,76,sea)
 label('LOCK',centre,551,17,48,paper)
 for(const s of sides){
  const x=centre+s*106
  for(let j=0;j<4;j++)line(x-j*s*8,628+j*12,x-j*s*8+s*28,607+j*12,6,j%2?gold:pink)
 }
 panel(centre,699,151,60,12,ink,gold,3)
 label('3 BALL',centre,691,35,125,paper)
 label('M U L T I P L I E R',centre,716,13,121,sea)
 for(let j=0;j<5;j++){
  const x=centre+32*(j-2)
  rung(x,756,13,ink,'#a4676b',2)
  label('×'+(j+1),x,756,16,19,paper)
 }
 label('G O L D E N   C H I M E',centre,798,21,211,gold)
 for(const side of sides){
  const x=centre+side*128
  rung(x,hingeY,37,ink,gold,3)
  line(x,hingeY+46,x-side*46,hingeY+65,3,sea)
 }
 panel(centre,952,239,47,15,ink,red,3)
 label('SHOOT   AGAIN',centre,950,30,189,red)
 for(let j=0;j<10;j++){
  const y=821-j*56
  for(const s of sides)line(549+15*s,y,549,y-18,6,j<7?gold:red)
 }
 label('L A U N C H',549,303,19,124,sea,-Math.PI*.5)
 const t=new T.CanvasTexture(c);t.anisotropy=8;return t
}
