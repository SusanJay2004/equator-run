import type {UV} from './geometry'

// The west half of the 3072 square texture remains reserved for Bussorah.
// The next three tenths of uAds hold three film paintings. The bottom three hold the stage drop.
// v=0 is the boundary with the existing billboard sheet.
export const filmUV=(i:number):UV=>[i/3+.003,-.744,(i+1)/3-.003,-.006]
export const addressUV=(n:number):UV=>{
 const i=(n-1)&63
 return rect(1536+52*(i%16),2880+48*Math.floor(i/16),52,48,1)
}
export const labelUV=(i:number):UV=>rect(2368+352*(i%2),1216+116*Math.floor(i/2),352,116,2)
export const plaqueUV=(i:number):UV=>rect(2752,86*i,320,86,1.7)
function rect(x:number,y:number,w:number,h:number,b:number):UV{
 return [(x+b)/1536,1-(y+h-b)/3072,(x+w-b)/1536,1-(y+b)/3072]
}
export const merchants=[
 ['万福粿坊','BAN HOCK  •  KUEH',0,'195648','ffecac'],
 ['南屏雅苑','NAN PING  •  HERITAGE',1,'9d2527','ffda78'],
 ['小海车行','HAI  •  CYCLES',2,'2a658c','fff1ca'],
 ['彩瓷社','PEONY  •  PORCELAIN',3,'fdd8c3','7d231d'],
 ['正安堂','CHENG ANN  •  HERBS',4,'6e221a','ffcc57'],
 ['东日咖啡','EASTERN SUN  •  KOPI',5,'fae296','142f2f'],
 ['南洋声社','SOUTH SEAS  •  RECORDS',6,'692644','ffe8e2'],
 ['林美珠绣坊','BUNGA  •  BEADWORK',7,'fdbdb6','252d2c'],
 ['七彩娘惹糕','TIGA  •  NYONYA DELI',0,'c2331f','fff6c6'],
 ['望潮阁','CHAO  •  ANTIQUES',1,'263432','e6b779'],
 ['成记修车','SENG KEE  •  REPAIRS',2,'cc4018','fff5c0'],
 ['合兴陶器','HOE HENG  •  TRADING',3,'245672','ffedc5'],
 ['金狮药行','GOLDEN LION',4,'e8d7a4','6a1c14'],
 ['海风冰室','BREEZE  •  ICE HOUSE',5,'185764','e9fbca'],
 ['微音书屋','QUIET ROOM  •  BOOKS',6,'22202a','e7f8b8'],
 ['金线娘惹衣','KEBAYA  •  GOLD THREAD',7,'7b1634','fcd487'],
 ['桂香饼家','KUEH  •  GUAN XIANG',0,'085957','fee8b7'],
 ['悦来茶居','YUET LAI  •  TEA ROOM',1,'a8262b','f8e5ac'],
 ['南波摩托','NANBOH  •  MOTORS',2,'ffb441','1d3248'],
 ['星汉五金','SIN HAN  •  SUPPLY',3,'124548','efedbf'],
 ['永丰行','ENG FONG  •  CO.',4,'83261d','ffcf61'],
 ['阿婆叻沙','KATONG  •  LAKSA',5,'fcdb71','8c2319'],
 ['半岛电器','PENINSULA  •  RADIO',6,'9e1322','fbefdd'],
 ['东岸百货','EAST SHORE  •  EMPORIUM',7,'125c59','f5ca7e'],
 ['如切','J O O   C H I A T',1,'265c50','ffefc2'],
 ['加东','K A T O N G',1,'002f46','ffdd80'],
 ['坤成路','KOON  SENG  ROAD',1,'196448','fffff3'],
 ['东岸边车行','EAST  •  SIDECARS',2,'981c23','fff0c7'],
 ['丽华戏院','R I V O L I  •  CINEMA',6,'212033','ffbe5f'],
 ['珍珠戏台','PEARL  •  THEATRE',6,'bc2d24','fedb7c'],
 ['狮城夜市','PASAR  MALAM',0,'fbcb5d','8a2934'],
 ['海滨公园','COASTAL  PARK',1,'0d5556','f7ecd4']
] as const
