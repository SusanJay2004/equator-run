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
  step([223.31,-218.94,11,6.43],'驶过鱼尾狮公园旁的大桥',[2,'岚，收得到吗？来一趟金沙，给你听段录音']),
  step([651.89,-663.53,120,.13],'右转进入莱佛士林荫道',[0,'你等我一下，刚过榴莲壳，这么多岔路我走哪条？']),
  step([995.49,-151.02,-178,12.52],'穿过海湾桥，驶向三座塔',[2,'往三座塔开！全城的电台都让人买下了，今晚十二点就停播']),
  step([1434.99,665.2,54,.12],'抵达滨海湾花园入口',[1,'岚，油箱给你加满了，去花园那段直路试试氮气'])
 ],
 [
  step([1182.83,1036.89,-147,.12],'从花园掉头，沿原路驶出',[1,'母带还在牛车水，出花园绕一圈就能回城']),
  step([-661.06,261.1,-60,.13],'沿克罗士街驶到牛车水',[2,'记得那家成天放老歌的咖啡摊吗？老板把带子藏在对街']),
  step([-821.68,374.6,119,.10],'进入登婆街，停在店屋旁',[0,'看见骑楼了，别挂啊，我下去找找'],{radius:13}),
  step([-811,386,119,0],'下车，步行到骑楼前取回母带',[1,'南边走廊底下有个青色记号，当心巷口的货车'],{mode:'foot',radius:4.2,trigger:'foot',direct:true}),
  step([-528.67,1012.67,135,.11],'上车，经麦士威路驶向东南',[3,'林小姐，明晚就拆夜市了，签约那段录音你开个价？'])
 ],
 [
  step([135.39,158.16,-158,.14],'到浮尔顿酒店旁的弯道接头',[0,'沈老板，我只管送件。米娅，第二台录音机开着吗？']),
  step([56.56,345.76,-146,.14],'沿哥烈码头向南行驶',[2,'开着！还有七十二秒封路，沿河往南，左转进滨海林荫道'],{seconds:72}),
  step([195.77,548.36,123,.13],'向左转，经过滨海湾金融中心',[1,'到路口先松油门，过弯就能看见我']),
  step([390.76,673.38,123,.13],'赶到滨海南岸集合点',[2,'听见了，你那排气管比船还响！往岸边来'],{radius:18})
 ],
 [
  step([404,636,-13,.15],'在湾岸登上快艇',[1,'钥匙没拔，直接上船，想慢下来就拉手刹'],{trigger:'launch',radius:67,direct:true}),
  step([320,234,33,-1.349],'沿海湾西岸驶向浮标',[2,'他们还在路口找你的车呢，你把收音机调回咱们的频道'],{mode:'boat',radius:37}),
  step([537,-112,84,-1.349],'向东北绕过第二道浮标',[0,'哈米，下次借船能不能给个防水袋？带子快湿透了'],{mode:'boat',radius:41}),
  step([1027,-155,82,-1.349],'向东穿过螺旋桥与海湾桥',[1,'走桥洞正中间，穿出去看左边，摩天轮底下见'],{mode:'boat',radius:45}),
  step([1305,-228,12,-1.349],'在摩天轮南岸靠船',[2,'靠过来吧，岸上有人接你，带子已经拷了三份'],{trigger:'dock',mode:'boat',radius:56})
 ],
 [
  step([1163.55,-1024.77,7,.13],'穿过滨海中心，取道共和国林荫道',[1,'车停在摩天轮旁边，开上大道记得看一眼后视镜']),
  step([3644.86,-1092.07,88,4.91],'沿东海岸公园大道突围',[3,'早知道你要往东走，巡逻车我都给你调过去了'],{heat:2,radius:37}),
  step([6390.34,-1692.44,75,.35],'拉开距离，甩开巡逻队',[1,'先拐弯甩开他们，等通缉消了再上大道'],{trigger:'escape'}),
  step(gate,'沿东海岸开往樟宜 1 号航站楼',[2,'追踪信号没了！去樟宜一号航站楼，哈米说他找了个飞行员'],{radius:26})
 ],
 [
  step([15140,-8176,-122,0],'从樟宜转乘中继直升机',[1,'飞行员？我说的是你呀！原地升高，过了航站楼再往前飞'],{trigger:'lift',radius:162,direct:true}),
  step([13535,-5853,-114],'飞越机场大道，升至 130 米',[0,'星耀樟宜都到后面去了，米娅，第一路有声音吗？'],{mode:'heli',altitude:130,radius:161}),
  step([7366,-1950,-98],'接入东海岸信号，保持 145 米',[2,'有了，往西沿海岸飞，别掉高度'],{mode:'heli',altitude:145,radius:173}),
  step([2460,-1940,157],'飞越国家体育场，保持 165 米',[1,'看见加冷那个大圆顶了吧？飞过去找左边的草地'],{mode:'heli',altitude:165,radius:148}),
  step(pad,'飞向东海岸的 H 坪，降低高度',[2,'三路全通！对准 H 降到十米以下，我来给你指路'],{mode:'heli',trigger:'land',radius:63})
 ],
 [
  step(arc[0],'在东海岸公园大道集合',[1,'今晚最后一场车赛，岚，你把人引开，我去接备用电'],{radius:32}),
  step(arc[1],'沿高架驶过摩天轮',[2,'两分半，走薛尔思桥，每一道门都得过'],{seconds:150,radius:36}),
  step(arc[2],'向南穿过薛尔思桥',[0,'从这儿看，城都浮起来了。米娅，今晚还能点歌吗？'],{radius:36}),
  step(arc[3],'保持在薛尔思道上',[2,'能啊，你排第一，夜市卖沙爹的阿叔排第二'],{radius:32}),
  step(arc[4],'右转，沿中央林荫道向西',[1,'靠右，等车头摆正再给油！'],{radius:32}),
  step(arc[5],'在珊顿道通过计时线',[2,'岚，你听！他们把摊上的音箱全搬到街边了'],{radius:31})
 ],
 [
  step([-961.2,1492.25,-91,.33],'沿珊顿道开往吉宝路',[3,'全夜市的人都在等着听歌，你真要播那份合约？']),
  step([-280.57,674.51,32,.14],'调头回城，把巡逻车引开',[2,'岚，往金沙开，我把发射机给你接上'],{heat:3}),
  step([995.43,-149.02,-178,12.52],'最后一次穿过海湾桥',[0,'这里是赤道电台，夜市的朋友听得见我吗？'],{radius:28}),
  step([807.23,439.8,-147,.12],'到达金沙发射台，选择录音归属',[3,'红键一按，全城都听得见。把母带交给我，街角那间铺就归你'],{trigger:'choice',radius:22})
 ]
]
export const story:Episode[]=scenes.map((stages,c)=>{
 const {name,title,pay,summary}=chapters[c]
 stages.forEach((s,j)=>{s.id='story-'+c+'-'+j;s.en=title})
 return {name,title,pay,stages,summary:c===6?'从薛尔思桥赶回市区，给电台争取两分半钟':summary}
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
