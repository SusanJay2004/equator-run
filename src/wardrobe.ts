export type Look={name:string;en:string;price:number;top:number;hair:number;swatch:number[];notes:string}
// Swatches from left to right are outer layer, inner layer, trim, belt,
// bottom, shoes, hair, complexion, lips and the extra fabric colour.
const tones=[0xd99769,0x935943,0xac684a,0xf3bd92,0xbc7555,0xd6966e,0x884d36,0xedb894,0xb57252,0x72412f,0xd79472,0xe9a076]
const locks=[0x211920,0x161724,0x302332,0x413132,0x211926,0x573525,0x19161c,0x23242a,0x2d2020,0x23212e,0x402636,0x613829]
const bottoms=[0x243147,0x303444,0x3d4859,0x655851,0x343432,0x354345,0x29375a,0x334760,0x5e5860,0x82483b,0x1e2829,0x2e373c]
export const tops=[0xd85634,0x318990,0xeab444,0x955e9e,0xcb4359,0xf2e0b9,0x799dc9,0x478a5e,0xd48667,0x395078,0xf29930,0x50aba4]
const layers=[0xfee8bf,0xf1debc,0xfef6e8,0xf5cba9,0xacc4c4,0x59687b,0x19364a,0x232b43,0x253937,0x32293a,0xc0d9de,0xf8eada]
const accents=[0xffb832,0x43daba,0xff7558,0xe3c576,0xe8ece4,0x3d4e61,0xf57657,0xb5cc87,0xfcdb52,0xe9bfc0,0x592a44,0x63dad4]
const soles=[0xf2e4c6,0xe3e8e9,0x5e3925,0xa78d75,0x282b41,0x323135,0xde663b,0xeab978]
function look(name:string,en:string,price:number,top:number,hair:number,colors:number[],notes:string):Look{
 return {name,en,price,top,hair,swatch:[...colors.slice(0,6),0x251d27,0xe2a175,0xa6413f,colors[6]],notes}
}
export const collection=[
 look('赤道日落','Equator Sunset',0,0,1,[0x10777f,0xffedcc,0xff762b,0x152535,0x283144,0xf0e5cf,0x466275],'林岚的第一件飞行夹克。袖口还留着电台旧队服的条纹。'),
 look('夜班信使','Night Courier',0,0,3,[0x28233d,0x584985,0x67ffdd,0x1e2033,0x252035,0xddd4e0,0x563a66],'夜跑专用的反光织带，搭配高马尾和轻便鞋。'),
 look('加东假日','Katong Holiday',460,2,6,[0xe8654a,0xf0e5c9,0x86d3b2,0x8b442b,0xcba677,0xf6efe0,0xffd57b],'棉麻印花衫、卡其长裤和编织遮阳帽，适合海边散步。'),
 look('霓虹球场','Voltage',680,4,5,[0x5548a8,0x231d46,0xe5f75a,0x181c38,0x342e68,0xc1e143,0x8a6fea],'亮色球衣与运动腕带。球场里的灯一亮，就该你上场了。'),
 look('雨季','Monsoon',920,3,4,[0xffa420,0x18324d,0x98f5ed,0x17344a,0x182f3e,0xeee3cb,0xff7748],'姜黄色防风衣，雨幕里的青色滚边像一束穿过巷子的灯。'),
 look('珊顿道','Shenton After Six',1250,7,7,[0x232535,0xfff4dd,0xd2795a,0x10131e,0x202331,0x28242c,0x514355],'双排扣西装，铜色金属配件。六点以后不用再系领带。'),
 look('南洋玉兰','White Magnolia',1680,6,2,[0x09434a,0x1c6967,0xffcc72,0x263440,0xf3e1ba,0x193d40,0xe65650],'玉兰纹短褂、立领和手工盘扣，灵感来自牛车水老店的窗花。'),
 look('最后一班','Last Express',2130,0,8,[0xa32139,0x361b31,0xffc775,0x241c32,0x241e27,0xf5e8db,0x68405b],'枣红刺绣、金色旭日和复古耳机。为夜间快车的乘客准备。')
]
export const contestants=[
 [0xa32136,0xef5536,0xffcf52,0x381418,0x302127,0xe4d9c9,0x19141b,0xb47757,0x844333,0x883031],
 [0x4d367d,0xf5d3ae,0xc856fb,0x423262,0x302747,0xeec5ae,0x211d27,0xf1b87b,0x974130,0x745985],
 [0x242d39,0x364453,0xf8c262,0x683b15,0x181d24,0x393737,0xbdb1a2,0xcf8256,0x844333,0x67371e]
]
const pool=new Map<number,number[]>()
export function palette(seed:number,skin:number){
 const i=(seed>>>0)%4093,k=i+skin*4093
 let row=pool.get(k)
 if(row)return row
 const face=(i*17+Math.floor(i/31))%12
 row=[tops[skin%12],layers[(3*i+skin)%12],accents[(i+95)%12],0x222333,bottoms[(i+3)%12],soles[(i+2)%8],
    locks[(Math.floor(i/7)+3)%12],tones[face],face===6||face===9?0x682e2d:0x9d493d,accents[(Math.floor(i/13)+1)%12]]
 if(i%23===5)row[6]=0x999696
 pool.set(k,row)
 return row
}
// Deterministic templates allow the detailed model to swap in without
// changing the silhouette, palette, hairstyle or carried items.
export const cuts=[
 [1,0,0],[3,1,1],[2,2,0],[4,3,1],[7,0,0],[7,7,1],[4,5,0],[5,9,1],
 [3,4,0],[1,6,1],[1,8,0],[6,2,1],[0,8,0],[2,7,1],[7,10,0],[4,4,1]
] as const
export function cut(seed:number){return (((seed>>>0)*23^((seed>>>0)>>>7)^179)>>>0)%cuts.length}
export const selection=(n:number)=>collection[n]||collection[0]
export const owned=(v:unknown)=>collection.flatMap((c,i)=>c.price===0||Array.isArray(v)&&v.includes(i)?[i]:[])
