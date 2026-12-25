import {lid,tabletop} from './chessArt'
import {boardName,regulars,TableGame} from './teaHouse'
import {file,fromSquare,row,toSquare} from './xiangqi'
import {TAU} from './math'

const face='"STKaiti","KaiTi","Kaiti SC","Songti SC","SimSun","Noto Serif CJK SC",serif'
const other='Space,"Microsoft YaHei","PingFang SC",sans-serif'
const jade='#133c36',wine='#9b291d',buff='#ffedc5',gold='#d6ac65'

/** Print *this* position instead of the final one so friends can discuss a fork. */
export function diagram(a:TableGame){
 const g=a.shown,n=g.history.length,w=1560,h=2140
 const page=document.createElement('canvas')
 page.width=w;page.height=h
 const c=page.getContext('2d')!
 const text=(x:number,y:number,msg:string,size:number,color=jade,font=other,align:CanvasTextAlign='left',max=1460)=>{
  c.font='bold '+size+'px '+font;c.fillStyle=color
  c.textAlign=align;c.textBaseline='middle';c.fillText(msg,x,y,max)
 }
 const box=(x:number,y:number,w:number,h:number,tint:string,border=0)=>{
  c.lineWidth=border;c.fillStyle=c.strokeStyle=tint
  if(border)c.strokeRect(x,y,w,h)
  else c.fillRect(x,y,w,h)
 }
 box(0,0,w,h,jade)
 c.save()
 c.translate(w*.5,h*.5)
 c.rotate(-Math.PI/8)
 for(let i=-30;i<31;i++)for(let j=-30;j<31;j++){
  const x=57*i,y=57*j
  box(x,y,46,46,'#19443b',4)
  box(x+12,y+12,22,22,'#19443b',4)
 }
 c.restore()
 box(27,27,w-54,h-54,gold,3);box(40,40,w-80,h-80,gold,1.8)
 box(67,67,w-134,h-134,'#faeecf')
 box(90,90,w-180,h-180,gold,2)
 text(141,158,'TOA PAYOH   /   XIANGQI CLUB     •     BLK '+(105+a.place),30,wine)
 text(140,261,'楼下见',106,jade,face)
 text(502,267,'·　'+boardName(a.id),54,jade,face,'left',710)
 c.save();c.translate(1338,213);c.rotate(-.053)
 box(-77,-77,154,154,wine);box(-69,-69,138,138,buff,3)
 for(const [i,v] of ['赤','道','20','70'].entries())text(i%2?31:-31,i>1?34:-27,v,54,buff,face,'center',57)
 c.restore()
 const board=tabletop()
 const x=141,y=372,wide=w-2*x,k=wide/1640,len=1813*k
 c.save();c.shadowColor='#58391861';c.shadowBlur=33;c.shadowOffsetY=17
 c.drawImage(board.image as HTMLCanvasElement,x,y,wide,len)
 c.restore();board.dispose()
 const u=(i:number)=>x+wide*.5+(file(i)-4)*175*k
 const v=(i:number)=>y+len*.5+(row(i)-4.5)*175*k
 const spot=(i:number,r:number,color:string)=>{
  c.fillStyle=color;c.beginPath();c.arc(u(i),v(i),r,0,TAU);c.fill()
 }
 if(g.last){
  spot(fromSquare(g.last.id),14,'#227361')
  spot(toSquare(g.last.id),69,'#147061')
  spot(toSquare(g.last.id),61,buff)
 }
 const pieces=new Map<number,HTMLCanvasElement>()
 for(let i=0;i<90;i++){
  const n=g.b[i]
  if(!n)continue
  if(!pieces.has(n)){
   const t=lid(n)
   pieces.set(n,t.image as HTMLCanvasElement);t.dispose()
  }
  const r=52.5
  c.save();c.shadowColor='#26110fa1';c.shadowBlur=14;c.shadowOffsetY=5
  spot(i,r+3,'#784523')
  c.restore()
  c.save();c.beginPath();c.arc(u(i),v(i),r,0,TAU);c.clip()
  c.drawImage(pieces.get(n)!,u(i)-r,v(i)-r,2*r,2*r)
  c.restore()
 }
 const title=g.result?g.result.winner===0?'和棋':g.result.winner>0?'红胜':'黑胜':g.side>0?'红方走':'黑方走'
 text(x,1856,'第 '+n+' 手　/　'+a.match.history.length,37,wine)
 text(w-x,1856,title+(g.check&&!g.result?'　·　将军':''),42,jade,face,'right')
 box(x,1903,wide,2,gold)
 const first=Math.max(0,n-4)
 for(let i=first;i<n;i++){
  const move=g.history[i],left=x+(i-first)*322
  text(left,1960,('00'+(i+1)).slice(-3),25,'#7c674f')
  text(left+72,1957,move.word,41,i%2?jade:wine,face,'left',225)
 }
 if(!n)text(x,1955,a.problem?'红先　·　连将 '+a.problem.limit+' 手':a.local?'同桌双人':'与'+regulars[a.place].name+'对弈',42,jade,face)
 text(x,2028,'EQUATOR RUN     /     1° N',21,wine)
 text(w-x,2028,'susanjay2004.github.io/equator-run/#chess='+a.id,21,jade,other,'right')
 const link=document.createElement('a')
 link.download='Equator-Run-Board-'+a.id+'-'+n+'.png'
 link.href=page.toDataURL('image/png');link.click()
}
