import {abs,clamp,dist2,floor,max,min,offset,P,RNG,round} from './math'

export type Stall=P & {
 yaw:number;name:string;sign:number;dish:string;english:string;district:string;price:number
 steps:[string,string,string,string];orders:string[];greeting:string;accent:number;tile:number
}
// Coordinates mark the clear standing area at the front, not the kiosk.
export const stalls:Stall[]=[
 {x:-499,z:-10,yaw:-Math.PI/2,name:'牛车水美食街',sign:120,dish:'鲜虾叻沙',english:'PRAWN LAKSA',district:'牛车水',price:7,
  steps:['烫粉','浇汤','铺虾','撒叶'],orders:['少汤','加虾','双份粉','特辣'],greeting:'晚市开档！汤趁热上，粉烫久了可就软了',accent:0xe64a2a,tile:6},
 {x:306.75,z:-616,yaw:0,name:'Roti House',sign:102,dish:'印度煎饼',english:'ROTI PRATA',district:'小印度',price:4,
  steps:['抛饼','刷油','翻面','咖喱'],orders:['原味','双层','脆边','浓咖喱'],greeting:'面团接稳，手腕一翻！隔壁金铺还等着二十份呢',accent:0xc3449a,tile:6},
 {x:-612.5,z:-801,yaw:0,name:'宝莲茶室',sign:64,dish:'咖椰吐司与咖啡',english:'KAYA TOAST & KOPI',district:'大巴窑',price:5,
  steps:['烤面包','抹咖椰','拉咖啡','加炼奶'],orders:['少甜','双份咖椰','厚片','浓咖啡'],greeting:'楼上还没亮灯，楼下咖啡已经冲好了',accent:0x35a68c,tile:0},
 {x:-612.5,z:485,yaw:0,name:'阿林鸡饭',sign:89,dish:'海南鸡饭',english:'CHICKEN RICE',district:'莱佛士坊',price:6,
  steps:['盛饭','斩鸡','切瓜','辣酱'],orders:['小份','加鸡','加饭','多辣'],greeting:'开夜班车那几位都认得，辣椒酱记得多给一碟',accent:0x427aab,tile:1},
 {x:961,z:-129,yaw:Math.PI,name:'花园市集',sign:127,dish:'椰糖煎蕊',english:'PANDAN CENDOL',district:'滨海花园',price:4,
  steps:['刨冰','淋椰浆','加煎蕊','椰糖'],orders:['少糖','双份煎蕊','多冰','浓椰浆'],greeting:'赶在末班观光车开走前出杯，刨冰可不等人',accent:0x239d98,tile:2},
 {x:923,z:295,yaw:0,name:'海风夜市',sign:123,dish:'炭烤沙爹',english:'CHARCOAL SATAY',district:'东海岸',price:9,
  steps:['串肉','烤炙','刷蜜','蘸酱'],orders:['原味','蜜汁','双份','多酱'],greeting:'扇子给你，今天这阵海风刚好够把炭火吹旺',accent:0xe98631,tile:6}
]
export const counter=(a:Stall)=>offset(a,a.yaw,-5.1)
export const stallNear=(p:P,r=8.4)=>stalls.findIndex(q=>dist2(q,p)<r*r)
export const foodRecords=(items?:unknown)=>stalls.map((_,id)=>{
 const value=Array.isArray(items)?items[id]:0
 return Number.isInteger(value)?clamp(value,0,200):0
})
export const orderTarget=6,shiftLength=38
export type CookEvent='step'|'wrong'|'served'|'over'|'idle'

export class Shift{
 private rng:RNG
 time=shiftLength
 served=0;streak=0;longest=0;errors=0
 points=0;step=0;recipe:number[]=[];variant=-1
 phase:'intro'|'cooking'|'result'='intro'
 flash=0;miss=false;pay=0;bonus=0
 constructor(public id:number,seed:number){
  this.rng=new RNG((floor(seed)*173+id*517+19193)|1)
 }
 get stall(){return stalls[this.id]}
 start(){
  if(this.phase!=='intro')return
  this.phase='cooking'
  this.next()
 }
 private next(){
  this.step=0
  this.variant=(this.variant+1+this.rng.int(3))%4
  this.recipe=[0,1,2,3]
  if(this.variant===1)this.recipe.splice(2,0,this.id===1?0:2)
  if(this.variant===2)this.recipe.unshift(0)
  if(this.variant===3)this.recipe.push(3)
  if(this.served>=3){
   const i=this.rng.int(3)
   this.recipe.splice(i+1,0,this.recipe[i])
  }
  if(this.served>=7){
   const i=this.rng.int(3)+1
   this.recipe.splice(i,0,this.recipe[i-1])
   this.recipe.push(this.rng.int(4))
  }
 }
 update(dt:number):CookEvent{
  if(this.phase!=='cooking')return 'idle'
  this.time=max(0,this.time-dt)
  this.flash=max(0,this.flash-dt)
  if(!this.time){this.phase='result';this.pay=round(this.points*.75);return 'over'}
  return 'idle'
 }
 press(i:number):CookEvent{
  if(this.phase!=='cooking'||i<0||i>3)return 'idle'
  if(i!==this.recipe[this.step]){
   this.streak=0;this.errors++;this.flash=.44;this.miss=true
   this.time=max(.001,this.time-1.5)
   return 'wrong'
  }
  this.step++;this.miss=false
  if(this.step<this.recipe.length)return 'step'
  this.served++;this.streak++;this.longest=max(this.longest,this.streak)
  this.points+=54+min(10,this.streak)*8
  this.flash=.43
  this.next()
  return 'served'
 }
}
