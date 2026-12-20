import * as T from 'three'
import {UV} from './geometry'
import {businesses} from './retail'
import {plate,roads} from './streets'
import {stops} from './line'
import {stations,railOrder,railNames} from './rail'
const rows=32
export const wordmarkUV=(n:number):UV=>{
 const x=n%4*.25,y=1-Math.floor(n/4)/rows
 return [x+.001,y-.984/rows,x+.249,y-.016/rows]
}
export const centerNames=['ORRIS','PALM & CO.','HÉLIO','C I R R U S','BANYAN','SKY LANE','NORI','L A G O','SOLSTICE','LEONIE']
export function wayfinding(){
 const c=document.createElement('canvas')
 c.width=2048;c.height=rows*128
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
 tile(37,()=>{rect('#19272b');word('36    CITY LOOP',256,47,72,459,'#ddf854');word('ORCHARD    /    CHANGI    /    BAYFRONT',256,101,23,476,'#f4e591')})
 tile(38,()=>{rect('#162228');word('O R C H A R D',256,46,59,451,'#edffd4');word('T A X I    •    P I C K  U P',256,99,30,425,'#d1f46f')})
 tile(39,()=>{rect('#18373a');word('EXIT   /   出口',251,64,72,458)})
 tile(40,()=>{rect('#09283a');word('S I N G A P O R E',256,54,63,455);word('C I T Y     •     L I N K',256,102,26,460,'#bef34b')})
 tile(41,()=>{rect('#141b1b');word('36',82,69,108,138,'#ffc440','Barlow Condensed');word('CITY LOOP',330,54,66,329,'#ffa22a');word('环  城  巴  士',330,100,32,307,'#ffb529')})
 for(const [i,p] of stops.entries())tile(42+i,()=>{
  rect('#192428');word(p.label,255,48,60,480,'#ecefdb')
  word(p.name.split('').join(' '),255,100,35,475,'#d2ef6c')
 })
 tile(54,()=>{rect('#f3c653');word('SG  1706  E',256,71,105,474,'#171f1f','Barlow Condensed')})
 tile(55,()=>{rect('#e8f3cd');word('E Q U A T O R',256,46,62,457,'#162526');word('SINGAPORE  •  TRANSIT',256,101,30,446,'#162526')})
 const navy='#15282e',warm='#fff5dc',colors=['#007957','#c74515']
 for(const s of stations){
  tile(56+s.id,()=>{
   rect(navy);rect(colors[s.line],8,8,119,112)
   word(s.code,68,67,55,109)
   word(s.english,315,51,52,345)
   word(s.name.split('').join(' '),315,102,32,360,'#ffebba')
  })
  tile(66+s.id,()=>{
   rect(navy);rect(colors[s.line],0,97,512,31)
   word(s.name,261,49,74,489)
   word(s.code+'    '+s.english.toUpperCase(),256,114,24,485)
  })
 }
 for(let i=0;i<2;i++){
  tile(76+i,()=>{
   rect('#c1c6b7')
   word((i?'COAST LINE':'EQUATOR LINE')+'      '+railNames[i],256,19,24,492,colors[i])
   rect(colors[i],51,57,410,10)
   railOrder[i].forEach((id,j)=>{
    const p=stations[id],x=51+j*102.5
    g.fillStyle=colors[i];g.beginPath();g.arc(x,61,12,0,Math.PI*2);g.fill()
    g.fillStyle=warm;g.beginPath();g.arc(x,61,6,0,Math.PI*2);g.fill()
    word(p.code,x,42,16,96,navy);word(p.name,x,91,24,96,navy)
    word(p.english,x,115,16,96,navy)
   })
  })
 }
 for(const [i,id] of [2,0,5,4].entries()){
  const s=stations[id]
  tile(78+i,()=>{
   rect('#0c181d');rect(colors[s.line],6,8,72,112)
   word(String(i%2+1),42,70,82,60)
   word('to   '+s.english,289,44,54,392,'#ffcd7a')
   word('开往 '+s.name+'   •   '+railNames[s.line],289,100,33,390,'#ffce71')
  })
 }
 tile(82,()=>{rect('#122128');word('EXIT     出 站',216,60,65,380);rect('#fbc929',413,16,90,96);word('A',457,66,72,74,navy)})
 tile(83,()=>{rect('#0a1e29');word('MRT     地 铁',247,53,74,482);word('TRAINS     •     LIFT     /     电 梯',256,105,24,480,'#ffce63')})
 tile(84,()=>{rect('#fee4c3');word('Mind the gap',256,46,63,494,'#d8432e');word('请 注 意 月 台 空 隙',256,101,29,448,navy)})
 tile(85,()=>{rect('#c33a23');word('PRIORITY    优先座',256,53,57,459);word('Please   give   up   this   seat',256,101,27,428)})
 tile(86,()=>{rect('#103647');word('M A R E A',256,50,66,478,'#8cebe2','Georgia');word('S I N G A P O R E     /     都 市 捷 运',256,101,22,464)})
 tile(87,()=>{rect('#17293a');word('TICKETS  /  车票',256,46,51,487);word('TOP   UP     •     ASSISTANCE',256,98,30,468,'#5cdabe')})
 tile(88,()=>{
  word('S E L A',256,51,102,483,'#fff0c7','Georgia','normal')
  word('潮 线 洋 服      •      O R C H A R D',256,112,22,469,'#ffcc83')
 })
 tile(89,()=>word('S E L A',256,66,126,492,'#ffe6b7','Georgia','normal'))
 tile(90,()=>{word('FITTING  ROOM',256,48,56,479);word('试    衣    间',256,104,29,412,'#ffc968')})
 tile(91,()=>{word('潮   线   洋   服',256,48,57,449);word('S I N G A P O R E     •     1 9 8 2',256,104,24,461,'#ffc968')})
 // Four rows for the resort. Keep 92..107 for bilingual street names.
 const boards=[
  ['STAR SAND','星  沙  岛    /    S I N G A P O R E','#195553','#ffdb84'],
  ['SKY RIBBON','云  带  缆  车    /    C A B L E   C A R','#17425d','#61dbc9'],
  ['HARBOUR','01   ·   港 湾 城    /    HARBOUR TERMINUS','#123634','#f4b32f'],
  ['RAIN BELL','02   ·   雨 铃 山    /    SUMMIT GARDENS','#154431','#f4bd46'],
  ['MOON SHELL','03   ·   月 贝 滩    /    THE BEACH','#173c52','#81fbcc'],
  ['O R I A','星 潮 酒 店    /    T H E   C R E S C E N T','#202628','#e2b974'],
  ['A L U N','棕 榈 湾   /   R E S O R T   &   S P A','#173e3a','#e5da8f'],
  ['B E A C O N','东 岬 灯 塔    /    E A S T   P O I N T','#253552','#fc9844'],
  ['THE BLUE TIDE','潮   声    ·    W A T E R   S P O R T S','#015376','#4bd9ea'],
  ['THE LIDO','望 海 俱 乐 部    /    S I N C E   1 9 6 8','#963c2b','#ffc064'],
  ['KEDAI  LIMA','五 号 杂 货 铺    /    C O L D   D R I N K S','#12434d','#a0e0b5'],
  ['DAWN & SALT','盐 花 面 包 房    /    B A K E R Y','#5b3335','#f2b877'],
  ['NASI  LEMAK','香 兰 椰 浆 饭     /     06   –   15','#2d5225','#fee191'],
  ['KOPI TELUK','海 湾 咖 啡    /    K A Y A   &   K O P I','#492f27','#efb487'],
  ['KITE  CLUB','放 风 筝 的 人    /    海 风 补 给 站','#284776','#ffc788'],
  ['SEA  RESCUE','救 生 站   /   S W I M   B E T W E E N   F L A G S','#a32924','#ffe27c']
 ]
 for(const [i,[title,cn,back,ink]] of boards.entries())tile(i+108,()=>{
  rect(back);rect(ink,3,8,5,111);rect(ink,503,8,5,111)
  const posh=[0,5,6,9,11].includes(i)
  word(title,256,48,posh?79:72,464,posh?ink:'#fff7de',posh?'Georgia':'Barlow Condensed',posh?'normal':'800')
  word(cn,256,100,26,465,posh?'#fff3d7':ink,'Microsoft YaHei','bold')
  if(posh)for(const x of [19,490])rect(ink,x,54,3,21)
 })
 // The last strip of the street atlas holds the twelve countdown values
 // and four phases of the light. The shader keeps the signals in sync.
 for(let i=0;i<16;i++){
  g.save();g.translate(128*i,(rows-1)*128)
  rect('#081110',0,0,128,128)
  const ink=i===12?'#ff3524':'#48ffac'
  if(i<12){
   word(String(i),64,65,109,105,'#81ffb6','Barlow Condensed','800')
  }else{
   const walk=i!==12,pose=i===13?1:i===15?-1:.17
   g.fillStyle=ink;g.strokeStyle=ink;g.lineCap='round';g.lineJoin='round'
   const line=(points:number[],width=10)=>{
    g.beginPath();g.lineWidth=width
    for(let j=0;j<points.length;j+=2)g.lineTo(points[j],points[j+1])
    g.stroke()
   }
   if(walk){
    line([71,39,58,67],18)
    line([68,42,47,49,36,69]);line([69,42,85,62,102,62])
    line([57,67,47,91,25+20*(1-Math.abs(pose)),111],12)
    line([61,67,81,83,94-15*(1-Math.abs(pose)),111],12)
   }else{
    line([64,40,64,70],24)
    for(const s of [-1,1]){
     line([64,41,64+s*21,44,64+s*21,72])
     line([64+s*7,69,64+s*8,112],12)
    }
   }
   g.beginPath();g.arc(walk?77:64,20,12,0,Math.PI*2);g.fill()
  }
  g.restore()
 }
 const m=new T.CanvasTexture(c);m.anisotropy=5;return m
}
