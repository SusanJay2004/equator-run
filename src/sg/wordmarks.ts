import {booths} from '../quay'
import {bazaarMenus,postcards} from './islandGuide'
import {plates} from '../nightMenu'
import {standNumber} from './venues/stalls'
import {railSigns} from './expressLine'
import {kungLetters} from './venues/rooftopGym'
import {stationIds} from './busLine'
import * as T from 'three'
import {Batch,UV,V} from '../geometry'
import {F,Fabric} from './fabric'
import {canvas,roadLabel} from './mapInk'
import {Atlas,distanceToBox2} from './atlas'
import {detailTexture} from './media'

// These are fictional tenants of a future Singapore. Street plates below
// are separately typeset from the actual names of the mapped roads.
export const merchants=[
 'SOLA','NAMI','VOLT / SG','RELAY','VELUM','OUD','2049 ARCHIVE','SIXTY NINE',
 'MELU','PALM & CO.','HELIOS','THE STRAITS','KINETIC','SOLSTICE','ARK 01','PULSE',
 'EASTWIND','HALO','MIRAGE','N° 26','JALAN','KALLA','KAIROS','BAY ATELIER',
 'NOIR','FIELDWORK','DRIFT','FOLD','TIDELINE','ULTRA','EDGE HOTEL','SOUTH PIER',
 'AIRA','KOLEKTIF','KOPI LAB','LAKSA HOUSE','鱼尾咖啡','香叶茶室','南洋百货','金海阁',
 'THE ORCHID','RASA','SURI','PERANAKAN','暮光百货','七里香','照相馆','远洋书局'
]
export const marques=[
 'O R B I T','K I N E T I C','N O V A','A E R O','S T R A T A','W A V E','Q U A Y','G R A V I T Y',
 'PACIFIC','MERIDIAN','N E X T','O V E R T U R E','STRATOS','R I S E','I O N I C','L U M E N'
]
const names=[
 'T U A S   /   0 1','M E R I D I A N','A R C H I P E L','TUAS PORT','F2','F3','EAST GATE','A 01','B 02','C 03',
 'QUAY   96.2','不 眠 仓 库','LIVE','A/V',
 ...railSigns,...kungLetters,'TOA PAYOH','ANG MO KIO','MARINE PARADE',
 ...booths.flatMap(q=>[q.title,q.item,q.english,'S$ '+q.price]),
 'CENTRAL FIRE STATION','CIVIL DEFENCE HERITAGE GALLERY','中央消防局','1909','01','02','03','04','05','SWIFT   /   42',
 '新加坡海洋生态馆','跨海步道','环球影城','BOARDWALK','SINGAPORE OCEANARIUM','W E A V E','薇  福','TIDE  88','SENTOSA BOARDWALK','SENTOSA POST','海 星 街 市','CENTRAL BEACH BAZAAR','ISLAND GUIDE','AIR MAIL',
 ...bazaarMenus.flatMap(t=>[t.name,t.english,'S$ '+t.price]),...postcards.map(v=>v.name),
 'IMBIAH RIDGE','VILLAGE SKY COURT','SOUTHERN LOOKOUT',
 '圣淘沙站','港湾站','花柏山站','圣淘沙心之音站','英比奥观景台站','西乐索角站','SENTOSA','HARBOURFRONT','MOUNT FABER','SENSORYSCAPE','IMBIAH LOOKOUT','SILOSO POINT',
 ...plates.flatMap(p=>[p[0],p[1]]),...Array.from({length:16},(_,i)=>standNumber(i)),
 ...Array.from({length:25},(_,j)=>String(j+1)),
 '南屏雅苑','PEONY HALL','51','旧机场路熟食中心','OLD AIRPORT ROAD','FOOD CENTRE & SHOPPING MALL',
 '105','南窗工作室','楼下见','CONGKAK','加东游泳中心','KATONG SWIMMING COMPLEX','YISHUN','DELTA','MARINE','珍珠戏台','PEARL THEATRE','丽华戏院','R I V O L I','TICKETS','JADE TIDE','RED LINE','MALAM','DRAGON','大巴窑',
 ...stationIds,'FINISH','FLY','155   KM/H','JUMP','LEAN','LIFT','APEX','S E R V I C E','TYRES','A U T O','PIT   04','E V','DANGER','TO   AIRPORT','Orchard Stn','Bef Cairnhill Rd','Concorde Hotel','Dhoby Ghaut Stn','Bencoolen Stn','Aft Bras Basah Stn','Raffles Hotel','Suntec Convention','BOARD  HERE','36   >   SUNTEC',
 'SWIFT  42','SFR  42','995','MAKO  38','SWIFT  H6','EQUATOR',
 '36   •   SUNTEC CITY','SUNTEC  CITY','36','CAVENAGH','南  风  号','SOUTH WIND','RIVER CRUISE','星海照相','S I N G A P O R E','SINGAPORE','SINGAPURA','EQUATOR   RUN','SG   2070','MARINA  BAY','MERLION  PARK','GARDENS  BY  THE  BAY',
 'MARINA  BAY  SANDS','ARTSCIENCE MUSEUM','LOTUS  GALLERY','FULLERTON','SINGAPORE  FLYER','SENTOSA','RESORTS WORLD SENTOSA','UNIVERSAL','STUDIOS   SINGAPORE',
 'NUS','NATIONAL  UNIVERSITY  OF  SINGAPORE','UNIVERSITY  TOWN','CREATE','新加坡国立大学','NTU','NANYANG TECHNOLOGICAL UNIVERSITY','南洋理工大学',
 'STEPHEN  RIADY  CENTRE','EDUCATION  RESOURCE  CENTRE','TOWN  GREEN','UOB  INNOVATION  HUB','THE  HIVE','GAIA','JEWEL','CHANGI  AIRPORT','T 1','T 2','T 3','T 4','KENT RIDGE',
 'ORCHARD','CLARKE QUAY','CHINATOWN','TANJONG  PAGAR','RAFFLES  PLACE','ENTRY   ›','←    EXIT','↑     CITY',
 'M R T','BUS','TAXI','BUS  STOP','ARRIVALS','TERMINAL','WATERFRONT','AIR   LINK','SLOW','M A R K E T','R O O F',
 'NORTH','SOUTH','EAST','WEST','1°17′N','103°51′E','24 HRS','P','⚡','HELIX','CIVIC DISTRICT','BAYFRONT','SKY PARK','SKYWAY','INFINITY  POOL','T3   /   SKY PARK','56','WINGSUIT','128 M','22 M','BAY   /   2070','CLOUD FOREST','FLOWER DOME',
 'SGX 2070','SLX 8723','EQR 6','SGB 510','SP 7070','SJR 214','SOS   995','EMERGENCY','STOP','GO','CITY  SECURITY',
 'NEON  LINE','五星电台','博物馆','黄昏码头','STRAITS  RESCUE','RAIL   04','SKY   07','薄暮','长夜','潮汐','黎明','南洋大学','ART • DESIGN • MEDIA','PALAWAN  BEACH','LAN','MIA','SHEN','HAMI','MANTA','FORGE','ORCHID','MONSOON','KESTREL','K E S T R E L','O R C H I D','V 1 2','GT','R  2070','DRIVE','KM/H','1 2 8','96.6','SG•716','ER  78','7070','BEACH PATROL','TANJONG   BEACH',
 'LAU PA SAT','老 巴 刹','SATAY','沙爹','LAKSA','ROTI PRATA','海南鸡饭','NASI LEMAK','KOPI','福建面','FISHBALL','冰豆花','KAYA TOAST','佛牙寺龍華院','MASJID SULTAN',
 '瑞丰行','同兴茶庄','永安堂','南洋饼家','ARCHIPEL','GROUND','KAIN','NONYA','CERAMICS','DEEPAM','LOTUS','MEENA','VEERAS','SPICE & CO.','MALA','COVE',
 '$ 2.50','$ 3.50','$ 4.80','$ 5.00','$ 6.50','$ 7.80','PAGODA  STREET','牛 车 水','BUSSORAH','HAJI LANE','ARAB STREET','甘榜格南','KERBAU','LITTLE  INDIA','C L A R K E   Q U A Y','NATIONAL STADIUM','秀  松',
 'F I N I S H','402.336 M','EQ  •  402',
 'MARINA  BAY  CRUISE  CENTRE','滨海湾邮轮中心','DEPARTURES','ARRIVALS','DROP  OFF','COACHES','TIDELINE','CHECK  IN','GATE   A','GATE   B',
 'CLIFFORD  PIER','CUSTOMS   HOUSE','FULLERTON   BAY','LANTERN','THE  SHOPPES','SANDS   THEATRE','EXPO  &  CONVENTION','CRYSTAL   PAVILION','RED  DOT','DESIGN   MUSEUM','红点设计博物馆','MIST   WALK','OLYMPIC  WALK','THE  PROMONTORY','滨 海 湾',
 'S K Y L O O P','BAYFRONT    ARENA','BAYFRONT    LINK','海 湾 剧 场','GARDENS   →','←   THE   BAY',
 'TOWER   1','TOWER   2','TOWER   3','S A N D S','SANDS   ATRIUM',
 'CapitaSpring','MARKET STREET','CapitaGreen','O A S I A',
 'ROBINSON 77','71 ROBINSON','TAHIR BUILDING','SIF BUILDING','ROBINSON POINT','Robinson Rd','M C C A L L U M','GOLDEN SHOE','SEVENTY ONE'
]
export const signText=Array.from(new Set([...merchants,...marques,...names]))
export const deckLabel='EQUATOR   RUN'
export function billboardUV(id:number):UV{
 const x=id%4*.25,z=Math.floor(id/4)*.5
 return [x+.002,.503-z,x+.248,.997-z]
}

