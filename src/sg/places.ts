import {galleryDoor,printLink} from './lotusPlan'
import {highStops,wingsuit,infinity,skyLink} from './skyPath'
import {hoopDoors} from './venues/grounds'
import {guildDoor} from './venues/rooftopGym'
import {orchardStops} from './busLine'
import {trainStops} from './expressLine'
import {coolers} from './refreshments'
import {district,ladderSites} from './gelamCourse'
import {jetty,byGate} from './port'
import {atQuay} from './baySpace'
import {entrance} from '../spiral'
import {watch,emberLink,stationDoor} from './hillStreet'
import {surfDesk,surfLink} from './sportsWater'
import {sightLink} from './outlook'
import {cape,threshold,baseGate,lineStop} from './cape'
import {postcards,islandStart,travelLink} from './islandGuide'
import {monsoon,terraces} from './airspace'
import {liftDoors,doorHeading} from './lineRide'
import {refuges} from './refuges'
import {mileGate,mileLink} from './goldenMile'
import type {Mode} from '../motion'
import type {P} from '../math'
import {goldenShoe,Visit} from './island'
import {gps} from './atlas'
export const shelves=['地标','海湾','街区','自然','校园','空中','水上','生活','动物','缆车','高架','海岛'] as const
export type Shelf=typeof shelves[number]
export interface Waypoint extends P{
 id:string
 title:string
 en:string
 group:string
 mode:Mode
 yaw?:number
 tilt?:number
 y?:number
 onLane?:boolean
 icon?:string
 model?:number
}
const site=(id:string,title:string,en:string,x:number,z:number,heading=0,tilt=0,group:Shelf='地标',mode:Mode='foot',y?:number,lane=false):Waypoint=>
 ({id,title,en,x,z,yaw:heading*Math.PI/180,tilt:tilt*Math.PI/180,mode,group,y,onLane:lane})
