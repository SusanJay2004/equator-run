import type {Session} from './main'
import {escape} from './dom'
import {singapore} from '../climate'
import {challenges,tapeLines} from '../../content'
import {reels,cameras} from '../life/radioSites'
import {castStyles} from '../costume'
import {places,coordinates} from '../places'
import {drawer,entry,link,money,primary,slim,sub} from './ui'
declare const __VERSION__:string
const github='https://github.com/SusanJay2004/equator-run'
const ods='https://data.gov.sg/datasets/'
const help=()=>{
 const group=(title:string,items:[string,string][])=>sub(title)+items.map(([k,desc])=>'<div class="line-key opposite"><kbd>'+escape(k)+'</kbd><span>'+escape(desc)+'</span></div>').join('')
 drawer('操作说明','CONTROLS   /   2070',
  '<p>从罗敏申路出发，可以先按 <b>F</b> 下车看看路两边。走到有 <b>OPEN</b> 或 <b>LOBBY</b> 标牌的门前，按 <b>E</b> 进去。想直接选一家店，按 <b>Tab</b> 打开「城市生活」。</p>'+
  group('移动与镜头',[['W A S D / 方向键','驾驶、步行或控制飞行'],['移动鼠标','徒步时直接环视，开车时按住拖动'],['滚轮','调整镜头远近'],['O','锁定或释放鼠标'],['V','切换四种视角'],['Z','按住向后看'],['F','上车或下车'],['B','叫来纸鸢 900R 摩托'],['R','叫回车库里选的座驾'],['Shift / K','冲刺或慢走，开车时 Shift 加速'],['空格','手刹或跳跃']])+
  group('自由探索 · 徒步',[['E','进门、搭电梯或向人打招呼'],['Esc / 退格','离开街边室内'],['Q','拔出或收起雨燕 P9'],['左键 / U','出拳，持枪时射击'],['右键 / I','持枪时按住瞄准']])+
  '<p class="fine">伤人会引来巡警。右上方的星数表示追捕强度。室内停用武器。设置中可关闭「显示血迹」。</p>'+
  group('街区',[['M','打开地图'],['C / 1 – 4','选角色 / 快速切换'],['G','车库'],['T','时间与天气'],['P','摄影'],['H','隐藏或恢复界面'],['L / Y','联机房间 / 向车队问好'],['Tab','活动与菜单'],['F3 / F9','帧率 / 全屏'],['Esc','返回或暂停']])+
  group('直升机',[['空格 / X','升高或降低'],['J / L','横向移动'],['B','悬停减速']])+
  group('全岛地图',[['拖动 / 双指','平移或缩放地图'],['F','搜索路名、地标或坐标'],['空格 / R','全岛 / 我的位置'],['E / Enter','导航 / 前往']])+
  '<p class="fine">地图里选「前往」可直接抵达，选「导航」沿道路走。海面和空中显示直线方向。</p>'+
  sub('触屏')+'<p>左手摇杆控制移动，右手拖动查看四周。两指缩放。步行时可用右侧的出拳、拔枪和瞄准按钮。驾驶时向后拉摇杆刹车或倒车。</p>'+
  sub('游戏手柄')+'<p>左摇杆移动，右摇杆环视，按下右摇杆换视角。B 上下车，X 互动，A 手刹或跳跃。开车用 RT 加速、LT 倒车。街头徒步用 Y 拔枪或收枪，RT 出拳或射击，LT 瞄准。菜单中用方向键选择，A 确定，B 返回。</p>',
  slim('settings','设置','tune')+primary('close','返回','check'))
}
function credits(a:Session){
 const w=a.i.sky.feed
 const time=w.gauges.length||w.areas.length?singapore(w.lastTime).date:'2026-12-24'
 drawer('制作与数据','EQUATOR RUN   /   2070',
  '<p>《赤道 2070》是一部以新加坡为蓝本的原创互动作品。道路、海岸和建筑轮廓来自开放地图。地标为定制模型，2070 年的车流、街景、高架设施和人物为创作演绎。请勿用作现实导航。</p>'+
  sub('岛屿与路网')+
  '<p>© '+link('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')+'。从 '+link('https://download.geofabrik.de/asia/malaysia-singapore-brunei.html','Geofabrik')+' 提取数据，经过裁剪、简化及道路分层。衍生地理数据库采用 '+link('https://opendatacommons.org/licenses/odbl/1-0/','ODbL 1.0')+'，'+link(github+'/tree/main/tools/geography','数据与处理程序')+' 可公开获取。</p>'+
  sub('天气与星空')+
  '<p>Contains information from '+link(ods+'d_6580738cdd7db79374ed3152159fbd69/view','Rainfall across Singapore')+' and '+link(ods+'d_3f9e064e25005b0e42969944ccaf2e7a/view','2-hour Weather Forecast')+', accessed on '+time+' from data.gov.sg, made available under the '+link('https://data.gov.sg/open-data-licence','Singapore Open Data Licence v1.0')+'.</p>'+
  '<p>NEA 与 MSS 提供天气数据。太阳位置参考 '+link('https://www.gml.noaa.gov/grad/solcalc/solareqns.PDF','NOAA')+' 的近似公式。时间来自设备时钟。实况模式仅请求全岛公共数据，按游戏角色的位置匹配附近站点。</p>'+
  '<p>月相、月球与五颗亮行星的位置由 '+link('https://github.com/cosinekitty/astronomy','Astronomy Engine')+' 计算。月面采用 '+link('https://science.nasa.gov/svs/cgi-moon-kit/','NASA 科学可视化团队的月球材质')+'，来自 Ernie Wright、Noah Petro 与 Arizona State University 的 LROC 团队。为便于观看，月球视直径约放大至 1.74 倍。星野、双虹和闪电为艺术模拟。</p>'+
  sub('地形与植被')+
  '<p>Terrain produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.</p>'+
  '<p>© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium. '+link('https://esa-worldcover.org/en/data-access','WorldCover v200')+' 与 2021 年 Sentinel-2 年度合成影像按本地投影重采样、量化为植被分布数据，遵循 '+link('https://creativecommons.org/licenses/by/4.0/','CC BY 4.0')+'。</p>'+
  sub('美术与软件')+
  '<p>部分天空、室内和路面材质取自 '+link('https://polyhaven.com/license','Poly Haven')+'。角色头部与手部基于 '+link('https://github.com/makehumancommunity/mpfb2/blob/30c159e4632ce72a6c0c6ec9650987cf432608cc/LICENSE.ASSETS.md','MakeHuman / MPFB')+' 的 CC0 基础网格与形变数据。面部贴图取自 MakeHuman 社区的四套 CC0 皮肤。地球陆地轮廓来自 Natural Earth。部分橱窗、室内和植被图像使用 OpenAI 图像工具制作。</p>'+
  '<p>Three.js · WebGL 2 · Space Grotesk · Barlow Condensed</p><p>'+
  link(github+'/blob/main/THIRD_PARTY_NOTICES.md','开放许可与致谢')+' · '+link(github,'GitHub 源码')+'</p>',
  '<small class="dim">EQUATOR RUN &nbsp; v'+__VERSION__+'</small>'+primary('close','返回','check'))
}
function records(a:Session){
 const p=a.db
 const data=(name:string,val:number|string)=>'<div class="line-key opposite"><span>'+name+'</span><b>'+escape(val)+'</b></div>'
 drawer('我的记录','JOURNAL   /   '+castStyles[a.book.run.actor].tag,
  sub('里程')+data('游戏时长',Math.floor(p.time/3600)+' 小时 '+Math.floor(p.time/60)%60+' 分钟')+
  data('擦肩而过',p.passes+' 次')+data('行驶距离',(p.distance/1000).toFixed(2)+' km')+data('最高车速',Math.round(p.top)+' km/h')+
  data('最远飞跃',p.jump.toFixed(1)+' m')+data('连续漂移',Math.round(p.drift))+data('避开追踪',p.escapes+' 次')+
  sub('旅程')+data('章节进度',p.chapter+' / 8')+data('余额',money(p.money))+data('已入库',p.unlocked.length+' 辆')+
  data('出租车订单',p.taxi)+data('派送',p.orders)+data('海上救援',p.rescues)+data('公交乘客',p.riders)+
  sub('成就',p.awards.length+' / '+challenges.length)+
  challenges.map(([name,task],key)=>'<div class="opposite line-key"><span>'+escape(name)+'</span><small class="'+(p.awards.includes(key)?'overline':'dim')+'">'+(p.awards.includes(key)?'✓  已达成':escape(task))+'</small></div>').join('')+
  sub('测速',p.traps.filter(Boolean).length+' / 6')+cameras.map(c=>entry('locate|'+c.id,'camera',c.title,p.traps[c.key]?p.traps[c.key]+' km/h':'在地图中查看')).join('')+
  sub('电台磁带',p.found.length+' / '+reels.length)+reels.map(t=>p.found.includes(t.key)?
   '<p><b>'+escape(t.title)+'</b><br>'+escape(tapeLines[t.key])+'</p>':entry('locate|'+t.id,'tape',t.title,t.en)).join('')+
  (!a.title?sub('当前坐标')+'<p class="origin">'+coordinates(a.point)+'</p>':''),
  slim('settings','设置','tune')+primary('close','返回','check'))
}
export function menu(a:Session,key:string){
 if(key==='help'){help();return}
 if(key==='credits'){credits(a);return}
 if(key==='records'){records(a);return}
 const p=a.db,title=a.title
 const back=primary(title?'close':'resume',title?'返回':'继续','play')
 const footer=title?slim('credits','制作名单'):slim('home','主菜单','home')
 const common=entry('map','map','全岛地图',places.length+' 个抵达点','M')+
  (!title?entry('actor','avatar','角色',castStyles[a.i.active].name,'C')+entry('garage','car','车库','','G')+entry('camera','camera','摄影','','P'):'')+
  entry('sky','sun','时间与天气','','T')+entry('settings','tune','设置')+
  entry('album','camera','明信片',p.pictures.filter(Boolean).length+' / 16')+
  entry('records','book','我的记录',money(p.money))+entry('help','gamepad','操作说明','','/')
 if(key==='pause'){
  drawer('暂停','EQUATOR RUN   /   2070',
   (a.agenda.active?entry('jobs','race',a.agenda.run!.name,'管理本次活动'):'')+entry('more','tab','活动与联机','','Tab')+common,footer+back)
  return
 }
 if(key==='more'){
  drawer('活动与联机','SINGAPORE   /   2070',entry('story','book','主线故事',p.chapter===8?'已通关':'第 '+(p.chapter+1)+' 章')+
   entry('jobs','race','城市活动',a.agenda.run?.name||'公路赛、巴士、德士与追逐')+entry('rooms','home','城市生活','附近的商店、餐厅、公寓与本地去处')+entry('online','globe','联机房间',a.team.connected?a.team.participants.length+' / 8 人':'同一局域网 · 2 至 8 人','L')+common,footer+back)
  return
 }
 drawer('赤道 2070','EQUATOR RUN',common,footer+back)
}