// Include residential legs of a major junction, not every cul-de-sac on
// the island. The packed street atlas is shared with the worker.
export function mappedPlates(a:Atlas){
 const names=new Set(a.streets.filter(s=>s.kind<=3&&s.name).map(s=>s.name))
 for(const c of a.cells.values()){
  if(!c.furniture.length)continue
  for(const s of c.streets){
   if(s.kind!==4||!s.name||names.has(s.name)||s.flags&96)continue
   if(c.furniture.some(p=>(p.kind===0||p.kind===5)&&distanceToBox2(s,p.x,p.z)<23**2))names.add(s.name)
  }
 }
 return Array.from(names)
}
export class Lettering{
 map=new Map<string,UV>()
 streets=new Map<string,UV>()
 texture:T.CanvasTexture
 constructor(a:Atlas,f:Fabric){
  const w=4096,h=4096
  const ctx=canvas(w,h)
  const slot=(x:number,y:number,dx:number,dy:number):UV=>[(x+2)/w,1-(y+dy-2)/h,(x+dx-2)/w,1-(y+2)/h]
  ctx.textBaseline='middle';ctx.textAlign='center'
  const items=signText
  // Fit by measured advance, keeping full text resolution for long signs.
  // Packing short names together leaves room for many more local streets.
  const plates=items.map((name,i)=>{
   const serif=i%4===1&&i<merchants.length
   const weight=serif?500:i%5===0?900:670
   ctx.font=weight+' 56px '+(serif?'Georgia':'Arial')+', "Microsoft YaHei", sans-serif'
   const width=Math.ceil(Math.max(76,Math.min(500,ctx.measureText(name).width+27)))
   return {font:ctx.font,width,name}
  }).sort((a,b)=>b.width-a.width)
  const rows:number[]=[]
  ctx.fillStyle='white'
  for(const p of plates){
   const dx=p.width+8
   let i=rows.findIndex(u=>u+dx<=w)
   if(i<0){i=rows.length;rows.push(0)}
   const x=rows[i]+4,y=i*65
   rows[i]+=dx
   ctx.font=p.font
   ctx.fillText(p.name,x+p.width/2,y+35,472)
   this.map.set(p.name,slot(x,y,p.width,65))
  }
  const startY=rows.length*65+20
  if(startY>h-36)throw Error('Sign plate atlas full')
  const roads=mappedPlates(a)
  const rowsLeft=h-startY
  const dh=Math.max(24,Math.min(36,Math.floor(Math.sqrt(w*rowsLeft/Math.max(1,roads.length)/6.7))))
  const columns=Math.ceil(roads.length/Math.floor(rowsLeft/dh))
  const dx=Math.min(240,Math.floor(w/Math.max(1,columns)))
  const cols=Math.floor(w/dx)
  ctx.font='600 '+Math.floor(dh*.725)+'px Arial, sans-serif'
  for(const [i,name] of roads.entries()){
   const x=i%cols*dx,y=startY+Math.floor(i/cols)*dh
   ctx.fillStyle='#126759'
   ctx.fillRect(x,y,dx,dh)
   ctx.fillStyle='#ffffff'
   ctx.fillText(roadLabel(name),x+dx*.5,y+dh*.527,dx-14)
   this.streets.set(name,slot(x,y,dx,dh))
  }
  this.texture=detailTexture(new T.CanvasTexture(ctx.canvas),false,8)
  f.d.u.words={value:this.texture}
 }
 name(b:Batch,key:string,x:number,y:number,z:number,w:number,h:number,dir=0,colour=0xffffff){
  const uv=this.map.get(key)
  if(uv)b.panel(x,y,z,w,h,dir,colour,F.worldLabel,uv)
 }
 road(b:Batch,key:string,x:number,y:number,z:number,w:number,h:number,dir=0){
  const uv=this.streets.get(key)
  if(uv)b.panel(x,y,z,w,h,dir,0x155b4e,F.express,uv)
 }
 billboard(b:Batch,i:number,x:number,y:number,z:number,w:number,h:number,dir=0,dynamic=true){
  b.panel(x,y,z,w,h,dir,0xffffff,dynamic?F.dynamicAd:F.billboard,billboardUV(i))
 }
 dispose(){this.texture.dispose()}
}
