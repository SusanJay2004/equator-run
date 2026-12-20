import {P,Pose,offset} from './math'

export type CabStop=Pose & {name:string;ped:Pose}
function stop(name:string,x:number,z:number,dir:number):CabStop{
 const yaw=dir*Math.PI/2
 return {name,...offset({x,z},yaw,0,-8.29),y:0,yaw,ped:{...offset({x,z},yaw,-.53,-12.726),y:.147,yaw:yaw+1.962}}
}
export type Fare={
 name:string;profession:string;title:string;tag:string;pick:CabStop;extra:CabStop;finish:CabStop
 opening:string;direct:string;detour:string
 taxi:[string,string];road:[string,string];atStop:string;afterStop:string
 endings:[string,string];tokens:[string,string];gift:string
 swatch:number[]
}
export const fares:Fare[]=[
 {
  name:'阿莲姐',profession:'咖啡摊主',title:'明天早点来',tag:'KOPI FOR TWO',
  pick:stop('牛车水 · 莲香茶室',-520,18,0),extra:stop('史各士路 · 打烊的面包房',-350,-393,0),finish:stop('大巴窑 · 组屋楼下',-520,-728,0),
  opening:'明天交铺。想给我先生做最后一份咖椰吐司，面包却卖完了。算了，走吧。',
  direct:'回家，趁咖啡还热',detour:'绕去敲面包房的门',
  taxi:['他总说自己不饿，结果一人吃掉我一半。','老张还欠我一局棋。看我能不能拿它换条面包。'],
  road:['开店三十年，今天头一次和他一起吃早餐。现在才七点，晚上七点。','年轻时我们两家共用一个招牌。刮大风，掉下来一半，就剩「包咖啡」。'],
  atStop:'老张！是我，阿莲。……你怎么连吐司都烤好了？',
  afterStop:'跟我们一起收摊的老街坊，全在那儿等着。有人往袋里塞了张纸。',
  endings:['他在楼下等我，手里有两片吐司。你看，还是他记性好。','纸上是三十一个地址。好啊，退休第一天就开始送早餐。司机，明天早点来！'],
  tokens:['两杯咖啡','三十一个地址'],gift:'茶渍斑斑的棋谱',
  swatch:[0xaf3029,0xfbe2ae,0xf6c55b,0x423128,0x202e3e,0x543431,0x292020,0xd79061,0xad4031,0xf5dfa7]
 },
 {
  name:'克里希',profession:'花艺师',title:'两串茉莉',tag:'TWO GARLANDS',
  pick:stop('小印度 · 花环街',311,-465,-1),extra:stop('实龙岗路 · 妈妈的花档',0,-559,0),finish:stop('乌节路 · 宴会厅',-611,-465,-1),
  opening:'婚礼就要开场了。妹妹的花环在这儿。给妈妈留的那串，忘在旧摊子上了。',
  direct:'先送新娘的花',detour:'接上妈妈的茉莉',
  taxi:['我带了针线。师傅你开稳点，我把这一串拆成两串。','小时候妹妹不想串花，就把花藏在我口袋里。学校以为我用了香水。'],
  road:['每一朵要留出呼吸的位置。今天挤一挤，妈妈不会见怪的。','这是妈妈教我的第一种手艺。先把线留长，再放第一朵。'],
  atStop:'还在！隔壁阿叔帮我把茉莉装进了搪瓷碗，花都是凉的。',
  afterStop:'等会儿不管她怎么哭，我都得先说，妈妈，可别弄花我的手艺。',
  endings:['你瞧，刚刚好。一串戴在妹妹手腕上，一串留在妈妈手心。','我妹妹把两串茉莉都挂在了妈妈肩上。她说，今天让妈妈先入场。'],
  tokens:['手腕上的花','妈妈先入场'],gift:'剩下的金色棉线',
  swatch:[0xf2a328,0xf7e2a5,0xfce16b,0x401e29,0x414053,0x252934,0x18121e,0x87422d,0x632727,0xff7b32]
 },
 {
  name:'依曼',profession:'声音采集师',title:'借我四秒钟',tag:'ROOM TONE',
  pick:stop('滨海栈道 · 北口',-175,155,0),extra:stop('桥南路 · 骑楼',-350,-36,0),finish:stop('海湾舫道 · 录音室',316,-110,1),
  opening:'我在给城市录一张唱片。还差四秒钟安静。开回录音室吧，除非你知道哪儿能录到。',
  direct:'车里试试，直接走',detour:'听听桥南路的雨棚',
  taxi:['空调、引擎、转向灯……原来一台德士就有一整个节奏组。','录音要等。最好的声音，经常出现在你以为已经收工以后。'],
  road:['你听，引擎降调那一下，正好接得上我昨天录的货船。','我爸从前在这里修收音机。雨一大，就得把录音音量调高两格。'],
  atStop:'嘘。……嗒，嗒嗒。是雨棚的边角在敲水管。刚好四拍。',
  afterStop:'有个小男孩跟着敲了第二遍。我把他的那一轨留下了。',
  endings:['唱片第一首叫《四秒钟的路》。能借你车牌的后两位数当曲号吗？','这四秒一点也不安静。可每次放出来，我都能看见我爸的店。'],
  tokens:['德士的节拍','屋檐下的合奏'],gift:'一截空白录音带',
  swatch:[0x117c75,0x151725,0xff7136,0x151929,0x272b42,0xf5d9b3,0x16131a,0xae5c38,0xa8342b,0x308d86]
 },
 {
  name:'许叔',profession:'老放映员',title:'散场别开灯',tag:'ONE LAST REEL',
  pick:stop('丹戎港 · 北闸',-705,577,0),extra:stop('新桥路 · 旧戏院',-520,189,0),finish:stop('浮尔顿 · 河岸站',-175,62,0),
  opening:'最后一卷胶片要交给档案馆。袋里还躺着一张过期的戏票。你说，旧戏院的大门还在吗？',
  direct:'先保管好胶片',detour:'去看一眼旧戏院',
  taxi:['那张票是我太太买的。她说每次约会，我都躲在楼上的小窗后头。','放映室的窗子这么小，可我看得见她每次坐哪一排。'],
  road:['她总把一张票撕成两半。一半留给她，一半送楼上的我。','散场前她会回头往楼上看一下。看见了，我才舍得开灯。'],
  atStop:'门还在。上头新贴了张告示，今晚在楼下放露天电影，自己带凳子。',
  afterStop:'我给他们留了张名片。那台放映机，光听声音就知道得换皮带了。',
  endings:['馆员说，票根也收。小姑娘给我填的片名叫《楼上楼下》。','你看，两个未接来电。今晚他们需要个放映员。我得回家搬两张凳子。'],
  tokens:['楼上楼下','两张凳子'],gift:'半张旧戏票',
  swatch:[0x526746,0xd7b684,0xb38c52,0x5d3026,0x40393a,0x402e25,0xa6a5a0,0xce8354,0x793229,0x2e4137]
 },
 {
  name:'娜迪雅',profession:'夜班护士',title:'海边的生日',tag:'THIRD SHIFT',
  pick:stop('莱佛士坊 · 诊所',-265,465,1),extra:stop('南岸 · 小蛋糕店',74,670,1),finish:stop('东海岸 · 海风公园',735,465,1),
  opening:'弟弟的生日。我说好带蛋糕去海边的，交班耽误了。还有时间吗？',
  direct:'先去和他见面',detour:'替他找块蛋糕',
  taxi:['我妈教我们，有风的时候要替别人挡着蜡烛。','他小时候许愿要吃全世界最大的蛋糕。现在只肯吃一小块。'],
  road:['弟弟说让我找月亮。他在月亮正下方。真是个好认的地址啊。','他从来记不住自己的生日，却记得我每一次上夜班。'],
  atStop:'只剩斑斓蛋糕了。绿色的。好极了，他小时候说绿色能让人跑得快。',
  afterStop:'老板送了两根蜡烛。一根许今年的愿望，一根补去年的。',
  endings:['他把手机的手电筒当蜡烛。现在我得负责在他吹气的时候关掉。','我替他挡住风，他把第一口蛋糕给了我。那两点灯，连对岸都看得见吧？'],
  tokens:['不会熄的蜡烛','海边的星星'],gift:'绿色蛋糕盒',
  swatch:[0x9169b6,0x232236,0xeadffc,0x2a2741,0x383658,0xefefde,0x211923,0x8d4b31,0x752e31,0xb2aed2]
 },
 {
  name:'达乌德',profession:'驻唱歌手',title:'最后一个和弦',tag:'THE ENCORE',
  pick:stop('樟宜 · 到达层',825,-548,2),extra:stop('实龙岗路 · 乐器铺',400,-371,2),finish:stop('乌节路 · 地下舞台',-257,-290,-1),
  opening:'飞机误点，安可曲还没写完。琴里有根弦也断了。现在赶过去，他们应该还没走。',
  direct:'赶去唱一首清唱',detour:'陪你买根新琴弦',
  taxi:['没琴就没琴。第一排的人知道怎么接下一句。','我要的是一根弦，可老师傅一定会让我先把歌唱完。'],
  road:['以前我们在地铁口唱。最后一个赶车的人，总能给我们敲出最急的拍子。','老师傅的店里，墙上每一把琴都少一根弦。他说是留给下个客人的。'],
  atStop:'果然，他说这首歌少了半拍。等我把它唱对了，弦也装好了。',
  afterStop:'我终于想起来，那半拍是留给听众换气的。',
  endings:['他们还在。能听见吗？我只唱了一个字，后面全是他们唱的。','最后一个和弦响了。你听，整条街都在等那半拍。'],
  tokens:['满场合唱','留半拍'],gift:'断掉的旧琴弦',
  swatch:[0x304872,0xe26d32,0xf5b75d,0x182737,0x142338,0x341e21,0x191921,0xad6442,0x72332c,0xa24834]
 }
]
export function fareNear(p:P,r=16){
 return fares.findIndex(a=>Math.hypot(a.pick.x-p.x,a.pick.z-p.z)<r)
}
export function cabPosition(s:CabStop,along=-22):Pose{
 // Start in the pull-in, with an unobstructed view of the passenger.
 return {...offset(s,s.yaw,along,.158),yaw:s.yaw,y:.021}
}
export const fareCell=(id:number)=>((id%3)*50)+'% '+(id>=3?'100%':'0%')
