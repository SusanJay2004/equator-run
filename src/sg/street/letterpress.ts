import * as T from 'three'
import {detailTexture} from '../media'
import {roomLabel} from '../doorways'
import {RNG,sin,cos,TAU,pad} from '../../math'
import type {Kit} from './kit'

const captions={
 cafe:'COFFEE   •   PASTRY',restaurant:'FROM THE KITCHEN',bookshop:'BOOKS     &     EPHEMERA',
 gallery:'OBJECTS    /    CRAFT',tech:'SOUND    &    VISION',fashion:'DRESS     /     FORM',
 apothecary:'EAU DE PARFUM',lobby:'RESIDENCES',apartment:'PRIVATE SUITE',hotel:'CONCIERGE'
}
const hex=(c:number)=>'#'+c.toString(16).padStart(6,'0')
const milk='#f9f1df',carbon='#11161a',yellow='#ffd28d'
export function letterpress(b:Kit,touch:boolean){
 const {door,place}=b.p
 const s=touch?512:1024,canvas=document.createElement('canvas')
 canvas.width=s*3;canvas.height=2*s
 const c=canvas.getContext('2d')!
 const serif='Georgia, "Songti SC", "SimSun", serif',sans='"Arial", "Microsoft YaHei", sans-serif'
 const ink=hex(b.ink),cloth=hex(b.dye),metal=hex(b.metal),timber=hex(b.wood)
 const rect=(x:number,y:number,w:number,h:number,col:string)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
 const disk=(x:number,y:number,r:number,col:string)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
 const text=(word:string,x:number,y:number,px:number,col:string,face=sans,w=500,width=900,align:CanvasTextAlign='left')=>{
  c.font=w+' '+px+'px '+face;c.fillStyle=col;c.textAlign=align;c.fillText(word,x,y,width)
 }
 const track=(word:string,x:number,y:number,px:number,col:string,w=600,space=5)=>{
  c.letterSpacing=space+'px';text(word,x,y,px,col,sans,w,953,'center');c.letterSpacing='0px'
 }
 const centre=(word:string,x:number,y:number,px:number,col:string,face=sans,w=400,width=966)=>text(word,x,y,px,col,face,w,width,'center')
 const tile=(i:number,col:string,draw:()=>void)=>{
  c.setTransform(s/1024,0,0,s/1024,i%3*s,Math.floor(i/3)*s/2)
  c.save();c.beginPath();c.rect(0,0,1024,512);c.clip();rect(0,0,1024,512,col)
  draw();c.restore()
 }
 const r=new RNG(door.seed^38592)
 const rosette=(x:number,y:number,sz:number,col:string)=>{
  c.save();c.translate(x,y);c.fillStyle=col
  for(let j=0;j<12;j++){
   c.beginPath();c.ellipse(0,-sz*.59,sz*.116,sz*.571,0,0,TAU);c.fill()
   c.rotate(TAU/12)
  }
  c.restore()
 }
 tile(0,ink,()=>{
  rect(48,28,928,2,metal);rect(48,472,928,2,metal)
  rosette(512,108,49,metal)
  const modern=place==='tech'||place==='fashion'
  centre(door.title,512,327,192,milk,modern?sans:serif,modern?900:500,888)
  track(captions[place],512,411,34,metal,600,10)
 })
 const cafe=place==='cafe',meals=cafe||place==='restaurant'
 const goods=cafe?
  [['Kopi O','黑咖啡','2.20'],['Teh C','奶茶','2.40'],['Kaya Toast','咖椰吐司','4.80'],['Pandan Roll','班兰蛋糕','6.80'],['Gula Melaka','椰糖拿铁','5.00']]:
  [['Laksa','叻沙','8.80'],['Chicken Rice','海南鸡饭','7.80'],['Roti Prata','印度煎饼','4.60'],['Satay','沙爹','9.20'],['Chendol','煎蕊','4.00']]
 tile(1,cloth,()=>{
  text(meals?cafe?'Kopi & Toast':'Local favourites':captions[place],54,87,62,milk,serif)
  text(meals?'今日菜单':'营业时间',805,84,31,yellow)
  rect(57,116,913,2,milk)
  if(!meals){
   centre('10  —  21',512,311,179,milk,serif)
   track('DAILY   /   '+roomLabel[place],512,431,38,milk)
  }else for(let i=0;i<goods.length;i++){
   const [en,cn,price]=goods[i],y=185+i*68
   text('0'+(i+1),54,y,23,yellow)
   text(en,136,y,46,milk,serif)
   text(cn,586,y,31,milk)
   text('$  '+price,952,y,35,milk,sans,500,197,'right')
  }
 })
 tile(2,milk,()=>{
  rect(59,63,132,23,cloth);text('02',63,381,294,ink,serif)
  text(door.title,451,211,83,cloth,serif,400,493)
  text('SINGAPORE  /  2070',451,304,43,ink)
  rect(60,414,900,4,ink)
 })
 // Original travel prints. The same folio appears as large wall art, slim
 // book covers and rotating displays in the electronics shop.
 tile(3,'#eee0bb',()=>{
  disk(760,224,215,'#cf4227')
  for(let k=0;k<3;k++){
   c.fillStyle=['#c58e49','#5c9481','#124753'][k]
   c.beginPath();c.moveTo(0,521)
   for(let i=0;i<=1024;i+=6)c.lineTo(i,204+k*91+cos(i*.0092+2*k)*48+sin(i*.022+3*k)*12+i*.054)
   c.lineTo(1024,521);c.fill()
  }
  text('KATONG',54,109,87,carbon,sans,850)
  text('加东   /   EAST COAST ROAD',56,155,26,carbon)
  text('01° 18′ N',821,482,23,milk)
 })
 tile(4,'#172e38',()=>{
  for(let j=0;j<7;j++){
   c.save();c.translate(203+j*113,j%2?482:224);c.rotate(-.448)
   for(let k=0;k<16;k++){
    const l=j%2===0?134:199
    rect(-5,-l,10,l,j%2?'#ebbe85':'#548f82')
    c.rotate(TAU/16)
   }
   c.restore()
  }
  disk(137,369,72,'#fc6842')
  text('Palm House',44,106,88,milk,serif)
  text('热带植物园   /   17:00',46,150,29,milk)
 })
 tile(5,'#b6dbd2',()=>{
  for(let i=0;i<9;i++){
   const h=79+r.int(238),x=i*113
   rect(x,431-h,101,h,i%2===0?'#f7ead2':'#eed8b0')
   for(let j=0;j<3;j++)for(let k=0;k<Math.floor(h/42);k++)rect(x+9+j*32,396-k*42,21,24,i===5?'#f46033':'#22505a')
  }
  rect(0,431,1024,81,'#f46033')
  text('TANJONG PAGAR',34,97,76,carbon,sans,900)
  text('丹戎巴葛',35,490,39,milk)
  text('SINGAPORE   03',722,488,27,milk)
 })
 tile(6,'#0f171b',()=>{
  const glow=c.createRadialGradient(520,180,7,690,309,594)
  glow.addColorStop(0,'#fcad78');glow.addColorStop(.15,'#d7444c');glow.addColorStop(.4,'#623369')
  glow.addColorStop(.6,'#311f59');glow.addColorStop(.77,'#109797');glow.addColorStop(1,'#061322')
  c.fillStyle=glow;c.fillRect(0,0,1024,512)
  c.lineWidth=2;c.strokeStyle='#fff5'
  for(let i=0;i<22;i++){
   c.beginPath();c.ellipse(668+i*14,523,280+i*25,171+i*13,1.26,0,TAU);c.stroke()
  }
  text('07:20',63,178,109,milk,sans,300)
  text('SAT    /    MARINA BAY',69,217,22,milk)
  for(let i=0;i<7;i++)disk(109+i*130,423,25,'#fffe')
 })
 tile(7,milk,()=>{
  text(door.title,48,108,71,ink,serif,500,612)
  rect(39,154,946,4,ink);rect(39,408,946,4,ink)
  text(roomLabel[place],58,336,134,cloth,serif,600,664)
  for(let i=0;i<91;i++)if(r.chance(.5))rect(727+i*2.58,203,1.7+r.next()*3,164,carbon)
  text('SINGAPORE',59,465,28,ink);text('NO.  '+(door.seed%839+103),732,465,31,ink)
 })
 tile(8,'#152221',()=>{
  text('LEVEL',76,98,51,metal)
  text(pad(door.floor),66,422,356,milk)
  for(let i=0;i<3;i++){
   text('0'+(i+1),606,126+i*123,34,yellow);text(['SUITES','LOUNGE','LOBBY'][i],689,128+i*123,48,milk)
   rect(606,156+i*123,349,2,timber)
  }
 })
 tile(9,ink,()=>{
  track('EXIT',512,229,203,milk,800,28)
  track('出口   /   STREET',512,382,71,milk,500,16)
 })
 tile(10,cloth,()=>{
  for(let i=0;i<6;i++)for(let j=0;j<3;j++)rosette(91+i*166,91+j*166,68,j%2===i%2?metal:milk)
 })
 tile(11,milk,()=>{
  text('新加坡',81,111,51,cloth,serif)
  text('SOUTH',73,296,167,carbon,sans,900)
  text('OBJECTS',74,411,124,carbon,sans,900)
  rosette(831,247,135,cloth)
 })
 return detailTexture(new T.CanvasTexture(canvas),false,8)
}
