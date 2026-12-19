import * as T from 'three'
import {UV} from './geometry'
import {businesses} from './retail'
import {plate,roads} from './streets'
export const wordmarkUV=(n:number):UV=>{
 const x=n%4*.25,y=1-Math.floor(n/4)/16
 return [x+.001,y-.0615,x+.249,y-.001]
}
export const centerNames=['ORRIS','PALM & CO.','HÉLIO','C I R R U S','BANYAN','SKY LANE','NORI','L A G O','SOLSTICE','LEONIE']
export function wayfinding(){
 const c=document.createElement('canvas')
 c.width=c.height=2048
 const g=c.getContext('2d')!
 g.textAlign='center';g.textBaseline='middle'
 const rect=(ink:string,x=0,y=0,w=512,h=128)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)}
 const word=(text:string,x:number,y:number,h:number,w:number,ink='#fffcee',font='Arial',weight='bold')=>{
  g.fillStyle=ink;g.font=weight+' '+h+'px "'+font+'","Microsoft YaHei",sans-serif'
  g.fillText(text,x,y,w)
 }
 const tile=(id:number,run:()=>void)=>{
  g.save();g.translate(id%4*512,Math.floor(id/4)*128)
  g.beginPath();g.rect(0,0,512,128);g.clip();run();g.restore()
 }
 centerNames.forEach((name,i)=>tile(i,()=>{
  word(name,256,55,98,494,'#fffceb',i%2?'Georgia':'Arial',i%3?'bold':'normal')
  word('O R C H A R D     •     S I N G A P O R E',256,112,20,480)
 }))
 for(let i=0;i<8;i++)tile(10+i,()=>{
  const [name,kind]=businesses[48+i]
  word(name,256,57,96,476,'#fff9ed',i%2?'Georgia':'Arial',i%3?'bold':'normal')
  word(kind.split('').join(' '),256,112,20,427)
 })
 tile(18,()=>word('O R C H A R D',256,72,104,504,'#fff9ef','Georgia'))
 tile(19,()=>{word('ORCHARD  ROAD',256,52,68,486);word('乌  节  路      •      S I N G A P O R E',256,105,28,471)})
 for(const [i,r] of roads.entries())tile(plate(i),()=>{
  rect('#196048');g.lineWidth=6;g.strokeStyle='#f0f6e0';g.strokeRect(5,5,502,118)
  word(r[0],256,51,65,471);word(r[1].split('').join(' '),256,99,34,431)
 })
 tile(36,()=>{
  rect('#152428');word('BUS STOP',190,48,74,328,'#f9fcde')
  word('巴 士 站',191,100,35,324,'#e7f6dc')
  rect('#cadd2b',374,0,138,128)
  rect('#1b2a29',397,22,88,77);rect('#e0f975',406,36,70,32)
  for(const x of [410,460])rect('#172323',x,96,15,14)
 })
 tile(37,()=>{rect('#19272b');word('7    14    36    77    106',256,47,59,444);word('TOWARDS    /    CITY    CENTRE',256,101,24,481,'#f4e591')})
 tile(38,()=>{rect('#162228');word('O R C H A R D',256,46,59,451,'#edffd4');word('T A X I    •    P I C K  U P',256,99,30,425,'#d1f46f')})
 tile(39,()=>{rect('#18373a');word('EXIT   /   出口',251,64,72,458)})
 tile(40,()=>{rect('#09283a');word('S I N G A P O R E',256,54,63,455);word('C I T Y     •     L I N K',256,102,26,460,'#bef34b')})
 tile(41,()=>{rect('#162325');word('36    ORCHARD RD',251,63,69,475,'#ffb72d','Barlow Condensed')})
 tile(42,()=>{rect('#162325');word('7    MARINA BAY',251,63,70,475,'#ffc646','Barlow Condensed')})
 tile(43,()=>{rect('#162325');word('14    EAST COAST',251,63,70,475,'#ffc646','Barlow Condensed')})
 tile(44,()=>{rect('#162325');word('77    CHANGI',251,63,70,475,'#ffc646','Barlow Condensed')})
 tile(45,()=>{rect('#162325');word('106   CHINATOWN',251,63,70,475,'#ffc646','Barlow Condensed')})
 tile(46,()=>{rect('#e8f3cd');word('E Q U A T O R',256,46,62,457,'#162526');word('SINGAPORE  •  TRANSIT',256,101,30,446,'#162526')})
 tile(47,()=>{rect('#101c21');word('N O T   I N   S E R V I C E',251,63,47,485,'#ffa336','Barlow Condensed')})
 for(const [i,t] of ['S B   1706','SG   7843','SG   1568','SL   2390','SK   6502','SG   7329','SA   2260','SG   0831'].entries())tile(48+i,()=>{
  rect(i%2?'#feb728':'#ede8d6');word(t,256,71,103,472,'#152232','Barlow Condensed')
 })
 const m=new T.CanvasTexture(c);m.anisotropy=5;return m
}