const drive=(id:string,name:string,en:string,x:number,z:number,h=0,group:Shelf='街区')=>site(id,name,en,x,z,h,0,group,'car',undefined,true)
export const gelamSites:Waypoint[]=district.rooftopRoutes.map((q,i)=>({
 id:'roofs='+i,group:'生活',mode:'foot',title:'屋脊 · '+q.title,en:'Kampong Gelam · '+q.name,
 ...ladderSites[[0,0,1,2][i]]
}))
export const places:Waypoint[]=[
 {id:'roofs',title:'屋脊电台',en:'Kampong Gelam · Rooftops',...ladderSites[0],group:'生活',mode:'foot'},
 site('robinson','罗敏申路','Robinson Road',goldenShoe.x,goldenShoe.z,31.80,0,'地标','car'),
 site('merlion','鱼尾狮公园','Merlion Park',277.4,-98.5,153,12),
 ...coolers.map(c=>c.spot),
 site('letters','滨海来信','Light Letters · Merlion Park',277.14,-48.31,112.6,13,'生活','foot',.109),
 site('sands','滨海湾金沙','Marina Bay Sands',235,48,90,5),
 site('gardens','滨海湾花园','Gardens by the Bay',1311,501,9,20),
 site('sentosa','圣淘沙 · 西乐索海滩','Sentosa · Siloso Beach',-4305.65,3495.716,-106,6),
 site('gateway','圣淘沙跨海步道','Sentosa Boardwalk',-3176.5,2933.367,188,-2,'海岛','foot',5.739),
 site('weave','薇福 · 热带廊庭','WEAVE · Resorts World',-3483.41,3170.47,212.65,12.487,'海岛'),
 site('oceanarium','新加坡海洋生态馆','Singapore Oceanarium',-3444.415,3185.68,-38.32,8.41,'海岛'),
 site('beacon','滨水光雕 · 2070 构想','Tide 88 · Future Waterfront',-3248.3,3064.051,-85.46,18.41,'海岛'),
 site('trail','空中花园 · 2070 构想','Sentosa · Sky Gardens',-3350.55,3050.29,131,21,'海岛','foot',.14),
 site('uss','新加坡环球影城','Universal Studios Singapore',-3443.5,3231.6,153,7.3),
 site('nus','新加坡国立大学','NUS · University Town',-8845.8,-2151.9,148,5,'校园'),
 site('ntu','南洋理工大学','NTU · The Hive',-18818.9,-6281.5,-33,21,'校园'),
 site('tuas','大士港 · F2','Tuas Port',-25411.7,4254.51,0,10,'街区','car',.059),
 site('quayside','大士港 · 岸桥','Tuas · Berth 01',-25411.7,4450.45,146.7,17,'街区'),
 site('jewel','星耀樟宜','Jewel Changi Airport',15326,-8177,18,30.5),
 site('concert','雨幕合奏','Jewel · Rain Vortex',15325.8,-8182.163,2,27,'生活','foot',.189),
 site('helix','螺旋桥','The Helix',958,-187,174,7,'海湾','foot',12.46),
 site('flyer','新加坡摩天观景轮','Singapore Flyer',1438,-418,-119,22,'海湾'),
 site('spectra','金沙活动广场','Event Plaza · Spectra',692.29,215.51,-53,0,'海湾'),
 site('oculus','雨之眼','Rain Oculus',732.92,226.86,98,-11.69,'海湾'),
 galleryDoor,site('lotus','艺术科学博物馆','ArtScience Museum',777.6,72,17.19,9,'海湾'),
 site('esplanade','滨海艺术中心','Esplanade – Theatres on the Bay',463,-312,-36,9,'海湾'),
 site('forest','云雾林','Cloud Forest',1493,307,41,15,'海湾'),
 drive('barrage','滨海堤坝','Marina Barrage',2064,777,-55,'海湾'),
 site('blue','莱佛士坊','Raffles Place',65,279,18,12,'街区'),
 site('market','老巴刹','Lau Pa Sat',-202,634,33,9,'街区'),
 site('chinatown','牛车水','Chinatown',-818,503,-84,18,'街区'),
 site('pagoda','宝塔街','Pagoda Street',-794,321,-58,9,'街区'),
 site('boat','南风号 · 河畔摄影','Singapore River Cruise',-783.16,-390.54,43.26,8,'生活'),
 site('prints','星海照相','South Wind · Studio',-703.79,-414.08,-29.86,6,'生活'),
 site('mix','不眠仓库','QUAY 96.2 · Clarke Quay',-707.50558,-531.77732,-64.0494,9,'生活'),
 site('clarke','克拉码头','Clarke Quay',-712,-338,-24,6,'街区'),
 site('read','李德桥','Read Bridge',-766,-353,39,7,'街区'),
 drive('orchard','乌节路','Orchard Road',-2216.543,-2091.85,119),
 site('gelam','甘榜格南 · 布索拉街','Bussorah Street · Kampong Gelam',863.4,-1705.5,-38,6,'街区'),
 site('haji','甘榜格南 · 哈芝巷','Kampong Glam · Haji Lane',740,-1695,-15,8,'街区'),
 site('sultan','苏丹回教堂','Sultan Mosque · Bussorah',846,-1726,-45,12,'街区'),
 drive('little-india','小印度','Little India',-114.688,-2129.34,22),
 site('kerbau','陈东龄故居','Former House of Tan Teng Niah',-113.33,-2307.68,-31,13,'街区'),
 site('stadium','国家体育场','National Stadium',2501,-2083,-124,16,'街区'),
 site('kallang','加冷上空','Kallang Basin',2270,-1825,39,-15,'空中','heli',169),
 drive('jalan','如切路','Joo Chiat Road',5666,-2511,144),
 site('koon','坤成路 · 彩色店屋','Koon Seng Road',5613,-2678,-51,10,'街区'),
 drive('jurong','裕廊湖花园','Jurong Lake Gardens',-14315,-5715,-121,'自然'),
 site('botanic','新加坡植物园','Singapore Botanic Gardens',-4068,-3305,-18,4,'自然'),
 site('palawan','巴拉湾沙滩','Palawan Beach',-3339,4133.4,212,3,'自然'),
 site('beach','丹戎海滩','Tanjong Beach',-2580.724,4817.837,179,5,'自然'),
 drive('changi','樟宜海滩公园','Changi Beach Park',15608,-11560,116,'自然'),
 drive('woodlands','兀兰海滨','Woodlands Waterfront',-7945,-18312,90,'自然'),
 drive('garden','三巴旺公园','Sembawang Park',-1619,-19376,-174,'自然'),
 drive('mandai','万态雨林','Mandai',-6942,-13986,-102,'自然'),
 site('gaia','南大 · 盖娅','NTU · Gaia',-18800,-6311,174,11,'校园'),
 site('adm','南大 · 艺术设计与媒体学院','NTU · School of Art, Design & Media',-18702,-6945,-26,11,'校园'),
 drive('kent','肯特岗','NUS · Kent Ridge',-8451,-1091,146,'校园'),
 site('flight','俯瞰滨海湾','Marina Bay',259,122,80,2,'空中','heli',92),
 site('sentosa-air','圣淘沙上空','Sentosa Island',-2992,4113,-4,-15,'空中','heli',152),
 site('aircampus','大学城上空','Kent Ridge',-8910,-1969,91,-16,'空中','heli',151),
 site('strait','新加坡海峡','Singapore Strait',-563,5278,-5,-10,'空中','heli',296),
 site('reservoir','中央集水区','Central Catchment',-4245,-7691,-46,-16,'空中','heli',285),
 site('bay','滨海湾巡航','Marina Reservoir',467,220,46,0,'水上','boat'),
 site('coast','圣淘沙南岸','Sentosa Cove',-2374,5460,-61,0,'水上','boat'),
 site('home','南窗工作室','Toa Payoh · 105 Lorong 1',-310.58,-6005.86,0,3,'生活'),
 site('chess','楼下见 · 象棋','Toa Payoh · Chess',-340.39,-6002.32,0,-8,'生活'),
 site('dragon','龙形滑梯','Dragon Playground · Lorong 6',269.61,-5083.26,-90,6,'生活'),
 site('jade','翡翠亭 · 传统播棋','Joo Chiat Community Club',5803.28,-2343,0,-11,'生活'),
 site('tides','潮汐亭 · 传统播棋','Wisma Geylang Serai',4967,-3328,0,-11,'生活'),
 guildDoor,...hoopDoors,
 site('shuttle','义顺环路球场','Yishun Ring Road',-2495.914,-16454.386,119.57,3,'生活'),
 site('delta','立达路下段球场','Lower Delta Road',-2878.341,118.79,96.05,3,'生活'),
 site('marine','马林通道球场','Marine Drive',6295.399,-1843.142,43.23,3,'生活'),
 site('pool','珊瑚短池','Katong Swimming Complex',3849.703,-1711.161,0,14,'生活'),
 site('hawker','狮城夜市','51 Old Airport Road',3745.062,-2426.41,-24.8,7,'生活'),
 watch,mileGate,
 {id:'liner',title:'潮汐号',en:'Tideline · Marina Bay Cruise Centre',...jetty,group:'生活',mode:'foot'},
 {id:'tide',title:'潮汐行动',en:'Undertow · Marina South',...jetty,group:'生活',mode:'foot'},
 {id:'mbcc',title:'滨海湾邮轮中心',en:'Marina Bay Cruise Centre',...byGate(-61,17),group:'地标',mode:'foot',yaw:Math.PI*.24,tilt:.09},
 drive('dash','402 米试驾','Marina Boulevard',62.24,458.88,122.59,'生活'),
 {id:'spiral',title:'南湾环楼',en:'South Motor Club · Marina Coastal Drive',group:'生活',...atQuay(entrance),mode:'car'},
 site('hill-police','旧禧街警察局 · 2070','Old Hill Street Police Station',stationDoor.x,stationDoor.z,stationDoor.yaw*180/Math.PI,8,'街区'),
 site('central-fire','禧街 · 中央消防局','Hill Street · Central Fire Station',-272.321,-673.823,-99,18.721,'街区'),
 site('peony','南屏花砖工坊','Koon Seng Road',5622.7,-2693.6,-36,11,'生活'),
 site('rivoli','丽华戏院','Rivoli · East Coast Road',5578.74,-2021.93,-32.27,18,'生活'),
 site('pearl','珍珠戏台','Angsana Green · East Coast Park',9478.7,-2401.117,0,17,'生活'),
 ...highStops,infinity,wingsuit,
 islandStart,...terraces,surfDesk,
 ...postcards.map(t=>t.spot),
 ...monsoon.map(v=>site(v.id,'季风 · '+v.name,v.en,v.x,v.z,v.heading,11,'生活')),
 ...orchardStops,
 ...trainStops,
 {...trainStops[9],id:'relay',title:'午夜换轨',en:'Midnight Relay · East Coast Park',group:'生活'},
 ...liftDoors.map((v,id)=>site(v.id,v.title+' · 缆车',v.en+' · Cable Car',v.x,v.z,doorHeading(id)*180/Math.PI,15,'缆车')),
 ...refuges.map(({visitor:v,id,name,en})=>site('wild='+(id+1),name,en,v.x,v.z,v.yaw*180/Math.PI,-6,'动物','foot',v.y)),
 site('street','罗敏申路 · 步行街景','Robinson Road · McCallum Street',-359.544,808.03,8.3,10.62,'街区'),
 {id:'tekong',title:'德光岛公路',en:'Tekong Highway · Pulau Tekong',...lineStop,group:'海岛',mode:'car',onLane:true,yaw:cape.yaw},
 {id:'tekong-base',title:'德光岛 · 岬湾空军基地',en:'Cape Air Base · Pulau Tekong',...baseGate,y:cape.y+.06,yaw:cape.yaw-Math.PI*.5,group:'海岛',mode:'foot'},
 {id:'petrel',title:'海燕 P-48 · 固定翼',en:'Tekong · Petrel P-48',...threshold,y:cape.y+.04,yaw:cape.yaw,group:'空中',mode:'plane'},
 site('petrel-bay','海燕 P-48 · 海峡巡航','Petrel · Strait Patrol',2701,3567,-36,-1,'空中','plane',357),
 site('keppel-walk','吉宝南岸 · 风帆集市','Keppel · Sail Market',-1856,1880,0,9,'街区'),
 site('brani-court','布拉尼岛 · 雨庭','Pulau Brani · Rain Court',-1568,2934,0,13,'海岛'),
 site('ubin','乌敏岛南岸','Pulau Ubin',12401,-12360,77,0,'水上','boat')
]
const mrt={...trainStops[0],id:'train',title:'高架列车',en:'EQUATOR EXPRESS'}
export const byId=(id:string)=>id==='mrt'||id==='train'?mrt:id==='court'||id==='hoops'?hoopDoors[0]:id==='bus36'?orchardStops[0]:places.find(p=>p.id===(id==='wild'?'wild=1':id))??gelamSites.find(t=>t.id===id)??mileLink(id)??travelLink(id)??printLink(id)??skyLink(id)??sightLink(id)??surfLink(id)??emberLink(id)
// Keep the desktop over-the-shoulder composition wide enough to read
// the lettering. On a narrow screen put the subject above the character.
const narrowViews:Record<string,[number,number]>={
 nus:[124,-22],ntu:[-17,16.5],gaia:[154,4],adm:[-5,-13],
 jewel:[11,29],uss:[132,6],sands:[105.8,4],street:[16,10],
 merlion:[163.5,13],sentosa:[-129,4.5]
}
export function entryFrame(t:Waypoint,aspect:number):Waypoint{
 if(aspect>=1.52||!Object.hasOwn(narrowViews,t.id))return t
 const [az,el]=narrowViews[t.id],blend=Math.min(1,(1.52-aspect)/.94)
 const yaw=t.yaw||0,tilt=t.tilt||0
 return {...t,yaw:yaw+(az*Math.PI/180-yaw)*blend,tilt:tilt+(el*Math.PI/180-tilt)*blend}
}
export function landing(t:Waypoint):Visit{
 return {point:t,yaw:t.yaw,mode:t.mode,y:t.y,model:t.model,onLane:t.onLane}
}
export const modeLabel:Record<Mode,string>={car:'驾驶',boat:'快艇',heli:'直升机',plane:'固定翼',foot:'步行'}
export const modeIcon=(mode:Mode)=>mode==='foot'?'walk':mode
export function coordinates(p:P){
 const c=gps(p)
 return c.latitude.toFixed(5)+'° N   '+c.longitude.toFixed(5)+'° E'
}
export const metres=(d:number)=>d>=1e3?(d/1e3).toFixed(d<9960?2:1)+' km':Math.round(d)+' m'
export const compass=(yaw:number)=>['北','东北','东','东南','南','西南','西','西北'][Math.round(yaw*4/Math.PI)&7]
