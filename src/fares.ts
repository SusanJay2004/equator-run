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
  opening:'师傅，明天我就交铺了，想给我先生烤两片咖椰吐司，偏偏最后一条面包都卖掉了',
  direct:'趁咖啡还热，先回家',detour:'去敲敲面包房的门',
  taxi:['他呀，嘴上说不饿，我一转身就少了半片','面包房的老张还欠我一局棋，看能不能抵条面包'],
  road:['卖了三十年早餐，今天总算能陪他吃一顿了。七点，晚上七点！','以前两家共用一块招牌，大风刮走半边，剩下三个字，包咖啡'],
  atStop:'老张！我阿莲啊……哎哟，你怎么连吐司都烤好了？',
  afterStop:'连卖报纸的陈叔都来了，临走还往我袋子里塞了张纸',
  endings:['你看楼下那个人，他手里拿着两片吐司呢！','三十一个地址！才退休就要送早餐，师傅，明天早点来啊'],
  tokens:['两杯咖啡','三十一个地址'],gift:'茶渍斑斑的棋谱',
  swatch:[0xaf3029,0xfbe2ae,0xf6c55b,0x423128,0x202e3e,0x543431,0x292020,0xd79061,0xad4031,0xf5dfa7]
 },
 {
  name:'克里希',profession:'花艺师',title:'两串茉莉',tag:'TWO GARLANDS',
  pick:stop('小印度 · 花环街',311,-465,-1),extra:stop('实龙岗路 · 妈妈的花档',0,-559,0),finish:stop('乌节路 · 宴会厅',-611,-465,-1),
  opening:'我妹今天结婚，新娘的花环倒是带了，给我妈那串还挂在旧摊上呢',
  direct:'先把新娘的花送去',detour:'回花档取茉莉',
  taxi:['师傅，麻烦开稳一点，我穿根针，把这串花分一分','小时候我妹偷懒，把茉莉全塞进我校服口袋，老师还当我喷香水'],
  road:['平时得给花瓣留点空隙，今天嘛，妈就别挑我的手艺了','妈教我串花，头一课就拆了我半天的活儿，嫌我留的线不够长'],
  atStop:'还在！隔壁阿叔给我拿搪瓷碗养着呢，你摸摸，凉的',
  afterStop:'我妹刚才发来一句话，哥，妈要是哭了算你那串花的账',
  endings:['量得刚好！一串绕我妹的手腕，另一串放我妈手里','新娘子把两串花都给妈戴上了，说今天让妈先入场'],
  tokens:['手腕上的花','妈妈先入场'],gift:'剩下的金色棉线',
  swatch:[0xf2a328,0xf7e2a5,0xfce16b,0x401e29,0x414053,0x252934,0x18121e,0x87422d,0x632727,0xff7b32]
 },
 {
  name:'依曼',profession:'声音采集师',title:'借我四秒钟',tag:'ROOM TONE',
  pick:stop('滨海栈道 · 北口',-175,155,0),extra:stop('桥南路 · 骑楼',-350,-36,0),finish:stop('海湾舫道 · 录音室',316,-110,1),
  opening:'这张唱片还差四秒钟的底噪，你知道哪儿安静吗？要不先回录音室？',
  direct:'就在车上录',detour:'去桥南路的雨棚下听听',
  taxi:['空调低音，引擎中音，转向灯打拍子，你这车里挺热闹的','收工千万别急着关机器，上回那阵好风就是我卷线时录到的'],
  road:['松油门那一下能再来一次吗？正好接昨天那艘货船','我爸以前在这排骑楼修收音机，雨一大，他就把音量拧大两格'],
  atStop:'嘘……嗒，嗒嗒，嗒。听见没？雨棚在敲水管',
  afterStop:'有个小孩跟着敲了一遍，我把他那一轨也留了',
  endings:['第一首就叫《四秒钟的路》，曲号借你车牌的后两位，行吗？','回来才发现有多吵，可我一闭眼，我爸那间店就开门了'],
  tokens:['德士的节拍','屋檐下的合奏'],gift:'一截空白录音带',
  swatch:[0x117c75,0x151725,0xff7136,0x151929,0x272b42,0xf5d9b3,0x16131a,0xae5c38,0xa8342b,0x308d86]
 },
 {
  name:'许叔',profession:'老放映员',title:'散场别开灯',tag:'ONE LAST REEL',
  pick:stop('丹戎港 · 北闸',-705,577,0),extra:stop('新桥路 · 旧戏院',-520,189,0),finish:stop('浮尔顿 · 河岸站',-175,62,0),
  opening:'这卷胶片要送档案馆，刚从袋里摸出张老戏票。师傅，新桥路那家戏院的门还在吗？',
  direct:'先送胶片去存档',detour:'去新桥路看一眼',
  taxi:['我太太买的票。她常跟人说，跟我拍拖得隔着放映室那扇小窗','放映孔就这么点大，她换到哪一排我都找得着'],
  road:['她留半张票根，另半张托人递上楼给我','别人散场都看出口，她回头看楼上，我俩打过招呼才开灯'],
  atStop:'门还在！瞧，今晚楼下放露天电影，凳子自备',
  afterStop:'我给他们留了电话，那机器一响我就知道，该换皮带喽',
  endings:['馆里连票根也收，小姑娘问片名，我说就写《楼上楼下》吧','两个未接来电！今晚缺个放映员，得了，我回家搬两张凳子'],
  tokens:['楼上楼下','两张凳子'],gift:'半张旧戏票',
  swatch:[0x526746,0xd7b684,0xb38c52,0x5d3026,0x40393a,0x402e25,0xa6a5a0,0xce8354,0x793229,0x2e4137]
 },
 {
  name:'娜迪雅',profession:'夜班护士',title:'海边的生日',tag:'THIRD SHIFT',
  pick:stop('莱佛士坊 · 诊所',-265,465,1),extra:stop('南岸 · 小蛋糕店',74,670,1),finish:stop('东海岸 · 海风公园',735,465,1),
  opening:'交班拖到现在，弟弟还在海边等我呢，说好带生日蛋糕去的，还来得及吗？',
  direct:'先去海边见弟弟',detour:'去南岸买块蛋糕',
  taxi:['小时候过生日，妈一手端盘子，一手给我们挡蜡烛','他小时候许愿要吃全世界最大的蛋糕，现在切一小块还要分我一半'],
  road:['新消息，说他就在月亮正下方。师傅，这地址你找得到吗？','这人连自己生日都能忘，倒是记得我哪天值夜班'],
  atStop:'剩最后一块班兰蛋糕，绿的！他小时候说吃绿色跑得快',
  afterStop:'老板多给了一根蜡烛，正好把去年欠他的愿望补上',
  endings:['他拿手机电筒当蜡烛，我得盯紧点，他一吹我就按掉','我刚伸手替他挡风，他就把第一口塞给我了。对岸看得见这两点光吗？'],
  tokens:['不会熄的蜡烛','海边的星星'],gift:'绿色蛋糕盒',
  swatch:[0x9169b6,0x232236,0xeadffc,0x2a2741,0x383658,0xefefde,0x211923,0x8d4b31,0x752e31,0xb2aed2]
 },
 {
  name:'达乌德',profession:'驻唱歌手',title:'最后一个和弦',tag:'THE ENCORE',
  pick:stop('樟宜 · 到达层',825,-548,2),extra:stop('实龙岗路 · 乐器铺',400,-371,2),finish:stop('乌节路 · 地下舞台',-257,-290,-1),
  opening:'飞机晚点，吉他还断了根弦……师傅，快去乌节路，我还欠台下一首安可',
  direct:'赶去清唱一首',detour:'去乐器铺换弦',
  taxi:['没琴也行，第一排那几位比我还熟，保准能接上','我只想换根弦，老师傅肯定又要我把整首唱给他听'],
  road:['以前在地铁口唱歌，快赶不上末班车的脚步声最会催拍子','他店里挂的琴每把都少根弦，说是拆给上一个赶场的人了'],
  atStop:'又被他说中了，差半拍！我唱到第二遍，弦也装好了',
  afterStop:'那半拍我想起来了，得空出来让台下的人换口气',
  endings:['还没走呢！听见没？我才开了个头，后面全让他们唱了','最后那个和弦落下去，整条街一起停了半拍。师傅，听见了吗？'],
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
