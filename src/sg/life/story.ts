import type {Mode} from '../../motion'
import {chapters,cast,type Line,finales} from '../../content'
import type {Waypoint} from '../places'
import {dist} from '../../math'
import type {P} from '../../math'
import {goldenShoe} from '../island'

export {cast,finales}
export const names=['岚','哈米','米娅','沈渡']
export type Trigger='foot'|'launch'|'dock'|'escape'|'choice'|'lift'|'land'
export type Step=Waypoint&{
 direct?:boolean
 line:Line
 radius:number
 trigger?:Trigger
 seconds?:number
 heat?:number
 altitude?:number
}
export type Episode={name:string;title:string;pay:number;summary:string;stages:Step[]}
export type Fix=readonly [number,number,number,number?]
export const marks=(q:Fix)=>({x:q[0],z:q[1],yaw:q[2]*Math.PI/180,y:q[3]})
export const landingSite=(q:Fix,title:string,mode:Mode='car',en='EQUATOR RADIO'):Waypoint=>
 ({...marks(q),id:'resume',title,en,mode,group:'主线'})
const step=(q:Fix,text:string,line:Line,more:Partial<Step>={}):Step=>
 ({...landingSite(q,text),line,radius:23,...more})
// All motor stages are on a lane in the direction of travel. Supplying
// deck elevation matters near the Esplanade underpass and East Coast viaduct.
export const lead=[goldenShoe.x,goldenShoe.z,31.8,.14] as const
export const harbour:Fix=[402,608,-12,-1.349]
export const flyer:Fix=[1323.29,-334.58,28,.09]
export const gate:Fix=[15231.23,-8284.73,22,.14]
export const pad:Fix=[2933,-877,-96,.31]
export const east:Fix=[3118.06,-1047.61,-93,.14]
export const air:Fix=[15140,-8176,-120,104]
export const arc:Fix[]=[[1826.09,-954.84,-101,6.42],[1183.05,-786.85,-134,12.54],[1074.05,-261.07,-179,26.11],
 [909.49,611.99,-150,.13],[332.71,881.26,-57,.13],[-349.77,982.89,-148,.14]]
