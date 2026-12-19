// Each sign has its own fictitious business, English subline and shop interior.
// Tile 0 kopitiam, 1 duck rice, 2 minimart, 3 vinyl, 4 textiles, 5 gold, 6 noodles, 7 lobby.
export const businesses:[string,string,number][]=[
 ['宝莲茶室','POH LIAN COFFEE • EST 1968',0],['新桥烧腊','NEW BRIDGE ROASTS',1],['福满杂货','HOK MAN PROVISIONS',2],['唱针唱片','STYLUS RECORDS',3],
 ['永辉绸庄','ENG HUI SILK CO',4],['隆发金饰','LONG HUAT GOLDSMITH',5],['文东粿条','BUN TONG KWAY TEOW',6],['雨城旅社','RAIN CITY HOTEL',7],
 ['双喜饼家','DOUBLE JOY BAKERY',0],['潮州卤鸭','TEOCHEW BRAISED DUCK',1],['海峡药行','STRAITS HERBS',2],['赤道电台','EQUATOR • 98.6',3],
 ['南洋洋服','NANYANG TAILORS',4],['振兴钟表','CHIN HIN WATCHES',5],['老街叻沙','OLD TOWN LAKSA',6],['安顺会馆','ANSON ASSOCIATION',7],
 ['椰香冰室','KAYA & KOPI',0],['五香烧鹅','FIVE SPICE KITCHEN',1],['夜猫便利','OPEN 24 HOURS',2],['南风音像','SOUTHWIND AUDIO',3],
 ['兰花丝绸','ORCHID TEXTILES',4],['金玉良缘','JADE GALLERY',5],['陈记虾面','TAN PRAWN MEE',6],['明珠戏院','PEARL CINEMA',7],
 ['角头茶档','CORNER KOPITIAM',0],['阿林鸡饭','AH LIM CHICKEN RICE',1],['百果园','TROPICAL FRUIT',2],['拾光黑胶','MIDNIGHT VINYL',3],
 ['娘惹衣坊','KEBAYA ATELIER',4],['万盛金铺','BAN SENG GOLD',5],['顺兴鱼丸','SOON HENG MEE POK',6],['星湾客栈','STAR BAY INN',7],
 ['Saffron','TEA • COFFEE • CHAI',0],['Tiffin 88','SOUTH INDIAN KITCHEN',6],['JASMINE','SPICES & PROVISIONS',2],['Sitar Sounds','MUSIC & VINYL',3],
 ['SILK ROAD','SAREES & TEXTILES',4],['SUNRAY GOLD','FINE JEWELLERY',5],['Roti House','PRATA • DOSAI • VADAI',6],['KIRAN','HOTEL • SINCE 1984',7],
 ['Kopi Rasa','KOPI • TEH • KAYA',0],['Banana Leaf','CURRY & RICE',6],['Masala Mart','SPICES & GRAINS',2],['Seven Beats','RECORDS • AUDIO',3],
 ['MAYA','SILK COLLECTION',4],['DEEPAM','GOLD • SILVER',5],['DOSA CLUB','FRESH DOSA • CHAI',6],['SERANGOON','BOUTIQUE HOTEL',7],
 ['VÉLA','FINE FRAGRANCES',12],['ISLE','DEPARTMENT STORE',8],['KINETIC','ACTIVEWEAR',9],['MARÉE','WATCHES & JEWELLERY',5],
 ['NIGHTSHIFT','RECORDS & COFFEE',3],['LUNAR','CONNECTED DEVICES',11],['SUNDAY','BICYCLE CLUB',13],['EIGHT','BOUTIQUE HOTEL',10],
 ['牛车水美食街','CHINATOWN FOOD STREET',1],['风筝熟食中心','KITE HAWKER CENTRE',6],['南岸咖啡','SOUTH BAY KOPI',0],['海风夜市','SEA BREEZE MARKET',6],
 ['TANJONG','PORT AUTHORITY',7],['CHANGI','ARRIVALS • TERMINAL 1',7],['HORIZON','PRECISION MOTORS',7],['花园市集','GARDENS MARKET',2]
]
export function brand(id:number){
 return businesses[id-64]
}
