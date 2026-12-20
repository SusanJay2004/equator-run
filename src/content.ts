import {P,at,mix,dist,polyLength,along,heading,clamp} from './math'
import {World,docks,helipads,garages,stations,roadPose,water} from './world'
import {Mode} from './vehicles'

export const cast=['林岚','哈米','米娅','沈渡'] as const
export type Voice=0|1|2|3
export type Line=[Voice,string]
export type Stage=P&{
 text:string;voice:Line;radius:number;mode?:Mode;trigger?:'foot'|'escape'|'launch'|'dock'|'lift'|'land'|'choice'|'sprint'
 altitude?:number;heat?:number;seconds?:number;rain?:boolean;speed?:number
}
export type Chapter={name:string;title:string;pay:number;summary:string;stages:Stage[]}
function goal(x:number,z:number,text:string,voice:Line,extra:Partial<Stage>={}):Stage{
 return {x,z,text,voice,radius:21,...extra}
}
export const chapters:Chapter[]=[
 {name:'跨湾暗号',title:'THE CROSSING',pay:640,summary:'电台的最后一次直播，少了一卷关键录音。',stages:[
  goal(128,-36,'穿过跨湾大桥',[2,'岚，听得到吗？过桥来金沙。我有一条比今晚的头条还值钱的录音。'],{mode:'car',radius:24}),
  goal(200,-110,'驶到桥头，准备右转',[0,'听得到。前面岔路这么多，我该往哪边走？'],{radius:25}),
  goal(380,-110,'沿海湾开到金沙码头',[2,'右转，沿着三座塔走。有人买断了全城电台，午夜一到，我们就得闭嘴。']),
  goal(610,-205,'抵达超级树丛入口',[1,'车给你加满了。来花园接收频道，把方向盘上的加速键也试试。'],{radius:23})
 ]},
 {name:'骑楼下的声音',title:'SIDE B',pay:950,summary:'在牛车水的旧唱片铺门前，找出藏在磁带里的秘密。',stages:[
  goal(610,-290,'沿地铁高架向西走',[1,'原带还在牛车水。你顺着高架走，列车到哪儿，你就到哪儿。']),
  goal(-520,-290,'到牛车水站，向南转',[2,'记得那个总放老歌的咖啡摊吗？老板把带子藏在了街对面。']),
  goal(-520,-45,'在路边停车，按 F 下车',[0,'看到信号灯了。你先留在频道里，我步行过去找。'],{radius:28}),
  goal(-533,-26,'步行到骑楼下取回母带',[1,'青色的磁带，就在西边人行道。下车后拖动鼠标看四周。'],{radius:4.5,mode:'foot',trigger:'foot'}),
  goal(-350,90,'上车，把录音送往东街',[3,'你手里是明晚拆掉夜市的合约。把它交给我，我付双倍。'],{mode:'car'})
 ]},
 {name:'七十二秒',title:'HOT DELIVERY',pay:1250,summary:'赶在巡逻队封路前，把副本交给码头的船长。',stages:[
  goal(-175,90,'在浮尔顿码头接头',[0,'我只收跑腿费。米娅，准备好第二台录音机。']),
  goal(-175,465,'沿西岸向南，驶过桥头',[2,'七十二秒后封路。沿岸往南开，穿过两条街就转东。'],{seconds:72,mode:'car',rain:true}),
  goal(0,465,'绕过南岸车库',[1,'路上开始积水了。转弯前收油，直路再用氮气。'],{mode:'car'}),
  goal(200,465,'冲到南岸码头',[2,'我能听见你引擎的声音。对，就是前面那块蓝牌。'],{mode:'car'})
 ]},
 {name:'顶着季风',title:'AGAINST THE TIDE',pay:1400,summary:'驾驶快艇穿过海湾，从另一头接入地下广播。',stages:[
  goal(200,449,'靠近南岸码头，按 E 登艇',[1,'快艇钥匙插着呢。按 E 就能开走，手刹可以让船减速。'],{radius:20,trigger:'launch'}),
  goal(322,321,'驾驶快艇穿过第一道浮标',[2,'他们在找你的车。海湾上只有我们和闪电。'],{mode:'boat',radius:29}),
  goal(494,183,'向东北绕过浮标',[0,'水上还真有条捷径。录音机可千万别进水。'],{mode:'boat',radius:30}),
  goal(339,31,'贴着金沙外湾向西',[1,'到了三座塔跟前别靠岸，往左转。'],{mode:'boat',radius:30}),
  goal(553,270,'驶入海堤码头，按 E 靠岸',[2,'海堤有人接应。录音我已经复制了三份。'],{mode:'boat',radius:35,trigger:'dock'})
 ]},
 {name:'蓝灯消失前',title:'LOST SIGNAL',pay:1700,summary:'从东海岸突围。拉开距离或借楼群摆脱追踪。',stages:[
  goal(825,275,'取车后向东，上东海岸大道',[1,'我在码头留了车。要是没找到，按 R 把车叫过来。'],{mode:'car'}),
  goal(1020,465,'甩开追车，抵达环岛高架入口',[3,'我知道你在哪个路口。今晚的巡逻线全都改过了。'],{heat:2,radius:26}),
  goal(610,670,'让追兵失去视线，等通缉消退',[1,'拐几个弯，或在高架上提速。拉开距离后等蓝灯熄灭。'],{trigger:'escape'}),
  goal(825,-465,'前往樟宜空港',[2,'信号断了，他们找不到你了。去空港，哈米认识一位飞行员。'])
 ]},
 {name:'云上中继',title:'ABOVE THE STATIC',pay:2100,summary:'飞越城市，在高空采集三个广播中继信号。',stages:[
  goal(934,-723,'前往 H 停机坪，按 E 登机',[1,'今天你就是飞行员。空格爬升，X 下降。先在原地升高，再往前飞。'],{trigger:'lift',radius:23}),
  goal(830,-388,'飞到空港上空，升至 100 m 以上',[0,'下面的街灯一盏盏亮起来了。第一个信号就在前面。'],{mode:'heli',altitude:100,radius:72}),
  goal(698,-174,'从超级树上方掠过',[2,'保持一百米以上，穿过花园上空。监听器亮绿了！'],{mode:'heli',altitude:100,radius:72}),
  goal(698,329,'接入东海岸信号',[1,'让摩天轮留在你右边。接下来去南面的停机坪。'],{mode:'heli',altitude:110,radius:72}),
  goal(512,758,'飞抵南方 H 坪，降低高度后按 F',[2,'三路信号都在线。对准 H 降落，按 F 离机，我把车送过来。'],{trigger:'land',radius:36})
 ]},
 {name:'沿海长夜',title:'THE LONG WAY HOME',pay:2600,summary:'穿过跨海高架，为电台争取最后一段播出时间。',stages:[
  goal(825,670,'回到车上，到东海岸集合',[1,'凌晨最后一场地下赛。用你的车引开他们，我来保障电台的供电。'],{mode:'car'}),
  goal(1020,465,'驶向东侧高架入口',[2,'这条路从海上兜回市区。给你两分半，不要错过任何一道门。'],{mode:'car',seconds:150}),
  goal(1191,649,'沿海上弯道行驶',[0,'城市像在海上漂浮一样。等今晚结束，你要给我点一首歌。'],{mode:'car',radius:38}),
  goal(806,1022,'沿高架向西穿过灯塔',[2,'好，第一首给你，第二首给夜市的所有摊主。'],{mode:'car',radius:38}),
  goal(205,1000,'保持在海上高架',[1,'直道了，能冲多快冲多快。'],{mode:'car',radius:42}),
  goal(-520,855,'从高架驶回南港',[2,'能听到吗？夜市已经有人把音箱搬到街上了。'],{mode:'car',radius:30})
 ]},
 {name:'日出之前',title:'ON THE AIR',pay:3200,summary:'最后一程。录音该由谁保管，由你决定。',stages:[
  goal(-520,465,'沿地铁线向北回城',[3,'听众想听的是歌，不是合约。你还来得及选另一条路。'],{mode:'car'}),
  goal(-175,275,'把巡逻车引开，开向跨湾大桥',[2,'最后一段路，岚。海湾码头的发射机在等你。'],{heat:3,mode:'car'}),
  goal(200,-110,'最后一次穿越大桥',[0,'这里是林岚。现在，全城都能听见了吗？'],{radius:28,mode:'car'}),
  goal(400,-103,'抵达金沙发射台，选择录音归属',[3,'把带子给我，钱足够买下一家铺子。或者，按下那个红色的直播按钮。'],{trigger:'choice',radius:24})
 ]}
]
export const finales=[
 {name:'整座城市的声音',voice:[2,'这里是赤道电台。谢谢每一位在雨里守着收音机的人。天亮以后，记得来夜市吃早餐。'] as Line,detail:'合约的原声传遍街巷。清晨的新闻宣布暂停拆迁。米娅把末班电台的片头换成了你的引擎声。',reward:2200},
 {name:'没有署名的磁带',voice:[1,'他们买走了原带，却忘了我们还有副本。你买下了街角的小铺，明天开门，第一杯咖啡我请。'] as Line,detail:'沈渡带着母带离开。副本留在唱片铺的柜台上。你成了这条街的新房东，也成了深夜电台的秘密出资人。',reward:5200}
]
export const tapes=[
 [-180,345,'桥下的雨'],[398,-118,'三座塔'],[611,45,'摩天轮'],[-529,-67,'咖啡摊'],[-708,80,'红灯笼'],[-355,596,'末班列车'],
 [62,-293,'月台'],[180,470,'潮汐表'],[932,-813,'起飞前'],[-826,668,'盐与铁'],[832,328,'东岸风'],[-173,-676,'组屋窗边'],
 [-624,-464,'百货商场'],[401,-530,'花环'],[971,855,'凌晨三点'],[-900,-403,'西堤'],[-522,754,'车库旧事'],[16,95,'水下频道']
].map(([x,z,name],id)=>({x:Number(x),z:Number(z),name:String(name),id,sea:id===17}))
export const tapeLines=[
 '那场雨把桥上的人都留了下来。谁也没急着回家。','我在最高的露台上，第一次听见了你的电台。','转轮每转一周，就有一座包厢在夜色里亮起来。','两杯咖啡，一份烤面包。给通宵修车的人。','骑楼下，一串红灯笼把街道染成了暗房。','列车开走了，还剩下一段轻微的电流声。',
 '年轻的鼓手用地铁提示音写了一首歌。','船长说，明晚涨潮。别把车停在海边。','一架飞机起飞，需要整条跑道的灯。','码头上的人用两声汽笛道晚安。','海风把旧报纸吹到挡风玻璃上。','每个窗口都有一部小小的电影。',
 '商场的钢琴终于安静了。有人在打烊之后弹琴。','花香和引擎声，一起涌过十字路口。','凌晨三点的天空，是冲淡了的墨水。','西堤的风，吹得人睁不开眼睛。','哈米的第一辆车，只有三个前进挡。','你听到了吗？这座城市在海底也有心跳。'
]
export type Race={name:string;title:string;start:P;yaw:number;points:P[];par:number;reward:number;description:string}
export function courses(world:World):Race[]{
 const curves=world.road.curves.map(path=>[path[0].a,...path.map(e=>e.b)])
 const sample=(points:P[],n:number)=>Array.from({length:n},(_,i)=>along(points,polyLength(points)*(i+1)/n))
 return [
  {name:'金沙冲刺',title:'BAY SPRINT',start:at(-175,275),yaw:world.road.bridge.yaw,
   points:[at(112,-20),at(200,-110),at(610,-110),at(610,275),at(610,465),at(200,465),at(-175,465),at(-175,275)],par:108,reward:900,description:'跨过双拱大桥，沿滨海湾顺时针跑一圈。'},
  {name:'南港长弯',title:'SOUTHERN SWEEP',start:at(-520,855),yaw:Math.PI,
   points:[...sample(curves[0],10),at(610,465),at(610,855),at(-520,855)],par:164,reward:1450,description:'在海上高架寻找最佳入弯点。长直道适合全力冲刺。'},
  {name:'西岸闪电',title:'WESTERN FLASH',start:at(-900,465),yaw:-Math.PI/2,
   points:[...sample(curves[1],11),at(200,-820),...sample(curves[2],9),at(610,-290),at(-900,-290),at(-900,465)],par:275,reward:2200,description:'两条跨海公路，一次全城耐力测试。'}
 ]
}
export const taxiStops=[
 {name:'牛车水夜市',...at(-520,-58)}, {name:'金沙酒店',...at(343,-110)}, {name:'滨海花园',...at(610,-223)}, {name:'樟宜航站楼',...at(825,-555)}, {name:'南港码头',...at(-832,465)}, {name:'小印度花街',...at(400,-549)}, {name:'组屋区',...at(-660,-820)}, {name:'乌节路商城',...at(-195,-465)}, {name:'海湾摩天轮',...at(729,90)}, {name:'东海岸公园',...at(902,670)}, {name:'莱佛士坊',...at(-350,562)}, {name:'赤道电台',...at(0,465)}
]
export const activities=[
 {id:'taxi',name:'夜班德士',title:'TAXI SHIFT',info:'接一位乘客，停车接送。车损越小、用时越短，小费越高。',pay:'按里程结算'},
 {id:'drift',name:'横滑俱乐部',title:'SIDEWAYS',info:'90 秒内用手刹连续漂移。碰撞会打断连击。',pay:'目标 1,500 分'},
 {id:'heat',name:'蓝灯逃脱',title:'MANHUNT',info:'以三级通缉开始。突破巡逻队的包围并脱身。',pay:'S$ 1,600'},
 {id:'courier',name:'热食速递',title:'LAST ORDER',info:'两位顾客在等宵夜。按导航依次送达，时间越短奖金越高。',pay:'限时 135 秒'},
 {id:'yard',name:'西港暗线',title:'DEAD FREIGHT',info:'避开巡逻机，取回三件证物。X 潜行，J 放脉冲，E 拾取。开车摆脱追兵。',pay:'S$ 2,200　潜行加奖 1,200'},
 {id:'sea',name:'逐浪海峡',title:'STRAIT SPRINT',info:'和两名艇手穿越 19 道浮标门。Shift 加速，空格急减速。正中浮标门有额外奖金。',pay:'目标 2:08　冠军 S$ 1,950 起'},
 {id:'rescue',name:'季风搜救',title:'LIFELINE',info:'驾驶直升机救起两人。空格上升，X 下降。在 9–38 米高度减速悬停，按 F 放下吊篮。',pay:'限时 3:12　S$ 2,300 起'},
 {id:'concert',name:'雨幕合奏',title:'CASCADE',info:'樟宜雨林穹顶的四轨灯光演出。音符落到横线时按 D F J K 或点击对应轨道。',pay:'目标 72%　首演加奖 S$ 860'},
 {id:'bus',name:'36 路当班',title:'ORCHARD EXPRESS',info:'驾驶双层电动巴士服务八站。停进黄框按 E 开门。遵守信号灯，时速别超过 65。',pay:'限时 6 分钟　按评分结算'},
 {id:'spar',name:'南拳擂台',title:'LANTERN COURT',info:'牛车水瑞声会馆，连挑三人。J 出拳，K 出腿，空格格挡，Shift 闪身。气满按 E。对手会识破重复招式。',pay:'三连胜 S$ 1,150 起'},
 {id:'bike',name:'飞跃东岸',title:'KITE FESTIVAL',info:'借骑纸鸢 900R 冲过 33 道门。起步和腾空时按住 X，完成特技可加分。R 回到门前。',pay:'2 分 29 秒　2,650 分赢摩托'},
 {id:'bay',name:'滨海来信',title:'LIGHT LETTERS',info:'让无人机把你的话写上夜空。按 1 至 4 编排烟花，T 写信，C 复制演出链接给朋友。',pay:'水上光影秀　全场 80 秒'},
 {id:'relay',name:'午夜换轨',title:'MIDNIGHT RELAY',info:'两列平行快车，四件失窃的录音。E 截取、换车和抓吊索，空格跳，X 滑铲，Shift 慢动作。信号重合时按 J 反制。',pay:'空中接应　S$ 720 起'}
] as const
export const challenges=[
 ['初次上路','累计行驶 1 km'],['风驰电掣','时速超过 200 km/h'],['腾空','一次飞跃超过 24 m'],['擦肩而过','高速近距离超车 5 次'],['隐入人海','摆脱一次追捕'],['全城电波','集齐 18 卷磁带'],['末班广播','完成主线结局'],['三冠车手','赢下三个计时赛'],['千里客','完成 3 单德士任务'],['车库常客','拥有 4 款车'],['移动气象站','触发全部 6 台测速相机'],['赤道之王','累计行驶 50 km'],
 ['无声装卸','在西港暗线中不触发警报并成功交货'],['球场常客','三座社区球场全部达标'],
 ['御浪而行','在逐浪海峡中限时夺冠'],['天降援手','将两位落水者安全送达机坪'],
 ['雨幕指挥家','雨幕合奏得分率达到 90%'],['金牌车长','36 路当班完成全程且评分达到 4.5'],
 ['乘风破云','完成一次滑翔着陆'],['空中王牌','三条滑翔航线都拿到 7000 分'],
 ['以武会友','连胜南拳擂台的三位对手'],['听桥','一次南拳擂台通关中精准格挡 5 次'],
 ['骑风者','在飞跃东岸中达标'],['三燕归巢','在同一轮飞跃东岸中成功完成三次飞燕展翅'],
 ['午夜快线','在午夜换轨搭乘直升机撤离'],['穿针引线','在午夜换轨全程避开扫描且不回溯'],
 ['在路上遇见你','夜班来客的六位乘客都送达过一次'],['十二张车票','解锁夜班来客的全部十二个结局']
]
