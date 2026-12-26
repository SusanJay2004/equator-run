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
export const homeNames=['ANGSANA','CLOVE','MERANTI','IVORY','RAINTREE','SEASIDE','TANJONG','BANYAN','VANDA','SUNBIRD','LOTUS','BOTANIC']

export type Place='cafe'|'restaurant'|'fashion'|'apothecary'|'bookshop'|'tech'|'gallery'|'apartment'|'lobby'|'hotel'
export type Aperture={x:number;inset:number;width:number;bottom:number;top:number}
export type Opening=Aperture&{cell:number;rear?:Aperture}
export const roomLabel:Record<Place,string>={
 cafe:'咖啡店',restaurant:'餐厅',fashion:'服饰店',apothecary:'香氛店',bookshop:'书店',tech:'电子商店',
 gallery:'生活选物店',apartment:'公寓',lobby:'大堂',hotel:'酒店'
}
// Display cells are in interiors, galleria and arcades, bottom-up. The
// allocation slot in shopPlan keeps neighbouring fascia palettes apart.
// A title also works without a slot, e.g. a stall in a heritage terrace.
export type Tenant={place:Place;cell:number}
const roster=new Map<string,Tenant>()
function stock(place:Place,cell:number,...titles:string[]){
 for(const title of titles)roster.set(title,{place,cell})
}
stock('cafe',6,'KOPI LAB','鱼尾咖啡','KOPI','GROUND','KAYA TOAST')
stock('cafe',20,'香叶茶室','同兴茶庄')
stock('cafe',21,'SIXTY NINE','冰豆花')
stock('cafe',23,'南洋饼家')
stock('restaurant',0,'福建面','LAKSA HOUSE')
stock('restaurant',6,'THE STRAITS','PERANAKAN','NONYA','七里香')
stock('restaurant',7,'金海阁','海南鸡饭')
stock('restaurant',16,'MIRAGE','NOIR')
stock('restaurant',19,'RASA','MEENA','MALA','ROTI PRATA','SPICE & CO.')
stock('bookshop',22,'远洋书局','2049 ARCHIVE','FIELDWORK')
stock('gallery',3,'瑞丰行','N° 26','DEEPAM')
stock('gallery',4,'南洋百货','暮光百货','PALM & CO.','CERAMICS')
stock('gallery',17,'TIDELINE','COVE','ARCHIPEL')
stock('gallery',18,'照相馆')
stock('fashion',2,'VELUM','KALLA','KAIN','VEERAS')
stock('fashion',14,'SOLA','ARK 01','BAY ATELIER','MERIDIAN')
stock('fashion',15,'EASTWIND','ULTRA','PULSE','JALAN')
stock('fashion',17,'SOUTH PIER','DRIFT')
stock('tech',5,'RELAY','KOLEKTIF')
stock('tech',13,'VOLT / SG','KINETIC','HELIOS','FOLD')
stock('tech',18,'KAIROS')
stock('apothecary',3,'OUD','SOLSTICE','永安堂')
stock('apothecary',10,'NAMI','HALO','AIRA','SURI','MELU','LOTUS')
stock('hotel',12,'THE ORCHID','EDGE HOTEL')
stock('lobby',12,'ROBINSON 77','71 ROBINSON','TAHIR BUILDING','SIF BUILDING','ROBINSON POINT')
const lobby:Tenant={place:'lobby',cell:12}
export const tenant=(title:string)=>roster.get(title)??lobby
export const displayCell=(brand:number,title=merchants[brand])=>tenant(title).cell
