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
 {name:'跨湾暗号',title:'THE CROSSING',pay:640,summary:'赤道电台午夜停播，米娅约你去金沙听一段录音',stages:[
  goal(128,-36,'穿过跨湾大桥',[2,'岚，收得到吗？过桥来金沙，给你听段录音'],{mode:'car',radius:24}),
  goal(200,-110,'驶到桥头，准备右转',[0,'正过桥呢，下桥走哪边？'],{radius:25}),
  goal(380,-110,'沿海湾开到金沙码头',[2,'右转，往三座塔开！全城的电台都让人买下了，今晚十二点就停播']),
  goal(610,-205,'抵达超级树丛入口',[1,'车给你加满油了，去花园接上频道，顺路试试加速'],{radius:23})
 ]},
 {name:'骑楼下的声音',title:'SIDE B',pay:950,summary:'循着咖啡摊老板留下的记号，去牛车水找母带',stages:[
  goal(610,-290,'沿地铁高架向西走',[1,'母带在牛车水，跟着高架上那趟列车走']),
  goal(-520,-290,'到牛车水站，向南转',[2,'记得那家成天放老歌的咖啡摊吗？老板把带子藏在对街']),
  goal(-520,-45,'在路边停车，按 F 下车',[0,'看见红绿灯了，别挂啊，我下去找找'],{radius:28}),
  goal(-533,-26,'步行到骑楼下取回母带',[1,'西边人行道上有盘青色磁带，你下车转身看看'],{radius:4.5,mode:'foot',trigger:'foot'}),
  goal(-350,90,'上车，把录音送往东街',[3,'林小姐，明晚就拆夜市了，签约那段录音你开个价？'],{mode:'car'})
 ]},
 {name:'七十二秒',title:'HOT DELIVERY',pay:1250,summary:'封路前把录音副本送到码头，船长只等七十二秒',stages:[
  goal(-175,90,'在浮尔顿码头接头',[0,'沈老板，我只管送件。米娅，第二台录音机开着吗？']),
  goal(-175,465,'沿西岸向南，驶过桥头',[2,'开着！再过七十二秒就封路，往南过两条街再往东拐'],{seconds:72,mode:'car',rain:true}),
  goal(0,465,'绕过南岸车库',[1,'路上有积水，弯前收油，出弯再开氮气'],{mode:'car'}),
  goal(200,465,'冲到南岸码头',[2,'听见了，你那排气管比船还响！看见蓝牌了吗？'],{mode:'car'})
 ]},
 {name:'顶着季风',title:'AGAINST THE TIDE',pay:1400,summary:'换快艇穿过海湾，赶在暴雨里把广播接回岸上',stages:[
  goal(200,449,'靠近南岸码头，按 E 登艇',[1,'钥匙没拔，按 E 上船，想慢下来就拉手刹'],{radius:20,trigger:'launch'}),
  goal(322,321,'驾驶快艇穿过第一道浮标',[2,'他们还在路口找你的车呢，你把收音机调回咱们的频道'],{mode:'boat',radius:29}),
  goal(494,183,'向东北绕过浮标',[0,'哈米，下次借船能不能给个防水袋？带子快湿透了'],{mode:'boat',radius:30}),
  goal(339,31,'贴着金沙外湾向西',[1,'到了三座塔别急着靠岸，往左打舵'],{mode:'boat',radius:30}),
  goal(553,270,'驶入海堤码头，按 E 靠岸',[2,'海堤有人接你，我已经拷好三份了'],{mode:'boat',radius:35,trigger:'dock'})
 ]},
 {name:'蓝灯消失前',title:'LOST SIGNAL',pay:1700,summary:'从东海岸甩开巡逻队，赶去樟宜换乘直升机',stages:[
  goal(825,275,'取车后向东，上东海岸大道',[1,'车留在码头了，找不到就按 R 叫过来'],{mode:'car'}),
  goal(1020,465,'甩开追车，抵达环岛高架入口',[3,'早知道你要往东走，巡逻车我都给你调过去了'],{heat:2,radius:26}),
  goal(610,670,'让追兵失去视线，等通缉消退',[1,'拐个弯上高架吧，等他们跟丢了再下来'],{trigger:'escape'}),
  goal(825,-465,'前往樟宜空港',[2,'追踪信号没了！去空港，哈米说他找了个飞行员'])
 ]},
 {name:'云上中继',title:'ABOVE THE STATIC',pay:2100,summary:'驾驶中继直升机，在三个指定高度接通信号',stages:[
  goal(934,-723,'前往 H 停机坪，按 E 登机',[1,'飞行员？我说的是你呀！空格上升，X 下降，升高了再往前飞'],{trigger:'lift',radius:23}),
  goal(830,-388,'飞到空港上空，升至 100 m 以上',[0,'底下的街灯都亮了，米娅，第一路有声音吗？'],{mode:'heli',altitude:100,radius:72}),
  goal(698,-174,'从超级树上方掠过',[2,'有了！过花园别低于一百米'],{mode:'heli',altitude:100,radius:72}),
  goal(698,329,'接入东海岸信号',[1,'摩天轮留在你右边，接下来往南找停机坪'],{mode:'heli',altitude:110,radius:72}),
  goal(512,758,'飞抵南方 H 坪，降低高度后按 F',[2,'三路全通！对准 H 降落，按 F 下机，我叫人送车'],{trigger:'land',radius:36})
 ]},
 {name:'沿海长夜',title:'THE LONG WAY HOME',pay:2600,summary:'从高架一路跑回市区，替电台争取两分半钟',stages:[
  goal(825,670,'回到车上，到东海岸集合',[1,'今晚最后一场车赛，岚，你把人引开，我去接备用电'],{mode:'car'}),
  goal(1020,465,'驶向东侧高架入口',[2,'沿高架从海上绕回城，两分半，每道门都得过'],{mode:'car',seconds:150}),
  goal(1191,649,'沿海上弯道行驶',[0,'从这儿看，城都浮起来了。米娅，今晚还能点歌吗？'],{mode:'car',radius:38}),
  goal(806,1022,'沿高架向西穿过灯塔',[2,'能啊，你排第一，夜市卖沙爹的阿叔排第二'],{mode:'car',radius:38}),
  goal(205,1000,'保持在海上高架',[1,'前面是直路，给油！'],{mode:'car',radius:42}),
  goal(-520,855,'从高架驶回南港',[2,'岚，你听！他们把摊上的音箱全搬到街边了'],{mode:'car',radius:30})
 ]},
 {name:'日出之前',title:'ON THE AIR',pay:3200,summary:'夜市的音箱已经接好，播不播这段录音由你决定',stages:[
  goal(-520,465,'沿地铁线向北回城',[3,'全夜市的人都在等着听歌，你真要播那份合约？'],{mode:'car'}),
  goal(-175,275,'把巡逻车引开，开向跨湾大桥',[2,'岚，往海湾码头开，我把发射机给你接上'],{heat:3,mode:'car'}),
  goal(200,-110,'最后一次穿越大桥',[0,'这里是林岚，夜市的朋友听得见我吗？'],{radius:28,mode:'car'}),
  goal(400,-103,'抵达金沙发射台，选择录音归属',[3,'红键一按，全城都听得见。把母带交给我，街角那间铺就归你'],{trigger:'choice',radius:24})
 ]}
]
export const finales=[
 {name:'整座城市的声音',voice:[2,'这里是赤道电台。雨这么大，还在听啊？那就说好了，天一亮，夜市吃早饭！'] as Line,detail:'拆迁叫停的消息上了早间新闻，摊主们连夜把桌椅搬回街上。再开收音机，你听出了新片头里那一脚油门',reward:2200},
 {name:'没有署名的磁带',voice:[1,'沈老板拿走了原带，副本还在咱们手里呢！新铺明天开张，头杯咖啡我请'] as Line,detail:'沈渡带走了母带，唱片铺柜台底下还藏着一份。街角换了新招牌，每月从店里汇给深夜电台的那笔钱始终没署名',reward:5200}
]
export const tapes=[
 [-180,345,'桥下的雨'],[398,-118,'三座塔'],[611,45,'摩天轮'],[-529,-67,'咖啡摊'],[-708,80,'红灯笼'],[-355,596,'末班列车'],
 [62,-293,'月台'],[180,470,'潮汐表'],[932,-813,'起飞前'],[-826,668,'盐与铁'],[832,328,'东岸风'],[-173,-676,'组屋窗边'],
 [-624,-464,'百货商场'],[401,-530,'花环'],[971,855,'凌晨三点'],[-900,-403,'西堤'],[-522,754,'车库旧事'],[16,95,'水下频道']
].map(([x,z,name],id)=>({x:Number(x),z:Number(z),name:String(name),id,sea:id===17}))
export const tapeLines=[
 '雨一停，桥底下那桌棋还没下完','风这么大，把天线伸出栏杆，倒听清了你在念我的名字','我们约好坐一整圈，谁先低头看手机谁买单','两杯咖啡，一份烤面包，修车行那两个又通宵啦？','晒相片那间店关了灯，整条走廊就剩下灯笼的红光','末班车都走了，喇叭里还有点沙沙声',
 '那孩子又拿鼓槌敲栏杆，你听，跟关门铃一模一样','船长叫我挪车，明晚涨潮能涨到第二级台阶','数到第几盏跑道灯，你才敢睁眼？','听见那两声汽笛了吗？我爸下班了','谁家昨天的报纸啊？贴得我整块挡风玻璃都是','楼上开球，楼下已经欢呼了，谁家的电视慢了半拍？',
 '铁闸都拉下来了，里面还有人练那四小节','红灯一亮，卖花环的阿姨就过来问我今天送谁','三点整，巴刹第一辆卸货的车准时到了','过西堤前先把车窗摇上来，我的单据都飞出去了','哈米那辆老车就三个前进挡，他还嫌多','你把耳机戴好，左边那一阵咕噜声是我在笑'
]
export type Race={name:string;title:string;start:P;yaw:number;points:P[];par:number;reward:number;description:string}
export function courses(world:World):Race[]{
 const curves=world.road.curves.map(path=>[path[0].a,...path.map(e=>e.b)])
 const sample=(points:P[],n:number)=>Array.from({length:n},(_,i)=>along(points,polyLength(points)*(i+1)/n))
 return [
  {name:'金沙冲刺',title:'BAY SPRINT',start:at(-175,275),yaw:world.road.bridge.yaw,
   points:[at(112,-20),at(200,-110),at(610,-110),at(610,275),at(610,465),at(200,465),at(-175,465),at(-175,275)],par:108,reward:900,description:'过双拱大桥，顺时针绕滨海湾一圈'},
  {name:'南港长弯',title:'SOUTHERN SWEEP',start:at(-520,855),yaw:Math.PI,
   points:[...sample(curves[0],10),at(610,465),at(610,855),at(-520,855)],par:164,reward:1450,description:'高架弯多，提前收油，把加速留给出弯的长直路'},
  {name:'西岸闪电',title:'WESTERN FLASH',start:at(-900,465),yaw:-Math.PI/2,
   points:[...sample(curves[1],11),at(200,-820),...sample(curves[2],9),at(610,-290),at(-900,-290),at(-900,465)],par:275,reward:2200,description:'连续跑完两条跨海公路，看你能省下几秒'}
 ]
}
export const taxiStops=[
 {name:'牛车水夜市',...at(-520,-58)}, {name:'金沙酒店',...at(343,-110)}, {name:'滨海花园',...at(610,-223)}, {name:'樟宜航站楼',...at(825,-555)}, {name:'南港码头',...at(-832,465)}, {name:'小印度花街',...at(400,-549)}, {name:'组屋区',...at(-660,-820)}, {name:'乌节路商城',...at(-195,-465)}, {name:'海湾摩天轮',...at(729,90)}, {name:'东海岸公园',...at(902,670)}, {name:'莱佛士坊',...at(-350,562)}, {name:'赤道电台',...at(0,465)}
]
export const activities=[
 {id:'taxi',name:'夜班德士',title:'TAXI SHIFT',info:'靠边停稳再接送乘客，开得快又稳，小费就多',pay:'按里程结算'},
 {id:'drift',name:'横滑俱乐部',title:'SIDEWAYS',info:'用手刹接上下一次漂移，撞车会中断连击，限时 90 秒',pay:'目标 1,500 分'},
 {id:'heat',name:'蓝灯逃脱',title:'MANHUNT',info:'带着三星通缉冲出包围，设法甩开巡逻队',pay:'S$ 1,600'},
 {id:'courier',name:'热食速递',title:'LAST ORDER',info:'两份宵夜，照导航顺序送，送得越快奖金越多',pay:'限时 135 秒'},
 {id:'yard',name:'西港暗线',title:'DEAD FREIGHT',info:'绕开巡逻机，拿齐三件证物后开车撤离　X 潜行，J 脉冲，E 拾取',pay:'S$ 2,200　潜行加奖 1,200'},
 {id:'sea',name:'逐浪海峡',title:'STRAIT SPRINT',info:'和两名艇手争先，穿过 19 道浮标门，从正中穿过有奖金　Shift 加速，空格急减速',pay:'目标 2:08　冠军 S$ 1,950 起'},
 {id:'rescue',name:'季风搜救',title:'LIFELINE',info:'空格爬升，X 下降　把直升机稳在 9 至 38 米高，按 F 放吊篮，救起两人',pay:'限时 3:12　S$ 2,300 起'},
 {id:'concert',name:'雨幕合奏',title:'CASCADE',info:'樟宜穹顶亮灯时盯住白线，音符到线按 D F J K，或点相应轨道',pay:'目标 72%　首演加奖 S$ 860'},
 {id:'bus',name:'36 路当班',title:'ORCHARD EXPRESS',info:'跑完八站，停进黄框按 E 开门　看好红绿灯，时速别超过 65 公里',pay:'限时 6 分钟　按评分结算'},
 {id:'spar',name:'南拳擂台',title:'LANTERN COURT',info:'去瑞声会馆连挑三人，记得换招　J 出拳，K 出腿，空格格挡，Shift 闪身，气满按 E',pay:'三连胜 S$ 1,150 起'},
 {id:'bike',name:'飞跃东岸',title:'KITE FESTIVAL',info:'骑纸鸢 900R 穿过 33 道门，起步或腾空时按住 X 做特技加分，R 回到门前',pay:'2 分 29 秒　2,650 分赢摩托'},
 {id:'bay',name:'滨海来信',title:'LIGHT LETTERS',info:'把想说的话写上夜空　1 至 4 排烟花，T 写信，C 复制分享内容',pay:'水上光影秀　全场 80 秒'},
 {id:'relay',name:'午夜换轨',title:'MIDNIGHT RELAY',info:'两趟快车上藏着四份录音　E 截取、换车或抓索，空格跳，X 滑铲，Shift 慢动作，信号重合按 J 反制',pay:'空中接应　S$ 720 起'}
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
