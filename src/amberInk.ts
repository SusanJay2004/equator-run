import {faces} from './amberPlan'

// One use of every trade on each side of each level. The tile number also
// selects its matching photograph, including the backs of the four open shops.
const rows=[
 [11,5,6,4,7,2,8,1,9,10,0,3],
 [7,0,8,5,9,2,4,1,10,3,11,6],
 [3,9,10,8,4,1,11,7,5,6,0,2],
 [4,2,6,8,10,0,3,1,7,5,11,9],
 [5,11,6,4,2,8,9,7,0,10,3,1],
 [8,7,1,11,2,9,3,4,5,6,10,0]
]
export const amSign=176
export const board=amSign+72
export const amBay=(l:number,s:number,i:number)=>12*(l*2+(s<0?0:1))+faces.indexOf(i)
export const tileAt=(n:number)=>rows[Math.floor(n/12)][n%12]
export const shopIndex=(n:number)=>'#0'+(1+Math.floor(n/24))+'-'+String(1+n%24).padStart(2,'0')
export const shopTags=['electronics','clocks','coach','games','gold','market','fabrics','salon','luggage','noodles','camera','fish']

const names=[
 ['百音电讯|BAI YIN RADIO','远洋电器|OCEAN TV','七彩维修|RAINBOW ELECTRIC','南极音响|POLAR AUDIO','德成电子|TECK SENG','三和录音|SAM HO STEREO'],
 ['日晷钟行|SUNDIAL','庆丰钟表|KHENG HONG','分秒钟表|SECONDS','天宝老店|TIAN POH','金盘表行|GOLDEN DIAL','砂时计|SANDGLASS'],
 ['顺风快车|SEASIDE COACH','长途客车|NORTH STAR','南城旅运|NAN CHENG','双城车票|TWIN CITY','美芝假期|BEACH HOLIDAYS','方舟游|ARK TRAVEL'],
 ['快乐宫|HAPPY PALACE','像素角|PIXEL PARK','星际乐园|SOLAR ARCADE','奇兵城|CIRCUIT CITY','夜市游戏|LATE PLAY','电幻游艺|PHASE ARCADE'],
 ['玉玲珑|JADE BELL','富利金庄|FOO LEE GOLD','耀记金饰|YEO JEWELLERS','宝安银楼|POH ANN','凤仙珠宝|PHOENIX','珍珠行|PEARL COURT'],
 ['暹罗超市|SIAM MARKET','金兰商店|KIM LAN','海风冷藏|SEA BREEZE','狮南百货|SING NAM','长青商行|EVERGREEN','老街杂货|LORONG GOODS'],
 ['红喜布庄|RED THREAD','双兰裁缝|TWIN ORCHID','顺美洋服|SOON BEE','永发男装|WING FATT','新月丝绸|NEW MOON','兰心旗袍|LAN XIN'],
 ['大光明|STAR BARBER','美芝发廊|BEACH SALON','曼谷剪发|BKK CUTS','华新理发|WHA SIN','青春发艺|YOUTH STUDIO','风采|GOLDEN CUT'],
 ['四海皮具|SEVEN SEAS','亚洲箱包|ASIA LUGGAGE','乐途旅行|HAPPY TRAVEL','小岛箱包|ISLAND CASES','南洋皮具|NY LEATHER','飞轮皮箱|FLYWAY'],
 ['金椰小馆|GOLDEN COCONUT','青柠船面|LIME BOAT NOODLES','阿宝粉粿|AH POH','曼谷巷|SOI BANGKOK','小辣椒|CHILLI HOUSE','湄南河|CHAO PHRAYA'],
 ['光圈相机|IRIS CAMERA','佳景冲印|BEST VIEW','双镜头|TWIN LENS','银光照相|SILVER LIGHT','红点暗房|RED DOT LAB','黑白影业|MONO PHOTO'],
 ['蓝鲸水族|BLUE WHALE','海星鱼店|STARFISH','珊瑚礁|CORAL REEF','金龙鱼|GOLD DRAGON','南海水族|SOUTH SEAS','百鱼园|100 FISH']
]
export const amFirm=(n:number)=>names[tileAt(n)][Math.floor(n/12)].split('|')
const guide=[
 '金阶里|AMBER MILE','美芝路|BEACH ROAD','金阶车站|COACH TERMINAL','北门|NORTH ENTRANCE',
 '南门|SOUTH ENTRANCE','东门|EAST ENTRANCE','西门|WEST ENTRANCE','夜市通道|MARKET WALK',
 '食街|HAWKER STREET','钟表街|TIMEKEEPERS','电幻城|ARCADE HALL','升降机|LIFTS    1   2   3',
 '出口|EXIT','上行|UP','下行|DOWN','出租车|TAXI STAND',
 '巴士站|BUS STOP','新山|JOHOR BAHRU','吉隆坡|KUALA LUMPUR','槟城|PENANG',
 '发车月台|DEPARTURES','行李寄存|LEFT LUGGAGE','售票处|TICKETS','候车厅|WAITING HALL',
 '泰式船面|BOAT NOODLES','冰奶茶|THAI MILK TEA','辣椒酱|CHILLI  •  $2.50','鱼丸汤|FISH BALL SOUP',
 '立等可取|FILM   •   1 HOUR','修表|WATCH REPAIR','代币兑换|GAME TOKENS','街机擂台|HIGH   SCORE',
 '一楼|01   •   FOOD','二楼|02   •   TIME','三楼|03   •   PLAY','职员专用|STAFF ONLY',
 '走廊|GALLERY','空中连廊|SKY BRIDGE','金阶里|AMBER MILE','建于一九七六|EST   •   1976'
]
const hues=[
 ['#122d42','#ffb64f'],['#ffe3b7','#863226'],['#ff7f37','#16364e'],['#431747','#ff92d9'],
 ['#871822','#ffda7a'],['#0d6359','#f8deb2'],['#fff2df','#b42741'],['#0a6079','#f4f4e4'],
 ['#263b65','#f1d684'],['#b42714','#f9db97'],['#ffca4c','#171a20'],['#193050','#61ebdd']
]
const gothic='"Barlow Condensed","Arial Narrow","Microsoft YaHei",sans-serif'
const serif='"STKaiti","KaiTi","SimSun",Georgia,serif'
export function amberInk(g:CanvasRenderingContext2D){
 for(let j=0;j<112;j++){
  const id=amSign+j,m=j-72,trade=j>=72?-1:tileAt(j)
  const [cn,en]=m<0?amFirm(j):guide[m].split('|')
  const mark=m===0||m>=38,format=m>=0?3:(Math.floor(j/12)+trade)%4
  const [bg,fg]=mark?['#382025','#ffbf52']:m>=0?m===12||m===13?['#05594e','#d7ffdf']:m===14?['#8c2b21','#fff2da']:m>=24&&m<32?hues[(m+9)%12]:m>=17&&m<20?['#131920','#ffae49']:['#13292b','#ffe1a1']:hues[(trade+Math.floor(j/24)*5)%12]
  g.save();g.translate(id%8*512,Math.floor(id/8)*128)
  g.fillStyle=bg;g.fillRect(0,0,512,128)
  g.textAlign='center';g.textBaseline='middle'
  const print=(text:string,x:number,y:number,w:number,size:number,font=gothic,color=fg)=>{
   g.fillStyle=color;g.font='900 '+size+'px '+font;g.fillText(text,x,y,w)
  }
  g.fillStyle=fg;g.strokeStyle=fg;g.lineWidth=2
  const num=m<0?shopIndex(j):''
  if(mark){
   // Stepped monogram repeated on the pylon and the public clock.
   for(let i=0;i<4;i++)g.fillRect(18,91-i*22,116-i*26,16)
   print(cn,202,66,112,45)
   print(en,377,65,216,51)
  }else if(m>=0){
   if(m>=17&&m<20){
    print(en,256,54,462,64)
    print(cn+'    •    0'+(m-16),256,103,430,30)
   }else{
    g.fillRect(9,10,8,108);g.fillRect(495,10,8,108)
    print(cn.split('').join(' '),256,46,444,55)
    print(en,256,98,441,39)
   }
  }else if(format===0){
   g.strokeRect(10,10,492,108);g.strokeRect(15,15,482,98)
   print(cn.split('').join(' '),219,48,376,62,serif)
   print(en,219,94,370,30)
   g.fillRect(420,20,2,88)
   print(num,456,65,60,25)
  }else if(format===1){
   g.fillRect(0,91,512,37)
   print(en,256,49,478,73)
   print(cn.split('').join(' '),225,110,275,29,gothic,bg)
   print(num,456,110,92,23,gothic,bg)
  }else if(format===2){
   g.beginPath();g.arc(67,64,49,0,Math.PI*2);g.fill()
   print(en[0],67,63,77,78,'Georgia',bg)
   print(cn,244,43,230,54)
   print(en,304,94,355,39)
   print(num,430,38,105,29)
  }else{
   for(const x of [16,486])for(const y of [10,50,90])g.fillRect(x,y,9,27)
   print(cn,216,46,350,66)
   print(en,257,97,416,34)
   print(num,431,50,77,27)
  }
  g.restore()
 }
}