const scenes:Step[][]=[
 [
  step([223.31,-218.94,11,6.43],'驶过鱼尾狮公园旁的大桥',[2,'岚，听得到吗？来金沙。我有一卷比今天的头条还值钱的录音。']),
  step([651.89,-663.53,120,.13],'右转进入莱佛士林荫道',[0,'收到。过了剧院，这边全是岔路。']),
  step([995.49,-151.02,-178,12.52],'穿过海湾桥，驶向三座塔',[2,'跟着路牌去金沙。有人买断了全城电台。午夜一到，我们都得闭嘴。']),
  step([1434.99,665.2,54,.12],'抵达滨海湾花园入口',[1,'车给你加满了。到花园接收频道。直路上试试氮气加速。'])
 ],
 [
  step([1182.83,1036.89,-147,.12],'从花园掉头，沿原路驶出',[1,'原带还在牛车水。绕过花园的回车道，往市中心去。']),
  step([-661.06,261.1,-60,.13],'沿克罗士街驶到牛车水',[2,'记得那个总放老歌的咖啡摊吗？老板把带子藏在了街对面。']),
  step([-821.68,374.6,119,.10],'进入登婆街，停在店屋旁',[0,'我看到骑楼了。先别挂，我下去找。'],{radius:13}),
  step([-811,386,119,0],'下车，步行到骑楼前取回母带',[1,'看南边的人行道，青色标记下面。小心在窄巷里送货的车。'],{mode:'foot',radius:4.2,trigger:'foot',direct:true}),
  step([-528.67,1012.67,135,.11],'上车，经麦士威路驶向东南',[3,'那是明晚拆掉夜市的合约。交给我，我付双倍。'])
 ],
 [
  step([135.39,158.16,-158,.14],'到浮尔顿酒店旁的弯道接头',[0,'我只收跑腿费。米娅，准备好第二台录音机。']),
  step([56.56,345.76,-146,.14],'沿哥烈码头向南行驶',[2,'七十二秒后封路。沿岸往南开，左转进滨海林荫道。'],{seconds:72}),
  step([195.77,548.36,123,.13],'向左转，经过滨海湾金融中心',[1,'转弯前收油。过了这个路口，就能看见我们了。']),
  step([390.76,673.38,123,.13],'赶到滨海南岸集合点',[2,'我听到你的引擎了！快艇就在岸边。'],{radius:18})
 ],
 [
  step([404,636,-13,.15],'在湾岸登上快艇',[1,'钥匙插着呢。靠近岸边登艇，手刹也能给船减速。'],{trigger:'launch',radius:67,direct:true}),
  step([320,234,33,-1.349],'沿海湾西岸驶向浮标',[2,'他们还在找你的车。水面上，我们只有一个频道。'],{mode:'boat',radius:37}),
  step([537,-112,84,-1.349],'向东北绕过第二道浮标',[0,'这条捷径不错。我的录音机可千万别进水。'],{mode:'boat',radius:41}),
  step([1027,-155,82,-1.349],'向东穿过螺旋桥与海湾桥',[1,'保持在水道中间。桥墩一过，左手边就是摩天轮。'],{mode:'boat',radius:45}),
  step([1305,-228,12,-1.349],'在摩天轮南岸靠船',[2,'码头有人接应。录音我已经复制了三份。'],{trigger:'dock',mode:'boat',radius:56})
 ],
 [
  step([1163.55,-1024.77,7,.13],'穿过滨海中心，取道共和国林荫道',[1,'车在观景轮旁边。上了大道，留意后视镜。']),
  step([3644.86,-1092.07,88,1.61],'沿东海岸公园大道突围',[3,'我知道你在哪个路口。今天的巡逻线全都改过了。'],{heat:2,radius:37}),
  step([6390.34,-1692.44,75,.35],'拉开距离，甩开巡逻队',[1,'让他们跟丢，再等车顶蓝灯熄灭。'],{trigger:'escape'}),
  step(gate,'沿东海岸开往樟宜 1 号航站楼',[2,'信号断了，他们找不到你了。去樟宜，哈米认识一位飞行员。'],{radius:26})
 ],
 [
  step([15140,-8176,-122,0],'从樟宜转乘中继直升机',[1,'今天你是飞行员。起飞后先爬升，躲开航站楼。'],{trigger:'lift',radius:162,direct:true}),
  step([13535,-5853,-114],'飞越机场大道，升至 130 米',[0,'星耀樟宜在我们身后了。第一个信号就在前面。'],{mode:'heli',altitude:130,radius:161}),
  step([7366,-1950,-98],'接入东海岸信号，保持 145 米',[2,'信号灯亮绿了。沿海岸往西飞，别降得太低。'],{mode:'heli',altitude:145,radius:173}),
  step([2460,-1940,157],'飞越国家体育场，保持 165 米',[1,'看见加冷的穹顶了吗？下一个目标在你左边，福路旁边的草地。'],{mode:'heli',altitude:165,radius:148}),
  step(pad,'飞向东海岸的 H 坪，降低高度',[2,'三路都通了。对准标记，降到十米以内，我们会引导你着陆。'],{mode:'heli',trigger:'land',radius:63})
 ],
 [
  step(arc[0],'在东海岸公园大道集合',[1,'最后一场地下赛。你去引开他们，我保障电台的供电。'],{radius:32}),
  step(arc[1],'沿高架驶过摩天轮',[2,'给你两分半。走薛尔思桥，别错过任何一道门。'],{seconds:150,radius:36}),
  step(arc[2],'向南穿过薛尔思桥',[0,'整座城像浮在水面上。等结束了，记得给我点一首歌。'],{radius:36}),
  step(arc[3],'保持在薛尔思道上',[2,'第一首给你，第二首给夜市的摊主。'],{radius:32}),
  step(arc[4],'右转，沿中央林荫道向西',[1,'看准右转车道。过了弯就可以加速了。'],{radius:32}),
  step(arc[5],'在珊顿道通过计时线',[2,'听见了吗？夜市已经有人把音箱搬到街上了。'],{radius:31})
 ],
 [
  step([-961.2,1492.25,-91,.33],'沿珊顿道开往吉宝路',[3,'听众想听的是歌，不是合约。你还来得及选另一条路。']),
  step([-280.57,674.51,32,.14],'调头回城，把巡逻车引开',[2,'最后一段路，岚。金沙的发射机在等你。'],{heat:3}),
  step([995.43,-149.02,-178,12.52],'最后一次穿过海湾桥',[0,'这里是赤道电台。现在，全城都能听见了吗？'],{radius:28}),
  step([807.23,439.8,-147,.12],'到达金沙发射台，选择录音归属',[3,'把带子给我，钱足够买下一家铺子。或者，按下那个红色的直播按钮。'],{trigger:'choice',radius:22})
 ]
]
export const story:Episode[]=scenes.map((stages,c)=>{
 const {name,title,pay,summary}=chapters[c]
 stages.forEach((s,j)=>{s.id='story-'+c+'-'+j;s.en=title})
 return {name,title,pay,stages,summary:c===6?'从薛尔思桥返回市区，为电台争取最后一段播出时间。':summary}
})
export function startAt(c:number,s:number){
 const part=story[c]
 const retry=part.stages.findIndex(k=>k.seconds)
 if(retry>=0&&s>retry)s=retry
 let at:Waypoint=part.stages[s-1]??story[c-1]?.stages.at(-1)??landingSite(lead,'罗敏申路')
 if(c===1&&(s===4||s===3))at=part.stages[2]
 if(c===3&&s===1)at=landingSite(harbour,'滨海南岸','boat')
 if(c===4&&s===0)at=landingSite(flyer,'摩天轮码头')
 if(c===4&&s===3)at=part.stages[2]
 if(c===5&&s===1)at=landingSite(air,'樟宜上空','heli')
 if(c===6&&s===0)at=landingSite(east,'东海岸')
 const target=part.stages[s]
 const mode=target.mode==='heli'&&s>0?'heli':target.trigger==='foot'?'car':at.mode
 return {at:{...at,title:part.name,en:part.title,mode,y:mode==='heli'?Math.max(112,at.y||0,(at as Step).altitude||0):at.y},stage:s}
}
export const onSite=(p:P&{y:number},s:Step)=>dist(p,s)<s.radius&&(
 s.trigger==='lift'||s.trigger==='launch'||s.trigger==='land'||
 (s.altitude?p.y>=s.altitude:s.y==null||Math.abs(p.y-s.y)<(s.mode==='foot'?1.87:4.28)))
