import * as T from 'three'
import type {UV} from './geometry'
import {booths} from './quay'

// Printed decals are drawn only once. Keep the carrier names and freight numbers
// original. Every part occupies one four-to-one tile with a two-pixel safety inset.
import {mailboxes} from './isle'
const rows=32,legacy=2048/2304
// A slim companion strip holds the neighbourhood notices. Keep every
// existing tile at its native resolution, including the split block numbers.
export function clubUV(i:number):UV{
 const v=1-i/rows
 return [legacy+.001,v-1/rows+.001,.999,v-.001]
}
export const markUV=(id:number):UV=>{
 const u=(id%4)*.25,v=1-Math.floor(id/4)/rows
 return [legacy*(u+.001),v-1/rows+.001,legacy*(u+.249),v-.001]
}
export const numberUV=(n:number):UV=>{
 const u=n%12/12,v=1-(6+Math.floor(n/12))/rows
 return [legacy*(u+.001),v-1/rows+.001,legacy*(u+.082),v-.001]
}
export function marks(){
 const c=document.createElement('canvas')
 c.width=2304;c.height=128*rows
 const g=c.getContext('2d')!
 g.textAlign='center';g.textBaseline='middle'
 const label=(value:string,x:number,y:number,h:number,w:number,ink='#fff',font='Arial',style='900')=>{
  g.fillStyle=ink;g.font=style+' '+h+'px "'+font+'",Arial,sans-serif'
  g.fillText(value,x,y,w)
 }
 const box=(color:string,x=0,y=0,w=512,h=128)=>{g.fillStyle=color;g.fillRect(x,y,w,h)}
 const tile=(i:number,draw:()=>void)=>{
  g.save();g.translate(512*(i%4),128*Math.floor(i/4));g.beginPath();g.rect(0,0,512,128);g.clip()
  draw()
  g.restore()
 }
 const names=['STRAITS','NUSA','TIDEWAY','ORBITAL','Pelican','KEEL','KELP','SUDA']
 const subs=['T R A N S P O R T','SINGAPORE','W O R L D   L I N E S','PACIFIC','CONTAINER LINE','I N T E R M O D A L','REEFER   CO.','S H I P P I N G']
 for(let i=0;i<8;i++)tile(i,()=>{
  const font=i===4?'Georgia':i%3?'Barlow Condensed':'Arial'
  label(names[i],297,54,i===4?99:97,389,'#fff',font,i%2?'italic 900':'900')
  label(subs[i],298,111,23,348)
  g.translate(64,65)
  if(i%3===0){
   g.rotate(Math.PI*.25)
   box('#fff',-37,-37,74,74);g.clearRect(-16,-16,32,32)
  }else if(i%3===1){
   g.transform(1,0,-.31,1,0,0)
   for(let j=-1;j<=1;j++)box('#fff',-40,-9+j*29,82,19)
  }else{
   g.strokeStyle='#fff';g.lineWidth=14
   for(let j=-1;j<=1;j++){
    g.beginPath();g.moveTo(-46,j*29);g.quadraticCurveTo(-24,j*29-24,0,j*29);g.quadraticCurveTo(22,j*29+24,44,j*29);g.stroke()
   }
  }
 })
 for(let i=0;i<8;i++)tile(i+8,()=>{
  label(['STGU','NUSU','TYLU','OBLU','PLAU','KEEU','KELU','SUDU'][i]+' '+(177483+12699*i)+'  '+(i+1),253,33,58,469,'#fff','Consolas')
  label('45 G1      SG  •  '+(116+i*38),252,89,40,451,'#fff','Consolas')
  g.strokeStyle='#fff';g.lineWidth=4;g.strokeRect(447,7,42,51)
 })
 for(const [i,text] of ['ALPHA','BRAVO','CHARLIE','EAST GATE'].entries())tile(i+16,()=>{
  box(['#be3d1c','#066f72','#1d4d82','#183142'][i]);box('#f6bf41',0,0,106)
  label('ABCE'[i],53,66,107,94,'#162731')
  label(text,303,50,75,367);label(i===3?'TANJONG    •    PORT  02':'FREIGHT   /   0'+(i+1),303,106,27,352,'#fde8a4')
 })
 tile(20,()=>{
  box('#ecb223');label('CAUTION',256,46,73,469,'#241f1b');label('KEEP   CLEAR   OF   LOAD',256,101,30,448,'#28211c')
  for(const j of [0,490])for(let i=-1;i<4;i++){
   g.fillStyle='#2a2522';g.beginPath();g.moveTo(j,i*43);g.lineTo(j+22,i*43+17);g.lineTo(j+22,i*43+35);g.lineTo(j,i*43+18);g.fill()
  }
 })
 tile(21,()=>{
  box('#13222b');label('MAX. GROSS   32 500 KG',256,28,37,484,'#fcf6db','Consolas')
  label('TARE          3 830 KG',256,68,37,484,'#fcf6db','Consolas')
  label('NET          28 670 KG',256,105,37,484,'#fcf6db','Consolas')
 })
 tile(22,()=>{box('#195757');label('TANJONG  •  02',256,51,74,458);label('F R E E    T R A D E    Z O N E',256,103,27,404,'#f7d390')})
 tile(23,()=>{
  box('#e8e0c7')
  for(let i=0;i<92;i++)box('#151a1c',16+i*5.2,9,1+((17*i+3)%5),74)
  label('SG  72 868   2 9 4 8 2 5   02',256,104,27,443,'#151a1c')
 })
 for(let i=0;i<16;i++)tile(i+24,()=>{
  for(let k=0;k<3;k++)label(String(101+i*3+k),512*(k+.5)/3,68,101,156,'#fff','Arial')
 })
 for(const [i,t] of ['TOA  PAYOH','MARINE  VIEW','LIFT  ↑','VOID  DECK'].entries())tile(40+i,()=>{
  box(['#016359','#315173','#304272','#13776c'][i])
  label(t,256,68,73,467)
 })
 for(const [i,t] of ['DEPARTURES ↑','↓ ARRIVALS','JEWEL • HALL','SKY  SHUTTLE','GATE  A1','GATE  A2','GATE  A3','GATE  A4'].entries())tile(44+i,()=>{
  box('#192831');box('#e4ad16',7,7,498,7)
  label(t,256,70,67,455,'#ffc63a')
 })
 tile(52,()=>{
  box('#b6b8ae');box('#878e89',3,4,309,120)
  g.save();g.translate(151,64);g.scale(1.92,1)
  g.fillStyle='#27343b';g.beginPath();g.arc(0,0,58,0,Math.PI*2);g.fill()
  for(let i=6;i<61;i+=6){g.beginPath();g.strokeStyle='#89949b';g.lineWidth=2;g.arc(0,0,i,0,Math.PI*2);g.stroke()}
  for(let i=0;i<20;i++){g.rotate(Math.PI/10);box('#89949b',0,-1,59,2)}
  g.restore();label('AC',399,41,38,109,'#416485')
  for(let j=0;j<8;j++)box('#777e7a',347,74+5*j,109,3)
 })
 tile(53,()=>{
  box('#5a686f')
  for(let i=0;i<12;i++)for(let j=0;j<4;j++){
   const x=i*42+6,y=j*31+3
   box((i+j)%11===0?'#c9aa83':'#bac2c4',x,y,40,29)
   box('#29323e',x+3,y+3,34,4);label(String((j+1)*10+i),x+19,y+18,11,27,'#394452')
  }
 })
 tile(54,()=>{box('#56564e');label('COMMUNITY  •  COURT',256,70,61,497,'#ffda68')})
 tile(55,()=>{box('#1c3639');label('PLAYGROUND',256,70,71,469,'#fff4b9')})
 tile(56,()=>{label('C H A N G I',256,52,96,495);label('樟  宜  空  港    /    S I N G A P O R E',256,109,31,478)})
 tile(57,()=>{label('L U M E N',256,61,93,490,'#113d60','Georgia');label('S I N G A P O R E   •   E Q U A T O R',252,109,21,455,'#167e94')})
 tile(58,()=>{box('#111d24');label('雨 林 瀑 布　→',254,44,58,467,'#fcbe44');label('RAIN   VORTEX     /     LEVEL  01',256,99,29,456)})
 tile(59,()=>{box('#09403c');label('TAXI   •   德士',256,66,78,455,'#fffce6')})
 tile(60,()=>{
  box('#0a1923')
  for(let j=0;j<5;j++){
   const y=14+j*25
   if(j%2)box('#133a46',0,y-12,512,24)
   label(['19:42','20:05','20:20','20:36','21:05'][j],42,y,20,71,'#dbebee')
   label(['PENANG','JAKARTA','HANOI','OSAKA','BANGKOK'][j],191,y,22,184)
   label('LQ   '+(506+j*19),322,y,18,82,'#fac25b')
   label(j>1?'ON  TIME':'BOARDING',445,y,18,119,j>1?'#7fe2df':'#ffd25c')
  }
 })
 tile(61,()=>{box('#2c4144');label('B A G G A G E',256,48,73,476);label('行 李 领 取   /   TERMINAL  1',256,105,27,454,'#f4ca79')})
 tile(62,()=>{box('#192831');box('#e9b322',0,0,93,128);label('1',46,70,98,69,'#192831');label('出 发   ↑',302,44,55,356,'#ffd589');label('D E P A R T U R E S',302,100,34,366)})
 tile(63,()=>{label('E Q U A T O R',256,63,92,484)})
 const skyline=[
  ['C L O U D  /  5 7','云 舟 酒 店　·　SKY GARDEN'],['泳池电梯　↑','SKY POOL    /    L 57'],['大堂电梯　↓','LOBBY    /    L 01'],['1.25 m   •   水深','INFINITY   POOL'],
  ['空中步道  ↑','CANOPY WALK   /   L 02'],['出口　↓','GARDEN EXIT   /   L 01'],['树冠步道','S U P E R T R E E   G R O V E'],['滑翔起点   →','WINGSUIT   /   LAUNCH'],
  ['W I N G  /  0 1','天 际 滑 翔　·　181 M'],['C A S C A D E','POOL   /   LOUNGE'],['滨海湾','M A R I N A   B A Y'],['↑  57','S K Y    D E C K'],
  ['莲花影廊','L O T U S   /   G A L L E R Y'],['赤道夜航','P O S T C A R D S   •   16'],['T A N J O N G','TERMINAL   /   01'],['狮城来信','S I N G A P O R E']
 ]
 for(const [i,line] of skyline.entries())tile(64+i,()=>{
  const ink=i>3&&i<7?'#fdd29c':i===7||i===8?'#ffac52':'#d8ffef'
  box(i>3&&i<7?'#4c254e':'#072b36')
  box(ink,6,8,6,112);box(ink,500,8,6,112)
  label(line[0],256,48,74,444,'#fff7d9','Georgia')
  label(line[1],256,105,33,451,ink)
 })
 const market=[
  ['LITTLE INDIA','லிட்டில் இந்தியா','小 印 度'],['DEEPAVALI','தீபாவளி','万 灯 夜'],['SERANGOON','சிராங்கூன்','实 龙 岗 路'],['FLOWER LANE','பூக்கடை','鲜 花 市 场'],
  ['MALLI','மல்லிகை','J A S M I N E'],['FRESH FLOWERS','பூக்கள்','G A R L A N D S'],['SPICES','மசாலா','S I N C E   1 9 7 8'],['CHILLI','மிளகாய்','D R I E D   •   F R E S H'],
  ['SAREES','சேலைகள்','H A N D L O O M'],['PURE SILK','பட்டு','K A N C H I'],['LIME JUICE','எலுமிச்சை','F R E S H'],['MANGO','மாம்பழம்','S W E E T'],
  ['CHAI','தேநீர்','T E A   •   C O F F E E'],['MASALA DOSA','மசால் தோசை','B R E A K F A S T'],['MEALS','உணவு','B A N A N A   L E A F'],['MILK TEA','பால் தேநீர்','T E H    T A R I K']
 ]
 // Without a system Tamil font, keep English/CJK legible instead of showing tofu boxes.
 g.font='40px "Nirmala UI", "Tamil Sangam MN", "Noto Sans Tamil", sans-serif'
 const tamil=Math.abs(g.measureText('தமிழ்').width-g.measureText('ழழழழழ').width)>1
 for(const [i,[name,ta,sub]] of market.entries())tile(80+i,()=>{
  const bg=['#4f1455','#90204a','#102c63','#036869','#831747','#233b64','#b23218','#274739'][i%8]
  const gold=i<4?'#ffc44a':'#ffcb60'
  box(bg);box(gold,0,4,512,3);box(gold,0,121,512,3)
  label(name,256,45,65,456,'#fff6d5','Georgia')
  if(tamil)label(ta,135,95,35,214,'#fff1c7','Nirmala UI','600')
  label(sub,tamil?371:256,97,31,tamil?202:434,gold)
 })
 const guild=['瑞 声 会 馆','南 拳 擂 台','以 武 会 友','同 声 相 应','牛 车 水','舞 狮 堂','传 灯','南 洋']
 const english=['RUI SHENG   /   GUILD HALL','SOUTHERN   BOXING','RESPECT   •   COURAGE','H A R M O N Y','C H I N A T O W N','L I O N   D A N C E','LANTERN    COURT','N A N Y A N G']
 for(const [i,name] of guild.entries())tile(96+i,()=>{
  box(i%2?'#8c1613':'#351514')
  g.lineWidth=4;g.strokeStyle='#e7a148';g.strokeRect(8,8,496,112)
  label(name,256,50,75,453,'#ffe192','KaiTi')
  label(english[i],256,99,24,442,'#f4d497','Georgia')
 })
 const meet=['LIFT','155 KM/H','BANK','APEX','JUMP','FLY    X','FINISH','KITE 900R','飞 跃 东 岸','EQUATOR','KITE     ///     9','START']
 for(const [i,name] of meet.entries())tile(104+i,()=>{
  const accent=i===4||i===5?'#ff9159':i===2||i===3?'#64efe3':'#d4fa51'
  box('#0e1d26')
  for(let j=0;j<3;j++){
   g.fillStyle=accent;g.beginPath()
   const x=14+23*j
   g.moveTo(x,108);g.lineTo(x+29,20);g.lineTo(x+42,20);g.lineTo(x+13,108);g.fill()
  }
  label(name,292,66,i===8?72:103,355,i===9?'#ff7b43':accent,'Barlow Condensed','italic 800')
  box(accent,0,124,512,4)
 })
 for(const [i,a] of booths.entries()){
  const ink='#'+a.accent.toString(16).padStart(6,'0')
  tile(116+i,()=>{
   box(ink);box('#fff1cc',9,8,494,112);box(ink,15,13,482,102)
   for(const x of [53,459]){
    g.fillStyle='#ffd476';g.beginPath();g.arc(x,66,22,0,Math.PI*2);g.fill()
    label('✳',x,67,30,40,ink)
   }
   label(a.title.split('').join(' '),256,50,62,342,'#fff6e3','KaiTi')
   label(a.english,256,97,26,325,'#ffe6a4','Georgia')
  })
  tile(121+i,()=>{
   box('#f8ebd1');box(ink,344,9,159,110)
   label(a.item,172,60,60,304,ink)
   label('S$ '+a.price,424,64,66,139,'#fff6d6','Barlow Condensed')
   for(let j=0;j<10;j++)box(ink,29+j*29,102,18,4)
  })
 }
 tile(126,()=>{
  box('#0a393c')
  label('潮 生 广 场',256,48,59,426,'#ffe8af','KaiTi')
  label('T I D E W A T E R    Q U A Y',256,98,23,449,'#75ffe1','Georgia')
 })
 tile(127,()=>{
  box('#112438');box('#ff854a',0,0,12,128)
  label('滨 海  ·  夜 曲',256,49,66,465,'#ffeece')
  label('LIGHTS   OVER   THE   BAY',256,100,25,438,'#8bffdf')
 })
 const small=(i:number,draw:()=>void)=>{
  g.save();g.translate(2048,128*i);g.beginPath();g.rect(0,0,256,128);g.clip()
  draw();g.restore()
 }
 for(const [i,name] of ['阿荣','安琪','梁伯'].entries())small(i,()=>{
  const tint=['#a7361b','#17665a','#295377'][i]
  box('#fff1cb');box(tint,4,5,248,118)
  box('#f6cd75',12,89,232,2)
  label('棋',52,52,55,70,'#ffe9be','KaiTi')
  g.beginPath();g.arc(52,50,34,0,Math.PI*2);g.lineWidth=2.2;g.strokeStyle='#ffe9be';g.stroke()
  label(name+'棋社',164,53,41,149,'#fff4d8','KaiTi')
  label('BLK '+(105+i)+'    •    XIANGQI',128,106,18,225,'#ffe499')
 })
 small(3,()=>{
  box('#fbe6ba');box('#152825',8,8,240,111)
  label('00:15   00:15',126,63,44,219,'#c1dbaf','Consolas')
 })
 small(4,()=>{
  box('#fee5ad');box('#286d75',6,6,244,116)
  label('海 龙 乐 园',128,40,43,207,'#ffedbf','KaiTi')
  label('DRAGON   PLAYGROUND',128,78,19,224)
  label('TOA   PAYOH   •   1° N',128,104,14,212,'#ffdb79')
 })
 small(5,()=>{
  box('#f9deab');box('#143931',5,5,246,118)
  label('南窗工作室',128,41,38,215,'#fff4cf','KaiTi')
  box('#e9b455',17,66,222,2)
  label('19 ↑    SOUTH WINDOW',128,88,19,224,'#ffd26d')
  label('ROOF   GARDEN     •    105',128,109,12,215,'#b6d9b3')
 })
 small(6,()=>{
  box('#164758')
  label('云 带 缆 车',128,24,29,208,'#ffefbb')
  box('#6ffff2',19,43,219,2)
  for(let j=0;j<3;j++){
   box(j===2?'#fc9632':'#50eaba',24,51+j*24,11,12)
   label(['HARBOUR   01','RAIN BELL    02','BEACH         03'][j],135,59+j*24,19,191,'#fff1ce')
  }
 })
 for(const [i,place] of mailboxes.entries())small(7+i,()=>{
  box('#ead898')
  box('#fef4d0',6,5,244,118)
  box('#144040',10,6,238,22)
  label('STAR  SAND  •  0'+(i+1),129,17,16,217,'#ffebb7','Space')
  label(place.name,128,60,39,225,'#a02619','KaiTi')
  box('#c59261',20,87,217,2.81)
  label('岛  屿  邮  戳',128,108,21,210,'#105653','Microsoft YaHei')
 })
 const boardShop=[
  ['海角鞋庄','KASUT  CAPE','#82332b','#fff1c7'],
  ['金鱼写真馆','GOLDFISH  PHOTO','#145460','#c7ebd6'],
  ['四时糖水','FOUR  SEASONS   1978','#345826','#ffecb4'],
  ['南纺蜡染','SOUTH   BATIK','#783347','#f5c097'],
  ['浪花小酌','OMBAK   BAR','#21435b','#f5cc80'],
  ['好日杂货','SUNNY   MART','#a24822','#f7d2aa'],
  ['白兰茶室','KOPI   MELUR','#6c3320','#fce3b4'],
  ['东海小厨','TANJUNG   KITCHEN','#b13824','#ffd183'],
  ['贝壳书店','SHELL   BOOKS','#174f49','#f6dd9a'],
  ['余香面包','HARUM   BAKERY','#735223','#fff0cd'],
  ['蕉叶饭','BANANA   LEAF','#284d1d','#ffdd69'],
  ['新月甜筒','MOON   ICES','#723450','#ffd4df'],
  ['海星街市','STARFISH   MARKET','#074644','#f9dba2'],
  ['游泳区','SWIM   ZONE','#a62c21','#ffda7d'],
  ['白色浮标','DEEP   WATER','#114360','#d8efec'],
  ['雨铃观景台','RAIN   BELL   VIEW','#226348','#fbd491']
 ]
 for(const [i,[cn,en,tint,trim]] of boardShop.entries())small(i+16,()=>{
  box(trim)
  box(tint,4,4,248,120)
  const h=i%3===0
  box(trim,11,h?46:77,234,2)
  label(cn,128,h?86:43,51,219,trim,i%2?'KaiTi':'Microsoft YaHei')
  label(en,128,h?25:103,i>11?23:25,220,'#fff1d8',i%3?'Space':'Times New Roman')
  for(const x of [10,246])for(const y of [10,118]){
   g.fillStyle=trim;g.beginPath();g.arc(x,y,3,0,6.283);g.fill()
  }
 })
 const m=new T.CanvasTexture(c);m.anisotropy=4
 return m
}
