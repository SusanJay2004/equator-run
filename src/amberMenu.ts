import {icon,type Icon} from './icons'
import {clock} from './math'
import type {Game} from './game'
import {destinations,floorLabel,liftSide,pointAt} from './amberVisit'
import {deckOf,amberPlot} from './amberPlan'

const mark='<span class="amLogo" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
const digits=(i:number)=>String((i+1)%10)
const cmd=(a:string,txt:string,symbol:Icon='next',off=false)=>'<button data-action="am-'+a+'" class="amGo"'+(off?' disabled':'')+'>'+txt+icon(symbol,17)+'</button>'
const stage=['01','02','03','RF']
const close='<button class="amClose" data-action="resume" aria-label="回到街上">'+icon('close',22)+'</button>'
const sub=['美芝路北门','沿着脚下铜线走进中庭','慢火熬汤，午市开到半夜','相机出借，楼顶取景','对表，等一个老朋友','一角钟摆　 /　今晚免投币','到屋顶看看城市天际线','长途车站旁，36 路司机招募','站在分针的高度看时间','换班前再跑一趟']
const units=[
 ['一碗热的','船面里加了肉丸、豆芽和两片青柠。桌上的辣椒醋，吃前自己拌。','吃完后，漫游驾驶的氮气在四分钟内加快回充。'],
 ['借个镜头','这里留了两支镜头。一支对着海，另一支得从二楼的桥上找角度。','选机位就能直接取景，快门拍下的作品可保存到设备。'],
 ['调校大钟','两座钟每天都要对一次时。转过表盘，看看半夜的金阶里，或者去花廊等第一班飞机。','选择时段会改变全城的时间。'],
 ['一角钟摆','三球一局。打亮 A、B、C 三盏钟灯或四块铜片，再把球送入金环，三球齐发。','长按空格蓄力，松开发射。用 A / D 翻动左右挡板。']
]
const list=[1,8,2,3,4,5,6,7,0,9]
export function amberAd(g:Game){
 return '<button data-action="am-guide" class="amberAd"'+(g.inRun||g.online?' disabled':'')+'>'+mark+
  '<span><small>BEACH ROAD　/　1976</small><b>金阶里</b><em>搭扶梯逛三层老商场　·　上楼看夜色</em></span>'+icon('next')+'</button>'
}
type Visitor={p:{x:number;y:number;z:number;yaw:number;mode:string};directoryPlace:number;directory:string;hour:number;profile:Game['profile']}
export function directory(g:Visitor,stops:readonly {name:string;zone:string;code:string}[]=destinations){
 const {p,directoryPlace:id}=g
 const inMall=p.mode==='foot'&&amberPlot(p),l=deckOf(p.y)
 const here=inMall?(stops===destinations?pointAt(p):id):-1
 const lift=g.directory==='lift'&&liftSide(p),shop=g.directory==='shop'&&here===id
 const title=lift?(lift===1?'东翼':'西翼')+'升降机':shop?destinations[id].name:'金阶里'
 const en=lift?'PASSENGER LIFT':shop?destinations[id].code:'AMBER MILE'
 const header='<div class="amHead">'+mark+'<div><small>美 芝 路　 /　 BEACH ROAD</small><strong>'+title+'</strong><em>'+en+'</em></div>'+
 '<div class="amNow"><b>'+clock(g.hour)+'</b><small>'+(inMall?floorLabel[l]:'SINGAPORE')+'</small></div>'+close+'</div>'
 let panel=''
 if(lift){
  panel='<div class="amFloors">'+[3,2,1,0].map(i=>'<button data-action="am-level'+i+'"'+(i===l?' disabled':'')+'><em>'+stage[i]+'</em><b>'+floorLabel[i]+'</b><small>'+
    (l===i?'当前位置':i===0?'船面　／　长途车站':i===1?'分秒钟表　／　连廊':i===2?'街机　／　手作坊':'高空露台　／　夜景')+'</small><i>'+(l===i?'●':i>l?'↑':'↓')+'</i></button>').join('')+'</div>'
 }else if(shop){
  const [name,text,hint]=id===7?['拿起方向盘','站前的长途客车在等发车。想试试双层巴士，可以去市区的 36 路环线上值班。','到站时对准车门，乘客都上车后再出发。']:id===9?['夜班司机','天色渐暗，站牌下排起长队。出租车公司需要一个司机。','领取计程车，沿导航去接第一位乘客。']:units[id-2]
  panel='<div class="amShop"><small>'+sub[id]+'</small><h2>'+name+'</h2><p>'+text+'</p><p>'+hint+'</p><div class="amBuy">'+
   (id===2?cmd('order','青柠船面　S$ 6','star',g.profile.money<6)+'<span>余额　S$ '+g.profile.money.toLocaleString('en-US')+'</span>':
   id===3?cmd('lens6','屋顶 · 海岸','camera')+cmd('lens8','连廊 · 大钟','camera'):
   id===4?cmd('morning','清晨　06 45','clock')+cmd('sunset','黄昏　18 50','clock')+cmd('night','深夜　22 30','clock')+cmd('live','实时　新加坡','clock'):
   id===5?cmd('game','开始打弹珠','play')+'<span>最高　'+g.profile.pins.best.toLocaleString('en-US')+'</span>':id===7?cmd('bus','去开 36 路','car'):cmd('taxi','领取夜班车','car'))+'</div></div>'
 }else{
  panel='<div class="amList">'+list.map(i=>{
   const q=stops[i]
   return '<button data-action="am-go'+i+'"><em>'+digits(i)+'</em><span><small>'+q.zone+'　/　'+q.code+'</small><b>'+q.name+'</b></span>'+(here===i?'<i>在此</i>':icon('next',15))+'</button>'
  }).join('')+'</div>'
 }
 const hint=lift?'按 1 – 3 选楼层，4 到屋顶':shop?'Esc 返回':'数字键直达　·　地图绿线为扶梯入口'
 return '<div class="amHero"></div><section class="amDesk">'+header+panel+'<footer><small>'+hint+'</small>'+
   (lift||shop?cmd('guide','楼层指南','book'):cmd('back','继续走走','compass'))+'</footer></section>'
}
export function directoryKey(g:Pick<Visitor,'directory'|'directoryPlace'>,k:string){
 if(k==='Escape'||k==='Tab')return 'back'
 if(g.directory==='shop'){
  if(k==='KeyM')return 'guide'
  if(k==='Enter')return ({2:'order',3:'lens6',4:'sunset',5:'game',7:'bus',9:'taxi'} as Record<number,string>)[g.directoryPlace]
  return
 }
 if(!/^(Digit|Numpad)\d$/.test(k))return
 const n=Number(k.slice(-1))
 if(g.directory==='lift')return n>=1&&n<=4?'level'+(n-1):undefined
 return 'go'+(n+9)%10
}
